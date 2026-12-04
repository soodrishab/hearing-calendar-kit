# Low-level design

**Status:** implemented locally. The source and test entry points are listed below.

## Suggested source layout

```text
src/
  core/
    hearing-entry.ts       # types, bounds, validation
    date-only.ts           # strict Gregorian YYYY-MM-DD operations
  ics/
    text.ts                # RFC 5545 TEXT escaping and UTF-8 folding
    serialize.ts           # VCALENDAR and VEVENT generation
  ui/
    app.ts                 # event handlers and safe rendering
    download.ts            # Blob/object URL lifecycle
  main.ts
index.html
styles.css
scripts/build.mjs
tests/
  core.test.mjs             # validation, fixture, and serialization checks
  read_calendar.py          # independent reader for the emitted RFC 5545 subset
  browser.test.mjs          # keyboard, preview, privacy, and download smoke tests
docs/
```

## Data types

```ts
type DateOnly = string; // exactly YYYY-MM-DD, validated before use

interface HearingEntry {
  id: string;              // random UUID, created in browser memory
  date: DateOnly;
  title: string;           // defaults to "Hearing"; 1..120 Unicode code points
  alias?: string;          // optional private reference; <=80 code points
  location?: string;       // optional; <=120 code points
}

interface ValidationIssue {
  entryId?: string;
  field: 'date' | 'title' | 'alias' | 'location' | 'entries' | 'output';
  code: string;            // stable, non-sensitive error code
  message: string;         // safe user-facing text
}

type ValidationResult<T> =
  | { ok: true; value: T; warnings: ValidationIssue[] }
  | { ok: false; errors: ValidationIssue[] };
```

Do not put user text into error codes, logs, URLs, page titles, or analytics. IDs exist only in memory and the generated file.

## Function contracts

| Function | Input and output | Required behavior |
| --- | --- | --- |
| `parseDateOnly(raw)` | string → validated `DateOnly` or error | Accept exact ISO date; reject impossible day, year outside 1900–2100, whitespace or timestamp. Never call `Date.parse` on an unvalidated string. |
| `nextDateOnly(date)` | validated date → next date | Gregorian calendar arithmetic without time-zone conversion. The final accepted date, 2100-12-31, ends exclusively on 2101-01-01. |
| `validateEntry(raw)` | untrusted row → normalized entry or field errors | Trim visible text; enforce length/control-character policy; preserve meaningful Unicode; default title only when omitted. |
| `validateDraft(entries)` | array → validated entries/warnings | Require 1–200 rows; duplicate warning for same date and NFC-normalized, case-insensitive title and alias, ignoring location; do not collapse legitimate separate hearings. |
| `escapeIcsText(text)` | normalized text → RFC 5545 TEXT | Escape backslash, comma, semicolon and newline in order. Entry validation rejects raw line breaks, Unicode line or paragraph separators, malformed surrogates, and control and bidirectional control characters. Paste and drop are checked before a native input can strip line breaks. |
| `foldContentLine(line)` | UTF-8 content line → folded lines | Use CRLF plus one leading space; each physical line <=75 UTF-8 octets, without cutting a multibyte character. |
| `serializeCalendar(entries, clock)` | validated entries → UTF-8 `.ics` text | Emit VCALENDAR and one VEVENT per entry; stable event UID within session; UTC `DTSTAMP`; date-only DTSTART and exclusive next-day DTEND; CRLF; final CRLF; output <=1 MiB. |
| `downloadIcs(text)` | validated text → browser download | `text/calendar;charset=utf-8`, safe fixed filename such as `hearing-calendar.ics`; revoke object URL; report failure without dropping draft. |

The implementation may use helper functions or different file names, but must preserve these contracts.

## iCalendar event mapping

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Hearing Calendar Kit//EN
CALSCALE:GREGORIAN
BEGIN:VEVENT
UID:<opaque-in-session-uuid>@hearing-calendar-kit.invalid
DTSTAMP:<current-UTC-YYYYMMDDTHHMMSSZ>
DTSTART;VALUE=DATE:<YYYYMMDD>
DTEND;VALUE=DATE:<next-YYYYMMDD>
SUMMARY:<escaped title>
DESCRIPTION:<escaped alias, only if present>
LOCATION:<escaped location, only if present>
END:VEVENT
END:VCALENDAR
```

Each physical line uses CRLF and is folded at the RFC limit. The `.invalid` UID domain is an intentionally non-routable identifier, not a real email domain. Do not include actual case data by default. Do not include an alarm. RFC 5545 makes all-day `DTEND` non-inclusive; the next date represents one calendar day. See [RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545).

## Input and UI behavior

- Native `<input type="date">` with explicit label, plus text inputs for title, alias and location. If a browser cannot provide the expected date input, offer a strict `YYYY-MM-DD` fallback with the same validator.
- `Add` validates and puts a row in the list with a new `crypto.randomUUID()` (on a secure origin, including loopback). `Edit` retains the row ID; `Remove` removes only that row.
- The preview shows calendar date, title and any optional fields. Mask nothing the user chose to include; instead clearly mark which text will be exported and remind them that imported calendars may sync it.
- Use DOM `textContent` or equivalent safe text rendering, never string interpolation into `innerHTML`.
- Disable Export for an empty or invalid draft. On Export, validate again, show the review view, then download only after confirmation.
- Keep add/remove status announcements and validation errors in live regions using `role="status"` and `role="alert"`; focus the first invalid field and preserve keyboard order.
- On unload, the draft vanishes. Do not add localStorage, IndexedDB, cookies, or service-worker caching of entries without revising the design.

## Unit and browser verification matrix

1. Valid dates across month/year boundaries, leap and non-leap 29 February, impossible dates, malformed input, and year bounds.
2. Same calendar day produces identical `DTSTART` under representative browser time zones; there is no timezone-based off-by-one shift.
3. All-day `DTEND` is the following calendar date, including year rollover.
4. Escaping of comma, semicolon, backslash, Unicode and newlines; no injected `VEVENT` or property from malicious text.
5. UTF-8 folding respects 75-octet physical lines; independent parser can read the result.
6. One and 200 entries succeed; 0, 201, oversized text/output, and invalid entries fail with useful messages.
7. Duplicate date/title/alias warning does not delete entries; distinct hearings on the same date remain separate.
8. UID retained on edit in a session; new session may generate a new UID; repeated import limitation is documented.
9. Keyboard-only add/edit/remove/review/download flow and screen-reader labels/status; no network request containing entered data.
10. Sample `.ics` fixture uses invented names only; no secrets or LawLedger private code in source or commit history.

Test with an independent parser rather than using the serializer to verify itself. A browser smoke test may generate a local download without uploading or publishing it. No live court requests are part of testing.
