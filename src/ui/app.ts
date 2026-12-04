import { earliestDate, latestDate } from '../core/date-only.ts';
import { limits, maxEntries, unsafeText, validateDraft, validateEntry, type HearingEntry, type Issue } from '../core/hearing-entry.ts';
import { serializeCalendar } from '../ics/serialize.ts';
import { downloadIcs } from './download.ts';

function get<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing application element.');
  return element as T;
}

const fields = {
  date: get<HTMLInputElement>('date'),
  title: get<HTMLInputElement>('title'),
  alias: get<HTMLInputElement>('alias'),
  location: get<HTMLInputElement>('location'),
};
const form = get<HTMLFormElement>('entry-form');
const editor = get('editor');
const schedule = get('schedule');
const heading = get('schedule-heading');
const entries = get('entries');
const save = get<HTMLButtonElement>('save');
const cancelEdit = get('cancel-edit');
const review = get<HTMLButtonElement>('review');
const download = get<HTMLButtonElement>('download');
const back = get('back');
const status = get('status');
const problem = get('problem');

let draft: HearingEntry[] = [];
let editingId: string | undefined;
let reviewing = false;

fields.date.min = earliestDate;
fields.date.max = latestDate;
if (fields.date.type !== 'date') {
  fields.date.placeholder = 'YYYY-MM-DD';
  get('date-hint').textContent = 'Use YYYY-MM-DD, with a year from 1900 through 2100.';
}

function clearError(field: keyof typeof fields): void {
  fields[field].removeAttribute('aria-invalid');
  const error = get(`${field}-error`);
  error.textContent = '';
  error.hidden = true;
}

function showError(field: keyof typeof fields, message: string): void {
  fields[field].setAttribute('aria-invalid', 'true');
  const error = get(`${field}-error`);
  error.hidden = false;
  error.textContent = message;
}

function resetForm(): void {
  editingId = undefined;
  form.reset();
  for (const field of Object.keys(fields) as (keyof typeof fields)[]) clearError(field);
}

function announce(message: string): void {
  problem.textContent = '';
  status.textContent = message;
}

function fail(message: string): void {
  status.textContent = '';
  problem.textContent = message;
}

function action(label: string, handler: () => void, description: string, row: number): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = label;
  button.setAttribute('aria-label', `${label} hearing ${row}: ${description}`);
  button.addEventListener('click', handler);
  return button;
}

function renderRow(entry: HearingEntry, index: number, warning?: Issue): HTMLLIElement {
  const row = document.createElement('li');
  const title = document.createElement('strong');
  const date = document.createElement('time');
  title.textContent = entry.title;
  date.dateTime = entry.date;
  date.textContent = entry.date;
  const summary = document.createElement('p');
  summary.append(date, ' · All day · ', title);
  row.append(summary);
  for (const [label, value] of [['Description', entry.alias], ['Location', entry.location]]) {
    if (!value) continue;
    const detail = document.createElement('p');
    detail.textContent = `${label}: ${value}`;
    row.append(detail);
  }
  if (warning) {
    const note = document.createElement('p');
    note.className = 'warning';
    note.textContent = `Possible duplicate. ${warning.message}`;
    row.append(note);
  }
  if (!reviewing) {
    const actions = document.createElement('div');
    actions.className = 'actions';
    const description = `${entry.date}, ${entry.title}`;
    actions.append(
      action('Edit', () => startEdit(entry), description, index + 1),
      action('Remove', () => remove(entry.id, index), description, index + 1),
    );
    row.append(actions);
  }
  return row;
}

function render(): void {
  editor.hidden = reviewing;
  schedule.hidden = false;
  schedule.parentElement?.classList.toggle('reviewing', reviewing);
  heading.textContent = reviewing ? 'Review calendar export' : 'Your hearings';
  get('editor-heading').textContent = editingId ? 'Edit hearing' : 'Add a hearing';
  save.textContent = editingId ? 'Save changes' : 'Add hearing';
  cancelEdit.hidden = !editingId;
  save.disabled = !editingId && draft.length >= maxEntries;
  get('count').textContent = `${draft.length} of ${maxEntries} hearings` +
    (save.disabled ? '. Remove an entry before adding another.' : '.');
  get('empty').hidden = draft.length > 0;
  get('review-notice').hidden = !reviewing;
  const result = validateDraft(draft);
  review.hidden = reviewing;
  review.disabled = !result.ok;
  download.hidden = !reviewing;
  back.hidden = !reviewing;

  const warnings = new Map(result.ok ? result.warnings.map(issue => [issue.entryId, issue]) : []);
  entries.replaceChildren(...(result.ok ? result.value : draft).map((entry, index) => renderRow(entry, index, warnings.get(entry.id))));
}

function startEdit(entry: HearingEntry): void {
  resetForm();
  editingId = entry.id;
  fields.date.value = entry.date;
  fields.title.value = entry.title;
  fields.alias.value = entry.alias ?? '';
  fields.location.value = entry.location ?? '';
  render();
  announce('Editing hearing.');
  fields.date.focus();
}

function remove(id: string, index: number): void {
  draft = draft.filter(entry => entry.id !== id);
  if (editingId === id) resetForm();
  render();
  updateUnloadWarning();
  announce('Hearing removed.');
  const row = entries.children[Math.min(index, draft.length - 1)];
  (row?.querySelector<HTMLButtonElement>('button:last-child') ?? fields.date).focus();
}

for (const field of Object.keys(fields) as (keyof typeof fields)[]) {
  const input = fields[field];
  input.addEventListener('input', () => {
    clearError(field);
    problem.textContent = '';
    updateUnloadWarning();
  });
  if (field === 'date') continue;
  function rejectTransfer(event: ClipboardEvent | DragEvent, data?: DataTransfer | null): void {
    const text = data?.getData('text/plain') ?? '';
    if (text.length <= limits[field as keyof typeof limits] * 2 && !unsafeText.test(text)) return;
    event.preventDefault();
    showError(field, 'Paste or drop short, single-line text without control characters.');
    fail('Check the highlighted field.');
    input.focus();
  }
  input.addEventListener('paste', event => rejectTransfer(event, event.clipboardData));
  input.addEventListener('drop', event => rejectTransfer(event, event.dataTransfer));
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (save.disabled || reviewing) return;
  for (const field of Object.keys(fields) as (keyof typeof fields)[]) clearError(field);
  const result = validateEntry({
    id: editingId ?? crypto.randomUUID(),
    date: fields.date.value,
    title: fields.title.value || undefined,
    alias: fields.alias.value,
    location: fields.location.value,
  });
  if (!result.ok) {
    for (const issue of result.errors) {
      if (issue.field !== 'entries') showError(issue.field, issue.message);
    }
    fail('Check the highlighted fields.');
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const edited = Boolean(editingId);
  draft = editingId ? draft.map(item => item.id === editingId ? result.value : item) : [...draft, result.value];
  resetForm();
  render();
  updateUnloadWarning();
  announce(edited ? 'Hearing updated.' : 'Hearing added.');
  (save.disabled ? review : fields.date).focus();
});

cancelEdit.addEventListener('click', () => {
  resetForm();
  render();
  updateUnloadWarning();
  announce('Edit cancelled.');
  fields.date.focus();
});

review.addEventListener('click', () => {
  if (!validateDraft(draft).ok) return;
  if (editingId || Object.values(fields).some(input => input.value || input.validity.badInput)) {
    fail('Save the hearing in the form or clear its fields before reviewing.');
    fields.date.focus();
    return;
  }
  reviewing = true;
  render();
  announce('');
  heading.focus();
});

download.addEventListener('click', () => {
  const checked = validateDraft(draft);
  if (!reviewing || !checked.ok) {
    fail('Review the draft before downloading.');
    return;
  }
  try {
    downloadIcs(serializeCalendar(checked.value));
    announce('Download requested. Check your browser downloads.');
  } catch {
    fail('The download could not start. Your draft is still here.');
  }
});

back.addEventListener('click', () => {
  reviewing = false;
  render();
  announce('');
  review.focus();
});

function warnOnUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
  event.returnValue = true;
}

function updateUnloadWarning(): void {
  window.removeEventListener('beforeunload', warnOnUnload);
  if (draft.length || Object.values(fields).some(input => input.value || input.validity.badInput)) {
    window.addEventListener('beforeunload', warnOnUnload);
  }
}

window.addEventListener('pagehide', () => {
  draft = [];
  reviewing = false;
  resetForm();
  render();
  announce('');
  updateUnloadWarning();
});
render();
