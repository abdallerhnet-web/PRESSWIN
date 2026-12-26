# Smart contract: presswin-core

Testnet only. Not audited. One prize, one winner per campaign, paid in the token
fixed at deployment (native XLM).

| Function | Signs | Allowed when | Effect |
| --- | --- | --- | --- |
| create_and_fund | operator | id unused, closes within 90 days | prize locked, rules hash committed, Funded |
| freeze | operator | Funded, closed, within 7 days of closing | entry snapshot and future drand round committed, Frozen |
| finalize | anyone | Frozen | drand signature verified on-chain, winner derived, Finalized |
| claim | recipient and operator | Finalized, within 7 days | prize paid once, Claimed |
| refund | operator | see below | prize returned to the funder |
| get, config | anyone | always | read |

The constructor fixes operator, token and drand key. There is no setter, admin
withdrawal or upgrade function.

## Funding
A campaign and its full prize are created in one transaction, so none exists
unfunded. On testnet the PRESSWIN wallet is the funder, not the organizer.

## Refunds, cancellation, unclaimed prizes
- No cancellation: a locked prize cannot be withdrawn early.
- Never frozen (including zero entries): refundable 7 days after closing.
- Unclaimed: refundable 7 days after the draw.
- Frozen but not drawn: not refundable; anyone can finalize at any later time.
- Failed payment: the whole transaction reverts and can be retried.
- Disputes: no on-chain arbitration or override exists.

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
- A lost operator key stops claims and refunds; funds then stay locked.
- The on-chain rules hash is only useful if the app publishes the hashed text.
