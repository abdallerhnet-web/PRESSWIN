#!/usr/bin/env bash
# Checks a running staging on localhost. Needs PUBLIC_URL. Called by staging.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE=http://localhost:8080
expect() { # path, status, label, curl options
  local path=$1 want=$2 label=$3; shift 3
  local got; got=$(curl -s -o /dev/null --path-as-is -w '%{http_code}' "$@" "$BASE$path")
  [[ "$got" == "$want" ]] || { echo "FAIL $label: $got"; exit 1; }
  echo "ok - $label ($got)"
}
expect / 200 "home page loads"
expect /login 200 "login page loads"
expect /rest/v1/profiles 404 "database API is not public"
expect /auth/v1/signup 404 "sign-up API is not public" -X POST
expect /auth/v1/admin/users 404 "admin API is not public"
expect /auth/v1/authorize/../../../rest/v1/profiles 404 "path tricks do not reach the database"
location=$(curl -s -o /dev/null -w '%{redirect_url}' "$BASE/auth/v1/authorize?provider=x")
encoded=$(node -p 'encodeURIComponent(process.env.PUBLIC_URL + "/auth/v1/callback")')
[[ "$location" =~ ^https://(x|twitter)\.com/ && "$location" == *"redirect_uri=$encoded"* ]] \
  || { echo "FAIL X redirect: ${location%%\?*}"; exit 1; }
echo "ok - login goes to X with the staging callback"
if grep -rqE "STELLAR_OPERATOR_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY" apps/web/.next/static; then
  echo "FAIL server secret referenced in browser code"; exit 1
fi
echo "ok - no server secret in browser code"
if [[ -n "${PLAYWRIGHT_DIR:-}" ]]; then node scripts/staging-login-check.cjs; fi
echo "PASS staging check"
if [[ "$PUBLIC_URL" == https://*.trycloudflare.com ]]; then bash scripts/tunnel-check.sh; fi