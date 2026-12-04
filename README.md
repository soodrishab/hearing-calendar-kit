# Hearing Calendar Kit

Hearing Calendar Kit turns manually entered hearing dates into an all-day `.ics` calendar file. It can export up to 200 entries at a time.

## Quickstart

Use the [device guide](docs/USER-GUIDE.md) for iPhone, Android, Mac, and Windows instructions. The GitHub release provides source code and a sample calendar. There is currently no hosted version of the app.

### Try a sample in your calendar

1. Open the [synthetic sample](examples/quickstart-hearings.ics) and download the raw `.ics` file.
2. Import it once into a separate test calendar using your app’s import command. See the [compatibility matrix and import instructions](docs/CALENDAR-COMPATIBILITY.md).
3. Find **Example hearing, year-end** on **31 December 2026** and **Hearing** on **4 January 2027**. Both should appear as single-day, all-day events. The first includes a fictional reference and room.

### Export your own dates

Build and serve the app locally with Node 22.18+, npm, and Python 3.

```sh
npm ci
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

1. Open [the local app](http://127.0.0.1:4173/).
2. Enter a date you’ve checked against your own records and choose **Add hearing**. The title, reference alias, and location are optional. The default title is **Hearing**.
3. Choose **Review export**, check the fields, then choose **Download .ics**. Import the file into your calendar app.

Refreshing or closing the tab clears the draft. Importing the downloaded file may sync the reviewed details to your calendar provider. Reimporting may create duplicate events.

## Development checks

```sh
npm test
npm run typecheck
```

Python 3 runs the fixture reader. The browser tests use intercepted static assets and need compatible local Chromium and WebKit binaries. If absent, install them with `npx playwright-core install chromium webkit`. Run `npm run test:browser` after building. The [edge-case fixture](examples/synthetic-hearings.ics) covers leap day, year rollover and folded Unicode text.

## Design and development

- [Product and business plan](docs/PRODUCT-AND-BUSINESS.md)
- [System design and invariants](docs/SYSTEM-DESIGN.md)
- [High-level design](docs/HLD.md)
- [Low-level design](docs/LLD.md)
- [Delivery and verification](docs/DELIVERY-PLAN.md)
- [Contributing](CONTRIBUTING.md)
- [Security and privacy](SECURITY.md)
- [Changelog](CHANGELOG.md)
