# Hearing Calendar Kit

Hearing Calendar Kit turns manually entered hearing dates into an all-day `.ics` calendar file. The browser holds up to 200 entries in memory. Add a date, optionally enter a title, reference alias or location, then choose **Review export** and **Download .ics**. The default event title is **Hearing**.

Check the dates against your own records. Refreshing or closing the tab clears the draft. The downloaded file contains the reviewed fields. Importing it may sync those details to your calendar provider, and repeat imports may create duplicate events. A [synthetic example](examples/synthetic-hearings.ics) includes a leap day and an end-of-year rollover.

## Run locally

Use Node 22.18+ and npm. Python 3 runs the independent fixture reader.

```sh
npm ci
npm test
npm run typecheck
npm run build
```

The build outputs static files in `dist/`. To try the UI manually, serve that directory on loopback and open `http://127.0.0.1:4173/`.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

The browser tests serve build assets through intercepted requests. They need compatible local Chromium and WebKit binaries, which you can provision with `npx playwright-core install chromium webkit` if absent. Run `npm run test:browser` after building.

## Design and development

- [Product and business plan](docs/PRODUCT-AND-BUSINESS.md)
- [System design and invariants](docs/SYSTEM-DESIGN.md)
- [High-level design](docs/HLD.md)
- [Low-level design](docs/LLD.md)
- [Delivery and verification](docs/DELIVERY-PLAN.md)
- [Contributing](CONTRIBUTING.md)
- [Security and privacy](SECURITY.md)
- [Changelog](CHANGELOG.md)
