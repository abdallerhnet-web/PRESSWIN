# Draw fairness

Implemented and run on Stellar testnet. The draw can be rechecked, but it is **not** trustless.

## Randomness
Source: the [drand](https://drand.love) public beacon (quicknet).

1. After closing, `freeze` records the entry list hash, the entry count and a **future** round. The
   contract requires the round to be published at least 60 seconds and at most one day later.
2. When the round is published, anyone can submit its signature to `finalize`.
3. The contract verifies the BLS12-381 signature against the drand public key fixed at deployment.
4. `seed = SHA-256(domain || contract || campaign id || entry list hash || signature)`.
5. One winner is picked with rejection sampling, so there is no modulo bias.

## Entry list
- Entry ids are random UUIDs. They are sorted and hashed together with the giveaway id and a version tag.
- The database blocks entry changes once a giveaway is frozen.
- The proof page publishes the sorted ids after freezing.

## Checking a draw
The proof page reads the campaign from Stellar and the round from drand, then checks in the browser that
the rules match their locked hash, the published list matches the frozen hash, the random number matches
drand and the recomputed winner matches the contract.

Each participant is shown their entry id on the giveaway page. The proof page offers an evidence
file, and [a standalone verifier](VERIFY_A_DRAW.md) checks it without PRESSWIN's website or code.

## Not built yet
- One winner only, with no redraw.
- Entry ids are shown, not signed: PRESSWIN could show a participant an id and later dispute it
  unless the participant saved it (for example as a screenshot).

## What you still have to trust
- PRESSWIN and the organizer not to block real entries or add fake ones before the freeze.
- PRESSWIN to approve the winner's own wallet at claim time (see SECURITY_LIMITATIONS.md).
- For the in-browser check, the code and contract id PRESSWIN's website serves. The standalone
  verifier removes the code part; compare the contract's code with your own build.
- The drand operators not to collude.
- X accounts to stand for real people. They can be farmed.

The organizer decides whether to press freeze. If not, the reward can be returned after 7 days.
