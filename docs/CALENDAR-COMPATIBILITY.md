# Calendar compatibility

The sample files contain invented events. Each event uses a date-only start and an exclusive next-day end. Import the [quickstart sample](../examples/quickstart-hearings.ics) into a separate test calendar and look for exactly two single-day, all-day events.

| Display date | Title | Optional fields |
| --- | --- | --- |
| 31 December 2026 | Example hearing, year-end | Description `Fictional reference DEMO-01`, location `Example room A` |
| 4 January 2027 | Hearing | None |

| Client | Verification as of 4 December 2026 |
| --- | --- |
| [khal 0.14.1](https://khal.readthedocs.io/en/stable/usage.html#import) | Passed `khal import` and `khal list` in separate local calendars using Asia/Kolkata and America/Los_Angeles. Both sample events and both events from the [edge-case fixture](../examples/synthetic-hearings.ics) displayed on the expected single days with the expected decoded fields. Readback also confirmed date-only values and exclusive next-day ends. |
| [Apple Calendar for macOS](https://support.apple.com/guide/calendar/import-or-export-calendars-icl1023/mac) | Pending import test. Apple documents **File → Import**, then selecting the destination calendar. |
| [Google Calendar on the web](https://support.google.com/calendar/answer/37118) | Pending import test. Google documents **Settings → Import & export**, then selecting the file and destination calendar. |
| [Outlook on the web](https://support.microsoft.com/en-gb/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web) | Pending import test. Microsoft documents **Add calendar → Upload from file**, then selecting the file and destination calendar. |

The edge-case file checks **29 February 2000** and **31 December 2100**, including folded Unicode text, punctuation and a year-boundary end. Each should occupy only its start date. The khal check used local storage with no synced calendar account. Import each file once because duplicate handling varies across clients.
