# HNM — Naglasci (HNM-deploy)

Web app for learning Croatian accent systems (naglasci). Next.js frontend + Express/MongoDB backend.
The frontend keeps the original site design and adds admin-editable quizzes (`/admin`), stored in MongoDB through the backend's `/api/v2` routes.

## 🌐 Live address

**http://naglasci.unipu.hr/**

## Deployment

Every push to `main` is deployed automatically by `.github/workflows/deploy.yml`, which runs on a
self-hosted GitHub Actions runner on the server (`naglasci`) and executes `scripts/deploy.sh`:

1. `git reset --hard origin/main` in `~/HNM-deploy` (`.env` files are git-ignored and kept)
2. `npm ci` when a `package*.json` changed
3. if `backend/seeds/` changed: `mongodump` backup to `~/backups/`, then `npm run seed`; `npm run seed:v2` runs on every deploy (adds missing v2 quizzes only)
4. `next build`, restart services, health check

On the server, the app runs as user systemd services (nginx :80 → Next.js :3000, whose server calls Express :5000 via `BACKEND_URL`):

```bash
systemctl --user status naglasci-backend naglasci-frontend github-runner
journalctl --user -u naglasci-frontend -f
bash ~/HNM-deploy/scripts/deploy.sh      # manual deploy
```

A deploy can also be triggered from the Actions tab (*Run workflow*).

## Structure

```
HNM2/
├── frontend/   # Next.js 16 + React 19 + TypeScript (original design, quiz player, admin)
├── backend/    # Express 5 + Mongoose (MongoDB)
└── Makefile    # install / run orchestration
```

## Requirements

- Node.js 20+ and npm
- MongoDB running locally (`mongodb://127.0.0.1:27017`)
- `make`

## Setup & run

```bash
# 1. install dependencies (frontend + backend)
make install

# 2. configure environment (copy the examples, then edit)
cp backend/.env.example backend/.env          # set MONGO_URI + JWT_SECRET
cp frontend/.env.example frontend/.env.local   # BACKEND=express, BACKEND_URL=http://127.0.0.1:5000

# 3. seed the database (old kviz1..kviz5 + v2 quizzes and the admin from backend/.env)
make seed
make seed-v2

# 4. run everything (frontend :3000 + backend :5000)
make run
```

Run targets separately with `make frontend` / `make backend`. See all targets with `make help`.

## Environment variables

| File | Variable | Purpose |
|------|----------|---------|
| `backend/.env` | `MONGO_URI` | MongoDB connection string |
| `backend/.env` | `JWT_SECRET` | secret for signing auth tokens |
| `backend/.env` | `PORT` | API port (default `5000`) |
| `backend/.env` | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first administrator created by `npm run seed:v2` |
| `frontend/.env.local` | `BACKEND` | `express` (uses this backend) or `local` (standalone SQLite) |
| `frontend/.env.local` | `BACKEND_URL` | backend origin for server-side calls, e.g. `http://127.0.0.1:5000` |

> `.env` / `.env.local` hold secrets and are git-ignored — only the `.env.example` templates are committed.

## API v2 (new Next.js frontend)

`backend/v2/` adds the API used by the new frontend with admin-editable quizzes. The original routes
and collections are unchanged.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v2/auth/login` (user e-mail, or admin e-mail/username) · `/api/v2/auth/register` | public |
| GET | `/api/v2/auth/me` | bearer token |
| GET | `/api/v2/quizzes?lessonPath=/stosveznam` · `/api/v2/quizzes/:slug` | public (published only) |
| POST | `/api/v2/quizzes/:id/attempts` | token if the quiz requires login; scored on the server |
| GET/POST/PUT/PATCH/DELETE | `/api/v2/admin/quizzes…`, `/admin/attempts`, `/admin/users`, `/admin/stats` | admin token |

Collections: `quizzes` (quiz + questions), `quizattempts` (results). Seed with `npm run seed:v2`
(imports the 5 quizzes from `seeds/v2-quizzes.json`, existing slugs are kept, and creates the admin
from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`).

## Administratori (bez pristupa serveru)

Admini su zapisi u kolekciji `admins` (odvojeno od `users`). Prijava je na `/login`
e-adresom ili korisničkim imenom, admin sučelje na `/admin`.

**Novi admin preko GitHuba:**
1. Osoba se registrira na `/register`.
2. U repozitoriju: *Settings → Secrets and variables → Actions → Variables* dodaj ili uredi
   varijablu `ADMIN_EMAILS` (e-adrese odvojene zarezom), ili:
   `gh variable set ADMIN_EMAILS --repo FIPU-SPIN/HNM-deploy --body "ime@unipu.hr,drugi@unipu.hr"`
3. Pokreni deploy (*Actions → Deploy to naglasci.unipu.hr → Run workflow*) ili pričekaj sljedeći push.

`npm run seed:v2` (pokreće ga svaki deploy) za svaku e-adresu iz `ADMIN_EMAILS` stvori admina s
istom lozinkom kao korisnički račun; lozinke nikad ne idu u GitHub. Dok je e-adresa u varijabli,
svaki deploy je ponovno postavlja za admina – za trajno uklanjanje makni je iz varijable i
promijeni ulogu u `/admin/korisnici`.

Postojeći admin može i sam dodijeliti ulogu drugima u `/admin/korisnici`.
