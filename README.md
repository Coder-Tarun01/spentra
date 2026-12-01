# Spentra 💸

**Spentra** is a personal finance manager that turns a monthly salary into a
*per-day allowance* and tracks every rupee against it.

> Monthly salary ÷ days in the current month = your daily budget.
> Spentra tells you where you stand today, every day, with a cheerful nudge.

The repository contains a **FastAPI + PostgreSQL** backend and a **React Native
(Expo SDK 58)** mobile app whose four screens replicate the HTML previews in
`screens&logo/`.

---

## ✨ Features

| Screen | What it does |
| --- | --- |
| **Dashboard** | Logo greeting header, monthly salary gradient card (spent so far / remaining / progress bar), quick actions (Add Expense, View Analytics), recent transaction feed with "See All" |
| **Transactions** | Debounced search, filter chips (All / Income / Expenses / categories), day-grouped history (`Today, Oct 24` → `22 Oct 2026`), income/expense indicators with category icons, CSV export, tap for details, long-press to delete |
| **Daily Budget** | Editable salary input with automatic per-day split, "Auto-Split Active" badge, today's limit / spent / remaining tiles, progress bar, motivational status badge, today's expense log |
| **Profile** | Gradient profile card with inline editing, account stats (budget, linked accounts, savings streak), currency + dark-mode preferences, **8:00 AM Morning Motivation** and **11:00 PM Night Summary** toggles, biometric lock, CSV export, logout with a dedicated logged-out state |
| **Extras** | Animated splash screen with the Spentra wallet logo, pull-to-refresh everywhere, error banners with retry, savings streak, add-transaction modal |

---

## 🗂 Repository layout

```
spentra/
├── backend/                    FastAPI + SQLAlchemy + PostgreSQL
│   ├── app/
│   │   ├── main.py             app factory, CORS, lifespan (create tables + seed)
│   │   ├── config.py           pydantic-settings, .env driven
│   │   ├── database.py         engine / SessionLocal / Base / get_db
│   │   ├── models.py           users, transactions, user_settings
│   │   ├── schemas.py          pydantic request & response models
│   │   ├── dependencies.py     current-user resolution (X-User-Id header)
│   │   ├── seed.py             bootstrap user + demo transactions
│   │   ├── routers/            users, transactions, budget, stats
│   │   ├── services/           budget maths, analytics, reporting, CRUD
│   │   └── utils/time.py       timezone aware date helpers
│   ├── scripts/smoke_test.ps1  boots the API and hits every endpoint
│   └── tests/                  pytest suite (61 tests)
├── mobile/                     React Native (Expo SDK 58) application
│   ├── App.js                  Inter fonts + providers + navigation
│   ├── src/
│   │   ├── api/                axios client, endpoint helpers, session storage
│   │   ├── components/         header, gradient card, rows, chips, toggles…
│   │   ├── context/            SpentraContext (global application state)
│   │   ├── navigation/         root stack, bottom tabs, custom tab bar
│   │   ├── screens/            Splash, Dashboard, Transactions, DailyBudget,
│   │   │                       Profile, AddTransaction
│   │   ├── theme/              colours, typography, layout tokens
│   │   └── utils/              budget maths, formatting, dates, categories, CSV
│   ├── __tests__/              jest suite (54 tests)
│   └── assets/spentra-logo.png
├── screens&logo/               original HTML previews + logo (design source of truth)
├── docker-compose.yml          API + PostgreSQL container stack (test/mobile profiles)
├── docker-compose.dev.yml      hot-reload override for local development
├── .env.docker.example         copy to `.env` before `docker compose up`
└── README.md
```


---

## 🚀 Quick start

### 1. Database (PostgreSQL)

```bash
net start postgresql-x64-17   # local PostgreSQL on localhost:5432
```

Any PostgreSQL 13+ server works; otherwise create the database manually:

```sql
CREATE DATABASE spentra;
```

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate                  # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt

copy .env.example .env                  # then adjust DATABASE_URL if needed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

On first start Spentra creates the tables, the bootstrap user
(`Inti Tarun Sai Kumar`) and demo transactions that mirror the UI previews.
Interactive docs: <http://localhost:8000/docs>.

### 3. Mobile app

```bash
cd mobile
npm install

copy .env.example .env                  # optional - defaults to localhost:8000
npx expo start
```

Press `a` (Android emulator), `i` (iOS simulator) or scan the QR code with Expo
Go. The splash screen reports clearly when the API is unreachable and offers a
retry.

> **Physical device over USB (recommended):** the app talks to the API through
> an `adb` tunnel, so no Wi-Fi or firewall changes are needed.
>
> ```powershell
> # one-time: point the app at the tunnel
> #   mobile/.env  ->  EXPO_PUBLIC_API_URL=http://localhost:8000
> powershell -NoProfile -ExecutionPolicy Bypass -File run_on_phone.ps1
> ```
>
> The helper script waits for the phone to be authorised, starts the API and
> Metro, runs `adb reverse tcp:8081` + `adb reverse tcp:8000`, then opens the
> app in Expo Go. It uses `adb` from `PATH` or
> `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`.
>
> **Physical device over Wi-Fi:** set
> `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8000` in `mobile/.env`, run uvicorn
> with `--host 0.0.0.0`, install Expo Go on the phone and scan the QR code.
>
> **Native dev build (no Expo Go):**
>
> ```powershell
> cd mobile
> $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
> $env:JAVA_HOME    = 'C:\Program Files\Java\jdk-17'
> npx expo prebuild --platform android --no-install
> cd android; .\gradlew.bat assembleDebug      # first run downloads Gradle (~10-20 min)
> adb install -r app\build\outputs\apk\debug\app-debug.apk
> adb reverse tcp:8081 tcp:8081; adb reverse tcp:8000 tcp:8000
> adb shell am start -n com.spentra.app/.MainActivity
> ```
>
> ⚠️ **Windows MAX_PATH limitation (measured on this machine).**
> React Native's new-architecture codegen compiles each library's generated
> source through the app's CMake build, and CMake mirrors the full source path
> into the object file names:
>
> ```
> <app>\.cxx\Debug\<hash>\arm64-v8a\safeareacontext_autolinked_build\
>   CMakeFiles\react_codegen_safeareacontext.dir\
>   <sanitised absolute source path>\ComponentDescriptors.cpp.o
> ```
>
> The **absolute** object path is what matters (ninja's `mkdir`/clang's file
> creation hit Windows' 260 character limit). Measured values:
>
> | Project root | object path length | result |
> | --- | --- | --- |
> | `W:\projects\all in one payment history\spentra\mobile` | 400 | ✗ `Filename longer than 260 characters` |
> | `W:\spb` (short copy) | 288 | ✗ `mkdir ... No such file or directory` |
> | theoretical floor (2 char root) | ~281 | ✗ still over 260 |
>
> So a **short path alone cannot fix it** here — the fixed parts
> (`CMakeFiles/react_codegen_safeareacontext.dir/` + `node_modules/<lib>/android/
> build/generated/source/codegen/jni/react/renderer/components/<name>/` +
> `ComponentDescriptors.cpp.o`) already exceed the limit.
> Things that do **not** help: `subst` (Gradle canonicalises the drive back to
> the real path) and relocating `buildDir` (breaks `expo-modules-autolinking` and
> the RN codegen tasks, which require the build directory to live inside the
> module project directory).
>
> **Options for a native APK:**
> 1. Build on a machine with Windows long paths enabled (`LongPathsEnabled=1`)
>    **and** a short project root, or on macOS/Linux CI.
> 2. Use Expo's cloud build: `npx eas-cli build -p android --profile preview`.
> 3. Just use **Expo Go** (`npx expo start` + `run_on_phone.ps1`) — no native
>    build required, which is the recommended path for development.

---

## 🐳 Docker

The backend stack (FastAPI + PostgreSQL 16) runs in two containers, and the
pytest suite plus the Expo bundler are available as optional compose profiles.
Nothing needs Python, Node or PostgreSQL installed on the host.

```bash
copy .env.docker.example .env      # macOS/Linux: cp .env.docker.example .env
docker compose up --build -d
```

| URL | What |
| --- | --- |
| <http://localhost:8000/api/health> | liveness probe (service, version, timezone, DB dialect) |
| <http://localhost:8000/docs> | Swagger UI |
| <http://localhost:8000/api/budget/daily> | first real payload |

The database is **not** published on the host (a local PostgreSQL on `5432`
would clash, and this repo's README already runs one). Use
`docker compose exec db psql -U postgres -d spentra`, or add
`ports: ["5433:5432"]` to the `db` service if you need a desktop client.

`SEED_DEMO_DATA=true` (the default in `.env.docker.example`) seeds the demo
transactions on first start; seeding only happens while the account has no
transactions, so restarts never duplicate data. Set it to `false` for an empty
account.

### Container layout

| File | Purpose |
| --- | --- |
| `backend/Dockerfile` | multi-stage build: `base` → `runtime` (production) and `test` (+ pytest) |
| `backend/docker-entrypoint.sh` | waits for PostgreSQL (retries for `DB_WAIT_TIMEOUT`, default 60s), then `exec`s uvicorn |
| `mobile/Dockerfile` | Expo/Metro dev server, plus a `bundle` stage that compiles the JS module graph |
| `docker-compose.yml` | `db` + `api` (default), `api-test` (`--profile test`), `mobile` (`--profile mobile`) |
| `docker-compose.dev.yml` | bind-mounts `backend/app` and runs uvicorn with `--reload` |

The API image runs as an unprivileged user (`appuser`, uid 10001), has a
`HEALTHCHECK` against `<API_PREFIX>/health`, and needs **no** compiler or system
packages because every dependency ships manylinux wheels — which is why the
image is based on `python:3.12-slim` (the same interpreter the venv used).

### Common commands

```bash
# start / follow logs / stop
docker compose up --build -d
docker compose logs -f api
docker compose down            # keep the database volume
docker compose down -v         # stop and wipe PostgreSQL data

# backend test suite inside the image (SQLite - no database needed)
docker compose --profile test run --rm api-test          # 61 tests

# hot-reload development (uvicorn --reload + bind-mounted source)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

# inspect the database
docker compose exec db psql -U postgres -d spentra -c '\dt'

# rebuild just the API / build everything from scratch
docker compose build api
docker compose build --no-cache
```

### Mobile app in a container (optional)

```bash
docker compose --profile mobile up mobile
```

Metro listens on `:8081`; open Expo Go on a phone on the same network and load
`exp://<LAN_HOST_IP>:8081`. Set `LAN_HOST_IP` to your machine's LAN IP and
`EXPO_PUBLIC_API_URL=http://<LAN_HOST_IP>:8000` in `.env` so the phone can reach
both Metro and the API.

> ⚠️ A container only ever runs the **JavaScript** side. The SMS reader, alarm
> scheduler, FCM service and biometric prompt are native Kotlin modules in
> `mobile/android`, so they stay inactive in Expo Go — use
> `spentra-release.apk`, `run_on_phone.ps1` or `expo run:android` when you need
> those features.

To check that the whole module graph still compiles (the same thing
`npm run bundle:android` does, without a local Node install):

```bash
docker build --target bundle -t spentra-mobile:bundle ./mobile
```

### Troubleshooting

* **Port already in use** — override `API_PORT` in `.env`. `5432` is not
  published by compose on purpose, so a local PostgreSQL service does not clash.
* **Stale schema after a model change** — Spentra calls `create_all()` on
  startup, which creates missing tables but never alters existing ones; run
  `docker compose down -v` (or add Alembic) when a column changes.
* **API restarts in a loop** — `docker compose logs api`; the usual cause is a
  wrong `DATABASE_URL` password or the database volume still initialising.
* **The broken `backend/.venv` is irrelevant** — it is excluded from the build
  context via `backend/.dockerignore`, so Docker never sees the stale `W:\`
  paths.

---

## 🔌 API reference

All routes live under `/api` (configurable via `API_PREFIX`).

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness probe (service, version, timezone, DB dialect) |
| `POST` | `/api/users` | Create an account |
| `GET` | `/api/users/me` | Acting user profile |
| `PUT` | `/api/users/me` | Update name / email |
| `POST` | **`/api/users/salary`** | **Update the monthly salary and recalculate the per-day budget** |
| `GET` | `/api/users/me/settings` | Notification / appearance preferences |
| `PUT` | `/api/users/me/settings` | Toggle the 8:00 AM alert, 11:00 PM summary, dark mode, biometric lock |
| `GET` | **`/api/budget/daily`** | **Days in the month, per-day limit, today's spend, remaining, message** |
| `GET` | **`/api/transactions`** | **Filtered list (`q`, `category`, `type`, `start_date`, `end_date`, `limit`, `offset`)** |
| `POST` | **`/api/transactions`** | **Add an income/expense entry** |
| `GET` | `/api/transactions/categories` | Category catalogue for the pickers |
| `GET` | `/api/transactions/{id}` | Single transaction |
| `PATCH` | `/api/transactions/{id}` | Partial update |
| `DELETE` | `/api/transactions/{id}` | Delete |
| `GET` | **`/api/stats/dashboard`** | **Total balance, monthly spend, today's budget status, recent activity** |

The acting user is resolved from the optional `X-User-Id` header; without it the
bootstrap account is used (the demo ships without authentication).

### `GET /api/budget/daily` — real response

```json
{
  "month": 10, "year": 2026, "month_name": "October",
  "total_days": 31, "day_index": 24, "days_remaining": 8,
  "monthly_salary": 30000.0,
  "per_day_budget": 967.74,
  "monthly_spent": 7649.0,
  "monthly_remaining": 22351.0,
  "currency": "INR",
  "today": {
    "date": "2026-10-24", "weekday": "Saturday",
    "daily_limit": 967.74, "spent": 900.0, "remaining": 67.74,
    "percent_used": 93.0, "status": "caution",
    "message": "Careful! Only ₹68 left for today ⚠️",
    "expense_count": 3
  },
  "today_transactions": [
    { "id": 2, "title": "Swiggy Food Delivery", "amount": 450.0, "category": "Food",
      "type": "expense", "date": "2026-10-24T20:30:00" }
  ]
}
```

### `POST /api/users/salary`

```json
{ "monthly_salary": 32000 }
```

returns the updated `user`, their `settings` and the freshly computed `budget`
plus a human readable `message`:
`"Monthly salary updated to 32,000.00. Daily allowance is now 1,032.26 across 31 days."`

---

## 🧮 Daily budget logic

```
per_day_budget = monthly_salary / days_in_current_month     # 30000 / 31 = 967.74
percent_used   = spent_today / per_day_budget * 100         #   900 / 967.74 = 93%
remaining      = per_day_budget - spent_today               # 967.74 - 900 = 67.74
```

Status thresholds are shared by the backend (`app/services/budget.py`) and the
client (`src/utils/budget.js`), configurable through `CAUTION_THRESHOLD` /
`EXCEEDED_THRESHOLD`:

| Percent used | Status | Badge |
| --- | --- | --- |
| ≤ 60% | `on_track` | emerald — "You're on track! Save ₹518 more today 🎉" |
| 60–100% | `caution` | amber — "Careful! Only ₹68 left for today ⚠️" |
| > 100% | `exceeded` | rose — "You're ₹232 over today's limit. Tomorrow is a fresh start 🌱" |

The per-day allowance is **derived on every request** (never stored), so editing
the salary instantly updates the dashboard, budget card and every tile. The
motivational message rotates with the day of the month and is identical on both
sides of the API.

---

## ✅ Tests & validation

```bash
# backend - 61 tests (SQLite test database, no PostgreSQL required)
cd backend && .venv\Scripts\python.exe -m pytest

# backend - boots uvicorn and exercises every endpoint (writes JSON output)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\smoke_test.ps1

# mobile - 197 unit tests / 9 suites (jest + jest-expo)
cd mobile && npm test

# mobile - validates the whole module graph compiles (Metro/Hermes bundle)
npm run bundle:android
```

Covered by the suites:

* **Backend** — salary splitting (incl. leap years), status thresholds, message
  selection, filters/search/pagination, per-user data isolation, salary update
  recalculation, settings toggles, savings streak, seeder idempotency.
* **Mobile** — Indian digit grouping & currency formatting, amount parsing,
  budget maths parity with the backend, status themes, date/group labels,
  `SectionList` grouping, CSV escaping, and the light/dark theme (palette
  parity, WCAG contrast, palette switching through `useTheme`/`useStyles`, plus
  a render smoke test of every themed component in both modes and an AST check
  that no component reads a token it never bound).

---

## 🎨 Design system (HTML preview → React Native)

| Tailwind (preview) | Spentra token |
| --- | --- |
| `bg-white` canvas, `bg-slate-50` cards, `border-slate-100` | `colors.white`, `colors.slate50`, `colors.slate100` |
| `from-blue-600 to-indigo-700` | `gradients.primary` (`#2563EB → #4338CA`) |
| `from-slate-900 to-slate-800` | `gradients.dark` (`#0F172A → #1E293B`) |
| `text-[10px]` / `text-xs` / `text-sm` / `text-2xl` | `fontSize.micro/xs/sm/xxl` (10/12/14/24) |
| `rounded-xl` / `rounded-2xl` / `rounded-full` | `radius.md/lg/pill` (12/16/999) |
| `px-6`, `space-y-5`, `p-5` | `SCREEN_PADDING` (24), `spacing.xl` (20), `spacing.xl` |
| `Inter 400/500/600/700` | `@expo-google-fonts/inter` (4 weights bundled) |
| Phosphor icons (`ph-*`, `ph-fill-*`) | `phosphor-react-native` with `weight="fill"` when active |
| `w-9 h-5 bg-blue-600` switch | `components/ToggleSwitch.js` (animated) |

Screen shells, the custom tab bar (filled icon + bold blue label when active,
`border-t border-slate-200`), gradient hero cards with the translucent corner
glow, and the grouped settings rows all follow the previews.

### 🌗 Light & dark theming

Colours are **dynamic**: `ThemeProvider` (`src/theme/ThemeContext.js`) swaps the
palette and every component rebuilds its StyleSheet from the active theme.

```jsx
import { useStyles, useTheme } from '../theme';

export default function Card() {
  const { colors, text } = useTheme(); // tokens for JSX
  const styles = useStyles(createStyles); // memoised StyleSheet
  return (
    <View style={styles.card}>
      <Text style={text.body}>…</Text>
    </View>
  );
}

// module scope, so the memo key stays stable
const createStyles = ({ colors, radius, spacing }) => StyleSheet.create({ ... });
```

* `theme/palettes.js` — `lightColors` / `darkColors` (+ matching gradients).
  Both palettes expose the **same token names**, so components never branch on
  the mode; `__tests__/theme.test.js` asserts the key sets stay identical.
* Semantic tokens resolve the ambiguous raw names: `background`, `card`,
  `surface`, `surfaceMuted`, `border`, `borderSubtle`, `textPrimary`,
  `textSecondary`, `textMuted`, `textSubtle`, and `onAccent` (always white —
  text/icons on gradients and filled buttons).
* `theme/index.js` still exports the **light** palette as the default
  (`import colors from '../theme'`) for tests and tools that run outside React.
* `useTheme()` falls back to the light theme outside a provider, so the font
  loading screen (and any future native preview) never crashes.
* `useStyles(createStyles)` memoises per theme, so toggling dark mode rebuilds
  each StyleSheet exactly once.
* Adding a component? Use `useStyles(createStyles)` + `useTheme()` and never
  import `colors` directly — `__tests__/themeScope.test.js` parses every source
  file and fails if a token (or `useTheme`/`useStyles`) is used without being
  bound.

---

## 📝 Notes & assumptions

* **No authentication.** The demo resolves the acting user from `X-User-Id`
  (stored on device) and falls back to the seeded account. Add JWT/OAuth in
  `app/dependencies.py` for production.
* **Single timezone.** Transactions are stored as naive datetimes in
  `APP_TIMEZONE` (`Asia/Kolkata`), which keeps "today" and month boundaries
  exact and behaves identically on PostgreSQL and SQLite.
* **Extra `user_settings` table.** The `users` table matches the specification
  exactly (`id`, `name`, `email`, `monthly_salary`, `created_at`); the
  notification toggles live in `user_settings` so the profile screen state is
  persisted server-side.
* **Linked accounts (3 Banks)** is presentational, as in the preview.
* **Dark mode** is fully themed: every screen, card, badge and icon reads the
  active palette, and the **Profile → Dark Mode Theme** toggle (persisted to
  `user_settings.dark_mode_enabled`) switches the whole app instantly. The
  palette follows the app preference only — it does not auto-follow the OS
  appearance, and the native splash/root background stays light (it is baked
  into `app.json`, so a dark variant needs a rebuild).
* **Savings streak** counts consecutive days (ending yesterday) whose expenses
  stayed within that day's allowance, up to a 180-day lookback.
* **Money** is stored as `NUMERIC(12,2)` and formatted with Indian digit
  grouping (`₹12,34,567`) implemented without `Intl` for Hermes parity.

