#!/usr/bin/env bash
# Builds the image, starts the app with Postgres and Redis, exercises the API, the CLI and a restart,
# then stops everything and drops its data. Runs as its own Compose project, so a dev stack's data is safe.
set -euo pipefail

export COMPOSE_FILE=docker-compose.yml:compose/postgres.yml:compose/redis.yml
export COMPOSE_PROJECT_NAME="$(basename "$PWD" | tr '[:upper:]' '[:lower:]')-smoke"
base="http://localhost:${APP_PORT:-3000}"

docker compose up -d --build --wait
trap 'docker compose down -v' EXIT

curl -fsS "$base/health/ready" | grep -q '"status":"ok"'

location="$(curl -fsS -o /dev/null -w '%header{location}' -X POST "$base/api/items" \
  -H 'Content-Type: application/json' -d '{"name":"smoke"}')"
curl -fsS "$base$location" | grep -q '"name":"smoke"'
status="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$base/api/items" \
  -H 'Content-Type: application/json' -d '{"name":"   "}')"
[ "$status" = 400 ]

# The CLI inside the image sees both services and finds nothing left to migrate.
docker compose exec -T app node dist/cli/main.js migrate | grep -q 'Already up to date'
docker compose exec -T app node dist/cli/main.js config | grep -q '"REDIS_URL": "redis://redis:6379'

# The item survives a restart, so it is in Postgres and not in memory.
docker compose restart app >/dev/null
docker compose up -d --wait app
curl -fsS "$base/api/items" | grep -q '"name":"smoke"'

echo "smoke test passed: health, create, read back, validation, CLI and restart all behave"
