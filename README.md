# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking web application built with **Node.js + Express**, **PostgreSQL**, and **React (Vite + Recharts)**, with optional **Redis** report caching and **BullMQ** daily reminder jobs.

## Features

- **Authentication**: Sign up and log in with name, email, and password (hashed with `bcryptjs`, JWT session). Patients only see their own readings.
- **Blood Glucose Readings (CRUD)**:
  - Up to 4 readings per day across 4 slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
  - Full client + server validation with clear error messages:
    - Missing value: `"Please enter a glucose value."`
    - Out of range / non-integer: `"Value must be between 40 and 600 mg/dl."`
    - Duplicate slot on same day: `"You already have an <slot> reading for this date."`
    - More than 4 readings per day: `"You can add only 4 readings per day."`
    - Future date: `"Date cannot be in the future."`
  - Paginated readings list (`GET /api/readings?page=1&limit=20`).
- **Reports & Charts**:
  - **Daily**: Selected date (highest, lowest, average rounded to 1 decimal, count, plus slot breakdown).
  - **Month-to-date**: 1st of selected month to selected date.
  - **Monthly**: Whole previous month (handles January -> previous December rollover).
  - Friendly empty states when no readings exist.
  - Month-to-date daily average trend line chart (`recharts`).
- **Bonus Features Included**:
  - **Docker Compose**: Starts PostgreSQL, Redis, Express API, and React client.
  - **Redis Caching**: Caches `/api/reports` responses and invalidates automatically when readings are added, edited, or deleted (falls back gracefully if Redis is not running).
  - **BullMQ Background Job**: Scheduled daily reminder worker that logs patients with fewer than 4 readings for the day.
  - **Doctor Role**: Doctor accounts can view reports of assigned patients (`doctor_patients` table).

---

## Quick Start (Docker)

```bash
cp .env.example .env
docker compose up --build
```

Once running, seed the demo data in another terminal:

```bash
docker compose exec server npm run db:seed
```

Open `http://localhost:5173`.

Demo credentials created by the seed script:
- **Patient**: `demo@sweety.app` / `Sweety123!`
- **Doctor**: `doctor@sweety.app` / `Sweety123!`

---

## Local Setup (Without Docker)

### 1. Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+ (optional; app runs without it)

### 2. Environment Variables

Copy `.env.example` to `.env` in the project root and update `DATABASE_URL` and `JWT_SECRET`:

```bash
cp .env.example .env
```

### 3. Database Setup & Seeding

Create the PostgreSQL database (for example, `sweety_db`), then initialize the schema and seed demo data:

```bash
cd server
npm install
npm run db:init
npm run db:seed
```

### 4. Run the Backend Server

```bash
cd server
npm run dev
```

The API runs on `http://localhost:5000`.

### 5. Run the Frontend Client

```bash
cd client
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## Running Tests

### Backend Tests (Node built-in test runner)

```bash
cd server
npm test
```

### Frontend Tests (Vitest + React Testing Library)

```bash
cd client
npm test
```

---

## Notes

### Assumptions
- **Calendar dates without timezones**: Readings are stored as PostgreSQL `DATE` (`YYYY-MM-DD`) rather than `TIMESTAMPTZ` so that a reading logged for `2026-10-15` never shifts across days due to client/server timezone differences.
- **Future date check**: Dates are compared against the server's local calendar date (`YYYY-MM-DD`).
- **Optional Redis**: If `REDIS_URL` is omitted or Redis is unreachable, report caching and the BullMQ reminder worker disable themselves gracefully so core features still work with PostgreSQL alone.
- **Doctor-Patient Assignment**: Patient assignments are stored in `doctor_patients` and seeded via `db:seed` for quick testing.

### What I Would Improve With More Time
- Add full integration tests with `supertest` against a test PostgreSQL database in CI.
- Add an admin/patient UI flow to invite or assign a doctor directly instead of relying on seed data.
- Add CSV/PDF export for monthly doctor consultations and target glucose range bands on the Recharts line chart.
- Add refresh tokens and rate limiting on `/api/auth/*` endpoints.
