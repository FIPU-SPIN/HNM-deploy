#!/usr/bin/env bash
# Deploy the latest origin/main on naglasci.unipu.hr.
# Run by the self-hosted GitHub Actions runner (.github/workflows/deploy.yml),
# or by hand on the server:  bash ~/HNM-deploy/scripts/deploy.sh
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/HNM-deploy}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

cd "$APP_DIR"

OLD=$(git rev-parse HEAD)
git fetch --quiet origin main
git reset --hard origin/main   # .env files are git-ignored and untouched
NEW=$(git rev-parse HEAD)
echo "Deploying $OLD -> $NEW"

changed() { [ "$OLD" != "$NEW" ] && ! git diff --quiet "$OLD" "$NEW" -- "$@"; }

# Backend dependencies
if changed backend/package.json backend/package-lock.json || [ ! -d backend/node_modules ]; then
  (cd backend && npm ci --omit=dev)
fi

# Re-seed quizzes only when the seed files changed (seeds replace quiz questions,
# user results are left alone). Back up the DB first.
if changed backend/seeds backend/quiz_models.js; then
  mkdir -p "$BACKUP_DIR"
  MONGO_URI=$(grep '^MONGO_URI=' backend/.env | cut -d= -f2-)
  mongodump --quiet --uri="$MONGO_URI" --gzip \
    --archive="$BACKUP_DIR/naglasci-$(date +%F-%H%M%S)-${OLD:0:7}.archive.gz"
  ls -1t "$BACKUP_DIR"/naglasci-*.archive.gz | tail -n +21 | xargs -r rm --
  (cd backend && npm run seed)
fi

# v2 quizzes for the new frontend: only adds quizzes whose slug is missing, never overwrites admin edits
(cd backend && npm run seed:v2)

# Frontend runtime config (.env.local is git-ignored and survives deploys).
# The new frontend reads data through the Express API; add the defaults once if missing.
FRONT_ENV=frontend/.env.local
BACK_PORT=$(grep '^PORT=' backend/.env 2>/dev/null | cut -d= -f2 || true)
touch "$FRONT_ENV"
grep -q '^BACKEND=' "$FRONT_ENV" || echo "BACKEND=express" >> "$FRONT_ENV"
grep -q '^BACKEND_URL=' "$FRONT_ENV" || echo "BACKEND_URL=http://127.0.0.1:${BACK_PORT:-5000}" >> "$FRONT_ENV"

# Frontend: install + production build
if changed frontend/package.json frontend/package-lock.json || [ ! -d frontend/node_modules ]; then
  (cd frontend && npm ci)
fi
# Turbopack keeps a build cache in .next/cache that can replay old errors (e.g. a native
# module that was missing on an earlier run), so always build from a clean cache.
rm -rf frontend/.next/cache
(cd frontend && npm run build)

systemctl --user restart naglasci-backend naglasci-frontend

# Health check
for i in $(seq 1 30); do
  if curl -fs -o /dev/null http://127.0.0.1:3000/ && curl -fs -o /dev/null http://127.0.0.1:5000/; then
    echo "Deployed $NEW"
    exit 0
  fi
  sleep 2
done
echo "Health check failed" >&2
systemctl --user status naglasci-backend naglasci-frontend --no-pager -n 20 >&2 || true
exit 1
