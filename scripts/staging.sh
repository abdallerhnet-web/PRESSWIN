#!/usr/bin/env bash
# Free staging in GitHub Codespaces: local Supabase, its own testnet contract and
# the built app. Touches nothing in production. See docs/STAGING.md.
# Usage: bash scripts/staging.sh [--fresh]   (--fresh deploys a new contract)
# STAGING_SMOKE=1 starts everything, checks it and stops (used by CI).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
STATE="$HOME/.presswin-staging"
mkdir -p "$STATE/tools/bin" "$STATE/project/supabase"
chmod 700 "$STATE"
export PATH="$STATE/tools/bin:$STATE/tools/node_modules/.bin:$PATH"
[[ "${1:-}" == "--fresh" ]] && rm -rf "$STATE/contract" "$STATE/stellar"

: "${STAGING_X_CLIENT_ID:?Add it as a Codespaces secret, then restart the codespace (docs/STAGING.md)}"
: "${STAGING_X_CLIENT_SECRET:?Add it as a Codespaces secret, then restart the codespace (docs/STAGING.md)}"
export STAGING_X_CLIENT_ID STAGING_X_CLIENT_SECRET

if [[ -n "${CODESPACE_NAME:-}" ]]; then
  PUBLIC_URL="https://${CODESPACE_NAME}-8080.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
else
  PUBLIC_URL="${PUBLIC_URL:-http://localhost:8080}"  # a tunnel address may be passed in
fi
export PUBLIC_URL

echo "== Tools"
command -v supabase >/dev/null || npm install --prefix "$STATE/tools" --no-audit --no-fund supabase@3.8.0
if ! command -v stellar >/dev/null; then
  curl -fsSL "https://github.com/stellar/stellar-cli/releases/download/v30.0.1/stellar-cli-30.0.1-x86_64-unknown-linux-gnu.tar.gz" \
    | tar -xz -C "$STATE/tools/bin" stellar
fi
rustup target add wasm32v1-none
pnpm install --frozen-lockfile

echo "== Testnet contract"
export XDG_CONFIG_HOME="$STATE/stellar"
if [[ ! -f "$STATE/contract" ]]; then
  stellar contract build --locked --manifest-path contracts/presswin-core/Cargo.toml
  for name in operator recovery winner; do stellar keys generate "$name" --network testnet --fund --overwrite; done
  bash scripts/deploy-testnet.sh "$(stellar keys address operator)" "$(stellar keys address recovery)" | tee "$STATE/deploy.log"
  # deploy-testnet.sh uses its own temporary key directory, so ours is unaffected.
  sed -n 's/^PRESSWIN_CONTRACT_ID=//p' "$STATE/deploy.log" > "$STATE/contract"
fi
PRESSWIN_CONTRACT_ID=$(cat "$STATE/contract")
STELLAR_OPERATOR_SECRET_KEY=$(stellar keys secret operator)
export PRESSWIN_CONTRACT_ID STELLAR_OPERATOR_SECRET_KEY
unset XDG_CONFIG_HOME

echo "== Local database and login"
cp -r supabase/migrations "$STATE/project/supabase/"
cat > "$STATE/project/supabase/config.toml" <<CONFIG
project_id = "presswin-staging"

[auth]
site_url = "$PUBLIC_URL"
additional_redirect_urls = ["$PUBLIC_URL/auth/callback"]
enable_signup = true

# X is the only login, as in production.
[auth.email]
enable_signup = false

[auth.external.x]
enabled = true
client_id = "env(STAGING_X_CLIENT_ID)"
secret = "env(STAGING_X_CLIENT_SECRET)"
redirect_uri = "$PUBLIC_URL/auth/v1/callback"
email_optional = true
CONFIG
supabase stop --workdir "$STATE/project" >/dev/null 2>&1 || true
supabase start --workdir "$STATE/project" >/dev/null
supabase migration up --workdir "$STATE/project"
eval "$(supabase status --workdir "$STATE/project" -o env)"
export NEXT_PUBLIC_SUPABASE_URL="$API_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" NEXT_PUBLIC_APP_URL="$PUBLIC_URL"

echo "== App"
pnpm build --force
(cd "$ROOT/apps/web" && exec node_modules/.bin/next start -H 127.0.0.1 -p 3000) &
APP=$!
node scripts/staging-proxy.mjs &
PROXY=$!
trap 'kill "$APP" "$PROXY" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -fs http://localhost:8080/ >/dev/null 2>&1 && break
  sleep 1
done

if [[ "${STAGING_SMOKE:-}" == "1" ]]; then
  bash scripts/staging-check.sh
  exit 0
fi

if [[ -n "${CODESPACE_NAME:-}" ]]; then
  gh codespace ports visibility 8080:public -c "$CODESPACE_NAME" \
    || echo "Set it yourself: Ports tab -> 8080 -> Port visibility -> Public"
fi
echo
echo "Open staging:          $PUBLIC_URL"
echo "Add to your X app:     $PUBLIC_URL/auth/v1/callback"
echo "Staging contract:      https://stellar.expert/explorer/testnet/contract/$PRESSWIN_CONTRACT_ID"
echo "Keep this terminal open. Press Ctrl+C to stop."
wait
