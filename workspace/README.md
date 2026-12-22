# LifeSync — AI Time Management & Schedule Planner

Welcome to your **Antigravity Academy** workspace! This is the starter skeleton for **LifeSync**, an application where you enter everything going on in your life (fixed commitments, flexible tasks/goals, and personal preferences) and let **Gemini** (or a built-in local fallback) build and adjust your weekly schedule.

## Running Your App

```bash
npm start
```

Then visit **http://localhost:3000** in your browser.

## Running Tests

```bash
npm test
```

## Optional: Enabling Live Gemini AI Scheduling (Module 4+)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your free Gemini API key from Google AI Studio to `GEMINI_API_KEY=` inside `.env`.
3. Never commit `.env` to Git — `.gitignore` already excludes it, and in Module 7 you'll add an Antigravity Hook to guard it!

## Starter Structure

- `src/env.js` — Automatically loads `.env` without external packages.
- `src/store.js` — Reads and writes `data/db.json` (seeding from `data/sample-data.json`).
- `src/server.js` — HTTP server serving `public/` and `/api/*` routes.
- `public/` — HTML, CSS, and Vanilla JS frontend.
- `test/app.test.js` — Automated tests using Node's built-in `node:test`.
