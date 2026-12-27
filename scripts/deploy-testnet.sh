#!/usr/bin/env bash
# Deploys the contract to Stellar testnet for a given operator and recovery
# address. A temporary deployer pays and gets no control over the contract. Its
# key lives only in a temporary directory that is removed when the script ends.
# Usage: scripts/deploy-testnet.sh OPERATOR_G RECOVERY_G
set -euo pipefail
OPERATOR="${1:-}" RECOVERY="${2:-}"
for KEY in "$OPERATOR" "$RECOVERY"; do
  [[ "$KEY" =~ ^G[A-Z2-7]{55}$ ]] || { echo "Not a public key"; exit 1; }
  # A refund to an account that does not exist would fail, so check both now.
  curl -fsS -o /dev/null "https://horizon-testnet.stellar.org/accounts/$KEY" \
    || { echo "Account not found on testnet (create it with Friendbot): $KEY"; exit 1; }
done
[[ "$OPERATOR" != "$RECOVERY" ]] || { echo "Operator and recovery must differ"; exit 1; }

XDG_CONFIG_HOME=$(mktemp -d)
export XDG_CONFIG_HOME
trap 'rm -rf "$XDG_CONFIG_HOME"' EXIT
stellar keys generate deployer --network testnet --fund
# Fail if the CLI stored the key anywhere other than the temporary directory.
find "$XDG_CONFIG_HOME" -name deployer.toml | grep -q . || { echo "Deployer key is outside the temporary directory"; exit 1; }

DRAND_KEY=03cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a01a714f2edb74119a2f2b0d5a7c75ba902d163700a61bc224ededd8e63aef7be1aaf8e93d7a9718b047ccddb3eb5d68b0e5db2b6bfbb01c867749cadffca88b36c24f3012ba09fc4d3022c5c37dce0f977d3adb5d183c7477c442b1f04515273
TOKEN=$(stellar contract id asset --asset native --network testnet)
ID=$(stellar contract deploy --wasm contracts/presswin-core/target/wasm32v1-none/release/presswin_core.wasm \
  --source deployer --network testnet -- --operator "$OPERATOR" --recovery "$RECOVERY" --token "$TOKEN" \
  --drand_key "$DRAND_KEY" --drand_genesis 1692803367 --drand_period 3)
echo "PRESSWIN_CONTRACT_ID=$ID"
echo "https://stellar.expert/explorer/testnet/contract/$ID"
# Read the settings back from the chain for review.
stellar contract invoke --id "$ID" --source deployer --network testnet --send=no -- config
