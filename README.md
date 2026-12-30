# 車理數簿 | Car Your Log Book

> **Over-engineered by The Padding Bits**

A personal vehicle logbook: register your cars, then track fuel/charging,
servicing, insurance, licence (牌費), tunnels, parking and fines — with a
cost summary per vehicle.

* **Frontend:** `reactjs/` — React SPA (CRA + TypeScript).
* **Backend:** `nodejs/` — Express 5 REST API over SQLite (`node:sqlite`).
* **Docs:** `docs/` — deployment, lookup-id catalogue, powertrain service rules.

## Live demo (GitHub Pages)

🚗 **Try the static demo:** [https://kltso1212.github.io/car-your-log-book/](https://kltso1212.github.io/car-your-log-book/)

**Demo Mode** runs entirely in the browser — no backend or database is
required. It starts with three sample vehicles and sample records; any changes
you make and any receipt/avatar images you upload stay in that browser only
(`localStorage` + IndexedDB). This is for testing only — please do not enter
real personal data. Use the notice pinned at the bottom-left of the page to
reset the demo data.

Both the demo and the full (backend-connected) app expose the same
**About / Terms** dialog from the `ⓘ` button in the header and the
`關於／使用條款` link in the footer. The privacy text adapts to the mode:
Demo Mode stores data only in the browser, while the full app stores it in
the backend SQLite database and `uploads/` folder you connect to.

To run Demo Mode locally:

```bash
cd reactjs
npm install
npm run start:demo   # local demo → http://localhost:3000
npm run build:demo   # static demo bundle → reactjs/build/
```

## Quick start

### Docker Compose (recommended)

```bash
docker compose up --build
# frontend → http://localhost:3000
# backend  → http://localhost:5000 (nodejs by default; see docker-compose.yml)
```

### Local development

```bash
# Terminal 1 — backend
cd nodejs && npm install && node server.js                      # Express, port 5000

# Terminal 2 — frontend
cd reactjs && npm install && npm start                          # port 3000
```

SQLite schema self-creates on first start at the repo root (`sqlite.db`) —
no migration step needed.

## Repository layout

| Path | What it is |
|---|---|
| `reactjs/` | React + TypeScript frontend (CRA), nginx Docker image |
| `nodejs/` | Express 5 backend (`node:sqlite`, Node 22.5+) |
| `docs/` | Deployment matrix, lookup-id master map, service-item rules |
| `docker-compose.yml` | Node.js backend + frontend, shared `sqlite-data` volume |
| `.env.example` | Root-level knobs (ports, CORS, API URL) |
| `LICENSE` | MIT License |
| `screenshots/` | Screenshots used in this README |
| `sqlite.db` | Shared database (auto-created; gitignored) |

## Data model

**`vehicles`** — integer `id` PK, non-unique upper-cased `plate`,
`type` (1 petrol / 2 hybrid / 3 electric / 4 diesel), `brand`, `model`, `year`.

Record tables (all cascade on vehicle delete):

| Table | Uniqueness | Delete key |
|---|---|---|
| `fuel_records` | `(vehicle_id, odm)` | `?odm=` |
| `charge_records` | `(vehicle_id, odm)` | `?odm=` |
| `service_records` | `(vehicle_id, odm)` | `?odm=` |
| `insurance_records` | `(vehicle_id, date)` | record id |
| `licence_records` | `(vehicle_id, date)` | record id |
| `tunnel_records` | — | record id |
| `parking_records` | — | record id |
| `fine_records` | — | record id |

Free-text extras live beside the id arrays: `custom_item` (service),
`custom_offence` (fine).

## API

Base URL defaults to `http://localhost:5000`. The backend serves these
routes, status codes and (mostly Chinese) messages:

| Route group | List | Create | Update | Delete |
|---|---|---|---|---|
| `/api/vehicles` | `GET /` · `GET /{id}` | `POST /` → 200 | `PUT /{id}` | `DELETE /{id}` → 204 |
| `/api/fuelrecords/{vehicleId}` | `GET` (adds `pricePerLitre`) | `POST` → 201 | `PUT /{vehicleId}/{recordId}` | `DELETE ?odm=` → 204 |
| `/api/chargerecords/{vehicleId}` | `GET` (adds `pricePerKwh`) | `POST` → 201 | `PUT /{vehicleId}/{recordId}` | `DELETE ?odm=` → 204 |
| `/api/servicerecords/{vehicleId}` | `GET` | `POST` → 201 (409 dup) | `PUT /{vehicleId}/{recordId}` | `DELETE ?odm=` → 204 |
| `/api/insurancerecords/{vehicleId}` | `GET` | `POST` → 201 (409 dup) | `PUT /{vehicleId}/{recordId}` | `DELETE /{vehicleId}/{recordId}` → 204 |
| `/api/licencerecords/{vehicleId}` | `GET` | `POST` → 201 (409 dup) | `PUT /{vehicleId}/{recordId}` | `DELETE /{vehicleId}/{recordId}` → 204 |
| `/api/tunnelrecords/{vehicleId}` | `GET` | `POST` → 201 | `PUT /{vehicleId}/{recordId}` | `DELETE /{vehicleId}/{recordId}` → 204 |
| `/api/parkingrecords/{vehicleId}` | `GET` | `POST` → 201 | `PUT /{vehicleId}/{recordId}` | `DELETE /{vehicleId}/{recordId}` → 204 |
| `/api/finerecords/{vehicleId}` | `GET` | `POST` → 201 | `PUT /{vehicleId}/{recordId}` | `DELETE /{vehicleId}/{recordId}` → 204 |
| `/health` | `GET` → `{"status":"ok"}` | — | — | — |

Common errors: `400 車牌無效 / 車輛類別無效 / 年份無效`,
`404 找不到車輛 / 找不到…記錄`, `409 車輛已被註冊 / …記錄已存在`.

See [`nodejs/README.md`](nodejs/README.md) for backend-specific notes.

## Configuration

Copy `.env.example` to `.env` and adjust:

| Var | Default | Purpose |
|---|---|---|
| `SQLITE_PATH` | `./sqlite.db` (root) | Database file; `/data/sqlite.db` in Docker |
| `BACKEND_PORT` | `5000` | Host port for the backend |
| `CORS_ORIGIN` | `*` | Allowed origin(s); set explicitly in cloud |
| `REACT_APP_API_URL` | `http://localhost:5000` | **Baked at frontend build time**; `/api` = single-origin nginx proxy |
| `FRONTEND_PORT` | `3000` | Host port for the frontend |

The frontend reuses the page hostname at runtime, so a phone on the same
Wi-Fi can open `http://<PC-IP>:3000` with no rebuild.

## Documentation

* [`docs/deploy.md`](docs/deploy.md) — deploy matrix, env vars, health checks,
  SQLite vs Postgres, per-platform notes.
* [`docs/lookup-ids.md`](docs/lookup-ids.md) — xyz lookup-id master map
  (tunnels, service items, offences, vehicle/fuel types).
* [`docs/powertrain-service-items.md`](docs/powertrain-service-items.md) —
  which service items apply per powertrain.
* Sub-projects: [`reactjs/README.md`](reactjs/README.md) ·
  [`nodejs/README.md`](nodejs/README.md)

## Screenshots

| Demo summary | Fuel log |
| --- | --- |
| ![Demo summary](screenshots/01-demo-home.png) | ![Fuel log](screenshots/02-demo-fuel.png) |

| EV charging | Servicing |
| --- | --- |
| ![EV charging](screenshots/03-demo-charge.png) | ![Servicing](screenshots/04-demo-service.png) |

| Tunnels | Insurance |
| --- | --- |
| ![Tunnels](screenshots/05-demo-tunnel.png) | ![Insurance](screenshots/06-demo-insurance.png) |

## License & terms

This project is released under the [MIT License](LICENSE): you are free to
use, modify, share and distribute it (including commercially) as long as the
copyright and permission notice are kept.

- **Author:** [The Padding Bits](https://github.com/the-padding-bits)
- **In-app dialog:** open `關於《車理數簿》` from the header `ⓘ` button or the footer
  `關於／使用條款` link in either build. It covers:
  - author and © 2026 copyright notice, GitHub profile and source links
  - MIT summary with a link to `LICENSE`
  - terms: personal record/reference use only, not professional advice;
    provided “as is” without warranties and no liability for loss, data loss
    or calculation errors; check amounts/due dates against official sources;
    demo sample data is fictional and not for real personal data
  - privacy: **Demo Mode** keeps everything in the browser (`localStorage` +
    IndexedDB), sends nothing to a server, and uses no accounts, cookies, ads
    or analytics; **full app** stores what you enter in the backend SQLite
    database and `uploads/` folder you connect to, with no accounts, cookies,
    ads or analytics
  - IP: app code, UI design and demo sample data are original work by
    The Padding Bits; open-source dependencies and Google/Microsoft/Yahoo
    calendar marks belong to their respective owners
- Because the project is MIT-licensed, the in-app terms do **not** restrict
  copying, modification or commercial use. If the license ever changes,
  update `LICENSE`, this README and the About dialog together.
