# Testnet deployment (review before merging)

Do not merge `task-005-draw` into `main` until the configuration below is approved.

## Configuration

| Setting | Value |
| --- | --- |
| Network | Stellar testnet only (passphrase fixed in code) |
| Token | native test XLM |
| Reward | exactly 10 test XLM per campaign, enforced by the contract |
| Operator | public key 1 in `contracts/testnet-operator.txt` |
| Recovery | public key 2, a different account |
| Randomness | drand quicknet |

Vercel, **Production** environment, marked Sensitive:

| Variable | Value |
| --- | --- |
| `PRESSWIN_CONTRACT_ID` | from the deploy run |
| `STELLAR_OPERATOR_SECRET_KEY` | operator secret (S...) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key |

There is no network setting: the server library is fixed to testnet. Use new keys
that are never funded on mainnet. The recovery secret is never put in Vercel, GitHub or chat.

## Order

1. Deploy the contract (commit the two public keys; the workflow prints the ID).
2. Add the three variables in Vercel.
3. In Supabase SQL Editor, note the counts:
   `select (select count(*) from giveaways) as giveaways, (select count(*) from entries) as entries;`
4. Run `supabase/migrations/20261226180000_stellar_campaigns.sql` once.
5. Run the count again. Both numbers must be unchanged (unless someone entered in between).
6. Merge to `main`; Vercel deploys.
7. Test on two phones: create, lock, enter, freeze, draw, claim, verify.

## What the migration changes

- Adds `campaign_chain` (public read, server write) and `giveaways.legacy_unfunded`.
- Marks existing published giveaways as legacy, so they keep accepting entries.
- New giveaways accept entries only once funded; funded ones cannot be cancelled.
- Deletes nothing.

## Rollback

Reverting the app does not touch the contract or its funds. Revert the merge in
Vercel, keep the three variables, then run:

```sql
drop trigger entries_require_funded on public.entries;
drop trigger giveaways_keep_funded on public.giveaways;
```

Keep the table and columns: they hold the campaign records. List what is locked:

```sql
select c.contract_id, g.stellar_campaign_id, g.title
from campaign_chain c join giveaways g on g.id = c.giveaway_id
where c.claim_tx is null and c.refund_tx is null;
```

| State when reverted | How the reward is recovered |
| --- | --- |
| Locked, not frozen | Refund 7 days after closing |
| Frozen, not drawn | Anyone can finalize; otherwise refund 30 days after the drand round |
| Drawn, not claimed | Winner can claim only if the app is restored within 7 days; otherwise refund |

After the deadline anyone can call `refund`, with no key and no app: commit the
contract and campaign IDs to `contracts/testnet-refund.txt` on `task-005-draw`.
The reward goes to the recovery address only. Nothing refunds automatically.
The contract keeps campaign records for about 115 days; after that Stellar archives
them, and they must be restored before a refund.

## Who can deploy

`.github/workflows/deploy-testnet.yml` runs only on a push to `task-005-draw` that
changes `contracts/testnet-operator.txt`, so only people with write access. It has
read-only repository permission and no secrets, and pins its actions by commit.
