# AGENTS.md

## Cursor Cloud specific instructions

### Overview
PLIER (פלאייר) is a Hebrew-language, mobile-first AI repair instructor and strategic advisory platform. It is a monolithic full-stack TypeScript app (React + Express) served from a single process on port 5000.

### Prerequisites
- **Node.js 20** (use `nvm use 20`)
- **PostgreSQL 16** must be running locally
- `DATABASE_URL` environment variable must be set (e.g., `postgresql://plier:plier123@localhost:5432/plier`)

### Running the dev server
```bash
export DATABASE_URL="postgresql://plier:plier123@localhost:5432/plier"
npm run dev
```
This starts the Express server with Vite HMR on port 5000, serving both API (`/api/*`) and the React client.

### Database
- Schema is defined in `shared/schema.ts` and managed via Drizzle ORM.
- Push schema changes: `DATABASE_URL=... npm run db:push`
- If PostgreSQL is not running: `sudo pg_ctlcluster 16 main start`

### Type checking
- `npm run check` runs `tsc --noEmit`. The codebase has pre-existing type errors (mostly in `server/replit_integrations/` and some schema mismatches). These do not prevent the dev server from running since `tsx` does not enforce type checking.

### External API keys (optional for basic dev)
- `GEMINI_API_KEY` or `AI_INTEGRATIONS_GEMINI_API_KEY`: Required for AI chat features. Without it, the UI loads and navigates but chat responses will fail.
- `ELEVENLABS_API_KEY`: For text-to-speech (graceful fallback to browser TTS if missing).
- `HEYGEN_API_KEY`: For video avatar generation (features disabled if missing).

### Key gotchas
- The project uses `package-lock.json` so always use `npm` (not pnpm/yarn).
- The app listens on port 5000 (configurable via `PORT` env var).
- In development mode, Vite is set up as middleware on the Express server (not a separate process).
- Replit-specific Vite plugins (cartographer, dev-banner) only load when `REPL_ID` env var is set, so they are safely skipped in non-Replit environments.
