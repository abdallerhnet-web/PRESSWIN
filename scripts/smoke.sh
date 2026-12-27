#!/usr/bin/env bash
# Starts the built app and checks that public routes load and the dashboard is guarded.
set -euo pipefail
cd "$(dirname "$0")/../apps/web"
# Server secrets must not be referenced by anything sent to browsers.
if grep -rqE "STELLAR_OPERATOR_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY" .next/static; then
  echo "Server secret referenced in browser code"
  exit 1
fi
PORT="${PORT:-3123}"
node_modules/.bin/next start -p "$PORT" &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do
  curl -fs "http://localhost:$PORT/" >/dev/null 2>&1 && break
  sleep 1
done

check() {
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT$1")
  echo "$code $1"
  [ "$code" = "$2" ]
}
for route in / /explore /giveaway/example /how-it-works /login /terms /privacy; do
  check "$route" 200
done
check /register 307
check /dashboard 307
check /create 307
