# PRESSWIN Spec v1.0: stage 0 audit and plan

Date: 1 January 2027. Code: `main` at `148e12e`. Nothing in production was changed by this audit.

**The Specification v1.0 document is not in the repository and was not attached.** This plan is
built from the implementation directive only. Campaign rules, fees, roles and dispute policy need
the specification before stage 2.

## 1. What exists

| Area | Today | Keep |
| --- | --- | --- |
| Gifting (draw) | Publish, lock, enter, freeze, draw, claim, refund, proof page, independent verifier | Yes, unchanged |
| Contract `presswin-core` | Testnet. Fixed 10 XLM, one funder (operator), one winner, refunds to one recovery wallet, no upgrade | Yes |
| Testing campaigns | Request, review, fee, funding record, publish, slots, evidence upload, review, payment record | Yes, funding part is manual |
| Admin | `admins` table; only admins publish or change giveaways | Yes |
| Creator dashboard | `/dashboard`: participants | Extend |
| Funder dashboard, contributions, organizations, disputes | None | Build |
| Login | X only | Extend |

### Flows and dependencies

- **Draw:** `chain-actions.ts` -> `lib/chain/campaign.ts` -> `packages/stellar` -> Soroban, then
  `campaign_chain` and `draws` written with the service-role key. Needs `PRESSWIN_CONTRACT_ID`,
  `STELLAR_OPERATOR_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and drand.
- **Entry:** `enter_giveaway()` in the database; requires an X account. Trigger
  `entries_require_funded` blocks entries without a lock (except legacy rows).
- **Testing:** `app/managed/actions.ts` -> `SECURITY DEFINER` functions. No blockchain.

## 2. Gaps against the directive

| # | Gap | Rule |
| --- | --- | --- |
| G1 | Testing rewards are "funded" because an admin typed an amount and reference. Nothing is held and payouts are manual | 11, 13 |
| G2 | Giveaways show the organizer's free-text reward (for example "200XLM") beside a 10 XLM lock. It is labelled unverified, but still advertised | 13 |
| G3 | Legacy giveaways accept entries with nothing locked | 13 |
| G4 | No community funding: the contract fixes the amount and the single funder | Funding model |
| G5 | Creating, entering and testing all require X. No email or wallet identity | Locked decisions |
| G6 | Only the organizer button freezes and draws | Auditable settlement |
| G7 | The operator key can redirect an unclaimed reward (`SECURITY_LIMITATIONS.md`, SL-1) | Blocks real value |
| G8 | A double tap can show "You have already entered" next to "You are entered" | Cosmetic |

## 3. Community funding design (needs approval: new contract)

`presswin-core` cannot take contributions, so add a second contract, `presswin-pool`. The existing
contract and its campaigns stay as they are.

- `create(id, target, funding_deadline, rules_hash, ...)`
- `contribute(id, funder, amount)`: the funder signs; the contract moves the asset and counts it.
  No X account or PRESSWIN account needed. Amount above the target is refused.
- A campaign is active only when the contract's total equals the target.
- `refund(id, funder)`: each funder gets their own money back if the target is missed, or if
  rewards are not distributed by the deadline. No admin can send it elsewhere.
- Settlement (one winner, or several approved testers) is designed after the specification.
  It must not repeat SL-1.

Funding status in the database is only a cache of what the server reads from the contract. A
client can never set it.

## 4. Identity and permissions

| Actor | Identity | Can |
| --- | --- | --- |
| Visitor | none | Browse, verify |
| Funder | Stellar wallet signature | Contribute, see and refund own contributions |
| Participant | X; email or wallet only where a campaign allows it | Enter, claim |
| Creator | X or email | Draft campaigns |
| Organization member | account plus role (owner, editor) | Manage that organization's campaigns |
| Admin | `admins` table | Approve and publish |

Risk: email and wallet accounts cost nothing to create, so allowing them in draws makes multiple
entries easy. Default: draws stay X only until you decide otherwise.

## 5. Database migration plan (additive only, staging first)

| Table or column | Purpose | Write access |
| --- | --- | --- |
| `wallet_links` | Wallet proven by signature | server |
| `organizations`, `organization_members` | Shared ownership | database functions |
| `funding_pools` | Contract, target, deadline, state read from chain | server |
| `contributions` | Unique transaction hash, funder, amount, ledger | server, confirmed only |
| `disputes` | Raised, reviewed, decided | database functions |
| `giveaways.funding_model` (default `presswin_demo`) | Keeps old rows valid | server |

Each migration has RLS tests and a rollback script. Production needs your approval each time.

## 6. Stages

| Stage | Output | Done when |
| --- | --- | --- |
| 1 | Fix G2 and G8 on a branch | Existing CI and testnet checks pass |
| 2 | `presswin-pool` contract | Unit and testnet tests: partial, full, over-funding, refunds, double refund |
| 3 | Funding tables and chain verification | RLS tests; fake and pending transactions never counted |
| 4 | Funding page and funder dashboard | Browser test on testnet |
| 5 | Testing campaigns funded from a pool | Payout and refund tested end to end |
| 6 | Wallet and email identity, organizations | Permission tests |
| 7 | Disputes, public verification, security docs, staging, production plan | Acceptance list passes |

## 7. Tests before any change

GitHub runs on `148e12e`: CI, staging check and testnet check all passed. They were not re-run on
this machine, which has no project packages.

Not tested anywhere on the live site: freeze, draw, claim, proof.

## 8. Live campaigns (read-only check, 1 January)

| Campaign | State |
| --- | --- |
| New Year Giveaway | Closed, legacy, nothing locked, 0 entries |
| NEW YEAR DROP | 10 XLM locked, closed, 0 entries. Returnable after 8 January, 8:59 Lagos |
| Game Testers Wanted! | 10 XLM locked, 1 entry, closes 7 January, 9:30 Lagos |

"Game Testers Wanted!" is a random draw, not a testing campaign: one person gets 10 test XLM, no
work is reviewed, and the page also shows "200XLM". A locked campaign cannot be edited or cancelled.

## 9. Decisions needed

1. Send the Specification v1.0.
2. Approve a second contract (section 3).
3. Community funding asset: test XLM only for now?
4. May draws accept email or wallet identities, or X only?
