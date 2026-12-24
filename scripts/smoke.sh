#!/usr/bin/env bash
# Starts the built app and checks that every Task 001 route returns HTTP 200.
set -euo pipefail
cd "$(dirname "$0")/../apps/web"
PORT="${PORT:-3123}"
node_modules/.bin/next start -p "$PORT" &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do
  curl -fs "http://localhost:$PORT/" >/dev/null 2>&1 && break
  sleep 1
done

for route in / /explore /giveaway/example /create /dashboard /how-it-works; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT$route")
  echo "$code $route"
  [ "$code" = "200" ]
done
