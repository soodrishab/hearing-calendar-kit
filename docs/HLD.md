# High-level design

**Status:** implemented locally. Read [system design](SYSTEM-DESIGN.md) for the authoritative invariants.

## Technology choice

- **Language/runtime:** TypeScript in a modern browser; no Node server at runtime.
- **UI:** semantic HTML and minimal CSS, with no UI framework for the first release. This keeps the bundle small and lets a developer reuse the core without Angular or React.
- **Build:** TypeScript emits static ES modules. Node’s test runner exercises the core. Playwright Core loads build assets through an intercepted synthetic origin, and axe checks accessibility. Tool versions and archive integrity are pinned in the npm lockfile.
- **Output:** browser `Blob` and object URL for a user-initiated `.ics` download. Revoke object URLs after use.
- **Hosting:** none required for development or for a public source repository. Optional GitHub Pages is a later owner-approved publication step; [GitHub supports Pages for public repositories on Free](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).

The app uses original code and browser APIs with no shared application dependencies.

## Components

| Component | Responsibility | May access user entries? | External calls? |
| --- | --- | --- | --- |
| Form and preview | Accessible entry, edit/remove, warnings and export confirmation | Yes, in memory | No |
| Draft state | Bounded list and stable in-session IDs | Yes, in memory | No |
| Domain validation | ISO date and text limits; duplicate warnings | Yes, in memory | No |
| iCalendar serializer | RFC 5545 escaping, folding and event construction | Yes, transiently | No |
| Download adapter | Generate file and trigger local download | Yes, transiently | No |
| Static assets | HTML/CSS/JS; optional local icons | No user entries | Only normal asset retrieval |

## Data and control flow

1. UI accepts one row and validates its date and text before adding it to in-memory state.
2. The preview renders entries using text-safe DOM APIs. Duplicate date/title/alias combinations are warned about, not silently removed; two hearings on the same day can be legitimate.
3. Export revalidates every row and computes a bounded serialized file.
4. The browser offers the file for download. It does not send it to any account or calendar service.
5. Any import into Google Calendar, Apple Calendar, Outlook, or another app happens outside this system at the user's direction.

## State model

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Editing: add entry
  Editing --> Editing: add/edit/remove
  Editing --> Review: export requested
  Review --> Editing: cancel or validation error
  Review --> Downloaded: confirm and download
  Downloaded --> Editing: continue editing
  Empty --> [*]: close/refresh
  Editing --> [*]: close/refresh
```

The page does not persist a `Downloaded` status after refresh. No state transition triggers a court request, a backend call, or a legal calculation.

## Interfaces and ownership

The `core/` code exposes pure functions that take a plain array of `HearingEntry` and return either validated events or structured errors. The `ics/` code accepts validated events only. The UI owns DOM rendering and file download. No module imports from LawLedger. External calendar behavior is not controlled by this code.

## Quality attributes and failure handling

- **Correctness:** date-only values never pass through `Date.toISOString()` or a UTC conversion; test month/year/leap boundaries and time-zone settings.
- **Privacy:** no analytics, telemetry, remote font, API, or persistent browser draft in MVP. Keep synthetic examples in tests and docs.
- **Accessibility:** labels, focus order, visible validation, keyboard operation, contrast, and screen-reader announcements for add/remove/export results.
- **Performance:** 200 entries and 1 MiB output cap; rendering and serialization should complete promptly on a typical phone. No precise performance claim until measured.
- **Compatibility:** test an independent ICS parser plus at least one manual calendar import before claiming calendar compatibility. Document known client differences.
- **Recoverability:** invalid export leaves entries editable. Page refresh loses the draft by design; disclose this prominently.

## Trust and release boundaries

The source may eventually be public; every committed file is treated as publishable. Keep private operation notes under ignored `.planning/`. Before a GitHub push, review the entire history and dependency tree for secrets, private LawLedger data, and third-party licence obligations. A local passing build is not publication approval.
