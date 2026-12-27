#!/usr/bin/env bash
# Returns an expired reward to the recovery address, without the app. Refund is
# permissionless, so a temporary account pays the fee. The contract decides.
# Prints the state before and after and checks the recovery balance.
# Usage: scripts/refund-testnet.sh CONTRACT_ID CAMPAIGN_ID
set -euo pipefail
[[ "${1:-}" =~ ^C[A-Z2-7]{55}$ && "${2:-}" =~ ^[0-9a-f]{64}$ ]] || { echo "Usage: $0 CONTRACT_ID CAMPAIGN_ID"; exit 2; }
CONTRACT="$1" CAMPAIGN="$2"
HORIZON=https://horizon-testnet.stellar.org

XDG_CONFIG_HOME=$(mktemp -d)
export XDG_CONFIG_HOME
trap 'rm -rf "$XDG_CONFIG_HOME"' EXIT
stellar keys generate refunder --network testnet --fund
REFUNDER=$(stellar keys address refunder)

view() { stellar contract invoke --id "$1" --source refunder --network testnet --send=no -- "${@:2}"; }
TOKEN=$(stellar contract id asset --asset native --network testnet)
CONFIG=$(view "$CONTRACT" config)
RECOVERY=$(jq -r .recovery <<<"$CONFIG")
balance() { view "$TOKEN" balance --id "$RECOVERY" | tr -cd '0-9'; }

STATE=$(view "$CONTRACT" get --id "$CAMPAIGN")
STATUS=$(jq -r '.status | if type == "array" then .[0] else . end' <<<"$STATE")
# The earliest time the contract accepts a refund, by current state.
case "$STATUS" in
  Funded) DEADLINE=$(jq -r '.draw_deadline' <<<"$STATE") ;;
  Frozen) DEADLINE=$(( $(jq -r '.drand_genesis' <<<"$CONFIG") + ($(jq -r '.round' <<<"$STATE") - 1) * $(jq -r '.drand_period' <<<"$CONFIG") + 2592000 )) ;;
  Finalized) DEADLINE=$(jq -r '.claim_deadline' <<<"$STATE") ;;
  *) DEADLINE= ;;
esac
BEFORE=$(balance)
echo "Recovery address: $RECOVERY"
echo "Recovery balance before (stroops): $BEFORE"
echo "Campaign state: $STATUS"
[[ -z "$DEADLINE" ]] || echo "Refundable after: $(date -u -d "@$DEADLINE" '+%Y-%m-%d %H:%M:%S UTC')"

stellar contract invoke --id "$CONTRACT" --source refunder --network testnet --send=yes -- refund --id "$CAMPAIGN"

# The refunder's newest transaction is the refund just sent.
TX=$(curl -fsS "$HORIZON/accounts/$REFUNDER/transactions?order=desc&limit=1" | jq -r '._embedded.records[0].hash')
echo "Refund transaction: https://stellar.expert/explorer/testnet/tx/$TX"
echo "Successful on ledger: $(curl -fsS "$HORIZON/transactions/$TX" | jq -r .successful)"
AFTER=$(balance)
echo "Recovery balance after (stroops): $AFTER"
STATE=$(view "$CONTRACT" get --id "$CAMPAIGN")
grep -q Refunded <<<"$STATE" || { echo "CHECK FAILED: campaign is not marked Refunded"; exit 1; }
(( AFTER - BEFORE == 100000000 )) || { echo "CHECK FAILED: recovery balance did not rise by 10 XLM"; exit 1; }
echo "VERIFIED: 10 test XLM returned to $RECOVERY"
