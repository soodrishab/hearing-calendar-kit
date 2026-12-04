import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDateOnly, nextDateOnly } from '../src/core/date-only.ts';
import { validateDraft, validateEntry } from '../src/core/hearing-entry.ts';
import { escapeIcsText, foldContentLine } from '../src/ics/text.ts';
import { serializeCalendar } from '../src/ics/serialize.ts';

const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const row = (n = 1, props = {}) => ({ id: id(n), date: '2000-02-29', ...props });
const clock = () => new Date('2026-12-04T04:00:00.000Z');
function checked(rows) {
  const result = validateDraft(rows);
  assert.equal(result.ok, true);
  return result.value;
}

test('date boundaries are strict Gregorian calendar days', () => {
  for (const [day, next] of [
    ['1900-02-28', '1900-03-01'], ['2000-02-28', '2000-02-29'],
    ['2000-02-29', '2000-03-01'], ['2026-04-30', '2026-05-01'],
    ['2026-12-31', '2027-01-01'], ['2100-12-31', '2101-01-01'],
  ]) assert.equal(nextDateOnly(parseDateOnly(day)), next);
  for (const raw of ['1900-02-29', '2100-02-29', '2026-04-31', '2026-00-01', '2026-01-00',
    '1899-12-31', '2101-01-01', '2026-1-01', '2026-01-01\n', ' 2026-01-01', '2026-01-01T00:00:00Z', null]) {
    assert.equal(parseDateOnly(raw), undefined);
  }
});

test('validation rejects injection, malformed Unicode and oversized text before serialization', () => {
  for (const title of ['\r\nBEGIN:VEVENT', 'a\nSUMMARY:test', '\u0000demo', 'hi\u0085there',
    '\u202ereversed', 'line\u2028break', '\ud800', '😀'.repeat(121), '   ', null]) {
    const result = validateEntry(row(1, { title }));
    assert.equal(result.ok, false);
    assert.equal(result.errors[0].field, 'title');
  }
  assert.equal(validateEntry(row(1, { id: id(1) + '\n' })).ok, false);
  assert.equal(validateEntry(row(1, { alias: 'a'.repeat(81) })).ok, false);
  assert.equal(validateEntry(row(1, { location: 'a'.repeat(121) })).ok, false);
  assert.equal(validateEntry(row(1, { title: '😀'.repeat(120) })).ok, true);
  assert.equal(checked([row()])[0].title, 'Hearing');
});

test('draft preserves distinct rows, sorts by date and warns on normalized duplicate keys', () => {
  const rows = [
    row(1, { title: ' CAFÉ ', alias: ' Demo ', location: 'One' }),
    row(2, { title: 'cafe\u0301', alias: 'demo', location: 'Two' }),
    row(3, { title: 'Café', alias: 'Else' }),
    row(4, { date: '1900-01-01' }),
  ];
  const result = validateDraft(rows);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.map(item => item.id), [4, 1, 2, 3].map(id));
  assert.deepEqual(result.warnings.map(item => item.entryId), [1, 2].map(id));
  assert.equal(validateDraft([row(), row()]).ok, false);
});

test('folds UTF-8 content lines and escapes RFC TEXT values', () => {
  assert.equal(escapeIcsText('a\\,;\r\nb\rc\nd'), 'a\\\\\\,\\;\\nb\\nc\\nd');
  const line = 'SUMMARY:' + 'a'.repeat(65) + '📅'.repeat(40);
  const folded = foldContentLine(line);
  assert.equal(folded.replaceAll('\r\n ', ''), line);
  assert.equal(folded.split('\r\n')[0].length, 73);
  for (const physical of folded.split('\r\n')) assert.ok(Buffer.byteLength(physical) <= 75);
  assert.throws(() => foldContentLine('SUMMARY:a\nBEGIN:VEVENT'));
});

test('supports one and 200 events, rejects count violations and guards the output byte ceiling', () => {
  assert.equal(validateDraft([]).ok, false);
  assert.equal(validateDraft(Array.from({ length: 201 }, (_, i) => row(i))).ok, false);
  const maximum = checked(Array.from({ length: 200 }, (_, i) => row(i, {
    title: '📅'.repeat(120), alias: '📅'.repeat(80), location: '📅'.repeat(120),
  })));
  assert.equal(serializeCalendar(maximum, clock).match(/BEGIN:VEVENT/g).length, 200);
  assert.throws(() => serializeCalendar([{ ...maximum[0], title: 'x'.repeat(1024 * 1024) }], clock), /exceeds/);
  assert.throws(() => serializeCalendar([], clock));
});

test('sample matches serializer and an independent iCalendar reader recovers the expected values', () => {
  const rows = checked([
    row(1, { title: 'Example, review; 📅'.repeat(5), alias: 'Synthetic \\ A', location: 'Example room' }),
    row(2, { date: '2100-12-31' }),
  ]);
  const text = serializeCalendar(rows, clock);
  assert.equal(text, readFileSync(new URL('../examples/synthetic-hearings.ics', import.meta.url), 'utf8'));
  assert.match(text, /\r\n$/);
  assert.equal(/[\r\n]/.test(text.replaceAll('\r\n', '')), false);
  const read = spawnSync('python3', ['tests/read_calendar.py'], { input: text, encoding: 'utf8', timeout: 5000 });
  assert.equal(read.status, 0, read.stderr || String(read.error));
  assert.deepEqual(JSON.parse(read.stdout), rows.map((item, index) => ({
    UID: item.id + '@hearing-calendar-kit.invalid', DTSTAMP: '2026-12-04T04:00:00+00:00',
    DTSTART: item.date, DTEND: ['2000-03-01', '2101-01-01'][index], SUMMARY: item.title,
    ...(item.alias ? { DESCRIPTION: item.alias } : {}), ...(item.location ? { LOCATION: item.location } : {}),
  })));
});

test('editing preserves the UID and omits cleared optional fields', () => {
  const first = serializeCalendar(checked([row(1, { alias: 'Temporary' })]), clock);
  const second = serializeCalendar(checked([row(1, { title: 'New title' })]), clock);
  assert.equal(first.match(/UID:.+/)[0], second.match(/UID:.+/)[0]);
  assert.doesNotMatch(second, /DESCRIPTION|LOCATION|VALARM/);
});
