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

## Not built yet
- Participants are not shown their own entry id, so they cannot check that they are in the list.
- There is no verifier that runs outside PRESSWIN's website.
- One winner only, with no redraw.

## What you still have to trust
- PRESSWIN and the organizer not to block real entries or add fake ones before the freeze.
- PRESSWIN to approve the winner's own wallet at claim time (see SECURITY_LIMITATIONS.md).
- The code and the contract id that PRESSWIN's website serves to the proof page.
- The drand operators not to collude.
- X accounts to stand for real people. They can be farmed.

The organizer decides whether to press freeze. If not, the reward can be returned after 7 days.
