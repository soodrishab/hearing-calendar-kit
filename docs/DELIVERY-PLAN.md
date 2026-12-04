# Delivery, verification and release plan

**Status:** the MVP source is public. The v0.1.0 tagged release is awaiting owner review.

| Acceptance area | Local evidence |
| --- | --- |
| Entry and review | Chromium exercised add, edit, remove, duplicate warnings, review, and a real download. Core tests covered the 1–200 entry range. |
| Privacy | The built page ran under CSP with an allowlist of intercepted static assets. Both engines completed export with zero unexpected network requests, CSP violations, application errors, cookies, browser storage, IndexedDB databases or Cache Storage entries. Chromium cleared the draft on reload. |
| Input security and date arithmetic | Tests covered control and property injection, malformed Unicode, invalid dates, leap/century and year rollover, and safe literal rendering of markup. |
| Calendar export | Core tests checked CRLF, folding, escaping, UID stability, and parsing the synthetic fixture with a separate Python reader for the emitted subset. Chromium and WebKit exported the same all-day dates across two time zones. |
| Accessibility | Chromium keyboard and focus checks, axe WCAG-level rules in review, and 360 CSS pixel reflow passed. The native date value was set by the harness. Manual date-picker entry, screen-reader review, and physical mobile checks are pending. |
| Build and operations | Offline dependency install, seven core tests, typecheck, static build and two browser checks passed. The browser harness used no application server. |

Both synthetic files passed import and readback in khal 0.14.1. Apple Calendar, Google Calendar and Outlook imports remain pending. See the [calendar compatibility matrix](CALENDAR-COMPATIBILITY.md) for the fixtures, test scope and client instructions. The locked npm dependencies returned zero vulnerabilities in the 4 December 2026 registry audit. Final publication content review remains pending.

## Milestone 0 — reconcile the design (half day)

- Review the README, product plan, system design, HLD and LLD before making changes.
- Confirm the MVP remains manual, all-day, browser-only, offline in its data processing, and independent of LawLedger. Resolve any contradiction in the documents before code.
- Record current source identity and a private local operation journal. Do not copy private source, secrets, real case data, or court-derived examples.

## Milestone 1 — pure date and iCalendar core (1–2 days)

- Create a minimal TypeScript project and pinned lockfile.
- Implement strict date-only parsing and next-day computation, bounded validation, safe text escaping, UTF-8 line folding and RFC 5545 serialization.
- Add finite unit tests, malicious-input fixtures and an independent iCalendar subset reader. Keep fixtures synthetic.
- Document any deliberate RFC/client compatibility compromise rather than silently changing date semantics.

## Milestone 2 — usable browser interface (1–2 days)

- Build semantic form, entry list, edit/remove, duplicate warning, export review, privacy notice, and local download.
- Use no server or persistence. No analytics, third-party script or remote font.
- Test with keyboard and representative mobile viewport; include accessibility labels and error focus.

## Milestone 3 — local verification and release preparation (1–3 days)

- Run targeted unit tests, finite browser smoke checks using a test harness that does not start a persistent application server, typecheck and production build; fix failures caused by this project. If a particular browser check requires a manually started app server, report that gap and give the owner the command instead of starting it.
- Verify that export contains only user-reviewed fields and that no entered data leaves the browser during normal use.
- Review package licences, generated files and source/history for secrets/private LawLedger data before any public action.
- Prepare usage documentation, a synthetic sample, contribution and security guidance, a changelog, and a proposed MIT licence for owner review. Select a monitored private reporting channel before release.
- Do not describe test passes as proof of all calendar-client compatibility. Manually import a synthetic test file into available calendar clients before making compatibility claims.

## Milestone 4 — separately approved publication (time depends on owner)

- Present exact proposed public repository name, file inventory, licence, content/privacy review, expected cost, publication steps, verification, and rollback. Obtain owner approval before creating a remote or pushing.
- A GitHub repository with code is sufficient; CI/CD and deployment are not required. If a static demo is later desired, review its CSP, asset requests and hosting settings separately.
- After release, maintain it for real users, issues, and releases. Report adoption based on actual evidence.

## Effort and cost

Expected implementation: **about 1–2 weeks** for one developer if standards and browser checks stay within scope. This is an estimate, not a deadline or an approval likelihood. Local tools and public repository hosting can be free; no cloud bill is planned. Ongoing maintenance is a real time cost. GitHub Actions minutes are already constrained on the owner's personal account, so do not add CI/CD in the MVP without reviewing its cost.

## Acceptance criteria for the first local implementation

1. A user can enter, edit, remove, review, and export 1–200 all-day hearing entries.
2. Entries never go to LawLedger, a court site, analytics, or any backend; drafts are not persisted.
3. Invalid dates and control-character/property-injection attempts cannot create misleading calendar events.
4. Date-only events have correct exclusive next-day ends across leap, month and year boundaries, independent of browser timezone.
5. The output is RFC 5545-shaped, uses CRLF and UTF-8-safe folding, and is accepted by an independent parser.
6. The interface works by keyboard, labels errors clearly, and warns that importing a file may sync details to a calendar provider and that reimporting may duplicate events.
7. Finite tests, typecheck and build pass; results and any gaps are recorded. No live court requests, local application server start, cloud operation, push, deployment  occurs during implementation.

## Rollback and later revisions

Before publication, rollback is local deletion of this new project only after reviewing that it contains no user work worth retaining. After publication, deleting a repository would be irreversible for other users; prefer a documented deprecation/archive path. Any timed events, draft storage, CSV import, legal deadline calculation, calendar OAuth or court integration requires a new design and explicit owner approval. Court-source automation remains prohibited by the parent instructions.

## Primary references

- [RFC 5545 iCalendar](https://datatracker.ietf.org/doc/html/rfc5545)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
