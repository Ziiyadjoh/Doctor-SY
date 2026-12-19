# AGENTS.md

Electron desktop app for a medical cabinet ("Doctor Sy"; root package name `cabinet-perle`). UI text is French. Three separate npm projects (root, `backend/`, `frontend/`) with no workspace tooling — run commands in the right directory.

## Layout
- Root: Electron shell (`main.js`); electron-builder config lives in the `build` key of `package.json`. Installers output to `dist/`.
- `backend/`: Express + PostgreSQL API. All routes are declared inline in `backend/app.js`; handlers in `backend/controllers/` (inconsistent file casing: `patientController.js` vs `ConsultationController.js` — match exactly).
- `frontend/`: CRA (react-scripts 5), React 19. Components live in `frontend/src/compoenents/` — the typo is the real directory name; do not "fix" it.
- Stale copies to never edit: `cabinet-medical/`, `backend/backend/`, and the empty `electron/` dir (only old node_modules/.git inside).
- `frontend/.git` is a stale embedded CRA repo; the root repo tracks frontend files directly. Run git from the root only.

## Commands
- Full dev (backend + CRA + Electron): `npm run dev` at root; waits on `http://127.0.0.1:5000/health` and `:3000` before launching Electron. If the backend can't reach Postgres it exits and `wait-on` hangs — check backend output first.
- Backend only: `npm run dev` (nodemon) or `npm start` in `backend/`. `node app.js` without the `--backend` flag exits silently (fork-loop guard) — always use the npm scripts or pass the flag.
- Frontend only: `npm start` in `frontend/` (`BROWSER=none` is set in `frontend/.env`).
- Package: `npm run build` at root (CRA build → `npm install --production` in backend → electron-builder, NSIS/Windows target).
- Tests: frontend `npm test -- --watchAll=false` (CRA defaults to watch mode); only test is `src/App.test.js`. Backend has jest configured but zero test files.
- Backend `dev`/`test`/`lint` scripts need devDependencies, which the root build strips via `npm install --production`. Run plain `npm install` in `backend/` first. `npm run lint` also has no ESLint config file to pick up.

## Database
- PostgreSQL, database `perle`. Bootstrap: `node backend/check-db.js` — creates the DB if missing and applies `backend/database.sql` when empty. It reads PG* env vars or hardcoded defaults, not `.env`.
- Backend loads only `backend/.env` (PGUSER/PGHOST/PGDATABASE/PGPASSWORD/PGPORT/PORT). The root `.env` is not read by the backend.
- `backend/ensureSchema.js` runs at startup and applies additive column migrations; startup aborts if Postgres is unreachable. Schema changes: update `database.sql` plus `ensureSchema.js` for existing DBs. No migration framework.
- Multi-statement writes go through `backend/withTransaction.js`; queries are parameterized (`$1`) and ids validated (`parseId` pattern) — follow this in new controllers.

## Frontend conventions
- `HashRouter` in `src/index.js` is required for Electron `file://` loading in packaged builds — don't switch to BrowserRouter. Routes: `/` login, `/home1` doctor, `/home2` reception, `/patient/:id`.
- Login is client-side only with hardcoded credentials in `compoenents/Login.jsx`; there is no backend auth (bcryptjs/jsonwebtoken deps are unused).
- All HTTP goes through the shared axios instance `frontend/src/api.js` (`REACT_APP_API_BASE_URL` || `http://127.0.0.1:5000`).
- API paths are irregular and must match `backend/app.js` exactly (e.g. `/addToWaitingQeue`, `/AllWaitingPatients`, `/AddConsultation`) — never guess RESTful names.
- UI stack: MUI + Tailwind utilities + lucide-react icons. Chakra UI and framer-motion are declared but unused — don't import them.
- Navbar ↔ page handler wiring goes through `CabinetContext.jsx` (`useCabinet` / `registerHandlers`).

## Repo hygiene
- `.gitignore` excludes `.env` and `package-lock.json`; lockfiles exist on disk but are untracked. Never commit env files or secrets.
- No CI workflows and no formatter config.
