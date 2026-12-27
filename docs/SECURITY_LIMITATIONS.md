# Security limitations

## SL-1: the operator can redirect an unclaimed reward (blocks production)

**Status:** open. Accepted on 2026-12-27 for the Stellar Testnet hackathon
demonstration only. This is not approval for production, and PRESSWIN is not
fully trustless.

**Issue.** A winner is an entry, and entries carry no wallet or key. `claim` needs
the operator and the destination wallet to sign. Whoever holds the operator key
can sign as both, using its own wallet, during the claim window.
Test: `known_limit_operator_can_approve_its_own_wallet`.

**What it cannot do:** change the drawn entry, pay twice, claim after the window,
or claim without the destination's signature. Refunds go only to the recovery
address. The operator does build the entry list before it is frozen.

**Conditions of the demonstration:** testnet only; reward fixed at 10 test XLM per
campaign by the contract, funded by PRESSWIN; the limitation is shown to users.

**Required before any real-value reward:** bind the claim to something only the
winner holds, or an equivalent control, then get an independent audit.

## Can a claim be bound to the X account without a wallet at entry?

- **X itself: no.** X login is OAuth 2.0 without OpenID Connect, so there is no
  signed identity token a contract could check.
- **The login provider's token (Supabase): not enough.** A contract could check
  such a signature, but whoever administers the project can act as a user, so
  the trust moves without going away.
- **A passkey created at entry: the realistic option.** It is not a wallet. The
  app stores the passkey's P-256 public key with the entry, the frozen snapshot
  commits to (entry, key) pairs as a Merkle root, and `claim` verifies the
  winner's passkey signature over the destination (Soroban has secp256r1
  verification). The operator could then not redirect after the freeze.
  It would still not prove the key belongs to an X account: a dishonest operator
  could add its own entries before the freeze. Participants could check their own
  key in the published list. A lost passkey means the reward is refunded.
- **Web proofs (zkTLS):** would move trust to the proving service. Not evaluated
  in depth.

Not built for the hackathon: it changes the entry step, the snapshot and the contract.

## SL-2: the three-lock limit does not bind the operator

The contract enforces three active locks per organizer id, but the operator chooses the id, and
one person can register several X accounts. It limits accidental or app-level overuse of the
demo wallet, not a stolen operator key. See [SMART_CONTRACT.md](SMART_CONTRACT.md).
