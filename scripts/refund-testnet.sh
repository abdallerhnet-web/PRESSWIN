#!/usr/bin/env bash
# Returns an expired reward to the recovery address, without the app. Refund is
# permissionless, so a throwaway account pays the fee. The contract decides.
# Usage: scripts/refund-testnet.sh CONTRACT_ID CAMPAIGN_ID
set -euo pipefail
[[ "${1:-}" =~ ^C[A-Z2-7]{55}$ && "${2:-}" =~ ^[0-9a-f]{64}$ ]] || { echo "Usage: $0 CONTRACT_ID CAMPAIGN_ID"; exit 2; }
stellar keys generate refunder --network testnet --fund --overwrite
stellar contract invoke --id "$1" --source refunder --network testnet --send=yes -- refund --id "$2"
