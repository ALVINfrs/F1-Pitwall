# PRD — F1 Pit Wall: AI Race Engineer & Race Simulation Platform

**Version:** 1.0
**Type:** Full-stack Web Application (University Project — Expert System + AI)
**Status:** Draft for Agentic AI Implementation
**Last Updated:** July 2026

---

## 0. How to Use This Document (Instructions for the Coding Agent)

You are an autonomous/semi-autonomous coding agent implementing this project. Rules:

1. **Do not deviate from the architecture defined in Section 4-6** unless a technical blocker makes it impossible — in that case, stop and flag the blocker instead of silently substituting a different approach.
2. **Follow the phased roadmap in Section 18** in order. Do not build "cool" features (circuit map animation, TTS, live mode) before the MVP layer (auth, DB, core API, Expert System engine, basic dashboard) is working end-to-end.
3. **This is NOT a machine-learning project.** The core "intelligence" layer is a **rule-based Expert System with Certainty Factors (CF)**, not a trained ML model. Do not introduce scikit-learn/PyTorch/TensorFlow model training anywhere in this codebase.
4. Every external data source call (Open Pit Wall, FastF1, OpenF1, Gemini, Piper) must have **error handling + fallback behavior** defined in this doc. Never let one failing external call crash the whole app.
5. Keep the three services (`backend`, `data-service`, `frontend`) **loosely coupled** via well-defined REST/WebSocket contracts specified in Section 10-11. Do not hardcode cross-service assumptions.
6. All monetary cost must be **$0**. Only use free-tier services (Gemini free tier, OpenF1 free tier, self-hosted Piper TTS, self-hosted MySQL/Laravel/React). Do not introduce paid APIs or SaaS.

---

## 1. Executive Summary

**F1 Pit Wall** is a web platform that simulates a Formula 1 team's pit wall / race engineering operations. It replays historical F1 races (or connects to live/upcoming sessions) and layers an **AI Race Engineer** on top: a rule-based Expert System evaluates race telemetry in real time and produces pit-stop/strategy recommendations with a Certainty Factor, which are then turned into natural-language radio calls and race commentary by an LLM, and finally spoken aloud through a synthesized "team radio" voice effect.

The platform also displays live circuit position maps, leaderboards, telemetry graphs, weather, race control flags, and — when available — **real archived team radio audio** pulled from public F1 data, clearly separated from the AI-generated radio.

## 2. Problem Statement & Goals

F1 fans and motorsport engineering students have no accessible tool that combines:
- Real historical/live F1 telemetry visualization
- An explainable, rule-based "engineer brain" reasoning about strategy in real time
- AI-narrated race engineering commentary and team-radio-style audio

**Goals:**
- G1: Visualize any past F1 race (2023–present) as an interactive replay with full pit-wall style dashboard.
- G2: Provide a transparent, explainable Expert System that estimates pit-stop probability/strategy recommendation per driver per lap, with visible reasoning (which rules fired, and why).
- G3: Generate natural-language "team radio" and "race analysis commentary" via LLM, grounded in the Expert System's output — including synthesized speech with a radio-effect filter.
- G4: Support live/upcoming race sessions using the same UI and same backend pipeline as replay (no separate codepath).
- G5: Full user authentication system with role-based access (`viewer` vs `engineer`).

**Non-Goals (out of scope for v1):**
- No machine-learning model training/inference (explicitly rule-based, see Section 0.3).
- No mobile native app — responsive web only, desktop-first.
- No payment/commercial features.
- No redistribution or resale of F1 data — this is a personal/educational fan project (see Section 15.8 Legal/Ethical Note).

## 3. References & Inspiration

| Resource | Link | Role in this project |
|---|---|---|
| **Open Pit Wall** | https://github.com/IAmTomShaw/open-pit-wall | Base project: replays cached FastF1 session data over WebSocket channels (telemetry, leaderboard, lap, weather, race_control). Used as the historical replay engine inside `data-service`. |
| **FastF1** | https://github.com/theOehrly/Fast-F1 (docs: https://docs.fastf1.dev) | Python library for session schedules, historical telemetry download/caching, and `fastf1.livetiming` for live/upcoming session data. |
| **OpenF1 API** | https://github.com/br-g/openf1 (docs: https://openf1.org) | Free REST API for supplementary data: gaps/intervals, pit stop records, stints/compounds, race control messages, weather, and **real archived team radio audio** (`/team_radio` endpoint). |
| **Google Gemini API** | https://ai.google.dev | Free-tier LLM used to turn Expert System output into natural-language radio calls, commentary, and final race reports. |
| **Piper TTS** | https://github.com/rhasspy/piper | Free, self-hosted, offline text-to-speech engine used to synthesize the AI radio voice. |

## 4. System Architecture (High Level)

Three independent services, communicating over REST + WebSocket:

```
                       ┌─────────────────────────────┐
                       │        FRONTEND (SPA)        │
                       │   React + TypeScript + Vite   │
                       └───────┬───────────┬──────────┘
                               │           │
              WebSocket (raw)  │           │  REST + WebSocket (Echo/Reverb)
              telemetry/pos    │           │  auth, expert system results,
              /leaderboard     │           │  radio ready events, CRUD
                               ▼           ▼
      ┌────────────────────────────┐   ┌────────────────────────────┐
      │       DATA SERVICE          │   │          BACKEND            │
      │   Python (FastAPI)          │──▶│   Laravel 12 (PHP)          │
      │                              │   │                              │
      │ - Open Pit Wall (replay)     │   │ - Sanctum Auth               │
      │ - fastf1.livetiming (live)   │   │ - Reverb (app-level WS)      │
      │ - FastF1 schedule/cache      │   │ - Expert System Engine       │
      │ - OpenF1 client (gaps, pit,  │   │   (PitStopExpertSystem)      │
      │   stints, radio, weather,    │   │ - Gemini LLM integration     │
      │   race control)              │   │ - MySQL (Eloquent ORM)       │
      │ - Piper TTS + FFmpeg radio   │   │ - Business logic, REST API   │
      │   effect pipeline            │   │                              │
      └──────────────┬───────────────┘   └───────────────┬──────────────┘
                      │                                   │
                      │        POST lap snapshot          │
                      └──────────────────────────────────▶│
                                                            ▼
                                                    ┌───────────────┐
                                                    │     MySQL      │
                                                    └───────────────┘
```

**Why this split:**
- High-frequency data (car positions, telemetry ~every 200ms for 20 cars) goes **directly** from `data-service` to the frontend over a raw WebSocket. Routing this through Laravel would create unnecessary load and latency.
- Lower-frequency, stateful "application" events (a new Expert System evaluation, a radio message becoming ready, auth state) go through **Laravel Reverb**, since they need to touch the database, respect auth/permissions, and integrate with Eloquent models/events.
- `data-service` is intentionally "dumb" — it fetches/relays external data and does audio synthesis. All reasoning (Expert System) and business logic lives in Laravel.

## 5. Tech Stack

### 5.1 Backend — Laravel 12
- **Framework:** Laravel 12 (PHP 8.3+)
- **Auth:** Laravel Sanctum (SPA cookie-based authentication)
- **Realtime:** Laravel Reverb (first-party WebSocket server) + Laravel Echo (frontend client)
- **ORM/DB:** Eloquent + MySQL 8
- **Queue:** Laravel Queue (database or Redis driver) — used for async LLM/TTS generation jobs so requests don't block
- **HTTP Client:** Laravel's built-in `Http` facade for calling `data-service` and Gemini API
- **Validation:** Laravel Form Requests
- **Testing:** Pest PHP (recommended, not blocking for MVP)
- **API format:** JSON REST, versioned under `/api/v1/`

### 5.2 Data Service — Python
- **Framework:** FastAPI + Uvicorn
- **Libraries:** `fastf1`, `requests`, `websockets`, `python-dotenv`, `piper-tts` (or Piper binary via subprocess), `ffmpeg-python` (or subprocess call to system `ffmpeg`)
- **Open Pit Wall:** included as a git submodule or vendored package; used for replay session broadcasting logic (adapt its channel format as the canonical WS schema — see Section 11)

### 5.3 Frontend — React SPA
- **Build tool:** Vite
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Component library:** shadcn/ui (Radix primitives + Tailwind) for all forms, dialogs, dropdowns, tabs, cards, tooltips
- **Icons:** lucide-react
- **Animation — two libraries, each for a specific job (do not mix responsibilities):**
  - **Framer Motion** → all React component-level UI transitions: page transitions, modal/dialog enter-exit, card hover states, list item stagger animations, tab switching. Chosen because it is declarative and idiomatic inside React component trees.
  - **GSAP** → the circuit map canvas animation and the replay timeline scrubber. Chosen because GSAP's timeline control (`gsap.timeline()`, `.seek()`, `.timeScale()`) is purpose-built for scrubbing/rewinding/speeding-up animations frame-by-frame, which React-native animation libraries handle poorly. This directly serves the "1x/2x/skip" replay control requirement (Section 15.3).
- **Data fetching/caching:** TanStack Query (React Query) for all REST calls to Laravel
- **Client-side state:** Zustand for realtime WebSocket state (live positions, telemetry buffer, current Expert System output) — kept separate from React Query's server-cache state
- **Realtime clients:**
  - Native `WebSocket` API (or a small custom hook) for the raw `data-service` telemetry socket
  - `laravel-echo` + `pusher-js` (Reverb-compatible) for Laravel-side events
- **Forms:** React Hook Form + Zod schema validation
- **Charts:** Recharts (telemetry line charts, tyre degradation curves)
- **Canvas/track rendering:** native HTML5 Canvas API via a custom `useCircuitCanvas` hook (lighter weight and more controllable than a canvas abstraction library for this use case)
- **Routing:** React Router v6
- **HTTP client:** Axios (configured with `withCredentials: true` for Sanctum cookie auth)
- **Theming (Light/Dark mode):** Tailwind's `class`-based dark mode strategy (`darkMode: 'class'` in `tailwind.config`) + a custom `ThemeProvider` React context (or the shadcn/ui-recommended pattern, equivalent to `next-themes` but framework-agnostic since this is a Vite SPA, not Next.js). Preference persisted in `localStorage` (standard browser storage — this is a real deployed web app, not a sandboxed artifact, so `localStorage` is appropriate here) and defaults to the user's OS preference via `window.matchMedia('(prefers-color-scheme: dark)')` on first visit. A toggle switch (shadcn/ui `Switch` or `DropdownMenu` with Sun/Moon `lucide-react` icons) lives in the top navbar, accessible from every page including auth pages.

### 5.4 Database
- MySQL 8

### 5.5 Infra / Dev Tooling
- `.env` files per service (never commit secrets)
- Optional: `docker-compose.yml` for local orchestration of MySQL + Reverb + backend + data-service (recommended but not blocking — local native setup is acceptable if Docker is unavailable)

## 6. Data Sources & Integration Strategy

All F1 data is public, non-commercial, hobbyist/fan-project use (see Section 15.8 for the legal note that must be included in the app footer).

| Source | Used for | Notes |
|---|---|---|
| **Open Pit Wall** | Historical replay broadcast (positions, telemetry, leaderboard, lap events, weather) via WebSocket channels | Adapt its channel schema — do not invent a new one, so live and replay data share the same shape (see 11.1) |
| **FastF1 (direct)** | `get_event_schedule()` for the race calendar; `fastf1.livetiming.client.SignalRClient` for live/upcoming sessions | ⚠️ Known issue: FastF1's underlying data source can reject requests from cloud/datacenter IPs (e.g., some university/cloud lab environments). If deploying `data-service` on a cloud VM and FastF1 calls fail consistently across all endpoints, fall back to OpenF1 for the affected data category. |
| **OpenF1** | `/intervals` (gap ahead/behind), `/pit` (real pit stop records — used to validate Expert System rule thresholds), `/stints` (compound + tyre age), `/team_radio` (**real archived radio audio**, replay mode only), `/race_control` (flags/safety car), `/weather` | Free tier rate limit: ~3 req/s, 30 req/min — always throttle with `sleep()` between calls and implement retry-with-backoff on HTTP 429 |
| **Gemini API** | LLM text generation for AI radio calls, commentary, pre-race briefings, final race reports | Free tier — must implement request throttling (only call on discrete trigger events, never per-telemetry-frame) and a template-based fallback if the API is unavailable or rate-limited (see Section 12 Guardrails) |
| **Piper TTS** | Speech synthesis for AI-generated radio calls | Self-hosted, no rate limit, no cost |

### 6.1 Driver, Team Data & Brand Assets

Accurate driver-number-to-identity mapping is a functional requirement, not cosmetic — every panel in the app displays `driver_number` as the raw key, so this mapping must be resolved consistently everywhere.

**Data source:** OpenF1 `/drivers?session_key={session_key}` returns, per driver for that specific session: `driver_number`, `full_name`, `name_acronym` (3-letter code, e.g. "VER"), `team_name`, `team_colour` (hex, no `#` prefix), `headshot_url`, `country_code`. Fetch this **once per session** (not per lap — this data is static for the duration of a session) and cache it (see 6.2).

**Implementation rules for the agent:**
- Build a small resolver service/hook — backend: `DriverDirectoryService`, frontend: a `useDriverInfo(driverNumber)` hook backed by a Zustand/React Query cache — so every component (leaderboard, circuit map, radio panel, analysis panel) resolves the same driver the same way. Never hardcode a driver-number-to-name map in multiple places.
- **Team colors:** always read `team_colour` live from OpenF1 for the given session/year and apply it as a CSS custom property (e.g. `--driver-color: #3671C6`) per driver row/dot. Do **not** hardcode a static team-color map in the codebase — liveries, title sponsors, and even team names can change between seasons, and hardcoding will silently go stale.
- **Driver photos:** hotlink `headshot_url` directly in an `<img>` tag. Do not download and re-host these images as local static assets — hotlinking is standard practice for this kind of public API field and avoids any redistribution concern.
- **Official team/F1 logos (important — read before implementing):** do **not** download, bundle, or hardcode official trademarked team logos (e.g. the Ferrari shield, Red Bull logo, the official F1 wordmark) as static image assets in this repository. These are trademarked marks, and bundling them into a git repo/public deployment carries real trademark risk independent of the "non-commercial fan project" framing used for the *data* (Section 15.8 covers data usage, not trademarked logo artwork, which is a separate legal category). Instead, build **team badges purely from typography + `team_colour`**: a rounded pill/rectangle showing the constructor's name in bold uppercase, background = `team_colour`, text color (white or near-black) chosen automatically based on contrast against that background. This reproduces the visual language of F1 broadcast graphics (colored team tags) without using any trademarked logo art. If the student wants to add official logos purely for a private, non-public academic submission, that is a separate judgment call outside this PRD's default implementation — the default build must not include them.
- Driver number badges: colored background per team (`team_colour`), bold white/black number — same contrast-aware logic as team badges.

### 6.2 Caching Strategy for External Data

Without caching, reopening a completed race's dashboard repeatedly (very likely during development and demo) will re-hit OpenF1 every time and risk the 30 req/min free-tier limit.

- New table `race_data_cache`: `race_id` (FK), `data_type` (ENUM: `drivers`, `intervals`, `pit`, `stints`, `team_radio`, `race_control`, `weather`), `payload_json`, `fetched_at`.
- **Laravel owns this cache** (not `data-service`) since it already owns the database — `data-service`'s OpenF1 proxy endpoints (Section 9.2) stay stateless; Laravel decides whether to call them based on cache state.
- **Completed races:** cache **indefinitely** (no TTL) — historical data from OpenF1 never changes once a race is over. Once fetched successfully the first time, never re-fetch for that `race_id` + `data_type` combination again.
- **Live races:** short TTL (5-10s) for genuinely time-sensitive data (`intervals`), or bypass cache entirely for that data type; but still cache session-static data (`drivers`, `stints` structure) normally even during a live race.
- Alternative for simpler MVP implementation: Laravel's built-in `Cache` facade (`file` or `database` driver) keyed as `race:{id}:openf1:{data_type}` with `Cache::rememberForever()` for completed races — acceptable in place of a dedicated table if the agent prefers less schema overhead, as long as the "cache forever for completed races" rule is respected.

## 7. Domain Model: The Expert System

This is the intellectual core of the project and must be implemented carefully and documented for academic review.

### 7.1 Why Expert System, not Machine Learning
This project deliberately uses a **rule-based Expert System with Certainty Factor (CF) combination** (classic MYCIN-style CF, not a trained statistical model). Reasoning is explainable: every recommendation can be traced to the specific rules that fired.

### 7.2 Certainty Factor combination formula
When multiple rules fire simultaneously for the same driver/lap, combine their individual CFs pairwise:

```
CF_combined = CF1 + CF2 * (1 - CF1)
```

Apply this iteratively across all fired rules to get a single final CF between 0 and 1.

### 7.3 Rule categories & initial rule base

Document the source of each rule explicitly in the codebase (as a `source` field on the rule) — either from public F1 strategy literature/analysis articles (e.g. Motorsport.com, The Race technical analysis) or from patterns validated against the historical OpenF1 dataset gathered during development. This is the "knowledge acquisition" step required for Expert System methodology and must be written up for the report/defense even though no formal report is being produced for this PRD.

| Rule ID | Condition | CF | Category | Suggested source |
|---|---|---|---|---|
| R1 | `tyre_age > 20` AND `compound IN (Medium, Hard)` | 0.6 | Tyre degradation | Validate threshold against historical median pit-tyre-age from OpenF1 dataset |
| R2 | `tyre_age > 15` AND `compound = Soft` | 0.7 | Tyre degradation | Soft compounds degrade faster — validate against dataset |
| R3 | `gap_behind < 1.5s` | 0.5 | Undercut threat | Strategy literature: cars under undercut threat pit earlier |
| R4 | `gap_ahead > 3.0s` (no overcut risk) | 0.3 | Overcut opportunity | Strategy literature |
| R5 | `track_status == "Safety Car"` or `"VSC"` | 0.8 | Track status opportunity | Well-documented F1 strategy pattern (cheap pit window) |
| R6 | `lap_number` within 60%-75% of total race laps | 0.4 | Historical pit window | Validate against dataset: most common pit-stop lap range |
| R7 | `lap_time_delta > +1.0s` vs previous lap (sudden pace drop) | 0.5 | Tyre cliff detection | Strategy literature |

**Output bands (for UI display):**
- CF ≥ 0.7 → "High probability pit window" (red/urgent styling)
- 0.4 ≤ CF < 0.7 → "Moderate probability" (amber styling)
- CF < 0.4 → "Low probability" (green/neutral styling)

### 7.4 Implementation location
`app/Services/ExpertSystem/PitStopExpertSystem.php` in the Laravel backend. Structure:

```php
namespace App\Services\ExpertSystem;

class PitStopExpertSystem
{
    public function evaluate(array $context): ExpertSystemResult
    {
        // $context = ['tyre_age' => int, 'compound' => string,
        //             'gap_ahead' => float, 'gap_behind' => float,
        //             'track_status' => string, 'lap_number' => int,
        //             'total_laps' => int, 'lap_time_delta' => float]

        $firedRules = [];
        // evaluate each rule from config/expert_rules.php or the `expert_rules` table
        // combine CFs using the formula in 7.2
        // return ExpertSystemResult (certainty, band, firedRules[])
    }
}
```

Rules should be **data-driven** (stored in the `expert_rules` table, Section 8), not hardcoded, so they can be tuned without redeploying code and so the "rule base" can be inspected/exported for the methodology write-up.

### 7.5 Accessibility for Certainty Factor Bands

The three output bands (Section 7.3) must **never rely on color alone** to communicate meaning (this fails WCAG 2.1 SC 1.4.1 and is unreadable for red-green color-blind users, a non-trivial share of any audience including examiners). Every certainty display (gauge, badge, table cell) must pair color with:
- An icon (`lucide-react`): `TriangleAlert` for High, `CircleDot` or `Minus` for Moderate, `CircleCheck` for Low
- An explicit text label rendered next to it: "HIGH", "MODERATE", "LOW" — never a bare colored dot/bar with no label

Verify text/icon contrast ratio is ≥ 4.5:1 against the badge background in **both** light and dark themes (Section 15.7) — if shadcn/ui's default red/amber/green tokens fail this in dark mode, adjust the hex values rather than shipping low-contrast badges.

## 8. Database Schema (MySQL, via Laravel migrations)

> **Instruction for the coding agent:** the tables below describe the **conceptual schema only** (entities, columns, relationships, constraints). Do **not** copy this pseudo-schema verbatim into a migration file. Instead, generate proper Laravel 12 migration files yourself using `php artisan make:migration`, following Laravel conventions: appropriate column types (`foreignId()->constrained()` for foreign keys, `enum()` or a backed PHP enum class for status/role fields, `decimal(3,2)` for certainty factors, `json()` for the `*_json` columns, `timestamps()`, `softDeletes()` where sensible). Also generate matching Eloquent models with relationships (`hasMany`, `belongsTo`), model factories, and seeders for `expert_rules` (pre-populate with the rule base from Section 7.3) so the app has usable data immediately after `php artisan migrate --seed`.

```
users
  id, name, email, password, role ENUM('viewer','engineer'), timestamps

races
  id, year, round, name, location, circuit_short_name,
  session_key (nullable, OpenF1/FastF1 reference),
  date_start, date_end,
  status ENUM('upcoming','live','completed'),
  timestamps

expert_rules
  id, code (e.g. 'R1'), name, description,
  condition_json (structured condition definition),
  certainty_factor DECIMAL(3,2),
  category, source_reference, is_active BOOLEAN,
  timestamps

analysis_logs
  id, race_id (FK), driver_number, lap_number,
  certainty_factor DECIMAL(3,2), band ENUM('low','moderate','high'),
  fired_rules_json, recommendation_text,
  created_at

radio_logs
  id, race_id (FK), driver_number,
  type ENUM('archive','ai_generated'),
  message_text, audio_path (nullable),
  source ENUM('openf1','gemini_piper'),
  lap_number, occurred_at,
  timestamps

race_reports
  id, race_id (FK), summary_text, metadata_json,
  generated_at, timestamps

user_favorites (optional, nice-to-have)
  id, user_id (FK), driver_number, team_name, timestamps

sessions
  (Laravel default session table, required for Sanctum SPA cookie auth)
```

## 9. API Specification

### 9.1 Laravel REST API (`/api/v1/`)

**Auth**
```
POST   /register            { name, email, password, password_confirmation }
POST   /login                { email, password }
POST   /logout
GET    /user                  -> current authenticated user
```

**Races**
```
GET    /races                        -> list with status filter (?status=upcoming|live|completed)
GET    /races/{id}                   -> race detail
GET    /races/{id}/schedule          -> proxied from data-service (FastF1 schedule)
POST   /races/{id}/generate-report   [role: engineer] -> triggers async LLM final report job
GET    /races/{id}/report
```

**Expert System / Analysis**
```
POST   /races/{id}/analyze     (internal, called by data-service per lap snapshot)
        body: { driver_number, lap_number, tyre_age, compound,
                gap_ahead, gap_behind, track_status, lap_time_delta }
        -> runs PitStopExpertSystem, persists to analysis_logs,
           triggers Gemini + Piper pipeline (async job), broadcasts
           result via Reverb private channel `race.{id}`

GET    /races/{id}/analysis-logs      -> paginated history for the dashboard
```

**Radio**
```
GET    /races/{id}/radio-archive      -> real OpenF1 team radio (replay mode only)
GET    /races/{id}/radio-ai           -> AI-generated radio/commentary log
```

**Expert rules (admin/engineer only, for the "Methodology" page)**
```
GET    /expert-rules
```

### 9.2 Data Service API (FastAPI, internal)
```
GET    /health

GET    /schedule/{year}                        -> FastF1 event schedule
WS     /ws/session/{session_key}                -> broadcasts telemetry/leaderboard/lap/weather
                                                    (replay: reads Open Pit Wall cache;
                                                     live: bridges fastf1.livetiming)

GET    /openf1/intervals/{session_key}
GET    /openf1/pit/{session_key}
GET    /openf1/stints/{session_key}
GET    /openf1/team-radio/{session_key}
GET    /openf1/race-control/{session_key}
GET    /openf1/weather/{session_key}

POST   /tts     { text: string }  -> returns synthesized + radio-filtered audio file
```

Every `data-service` endpoint that calls an external API (FastF1 or OpenF1) must implement:
- Retry with exponential backoff on HTTP 429
- Treat HTTP 404 as "no data" (empty result), not a fatal error
- Timeout of 10s per external call, after which return a clear error object `{ "error": "...", "source": "openf1|fastf1" }` — never let the request hang indefinitely

## 10. Real-time / WebSocket Architecture

### 10.1 Raw telemetry socket (`data-service` → frontend, direct)
Channel-based payloads (mirrors Open Pit Wall's schema):
```json
{ "channel": "telemetry.drivers", "data": [ { "driver_number": 1, "x": 123.4, "y": 567.8, "speed": 312, "throttle": 100, "brake": 0, "gear": 7, "drs": true } ] }
{ "channel": "leaderboard", "data": [ { "driver_number": 1, "position": 1, "gap_to_leader": 0.0 } ] }
{ "channel": "telemetry.lap", "data": { "driver_number": 1, "lap_number": 23, "lap_duration": 91.234 } }
{ "channel": "telemetry.weather", "data": { "air_temp": 28.4, "track_temp": 41.2, "rainfall": false } }
{ "channel": "race_control", "data": { "message": "YELLOW FLAG SECTOR 2", "flag": "yellow" } }
```
Every payload includes a top-level `"is_live": boolean` flag so the frontend can show the LIVE badge, but component rendering logic must NOT branch on this flag — same components handle both.

### 10.2 Laravel Reverb (app-level events, private channel per race)
```
channel: private-race.{raceId}
events:
  - AnalysisUpdated     { driver_number, certainty_factor, band, fired_rules, recommendation_text }
  - RadioMessageReady    { radio_log_id, driver_number, message_text, audio_url }
  - ReportGenerated      { race_report_id }
```
These require Sanctum-authenticated channel authorization (`routes/channels.php`).

## 11. Authentication & Authorization

- **Method:** Laravel Sanctum SPA authentication (stateful, cookie-based) — appropriate because the React frontend is a first-party client under the developer's control, not a third-party API consumer.
- **Flow:**
  1. Frontend calls `GET /sanctum/csrf-cookie` before login/register.
  2. `POST /api/v1/login` sets an authenticated session cookie.
  3. Subsequent requests (including Reverb channel auth) automatically include the cookie via `withCredentials: true`.
- **CORS/Sanctum config:** set `SANCTUM_STATEFUL_DOMAINS` to the frontend dev/prod origin; set `SESSION_DOMAIN` accordingly.
- **Roles:**

| Capability | Viewer | Engineer |
|---|---|---|
| View replay/live dashboard | ✅ | ✅ |
| View AI radio + commentary | ✅ | ✅ |
| View fired-rules detail / Expert System reasoning panel | ❌ | ✅ |
| Trigger manual re-analysis / regenerate report | ❌ | ✅ |
| View Methodology / Expert Rules admin page | ❌ | ✅ |

- Middleware: `auth:sanctum` on all protected routes; a custom `role:engineer` middleware gate for engineer-only endpoints.
- Password reset and email verification are **optional/stretch** for v1 — do not block MVP delivery on them.

## 12. LLM Integration (Gemini)

**Use cases (all grounded in structured data — never free-form hallucination):**
1. **AI radio call** — trigger: significant Expert System CF change or discrete race event (pit stop occurs, gap closes under 1s, overtake detected). Input: Expert System result + current lap context. Output: 1-2 sentence radio-style line.
2. **Race analysis commentary** — trigger: same discrete events, or every 5-10 laps for a summary. Output: 2-3 sentence pundit-style commentary (distinct tone from radio calls).
3. **Pre-race briefing** — trigger: user opens an upcoming race before it starts. Input: historical strategy patterns at that circuit. Output: short paragraph preview.
4. **Final race report** — trigger: engineer clicks "Generate Report" after a replay finishes. Input: full analysis_logs for that race. Output: structured summary (winner, key strategic moments, Expert System accuracy vs actual pit stops).

**Guardrails:**
- All Gemini calls run as **queued Laravel jobs**, never synchronously in the request/response cycle.
- Rate limiting: never call Gemini more than once per discrete trigger event; never per-telemetry-frame.
- **Fallback:** if the Gemini call fails or times out, fall back to a template-based message generator (simple string interpolation using the Expert System's `recommendation_text` and fired rules) so the feature never breaks the demo.

## 13. TTS Pipeline (Piper + FFmpeg)

Located in `data-service`, exposed via `POST /tts`.

```
1. Laravel job sends generated radio text to data-service POST /tts
2. data-service runs Piper TTS -> raw .wav
3. FFmpeg filter chain applied:
   ffmpeg -i input.wav -af "highpass=f=300,lowpass=f=3400,
     acompressor=threshold=-20dB:ratio=6:attack=5:release=50,volume=1.5" 
     -ar 16000 output_radio.wav
4. Optional: prepend/append a short radio click/static sound effect
5. Return file path/URL to Laravel, which stores it in radio_logs.audio_path
   and serves it to the frontend
```

Piper voice model: any lightweight English voice (e.g. `en_US-lessac-medium`). No cost, no rate limit, fully offline.

## 14. Frontend Architecture

### 14.1 Folder structure
```
frontend/
├── src/
│   ├── app/                    # route definitions (React Router)
│   ├── features/
│   │   ├── auth/                (login, register forms)
│   │   ├── schedule/             (race calendar)
│   │   ├── dashboard/
│   │   │   ├── circuit-map/       (canvas + GSAP)
│   │   │   ├── leaderboard/
│   │   │   ├── telemetry-charts/  (Recharts)
│   │   │   ├── radio-panel/        (archive + AI radio, audio player)
│   │   │   ├── analysis-panel/     (Expert System reasoning, engineer-only)
│   │   │   ├── race-control/
│   │   │   └── weather/
│   │   └── reports/               (final race report view)
│   ├── stores/                  # Zustand stores (realtime telemetry state)
│   ├── hooks/                   # useCircuitCanvas, useRaceSocket, useReverb, useTheme
│   ├── providers/                # ThemeProvider (light/dark mode context)
│   ├── lib/                     # axios instance, echo instance, utils
│   └── components/ui/            # shadcn/ui components
```

### 14.2 Pages
1. `/login`, `/register`
2. `/schedule` — race calendar (upcoming/completed, countdown)
3. `/race/:id` — main dashboard (mode auto-detected: replay / live / upcoming)
4. `/race/:id/report` — final analysis report
5. `/methodology` — Expert System rule base explanation (engineer role)

### 14.3 Visual Design Direction (UI/UX)

**Overall direction:** modern, minimalist, dashboard-grade — inspired by the information density and typographic confidence of official F1 broadcast graphics and the F1 TV app's timing tower, but **decluttered**: more whitespace, fewer competing accent colors, no gratuitous gradients/drop-shadows/skeuomorphism. The goal is "professional race engineering tool," not "fan wiki."

- **Default theme:** Dark mode is the primary, first-class experience (real pit-wall/timing-tower software is dark for glare and eye-strain reasons, and it reads as an engineering tool rather than a marketing site). Light mode (Section 15.7) must be equally polished, not an afterthought retrofit.
- **Typography:**
  - UI text/headings: a clean modern grotesk sans-serif — **Inter** or **Manrope** (both free, self-hostable via `@fontsource`, do not load from a third-party CDN that could go down)
  - Telemetry numbers (lap times, gaps, certainty %, speeds): a **monospace** font — **JetBrains Mono** or **Space Mono** — so digits align in columns/tables. This mirrors why real F1 timing towers use tabular/monospace figures; do not use the same sans-serif for numeric data.
- **Color palette:**
  - Neutral base: near-black (e.g. Tailwind `zinc-950`/`zinc-900`, not pure `#000`) for dark mode backgrounds; near-white (`zinc-50`, not pure `#FFF`) for light mode
  - One single app-level accent color (chrome, links, primary buttons, active nav state) — recommend a deep red in the spirit of F1 broadcast red, but **not pixel-identical to any single team's official hex**, to avoid implying endorsement by a specific team
  - Team colors (`team_colour` from OpenF1, Section 6.1) are used **only** as accents tied to that team's own data — driver dots on the circuit map, a colored indicator bar on that driver's leaderboard row, team badges. Never repurpose a team color as the app's own chrome color.
  - Certainty factor bands keep their semantic red/amber/green (Section 7.3) and must follow the accessibility pairing rule (Section 7.5)
- **Layout:**
  - Card-based sectioning (shadcn `Card`) per dashboard panel, using Tailwind's default spacing scale (do not invent a custom spacing system)
  - Dense data (leaderboard, telemetry table) is allowed to be information-dense — that's appropriate for this domain — but each panel needs a clear header and generous internal padding; density should come from the data itself, not from cramped UI chrome
- **Micro-interactions (Framer Motion):** subtle only — 150-250ms fade/slide transitions between panels and states, no bouncy/elastic easing curves, and avoid animating more than one attention-grabbing element on screen at the same time (simultaneous competing motion reads as unpolished, not "cool").
- **Reference inspiration (for tone/spirit — do not copy pixel-for-pixel, and do not reproduce any official F1 UI element, wordmark, or trademarked graphic):** the information layout of F1 TV's timing tower screen, and the whitespace-with-density balance of modern SaaS dashboards like Linear or Vercel's own dashboard templates.

## 15. Feature Specification

### 15.1 Authentication
- Register/login/logout via Sanctum
- Role assigned at registration (default `viewer`; `engineer` can be seeded/assigned manually for demo purposes)
- Protected routes redirect unauthenticated users to `/login`

### 15.2 Race Schedule
- List all races (past + upcoming) pulled from FastF1 schedule via `data-service`
- Status badge: Completed / Live / Upcoming
- Countdown timer to next race

### 15.3 Replay Mode
- Playback controls: play/pause, 1x/2x/4x speed, scrub bar (GSAP timeline-driven)
- Circuit map with all driver positions (canvas, color-coded by team)
- Leaderboard with live gap/compound/position
- Telemetry charts (speed/throttle/brake) per selected driver
- Radio Archive panel (real OpenF1 team radio, if available for that session)
- AI Race Engineer panel (Expert System CF + AI radio + AI commentary, with TTS playback)
- Race Control panel (flags, safety car)
- Weather panel
- End-of-race: "Generate Final Report" button (engineer only)

### 15.4 Live / Upcoming Mode
- If race hasn't started: pre-race briefing (LLM) + countdown, no live dashboard yet
- If race is live: identical dashboard components as Replay, fed by `fastf1.livetiming` instead of cached data; 🔴 LIVE badge; note expected data delay (~seconds) in the UI
- No Radio Archive panel in live mode (archived audio isn't published yet)

### 15.5 AI Race Engineer (cross-cutting feature)
- Expert System evaluates every driver on every new lap event
- Result surfaced as: certainty gauge (color-banded per Section 7.3), fired-rules list (engineer only), AI radio call (with audio player), AI commentary feed

### 15.6 Analysis History & Reports
- Engineers can browse past analysis_logs per race
- Final race report page: LLM-generated summary + Expert System accuracy discussion (recommendations vs actual recorded pit stops from OpenF1 `/pit`)

### 15.7 Theme System (Light/Dark Mode)
- Global toggle in the navbar, available on every page (auth pages included)
- Three states: Light / Dark / System (follows OS preference) — this is the expected shadcn/ui-standard UX pattern, not just a binary switch
- Persisted across sessions via `localStorage`; applied before first paint (avoid a flash of the wrong theme by reading the stored preference in an inline script or during app bootstrap, before React hydrates)
- All custom components (circuit map canvas, charts, certainty-factor gauges) must have explicit dark-mode-aware color values — do not rely on Tailwind's automatic inversion for canvas-drawn elements since those are not DOM elements Tailwind can style directly; read the active theme from the `ThemeProvider` context inside `useCircuitCanvas` and switch the color palette accordingly
- Recharts and shadcn/ui components should pick up dark mode automatically via CSS variables (shadcn/ui's default theming approach) — verify contrast is acceptable in both modes for the certainty-factor color bands (red/amber/green from Section 7.3)

### 15.8 Legal/Ethical Note (must appear in app footer)
"This is an unofficial, non-commercial fan/educational project. F1 data is sourced from publicly available community APIs (FastF1, OpenF1) and is not redistributed or sold."

### 15.9 Loading, Empty & Error States (required per panel — do not skip)

Every data-driven panel below must implement all three states explicitly. This is commonly the last thing built (and often skipped) — treat it as a required deliverable per panel, not polish:

| Panel | Loading state | Empty state | Error state |
|---|---|---|---|
| Circuit map | shadcn `Skeleton` in the shape of a track outline | "Waiting for session data..." with a subtle pulse icon | "Circuit data unavailable" + retry button |
| Leaderboard | Skeleton rows (shadcn `Skeleton` per row) | N/A (should always have data once a session loads) | "Unable to load leaderboard" + retry |
| Telemetry chart | Skeleton chart placeholder | "No telemetry recorded for this lap" | "Telemetry data unavailable" + retry |
| Radio Archive | Skeleton list items | "No archived team radio available for this session" (this is an expected, normal state for many sessions — do not style it as an error) | "Unable to load radio archive" + retry |
| AI Race Engineer panel | "Analyzing..." with a subtle animated indicator (Framer Motion) | N/A (should always produce output once telemetry arrives) | Falls back to template-based text per Section 12 guardrails — **never show a raw error to the user here**, always show the template fallback silently |
| Race Control | Skeleton list items | "No flags or incidents reported" | "Unable to load race control feed" + retry |
| Weather | Skeleton card | N/A | "Weather data unavailable" + retry |

General rule: a retry button must re-trigger only the failed data fetch, not a full page reload. Empty states must be visually distinct from error states (empty = neutral/informational styling, error = warning styling) so users don't mistake "no data exists" for "something is broken."

## 16. Non-Functional Requirements

- **Performance:** telemetry socket updates should render at ≥15fps on the circuit map via `requestAnimationFrame` + linear interpolation between position updates (especially important in live mode where updates arrive irregularly).
- **Resilience:** every external API call (FastF1, OpenF1, Gemini) must degrade gracefully — the app must remain usable (even if a panel shows "data unavailable") rather than crashing.
- **Security:** CSRF protection via Sanctum, input validation via Form Requests, rate limiting on auth endpoints (`throttle` middleware).
- **Rate-limit awareness:** OpenF1 (30 req/min) and Gemini free tier must never be called in a tight loop — always event-triggered, never per-frame.

## 17. Monorepo Structure

```
f1-pitwall/
├── backend/              # Laravel 12
├── data-service/         # Python FastAPI + Open Pit Wall (submodule) + Piper
├── frontend/             # React + Vite + TypeScript
├── docs/
│   └── PRD.md            # this file
└── docker-compose.yml    # optional local orchestration
```

## 18. Development Roadmap (Priority Order — DO NOT SKIP AHEAD)

**Phase 1 — MVP Foundation (must be done first, no exceptions)**
1. Laravel 12 project scaffold, Sanctum auth. Generate the actual migration files, Eloquent models, factories, and seeders yourself based on the conceptual schema in Section 8 (do not skip seeders — `expert_rules` must be seeded with the rule base from Section 7.3 so the app is usable immediately after `php artisan migrate --seed`)
2. `data-service` scaffold with Open Pit Wall replay working end-to-end for at least one cached historical session, broadcasting over WebSocket
3. Frontend scaffold: auth pages, `ThemeProvider` + light/dark/system toggle wired up globally (Section 15.7) before building any other UI — this way every subsequent component is built theme-aware from the start instead of retrofitted later. Basic dashboard shell connecting to the raw telemetry WebSocket and rendering a plain leaderboard table (no styling polish yet)
4. `PitStopExpertSystem` implemented with the rule base from Section 7.3, wired to `/races/{id}/analyze`, verified with unit tests against sample lap contexts

**Phase 2 — Core Dashboard**
5. Circuit map canvas rendering with driver dots (replay mode only first)
6. Telemetry charts, weather panel, race control panel
7. Tailwind + shadcn/ui styling pass; Framer Motion transitions

**Phase 3 — AI Layer**
8. Gemini integration for AI radio + commentary (with template fallback)
9. Piper + FFmpeg TTS pipeline, audio playback in frontend
10. Radio Archive panel (OpenF1 `/team_radio`)

**Phase 4 — Live Mode & Reports**
11. `fastf1.livetiming` bridge for live/upcoming sessions, sharing the same WS schema
12. Pre-race briefing, final race report generation
13. Analysis history browsing, Methodology page

**Phase 5 — Polish**
14. GSAP replay timeline scrubber, animation polish
15. Error-state UI for every external data failure mode
16. Full auth role-gating pass, responsive layout pass

## 19. Environment Variables

```
# backend/.env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_DATABASE=f1_pitwall
SANCTUM_STATEFUL_DOMAINS=localhost:5173
SESSION_DOMAIN=localhost
REVERB_APP_ID=
REVERB_APP_KEY=
REVERB_APP_SECRET=
GEMINI_API_KEY=
DATA_SERVICE_BASE_URL=http://localhost:8001

# data-service/.env
FASTF1_CACHE_DIR=./cache
OPENF1_BASE_URL=https://api.openf1.org/v1
PIPER_MODEL_PATH=./models/en_US-lessac-medium.onnx

# frontend/.env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_DATA_SERVICE_URL=ws://localhost:8001
VITE_REVERB_KEY=
```

## 20. Local Development Setup

Start services in this order (each in its own terminal):

```bash
# 1. Database
# Ensure MySQL 8 is running locally and the `f1_pitwall` database exists

# 2. Backend (Laravel) — from backend/
composer install
php artisan migrate --seed
php artisan serve                 # http://localhost:8000
php artisan reverb:start          # separate terminal, WebSocket server
php artisan queue:work            # separate terminal, for async Gemini/TTS jobs

# 3. Data Service (Python) — from data-service/
pip install -r requirements.txt --break-system-packages
uvicorn main:app --reload --port 8001

# 4. Frontend (React) — from frontend/
npm install
npm run dev                       # http://localhost:5173
```

The agent should generate a `README.md` per service (and one at repo root) documenting this exact sequence, since three independently-started processes plus a queue worker is easy to get wrong on a fresh machine.

## 21. Risks & Open Questions

- FastF1 direct calls may be blocked from certain cloud/institutional network environments (observed during development) — OpenF1 is the confirmed working fallback for gap/pit/stint data; if this recurs for schedule/livetiming specifically, flag it rather than silently guessing.
- OpenF1 free tier has no guaranteed data completeness for very early 2023 sessions (some endpoints returned 404 for legitimate historical sessions during testing) — always code defensively assuming partial data.
- Gemini free tier quota changes over time — verify current limits before relying on specific request-per-day numbers.
- No live wired confirmation yet that `fastf1.livetiming` will be accessible in the deployment environment — validate early in Phase 4, not at the end.

---

*End of PRD. This document is the single source of truth for implementation — if any instruction elsewhere conflicts with this document, this document wins unless explicitly updated.*
