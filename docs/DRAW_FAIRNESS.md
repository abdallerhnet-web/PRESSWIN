# Draw fairness (planned design, not implemented)

Only snapshot hashing exists today. No winner is ever selected. The draw is **not** trustless.

## Randomness
Source: the [drand](https://drand.love) public beacon (quicknet).

1. After closing, `freeze_entries` records the snapshot hash, entry count and a **future** round.
   The contract must reject a round whose publish time is not safely after the current ledger time.
2. When the round is published, anyone can submit its signature to `finalize_draw`.
3. The contract verifies the BLS12-381 signature against a pinned drand public key using Soroban host
   functions. This must be proven with drand test vectors, including cost limits, before use.
4. `seed = SHA-256(domain || contract || campaign_id || snapshot_hash || signature)`.
5. Winners are picked with rejection sampling (no modulo bias), without replacement.

Rejected: server random numbers, organizer-chosen seeds, and ledger timestamp or sequence.

## Entry snapshot requirements
- Versioned, canonical ordering; fixed count; recorded on-chain before the round exists.
- Publish the list as pseudonymous ids so anyone can recompute the hash.
- Give each participant a receipt id to check they are included.
- Ids must be random, not derived from social handles.
- A Merkle root is the planned upgrade so a claim can prove which entry sits at a winning index.
  The current v1 flat hash cannot be checked efficiently on-chain.

## Winner eligibility
- Rules are published before entries open and do not change afterwards.
- Eligibility is decided **before** freeze. Disqualifying after the draw would allow rerolling.
- If a winner cannot claim, the prize is refunded. No redraw.
- Organizers and their staff are excluded by rule.

## What you still have to trust
- PRESSWIN and the organizer not to block real entries or add fake ones before freeze.
- The drand operators not to collude.
- Anti-abuse checks: social accounts can be farmed.
- Whoever confirms that a claiming address belongs to the winning entry (see SMART_CONTRACT.md).
