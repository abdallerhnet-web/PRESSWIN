
#!/usr/bin/env bash
# Waits for the public tunnel address and diagnoses failures.
# Passes only on HTTP 200 through normal DNS and verified TLS.

set -uo pipefail

host=${PUBLIC_URL#https://}
log="${RUNNER_TEMP:-/tmp}/tunnel.log"
err=$(mktemp)
code=000
rc=0

for attempt in $(seq 1 36); do
  code=$(curl -sS -o /dev/null \
    --connect-timeout 5 \
    --max-time 15 \
    -w '%{http_code}' \
    "$PUBLIC_URL/login" 2>"$err")
  rc=$?

  if [[ $rc == 0 && "$code" == 200 ]]; then
    echo "ok - tunnel serves the app (attempt $attempt)"
    exit 0
  fi

  echo "attempt $attempt: http=$code curl=$rc $(head -n 1 "$err")"

  if [[ $rc == 6 ]]; then
    sudo -n resolvectl flush-caches >/dev/null 2>&1 || true
  fi

  sleep 5
done

echo "--- diagnosis"

local_code=$(curl -s -o /dev/null --max-time 15 \
  -w '%{http_code}' http://localhost:8080/login)

if [[ "$local_code" != 200 ]]; then
  echo "FAIL application: localhost:8080/login returns $local_code"

elif ! pgrep -f 'cloudflared tunnel' >/dev/null; then
  echo "FAIL tunnel: cloudflared is not running"

elif ! grep -q 'Registered tunnel connection' "$log"; then
  echo "FAIL tunnel: cloudflared never connected to Cloudflare"

elif [[ $rc == 6 ]]; then
  ip=$(curl -s --max-time 5 \
    -H 'accept: application/dns-json' \
    "https://cloudflare-dns.com/dns-query?name=$host&type=A" \
    | jq -r '[.Answer[]? | select(.type == 1) | .data][0] // empty')

  if [[ -n "$ip" ]]; then
    direct=$(curl -s -o /dev/null --max-time 15 \
      --resolve "$host:443:$ip" \
      -w '%{http_code}' "$PUBLIC_URL/login")

    echo "FAIL runner DNS: public DNS has $host, this runner does not (direct request: $direct)"
  else
    echo "FAIL tunnel DNS: $host is not in public DNS"
  fi

else
  echo "FAIL public route: http=$code curl=$rc (app is fine locally, tunnel is connected)"
fi

echo "--- last tunnel log lines"
tail -n 30 "$log"

exit 1
