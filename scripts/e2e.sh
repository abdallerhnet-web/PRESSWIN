#!/usr/bin/env bash
# Needs a running local Supabase. Builds the app against it and tests the auth forms.
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/migration-upgrade.sh
eval "$(supabase status -o env)"
export API_URL ANON_KEY SERVICE_ROLE_KEY DB_URL
pnpm --filter @presswin/database test:integration

export NEXT_PUBLIC_SUPABASE_URL="$API_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY"
export APP_URL=http://localhost:3124 NEXT_PUBLIC_APP_URL=http://localhost:3124
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
pnpm build --force
(cd apps/web && exec node_modules/.bin/next start -p 3124) &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -fs "$APP_URL/" >/dev/null 2>&1 && break
  sleep 1
done
pnpm --filter @presswin/web test:e2e
