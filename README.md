# DinarLive

Compare the market price of **100 USD in Iraqi dinars** across Sulaymaniyah, Erbil, and Duhok. See the Central Bank of Iraq’s official rate alongside local quotes, convert currencies, and explore a year of recorded prices.

[Open DinarLive](https://dinar-live.vercel.app/) · [View the rates API](https://dinar-live.vercel.app/api/rates) · [Run locally](#run-locally) · [Daily archive](#daily-archive)

[![DinarLive desktop dashboard showing the USD to IQD quote, weekly chart, regional prices, converter, and metals](docs/screenshots/desktop.png)](https://dinar-live.vercel.app/)

## On mobile

| Market · کوردی | Converter · English | History · العربية |
| :---: | :---: | :---: |
| [![Kurdish market overview with a seven-day chart and three city prices](docs/screenshots/mobile-market.png)](docs/screenshots/mobile-market.png) | [![English converter showing 500 USD in IQD in dark mode](docs/screenshots/mobile-converter.png)](docs/screenshots/mobile-converter.png) | [![Arabic one-month history with the high, low, average, and recorded days](docs/screenshots/mobile-history.png)](docs/screenshots/mobile-history.png) |

*Screenshots from the live website. Prices reflect the time of capture.*

## Using DinarLive

- **Markets** — Check the latest quote and its comparison date. Inspect the weekly chart by touch, pointer, or arrow keys. Open the gold quote for prices by karat.
- **Calculator** — Convert between USD, IQD, EUR, GBP, TRY, and Iranian toman (IRT). The dashboard and calculator share the amount and selected currencies.
- **History** — Choose a week, one month, six months, or one year. The chart, statistics, and daily table use the same observations.

DinarLive opens in Kurdish (Sorani) on a first visit. It also supports Arabic and English, light and dark themes, and reduced motion. You can pause the price ticker or enable it manually. The browser remembers your preference.

## Run locally

Use **Node.js 24** and npm. The web app uses React, TypeScript, and Vite. The Vite development server also serves the rates API, so the default setup needs one process and no API keys.

```sh
git clone https://github.com/Vikhorz/DinarLive.git
cd DinarLive
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or use the URL printed by Vite. An internet connection is required to fetch current prices.

### Verify a change

```sh
npm test
npx tsc --noEmit
npm run build
node tests/verify-responsive.cjs
```

The final check reads the compiled CSS in `dist`, so run it after the build.

## Rates API

The website and iOS app share [`GET /api/rates`](https://dinar-live.vercel.app/api/rates). The server combines public market quotes with official and international rates. See the [rates service](server/ratesService.ts) for the aggregation logic.

**Check the unit before comparing prices.** The API returns current exchange rates per dollar and market history per hundred dollars.

| Response field | Meaning |
| --- | --- |
| `rate.iqd` | Sulaymaniyah market rate in IQD per **1 USD** |
| `rate.centralBankRate` | Official rate in IQD per **1 USD** |
| `rate.cities` | Regional quotes in IQD per **100 USD** |
| `rateHistory[]` | Baghdad calendar date and market price in IQD per **100 USD** |
| `sources` | Links to the sources used for the snapshot |
| `fetchedAt` | UTC timestamp of the server snapshot |

To compare the current market rate with a historical entry, use `rate.iqd * 100`. A snapshot timestamp tells you when the server fetched the data. Individual metal prices can have earlier publication dates.

### Data sources

| Data | Source |
| --- | --- |
| Local market and city rates | [Iraq Borsa](https://t.me/s/iraqborsa) and [Bazari Dolaraka](https://t.me/s/bazari_dolaraka) |
| Official USD selling rate | [Central Bank of Iraq](https://cbi.iq/news/view/3355) |
| International exchange rates | [ExchangeRate-API](https://www.exchangerate-api.com/docs/free), with Iranian rials converted to toman |
| Gold and other metals | [Borsay Kurdistan](https://t.me/s/BorsayKurdistan) and [Yar Gold](https://t.me/s/YarGold_Co) |

## Daily archive

The [archive workflow](https://github.com/Vikhorz/DinarLive/actions/workflows/daily-rates.yml) is scheduled for **00:23 and 18:23 Baghdad time**. It revisits recent posts and keeps the latest dated Sulaymaniyah quote for each day, including the source link and timestamp. The active archive covers one rolling calendar year.

The API merges archived observations with newer dated quotes. The weekly view covers the last seven calendar days, including today. Days without a recorded price are left out of the average. The site shows how many days have data for the selected period.

<details>
<summary>Archive maintenance and recovery</summary>

Run the [workflow](.github/workflows/daily-rates.yml) manually from GitHub Actions on `main` when needed. It publishes the same data commit to [`rate-history`](https://github.com/Vikhorz/DinarLive/blob/rate-history/daily.json) and [`rate-history-backup`](https://github.com/Vikhorz/DinarLive/blob/rate-history-backup/daily.json). Keep both branches separate from `main`.

- If one branch disappears, the next run restores it from the other.
- If the branches diverge or a fetch fails, the workflow prevents an archive overwrite. Inspect the workflow log before retrying.
- If both branches disappear, restore a known good data commit before rerunning the workflow.

If the primary archive is unavailable, invalid, or empty, the API tries the backup and then its last successful in-memory copy. A new server starts with the [bundled snapshot](server/historySeed.json). The same rolling cutoff applies to fallback data.

</details>

## Deployment

**Vercel** runs the Vite frontend and [rates function](api/rates.ts) on the same origin. Use `npm run build` and the `dist` output directory. Leave `VITE_API_BASE_URL` unset for this setup.

**Render** uses the included [Blueprint](render.yaml) to create a static site and an Express service. Set `VITE_API_BASE_URL` to the backend URL before building the frontend. Set `FRONTEND_ORIGIN` to the frontend origin on the backend. The service starts with `npm run start:backend` and exposes `GET /healthz`.

<details>
<summary>Optional environment variables</summary>

For local overrides, copy [`.env.example`](.env.example) to `.env.local` and restart Vite. Keep server credentials out of variables prefixed with `VITE_`, which are exposed to the browser.

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Frontend | API base URL for deployments on separate origins |
| `FRONTEND_ORIGIN` | Express | Allowed frontend origin for cross-origin requests |
| `TELEGRAM_MARKET_SOURCES` | Server | Comma-separated list of public Telegram channel URLs overriding the default market sources |
| `GEMINI_API_KEY` | Server | Key for the optional chat endpoint |
| `GEMINI_CHAT_MODEL` | Server | Chat model, defaulting to `gemini-2.5-flash` |

The chat interface is disabled by default. These chat settings do not affect the rates API.

</details>

---

Built by [Aran Sirwan](https://github.com/Vikhorz) · [MIT License](LICENSE)
