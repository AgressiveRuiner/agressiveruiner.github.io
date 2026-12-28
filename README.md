![DMX Master](docs/banner.svg)

**English** · [Русский](README.ru.md) · [Română](README.ro.md)

### [Open the app](https://agressiveruiner.github.io/)

A pocket assistant for lighting technicians. Enter how many of each fixture you have on site, and the app assigns the DMX addresses, works out the power load and walks you through addressing one fixture at a time.

| Fixtures | Addressing | Power load |
| :---: | :---: | :---: |
| ![Fixture list with quantities](docs/main.png) | ![Large DMX address and a button for the next fixture](docs/address.png) | ![Total power and current on three phases](docs/power.png) |

The interface is in English, Russian and Romanian. It follows the language of your phone; choose another one in the settings.

## Features

- **Automatic patch.** Addresses run in sequence, and a fixture is never split across two universes.
- **On-site addressing.** A large address on screen, DIP switch positions, progress and undo for the last step.
- **Locked addresses.** Fixtures you have already addressed stay put when others are added or removed.
- **Load per phase.** Power, current on L1, L2 and L3, and how many CEE connectors you need.
- **Your own library.** Add and edit fixtures, wattages and channel modes.
- **Profiles.** Up to 12 sets for different venues, shared by code or QR.
- **Patch sheet.** CSV export and printing.
- **Works offline.** After the first visit the app starts without a connection.

> The load is calculated at 230 V and ignores power factor and inrush current. Treat it as an estimate, not a replacement for an electrician's calculation.

## Getting started

1. Open [agressiveruiner.github.io](https://agressiveruiner.github.io/) and add the page to your phone's home screen.
2. Set the fixture quantities with "+" and "−".
3. **ADDR** steps through the addresses, **POWER** shows the load.

The starting universe, starting address and patch order are in the settings. Data stays on your device; inside Telegram it can sync through Telegram's cloud.

## Project layout

Plain HTML, CSS and JavaScript, with no build step and no dependencies to install.

| File | Purpose |
| --- | --- |
| `index.html` | the whole app |
| `sw.js` | offline support |
| `fonts/` | the Onest typeface, SIL Open Font License |
| `manifest.webmanifest` | home screen installation |
| `qrcode.js` | QR code generator by Kazuhiko Arase, MIT license |
| `tests/` | browser tests (Playwright), not needed to run the app |

Run locally: `python -m http.server`, then open `http://localhost:8000`.

Run the tests: `npm install`, `npx playwright install chromium`, then `npm test`.

Made by [AgressiveRuiner](https://agressiveruiner.github.io/me/).
