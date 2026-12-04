import { parseDateOnly, type DateOnly } from './date-only.ts';

export const maxEntries = 200;
export const limits = { title: 120, alias: 80, location: 120 } as const;
export const unsafeText = /[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u;

export interface HearingEntry {
  readonly id: string;
  readonly date: DateOnly;
  readonly title: string;
  readonly alias?: string;
  readonly location?: string;
}

export interface EntryInput {
  id?: unknown;
  date?: unknown;
  title?: unknown;
  alias?: unknown;
  location?: unknown;
}

export interface Issue {
  entryId?: string;
  field: 'date' | keyof typeof limits | 'entries';
  code: string;
  message: string;
}

export type Result<T> =
  | { ok: true; value: T; warnings: Issue[] }
  | { ok: false; errors: Issue[] };

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function validateEntry(raw: EntryInput): Result<HearingEntry> {
  const errors: Issue[] = [];
  const id = typeof raw.id === 'string' && raw.id.length === 36 && uuid.test(raw.id) ? raw.id : undefined;
  const date = parseDateOnly(raw.date);
  if (!id) errors.push({ field: 'entries', code: 'invalid-id', message: 'This entry has an invalid identifier.' });
  if (!date) errors.push({ entryId: id, field: 'date', code: 'invalid-date', message: 'Enter a valid date from 1900 through 2100.' });

  function readText(field: keyof typeof limits, value: unknown): string | undefined {
    if (value === undefined) return;
    const limit = limits[field];
    if (typeof value !== 'string' || value.length > limit * 2 || unsafeText.test(value)) {
      errors.push({ entryId: id, field, code: 'invalid-text', message: `Use single-line text up to ${limit} characters, without control characters.` });
      return;
    }
    const trimmed = value.trim();
    if (Array.from(trimmed).length > limit) {
      errors.push({ entryId: id, field, code: 'text-too-long', message: `Use at most ${limit} characters.` });
      return;
    }
    if (!trimmed && field === 'title') {
      errors.push({ entryId: id, field, code: 'empty-title', message: 'Enter a title or leave the field empty for “Hearing”.' });
    }
    return trimmed || undefined;
  }

  const title = readText('title', raw.title) ?? 'Hearing';
  const alias = readText('alias', raw.alias);
  const location = readText('location', raw.location);
  if (errors.length || !date || !id) return { ok: false, errors };
  return { ok: true, value: { id, date, title, alias, location }, warnings: [] };
}

export function validateDraft(entries: readonly EntryInput[]): Result<HearingEntry[]> {
  if (entries.length < 1 || entries.length > maxEntries) {
    return { ok: false, errors: [{ field: 'entries', code: 'entry-count', message: 'A calendar needs 1 to 200 hearings.' }] };
  }
  const value: HearingEntry[] = [];
  const errors: Issue[] = [];
  const ids = new Set<string>();
  const matches = new Map<string, HearingEntry[]>();

  for (const entry of entries) {
    const result = validateEntry(entry);
    if (!result.ok) {
      errors.push(...result.errors);
      continue;
    }
    const hearing = result.value;
    if (ids.has(hearing.id)) {
      errors.push({ field: 'entries', code: 'duplicate-id', message: 'Two entries have the same identifier.' });
    }
    ids.add(hearing.id);
    value.push(hearing);
    const key = JSON.stringify([hearing.date, hearing.title.normalize().toLowerCase(), hearing.alias?.normalize().toLowerCase()]);
    const related = matches.get(key) ?? [];
    related.push(hearing);
    matches.set(key, related);
  }
  if (errors.length) return { ok: false, errors };

  const warnings: Issue[] = [];
  for (const related of matches.values()) {
    if (related.length < 2) continue;
    for (const hearing of related) {
      warnings.push({ entryId: hearing.id, field: 'entries', code: 'possible-duplicate', message: 'Another entry has the same date, title and alias.' });
    }
  }
  value.sort((a, b) => a.date.localeCompare(b.date));
  return { ok: true, value, warnings };
}
