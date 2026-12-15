#!/usr/bin/env bash
# Loads a few demo items through the API of the running stack (`make up` first).
# Going through the API means it works with either store, memory or Postgres.
set -euo pipefail

base="http://localhost:${APP_PORT:-3000}"

for name in "First item" "Second item" "Third item"; do
  curl -fsS -o /dev/null -X POST "$base/api/items" -H 'Content-Type: application/json' \
    -d "{\"name\":\"$name\"}"
done

echo "Seeded 3 items. List them: curl $base/api/items"
