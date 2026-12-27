# Testnet deployment (review before merging)

Do not merge `task-005-draw` into `main` until the configuration below is approved.

## Configuration

| Setting | Value |
| --- | --- |
| Network | Stellar testnet only (passphrase fixed in code) |
| Token | native test XLM |
| Reward | 10 test XLM, fixed by the app (the contract accepts any amount the operator funds) |
| Operator | public key 1 in `contracts/testnet-operator.txt` |
| Recovery | public key 2, a different account |
| Randomness | drand quicknet |

Vercel, **Production** environment, marked Sensitive:

| Variable | Value |
| --- | --- |
| `PRESSWIN_CONTRACT_ID` | from the deploy run |
| `STELLAR_OPERATOR_SECRET_KEY` | operator secret (S...) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key |

`STELLAR_RPC_URL` is optional. The recovery secret is never put in Vercel, GitHub or chat.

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

Revert the merge in Vercel, then run:

```sql
drop trigger entries_require_funded on public.entries;
drop trigger giveaways_keep_funded on public.giveaways;
```

The added table and column are harmless to the old code. Locked test XLM stays in
the contract until its refund deadlines.
