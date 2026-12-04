# System design and invariants

**Status:** implemented locally. See the delivery plan for verification and release gates.

## System boundary

The system is a static browser application and a small pure TypeScript iCalendar serializer. There is no server, database, API, authentication, court integration, or background job. The trust boundary is the browser: users type data into an in-memory draft, explicitly export a file, and then control what they do with that file. The user's calendar application is outside this system and may sync data to its own service.

```mermaid
flowchart LR
  U[User] --> UI[Accessible form and preview]
  UI --> M[In-memory draft]
  M --> V[Validation and date-only model]
  V --> I[RFC 5545 serializer]
  I --> F[Local .ics download]
  F --> C[User-chosen calendar app]
  S[Court sites and LawLedger services] -. no connection .- UI
```

## Contracts and invariants

1. **Manual provenance:** every exported date came from explicit user entry in this session. Never imply that it was fetched or verified by a court.
2. **No outbound private data:** entry fields and generated `.ics` content must not be sent to a network endpoint, analytics provider, error reporter, font/CDN request carrying data, URL query parameter, or browser persistent storage. A static host can still receive ordinary page requests; the claim is about entered data, not zero network activity.
3. **No persistence by default:** drafts exist only in process memory. Refresh or close destroys them. Warn the user before accidental navigation if technically feasible, without claiming guaranteed recovery.
4. **Date-only semantics:** a hearing date is a calendar day, not an instant. Do not convert it through UTC or local timestamps. Export as an all-day RFC 5545 DATE event with an exclusive next-day end.
5. **Explicit export:** no file is generated or downloaded until the user chooses Export after reviewing the visible entries. No automatic calendar sync.
6. **Bounded work:** at most 200 entries per export; validate lengths and dates before serialization; cap output size at 1 MiB. All processing is synchronous and bounded. Do not add unbounded imports or recurrence expansion.
7. **Safe text:** user text must be escaped as iCalendar TEXT, not HTML, JavaScript, or extra calendar properties. Never use `innerHTML` with entries. Reject control characters, raw line breaks and bidirectional controls at the form and validation boundaries as specified in the LLD.
8. **Stable within a session:** an entry gets one random UID when created and retains it while edited in the current session. The generated file is not promised to update events already imported elsewhere; repeated imports may duplicate events.
9. **No legal computation:** the tool does not calculate limitation periods, filing deadlines, court holidays, or hearing validity. It is a calendar export utility, not legal advice.
10. **Independent publication:** no production LawLedger code or data is copied into this repository without a separate audit. The public project must not alter any LawLedger service or court-source rule.

## Standards and compatibility

- Follow [RFC 5545](https://datatracker.ietf.org/doc/html/rfc5545) for VCALENDAR/VEVENT, required properties, CRLF lines, UTF-8-safe folding, TEXT escaping, and date-only `DTSTART`/`DTEND`.
- Use ISO `YYYY-MM-DD` for the in-memory date field, then serialize to iCalendar `YYYYMMDD` without timezone conversion.
- Validate output with a parser independent of the serializer in tests. Maintain a small set of calendar-client smoke checks if real devices/apps are available, but do not claim universal compatibility from one parser.
- Target keyboard and screen-reader usability using [WCAG 2.2](https://www.w3.org/TR/WCAG22/) as a review reference; automated scans alone are insufficient.

## Security and privacy model

**Assets:** optional case alias, location, hearing date, downloaded file, and the user's trust in date accuracy. **Threats:** accidental export of a private name, calendar-cloud sync, malformed input causing property injection, XSS in preview, incorrect date rollover, copied proprietary source, and dependency compromise.

Controls: default generic title; clear privacy notice; no network submission; pure escaping/validation; `textContent`/framework-safe rendering; CSP suitable for a static page where hosting permits; no third-party scripts or remote fonts; pinned audited dependencies; local tests with fake data; output review. The export is a deliberate disclosure to the user's selected calendar app, not a guarantee that the app keeps it local.

Do not claim that a browser-only tool is absolutely private or secure. Browser extensions, shared computers, malicious local software, and the receiving calendar app remain outside our control.

## Reliability and operations

No server availability target or cloud scaling claim applies. The browser must fail closed on invalid dates and oversized output, leaving the draft intact for correction. Downloads should work offline after page assets are available, but offline availability itself is not guaranteed until a separately reviewed PWA/cache design exists. There are no retries, queues, databases, or remote observability in MVP. Errors are displayed locally without shipping field values.

## Design decisions requiring review before implementation changes

- **All-day only:** avoids ambiguous timezone and daylight-saving handling. Timed events would need an explicit timezone model, tests, and a design revision.
- **In-memory only:** minimizes accidental retention. Saved drafts/CSV import would need a threat model, retention contract, and explicit user control.
- **Separate repo:** avoids coupling to LawLedger release, auth, telemetry, or court-source architecture. Publication is a separate owner action.
- **No CI/CD requirement:** finite local tests/builds provide implementation evidence. A public repository may add CI later if useful, after considering GitHub Actions cost.
