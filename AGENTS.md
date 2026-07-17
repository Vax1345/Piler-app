# AGENTS.md

## Cursor Cloud specific instructions

### What this app is
PLIER ("פלאייר") is a single Node.js/Express + React (Vite) app. The server (`server/index.ts`)
serves BOTH the REST/SSE API and the Vite-powered frontend on one port (default `5000`). The
frontend entry route renders `client/src/pages/cap.tsx` (a Hebrew, RTL, mobile-first DIY-repair
assistant). Standard scripts live in `package.json` (`dev`, `build`, `start`, `check`, `db:push`).

### Required runtime environment variables (set these before running `npm run dev`)
The dev server will not start or function without these. None are baked into the update script
(env setup does not belong there), so export them in your shell / tmux session:

- `DATABASE_URL` — PostgreSQL is REQUIRED. `server/db.ts` throws at startup if it is missing.
  A local Postgres 16 cluster works: `postgresql://postgres:postgres@localhost:5432/plier`.
  Start it with `sudo pg_ctlcluster 16 main start` and create the DB once (`createdb plier`).
  After the DB exists, create/refresh tables with `npm run db:push` (Drizzle, no SQL migrations).
- `AI_INTEGRATIONS_GEMINI_API_KEY` — the core AI chat (`POST /api/chat`, personas, TTS) reads this,
  NOT `GEMINI_API_KEY`. Map it: `export AI_INTEGRATIONS_GEMINI_API_KEY="$GEMINI_API_KEY"`.
- `AI_INTEGRATIONS_GEMINI_BASE_URL` — MUST be set to `https://generativelanguage.googleapis.com/v1beta`
  when using a direct Google key. The code hardcodes `httpOptions.apiVersion = ""` (it was written
  for the Replit AI proxy), so the `@google/genai` SDK drops the version segment; without the
  `/v1beta` suffix in the base URL every Gemini call returns HTTP 404.

Non-obvious gotcha: the provided `GEMINI_API_KEY` secret in this environment is NOT a valid Google
Generative Language key (Google keys start with `AIza`). Google rejects it with HTTP 400
`API_KEY_INVALID`, so AI responses fail even though the whole request pipeline (routing, DB writes,
SSE) works. A valid Google Gemini API key is needed for real AI answers. Optional integrations
(`HEYGEN_API_KEY`, `ELEVENLABS_API_KEY`) are only needed for avatar video / premium TTS and are not
required to run.

### Running / testing / building
- Run (dev): `npm run dev` (uses `tsx`, no type-checking, has Vite HMR). Serves on `PORT` (default 5000).
- Type-check / lint: `npm run check` (`tsc`). NOTE: this currently FAILS with pre-existing type
  errors (e.g. stray `client/src/newFile.tsx`, missing `@shared/schema` exports referenced by
  unused files). These are unrelated to setup — dev (`tsx`) and build (`esbuild`/`vite`) do not
  type-check, so the app still runs. There is no ESLint config.
- Build (prod): `npm run build` (Vite client + esbuild server to `dist/`); run with `npm run start`.
- Quick health check: `curl localhost:5000/api/ping` → `{"pong":true,...}`.
