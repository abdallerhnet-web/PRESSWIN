# Verify a draw yourself

`packages/stellar/verify-draw.mjs` is one file. It uses no PRESSWIN code, website or database.
It reads the campaign from Stellar testnet and the random number from drand.

1. Get the evidence file: proof page → **Download evidence**.
2. Put `verify-draw.mjs` and the file in an empty folder. With Node 22:

```bash
npm install @stellar/stellar-sdk@16 @noble/curves@1.9.7
node verify-draw.mjs evidence.json --entry YOUR_ENTRY_ID
```

It ends with `VERIFIED` (exit code 0) or `VERIFICATION FAILED` (exit code 1).

| Check | What it rules out |
| --- | --- |
| Campaign id belongs to the giveaway | Evidence from another giveaway |
| Contract uses drand quicknet (key pinned in the script) | A randomness source the operator controls |
| Rules hash | Rules changed after the lock |
| Entry list count, uniqueness and hash | Entries added, removed or swapped after the freeze |
| drand signature, verified locally | A made-up random number |
| Winner recomputed | A winner other than the one the numbers give |
| `--entry` | Your entry being left out |

## Check the contract's code too
Without this, you trust that the contract at that address runs the published code.

```bash
rustup target add wasm32v1-none
stellar contract build --locked --manifest-path contracts/presswin-core/Cargo.toml
node verify-draw.mjs evidence.json --wasm presswin_core.wasm
```

Use Stellar CLI 30.0.1. A different toolchain can produce different bytes, so a mismatch means
"investigate", and you should record the Rust version you used. Check out the commit that was
deployed.

## What it cannot show
- That the entry list was complete and honest **before** the freeze. Save your entry id and check it.
- That entry ids stand for real, distinct people.
- That the prize went to the winner's own wallet ([SL-1](SECURITY_LIMITATIONS.md)).
- That the contract id in the evidence is the one announced to entrants. Compare it.
- It depends on the public testnet RPC and drand being reachable. Testnet can be reset, and old
  records need restoring after about 115 days.
