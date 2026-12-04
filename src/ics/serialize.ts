import { nextDateOnly } from '../core/date-only.ts';
import { maxEntries, type HearingEntry } from '../core/hearing-entry.ts';
import { escapeIcsText, foldContentLine } from './text.ts';

export const maxOutputBytes = 1024 * 1024;

export function serializeCalendar(entries: readonly HearingEntry[], clock: () => Date = () => new Date()): string {
  if (entries.length < 1 || entries.length > maxEntries) throw new Error('A calendar needs 1 to 200 hearings.');
  const stamp = clock().toISOString().replace(/[-:]|\.\d{3}/g, '');
  if (!/^\d{8}T\d{6}Z$/.test(stamp)) throw new Error('Invalid calendar timestamp.');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hearing Calendar Kit//EN', 'CALSCALE:GREGORIAN'];
  for (const entry of entries) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${entry.id}@hearing-calendar-kit.invalid`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${entry.date.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${nextDateOnly(entry.date).replaceAll('-', '')}`,
      `SUMMARY:${escapeIcsText(entry.title)}`,
    );
    if (entry.alias) lines.push(`DESCRIPTION:${escapeIcsText(entry.alias)}`);
    if (entry.location) lines.push(`LOCATION:${escapeIcsText(entry.location)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const text = lines.map(foldContentLine).join('\r\n') + '\r\n';
  if (new TextEncoder().encode(text).length > maxOutputBytes) throw new Error('The calendar exceeds 1 MiB.');
  return text;
}
