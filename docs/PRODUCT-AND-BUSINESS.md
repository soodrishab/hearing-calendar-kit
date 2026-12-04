# Product and business plan

**Status:** local MVP built on 4 December 2026. Public release remains a separate decision.

## Problem and users

Lawyers and clerks often know a hearing date from their own notes but need a reliable way to put it on a personal calendar. Manually typing the same information into a calendar app is repetitive; copying a timestamp can silently shift an all-day date across time zones. A small, local tool can export dates without requiring case data to pass through another service.

Primary users: an individual advocate or clerk preparing a few to a few hundred manually confirmed dates. Secondary users: developers who need a small reference implementation for date-only iCalendar events. The user remains responsible for checking each date against their own source and for choosing what details to place in an exported calendar.

## Value proposition and positioning

- Enter dates manually and preview them before download.
- Produce a standards-based `.ics` calendar file that common calendar applications can import.
- Work without an account or backend. The browser holds the draft only while the page is open.
- Default to generic event titles so private case information need not appear in a calendar notification or cloud sync.
- Make the date-only behavior explicit and well tested.

This is a focused utility, not a case-management product. It has no affiliation with a court or assurance that a date is official. Calendar apps may upload imported events to their own cloud; the product must explain this before download.

## MVP user journey

1. Open the locally built page (hosting is optional and separately approved).
2. Read the short privacy and manual-entry notice.
3. Add a hearing date in `YYYY-MM-DD` using an accessible native date input; optionally add a short private alias and location. The event title defaults to `Hearing`.
4. Add, edit, and remove entries in an in-memory list. The UI displays an explicit calendar date preview, event count, and duplicate warnings.
5. Review the exact fields that will enter the calendar file. Confirm the export action.
6. Download one `.ics` file. The UI does not send entries to a service and does not silently save a draft.

The export confirmation is a product interaction, not an external legal agreement. Closing or refreshing the page clears the draft. Re-importing a generated file may create duplicates in some calendar apps; disclose this limitation.

## MVP scope and explicit exclusions

**In scope:** English interface; manual entry; all-day dates; optional alias/location; up to 200 entries per export; chronological preview and duplicate warnings; accessible preview; deterministic serialization of a given in-memory draft except for generated UID/DTSTAMP values; `.ics` download; unit and browser tests; a sample file containing invented data; setup and contribution documentation.

**Out of scope:** login, sync, remote storage, analytics, advertisements, payments, notifications, email/SMS, calendar OAuth, CSV imports, OCR, AI extraction, reminders, time-of-day appointments, recurring events, legal deadline rules, holiday calculation, case-status lookup, automated court access, court-site links that imply verification, or account connections.

Later additions require a separate design and privacy review. Keep additions tied to documented user needs.

## Business and open-source approach

- Keep the tool free and public. No revenue or conversion promise is assumed.
- Proposed code licence: MIT, subject to a dependency/ownership audit before publication. Review the proposed MIT text and copyright notice privately. Add the approved text as LICENSE only after the owner authorizes publication.
- Brand as an independent utility. Keep the project independent and omit signup funnels and collection of private entries.
- Distribution: GitHub repository first; optional static demo on GitHub Pages after review. Share with a small group of practitioners and developers for genuine feedback, without fabricated stars, usage, testimonials, or claims of court endorsement.
- Maintenance: publish releases and changelogs, triage real issues, respond to security reports, and provide a contribution guide. A public repository creates ongoing support duties.

## Success evidence and decision gates

**Release gate:** functioning tool, tests, accessibility review, privacy/security review, licence/dependency audit, public-content review, and owner approval to publish.

**Evidence to collect honestly after release:** people who actually use the tool, independently reported issues, accepted pull requests, repeat use, integrations or references, and maintained releases. Stars are a signal, not a requirement or a substitute for useful work. Avoid collecting personal calendar data to prove usage.

**Stop/continue decision after 4–8 weeks:** continue if real users report value or a developer adopts the serializer; narrow or archive if maintenance cost exceeds utility. Do not spend weeks building features solely to obtain a subscription benefit.

## Costs and risks

Local development and a public GitHub repository can use free tools. A hosted demo, if approved later, can use static hosting; there is no planned backend or database. Time is the main cost: approximately 1–2 weeks for a credible first release, then ongoing issue/release maintenance. Key risks are incorrect manually entered dates, exposing private aliases in exported events, duplicate calendar imports, platform differences in `.ics` interpretation, public release of proprietary code, and unsupported compatibility claims. The design and tests address entry, export and rendering risks. Publication review covers ownership and compatibility claims.
