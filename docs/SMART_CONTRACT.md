# Smart contract: presswin-core

Testnet only. Not audited. Exactly 10 XLM, one winner per campaign, paid in the token
fixed at deployment (native XLM).

| Function | Signs | Allowed when | Effect |
| --- | --- | --- | --- |
| create_and_fund | operator | id unused, closes within 90 days | prize locked, rules hash committed, Funded |
| freeze | operator | Funded, closed, within 7 days of closing | entry snapshot and future drand round committed, Frozen |
| finalize | anyone | Frozen | drand signature verified on-chain, winner derived, Finalized |
| claim | recipient and operator | Finalized, within 7 days | prize paid once, Claimed |
| refund | nobody needed | a deadline has passed | prize to the recovery address |
| get, config | anyone | always | read |

The constructor fixes operator, recovery address, token and drand key. There is no setter, admin
withdrawal or upgrade function.

## Funding
A campaign and its full prize are created in one transaction, so none exists
unfunded. On testnet the PRESSWIN wallet is the funder, not the organizer.

## Refunds, cancellation, failures
Refunds go only to the recovery address, and anyone can trigger them.

| Case | What happens |
| --- | --- |
| Cancellation | Not possible once locked. The database also blocks it. |
| Never frozen, including no entries | Refundable 7 days after closing |
| Frozen, not drawn | Anyone can finalize; refundable 30 days after the drand round |
| Winner never claims | Refundable 7 days after the draw |
| Payout fails | Whole transaction reverts; retry within the claim window |

A lost operator key stops claims, but the prize still returns to the recovery
address. Losing the recovery key too would lose the prize. No on-chain disputes.

## Draw
drand quicknet. seed = SHA-256("presswin:draw:v1" || contract address XDR ||
campaign id || snapshot hash || signature). Block i = SHA-256(seed || i as u32
big-endian); the first 8 bytes are read big-endian, rejected if not below the
largest multiple of the entry count, else taken modulo the entry count.

## Trust limits
- The operator builds the entry list. The snapshot hash makes later changes
  visible but does not prove the list was complete or honest.
- The recipient's signature proves wallet control. That the wallet belongs to
  the winning X account is confirmed by the operator, who could approve another.
- The operator key holder can approve its own wallet as the winner's after a draw.
  It cannot change the drawn entry. Removing this needs a wallet or key committed at entry.
- The on-chain rules hash is only useful if the app publishes the hashed text.
