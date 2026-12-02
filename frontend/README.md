# Hrvatski naglasci na mreži

Modernised rebuild of [naglasci.unipu.hr](http://naglasci.unipu.hr/) – a site for learning Croatian
word accents – with an admin-editable quiz system.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Drizzle ORM + SQLite
(better-sqlite3) · Zod · jose (JWT session cookie). Admin: Tailwind CSS 4 · shadcn/ui (Radix) · dnd-kit.

**Design:** the public site uses the original naglasci.unipu.hr markup and stylesheet unchanged
(`src/legacy/`, `src/app/legacy.css`, `public/assets/`). Only the quiz system and the admin area are new.
The site (`src/app/(site)`) and the admin (`src/app/(admin)`) are separate root layouts, so the
original CSS and the admin's Tailwind never mix.

## Getting started

```bash
npm ci
cp .env.example .env.local   # BACKEND=express (default here) or BACKEND=local
npm run dev                  # with BACKEND=local run `npm run db:seed` first
```

Sign in at `/login` with the admin account, then open `/admin`.

| Script | Purpose |
| --- | --- |
| `npm run db:seed` | Run migrations, import missing seed quizzes, ensure admin account (idempotent) |
| `npm run db:generate` | Generate a new migration after editing `src/db/schema.ts` |
| `npm run build && npm start` | Production build |

Environment: `AUTH_SECRET` (≥ 32 chars, required in production), `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
optional `DATABASE_PATH` (default `./data/hnm.db`) and `UPLOAD_DIR` (default `./data/uploads`).
Keep `data/` on persistent storage when deploying.

## What was migrated

* All pages, texts, illustrations and the 54 audio clips of the original site
  (`public/images`, `public/audio`), with the same URLs (`/stosveznam/Inventar`, …).
* Old links keep working: `/kviz1`…`/kviz5`, `/login`, `/register`, `/assets/images/*` redirect.
* The 5 original quizzes (72 steps) were pulled from the old API and converted to the new
  question model – see `src/db/seed/quizzes.json`.

## Quiz system

Quizzes live in SQLite (`quizzes` table, questions stored as validated JSON). Question types
(`src/lib/quiz/schema.ts`):

| Type | Use | Scored when |
| --- | --- | --- |
| `intro` | Title / text / image screen | never |
| `single` | One answer, optional audio | a correct option is marked (otherwise a self-assessment) |
| `multi` | Several answers | at least one option is marked correct |
| `listen` | Play recordings, no answer | never |
| `pairs` | Pick the right recording in each A/B pair | always |
| `text` | Type words / split a sentence into spoken words | expected answers filled for every sentence |

Every question can have a heading, rich prompt (`<b> <i> <u> <br>` only), image, any number of
audio clips and an explanation (“lampica”) shown after answering. Scoring always runs on the server.

### Admin (`/admin`)

* **Kvizovi** – create, duplicate, delete, reorder, publish/unpublish, import/export JSON.
* **Editor** – drag-and-drop question list, per-type forms, media picker with upload
  (audio/images go to `UPLOAD_DIR`, served from `/media/*`), live preview, “Isprobaj” full run,
  validation hints, Ctrl/Cmd+S to save.
* **Settings per quiz** – URL slug, description, cover image, attached lesson page (the quiz then
  appears automatically in “Provjeri svoje znanje” at the bottom of that page), login requirement,
  instant feedback vs. feedback at the end.
* **Rezultati** – all attempts, filter by quiz, average success.
* **Korisnici** – promote/demote admins, delete accounts.

## Project layout

```
src/app/(site)/        public pages (lessons, quizzes, auth, my results)
src/app/admin/         admin area (guarded by requireAdmin in the layout + every action)
src/components/content lesson building blocks (audio buttons, callouts, city map, quiz CTA)
src/components/quiz/   quiz player + QuestionView (shared with the admin preview)
src/components/admin/  admin tables and the quiz editor
src/db/                Drizzle schema, connection, seed data
src/server/            server actions and data access
src/lib/quiz/          question schema (zod) and scoring
```

## Backend: local SQLite or the original Express/MongoDB API

All data access goes through `src/server/data` (one `Backend` interface, two drivers), selected
with the `BACKEND` env variable:

| `BACKEND` | Storage | Auth |
| --- | --- | --- |
| `local` (default) | SQLite file `data/hnm.db` (Drizzle) | own JWT in the `hnm_session` cookie |
| `express` | the original `HNM-deploy/backend` (Express 5 + MongoDB), `/api/v2` routes | the backend's JWT, kept in the `hnm_session` cookie |

In `express` mode the Next.js server calls `BACKEND_URL` (default `http://127.0.0.1:5000`) server to
server; the browser never talks to the backend directly. Users and admins are the backend's `users`
and `admins` collections (admins may sign in with e-mail or username), quizzes live in the new
`quizzes` collection and results in `quizattempts`. The original `quizquestions` / `quizresults`
collections are not touched.

Backend side (in `HNM-deploy/backend`): `v2/routes.js`, `v2/models.js`, `v2/scoring.js`,
`v2/validate.js`, mounted in `server.js`; `npm run seed:v2` imports the 5 quizzes and creates the
admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

```bash
# MongoDB + backend (from HNM-deploy/backend; on macOS use PORT=5050, 5000 is AirPlay)
docker run -d --name hnm-mongo -p 27017:27017 -v hnm-mongo-data:/data/db mongo:8
npm ci && npm run seed:v2 && node server.js
# this app against it
npm run dev:express         # this frontend against BACKEND_URL
```
