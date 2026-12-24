# Smart contract: presswin-core

Skeleton only. Every function returns `NotImplemented`.

| Function | Caller | Allowed when | Effect (planned) |
| --- | --- | --- | --- |
| create_campaign | organizer | id unused | status Created |
| fund_prize | organizer | Created, before closes_at | escrow in, Funded |
| freeze_entries | operator | Funded, after closes_at | commit snapshot and round, Frozen |
| finalize_draw | anyone | Frozen, round published | verify, pick winners, Finalized |
| claim_prize | winner | Finalized, before claim_deadline | pay one position once |
| refund_prize | organizer | see Refunds | return unpaid escrow |
| get_campaign, get_winner | anyone | always | read |

## Escrow
- Contract holds the tokens. No admin or operator withdrawal path.
- `require_auth` on every state change that acts for a party; checked arithmetic.
- Update state before transferring; each position pays once.
- Allow-list token contracts. Extend storage TTL past the claim deadline.
- Prize split across positions must be explicit, with no rounding remainder.
  The skeleton has a single `prize_amount`; per-position amounts must be settled before escrow work.

## Refunds
Allowed only if: not frozen by `draw_deadline`, or (after `claim_deadline`) for unclaimed positions.
A funded campaign with zero eligible entries refunds after `draw_deadline`.
Once frozen, the organizer cannot cancel. Anyone can still finalize if the operator disappears.
`draw_deadline` must not let a refund race a finalizable draw: once frozen, finalize stays available.

## Claim binding (unresolved)
Winners are entries, not wallet addresses, so the contract cannot authenticate them alone.
Planned v1: the operator signs (network, contract, campaign, position, recipient) and the recipient
also authorizes. This trusts the operator, who could redirect a prize. Alternative to evaluate:
each participant commits to a passkey at entry time.

## Upgrades
Decide before mainnet: immutable, or upgradeable with a timelock and published notice.
An unrestricted upgrade key would override every escrow guarantee.
