# Security limitations

Reviewed on 27 December 2026 by reading the contract, server actions and migrations. This is not an
independent audit.

| ID | Limitation | Worst case | Today's limit | Needed before real value |
| --- | --- | --- | --- | --- |
| SL-1 | Operator approves the winner's wallet | Unclaimed reward taken | Testnet, 10 XLM per campaign, disclosed | Claim bound to a key the winner registered at entry |
| SL-2 | Lock limit does not bind the operator or multiple accounts | More than three locks | Operator balance | Per-organizer signatures on-chain |
| SL-3 | PRESSWIN builds the entry list | Entries added or left out before the freeze | Participants can check their entry ID; hash fixed after freeze | Entrant-signed entries |
| SL-4 | Claim eligibility comes from the database | Database admin points the draw record at another account before the claim | Verifier shows the true winning entry ID, but not who owns it | Same as SL-1 |
| SL-5 | One hot operator key on the web server, no rotation | Theft gives SL-1 on every open campaign and spends the operator balance | Testnet key; constructor is fixed, so replacing it means a new contract | Separate signing service or multisig; rotation |
| SL-6 | Operator can refuse to freeze or approve | No winner, or winner not paid; reward returns to PRESSWIN's recovery address | Deadlines are public | Permissionless freeze and claim |
| SL-7 | No rate limit on publishing or locking | Many X accounts drain the operator's test XLM | Three locks per account; refunds recover it after deadlines | Creator-funded rewards, rate limits |
| SL-8 | X accounts are not people | One person gets many entries | One entry per account | Eligibility rules or proof of personhood |
| SL-9 | Recovery key is a single key | Losing it strands refunded rewards | Testnet only | Multisig recovery |
| SL-10 | External services | drand, RPC, X or Supabase outage blocks steps; testnet reset erases records | Refund paths; evidence file saved by users | Monitoring, restore procedure |

Operational items seen in the production database on 27 December 2026, not changed: a function
`public.rls_auto_enable()` that is not in this repository can be executed by anonymous users
(review before release); leaked-password protection is off; whether the Email sign-up provider is
off was not checked. The terms page has no contact details yet.

Details of SL-1 and SL-2 follow.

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

## SL-3: only the organizer can freeze and draw in the app

**Status:** open. The app asks the contract to freeze and draw only when the organizer presses
the button, and that is also the only place the drawn result is saved for the winner's claim
screen. If the organizer never does it, no winner is paid and the reward can only return to
PRESSWIN's recovery address (7 days after closing if never frozen, 30 days after freezing if
never drawn). Calling the contract's finalize step directly does not give the winner a claim
screen. Participants are told this on the campaign page.

## Rewards are locked only for published, open campaigns

The server refuses to lock a draft or cancelled campaign, because a draft's terms can still be
edited. This check is in the app's server code, not in the database or the contract.

