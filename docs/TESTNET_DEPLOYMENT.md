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

The limit is in the contract (`contracts/presswin-core/src/lib.rs`): any amount
other than 100,000,000 stroops fails with `BadAmount`, whoever calls it, and the
contract tests check this. It applies per campaign, not to the total across campaigns.

| Setting | Value |
| --- | --- |

Vercel, **Production** environment, marked Sensitive:

| Variable | Value |
| --- | --- |
| `PRESSWIN_CONTRACT_ID` | from the deploy run |
| `STELLAR_OPERATOR_SECRET_KEY` | operator secret (S...) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key |

There is no network setting: the server library is fixed to testnet. Use new keys
that are never funded on mainnet. The recovery secret is never put in Vercel, GitHub or chat.

## Order

1. Deploy the contract (see "Deploying" below; the run prints the ID).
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

See "Refunding after a deadline" below.

## Deploying

Nothing deploys on a normal push. Once, in the repository on GitHub:
Settings → Environments → New environment `testnet-deploy` → Required reviewers →
add yourself → Save. Leave "Prevent self-review" off, or you cannot approve your
own run. Do this first: GitHub otherwise creates the environment with no approval.

Each deployment:

1. Create `contracts/testnet-operator.txt` on branch `task-005-draw`: line 1 the
   operator G address, line 2 the recovery G address. Committing it deploys nothing.
2. Releases → Draft a new release → new tag `deploy-testnet-1` (then `-2`, ...),
   target `task-005-draw`, mark as pre-release, Publish.
3. Actions → "deploy testnet" → the waiting run → Review deployments → Approve.
4. Copy `PRESSWIN_CONTRACT_ID` from the run summary.

Check that the run summary's `config` shows your operator and recovery addresses.
Each run creates a new contract; campaigns locked in an older one stay there.

## Refunding after a deadline

| State | Refund accepted after |
| --- | --- |
| Funded (never frozen) | `draw_deadline`: closing time + 7 days |
| Frozen (never drawn) | drand round time + 30 days, where round time = 1692803367 + (round - 1) × 3 |
| Finalized (never claimed) | `claim_deadline`: draw time + 7 days |

Claimed and Refunded campaigns cannot be refunded. Anyone can send the refund;
the money can only go to the recovery address. Nothing refunds automatically.
Records are kept about 115 days; after that they must be restored first.

**From a phone:** create or edit `contracts/testnet-refund.txt` on `task-005-draw`
(line 1 contract ID, line 2 campaign ID) and commit. Open the "refund testnet" run.

**From a computer** with Stellar CLI 30, `jq` and `curl`, in the repository:

```bash
bash scripts/refund-testnet.sh CONTRACT_ID CAMPAIGN_ID
```

**By hand**, the command underneath:

```bash
stellar keys generate refunder --network testnet --fund
stellar contract invoke --id CONTRACT_ID --source refunder --network testnet -- get --id CAMPAIGN_ID
stellar contract invoke --id CONTRACT_ID --source refunder --network testnet --send=yes -- refund --id CAMPAIGN_ID
```

**Verifying.** The script prints the recovery address, the refund time, the
balance before and after and the transaction link, and ends with `VERIFIED` only
if the campaign reads `Refunded` and the recovery balance rose by 10 XLM. To check
independently:

- Open the transaction on stellar.expert: it must be successful and show a
  10 XLM transfer from the contract to the recovery address.
- `https://horizon-testnet.stellar.org/transactions/TX_HASH` shows `"successful": true`.
- `stellar contract invoke --id CONTRACT_ID --source refunder --network testnet --send=no -- config`
  shows the `recovery` address. Compare it with the one you generated.

`Error(Contract, #6)` means too early; `#5` means the state cannot be refunded.

A successful refund has been tested in contract unit tests, not on testnet,
because the shortest real deadline is 7 days.

## Keys used by the workflows

The deployer and refunder are temporary testnet accounts with no authority over
the contract. The scripts keep their keys in a temporary directory that is deleted
on exit, never print them, and the workflows upload no artifacts and use no cache.
GitHub discards the runner after the job. No operator or recovery secret is ever
given to GitHub.

## Who can deploy

Only someone with write access can push a `deploy-testnet-*` tag, and with the
reviewer rule only you can approve the run. The workflow has read-only repository
permission and no secrets, and pins its actions by commit.
