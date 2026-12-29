#!/usr/bin/env bash
# Runs the built app against a local Supabase and a Stellar testnet contract.
# Needs: a running local Supabase, PRESSWIN_CONTRACT_ID, STELLAR_OPERATOR_SECRET_KEY,
# WINNER_SECRET and PLAYWRIGHT_DIR (a directory with playwright-core installed).
# Testnet and local database only.
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(supabase status -o env)"
[[ "$API_URL" =~ ^http://(127\.0\.0\.1|localhost): ]] || { echo "Refusing a non-local database"; exit 1; }
export API_URL ANON_KEY SERVICE_ROLE_KEY DB_URL
export NEXT_PUBLIC_SUPABASE_URL="$API_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
export EVIDENCE_PATH="${EVIDENCE_PATH:-$(mktemp -d)/evidence.json}"
export APP_URL=http://localhost:3124 NEXT_PUBLIC_APP_URL=http://localhost:3124
pnpm build --force
LOG="$(mktemp)"
(cd apps/web && exec node_modules/.bin/next start -p 3124) > "$LOG" 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -fs "$APP_URL/" >/dev/null 2>&1 && break
  sleep 1
done
pnpm --filter @presswin/web exec tsx --test test/testnet/app-flow.test.ts

# Server secrets must not be in anything sent to browsers, or in the server's own log.
cat "$LOG"
for secret in "$SUPABASE_SERVICE_ROLE_KEY" "$STELLAR_OPERATOR_SECRET_KEY" "$WINNER_SECRET"; do
  if grep -rqF -- "$secret" apps/web/.next/static "$LOG"; then echo "SECRET LEAKED to the client bundle or log"; exit 1; fi
done
echo "NO SECRETS in the client bundle or server log"
