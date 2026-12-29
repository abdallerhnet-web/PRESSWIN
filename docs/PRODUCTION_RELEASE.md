# Production release plan

**Not authorized and not executed.** "Production" means the public website. Stellar stays on
**testnet** with 10 test XLM. Nothing here uses real money.

## What a release would change in production

Nothing below has been done. Each needs your approval.

| # | Action | Where | Can it be undone? |
| --- | --- | --- | --- |
| 1 | Add 3 server variables | Vercel Production | Yes, delete them |
| 2 | Run migration `20261226180000` | Production Supabase | Triggers yes (rollback script). Table and column stay |
| 3 | Merge `task-005-draw` into `main` (deploys the site) | GitHub and Vercel | Yes: Instant Rollback plus revert. Git history keeps both |
| 4 | Add any missing security setting (Email sign-up off) | Production Supabase | Yes |
| 5 | Users create giveaways and locks on testnet | Live site | **No.** Records stay on Stellar testnet and in the database |

No mainnet funds are involved. Deploying the testnet contract and creating testnet accounts do not
touch production. Staging does not either, **except** if you add its callback URL to the production X
app ([STAGING.md](STAGING.md)), which is removable.

## Before release day
- [ ] The staging test checklist in [STAGING.md](STAGING.md) passes on a phone.
- [ ] `public.rls_auto_enable()` has been reviewed.
- [ ] CI and `testnet check` pass on the exact commit to be released.
- [ ] Owner gives written approval to release.
- [ ] Two new testnet accounts (operator, recovery), funded by Friendbot. Secrets never shared.
- [ ] `contracts/testnet-operator.txt` holds the two public G addresses.
- [ ] GitHub environment `testnet-deploy` created with you as required reviewer.
- [ ] Contract deployed by tag `deploy-testnet-1`; its `config` shows your two addresses.
- [ ] Vercel **Production** has `PRESSWIN_CONTRACT_ID`, `STELLAR_OPERATOR_SECRET_KEY`,
      `SUPABASE_SERVICE_ROLE_KEY`, all marked Sensitive. Add them **before** merging,
      because merging deploys.
- [ ] Supabase email sign-up is off (X is the only login).

## Migration review: `20261226180000_stellar_campaigns.sql`

| Change | Effect on live data | Risk |
| --- | --- | --- |
| New table `campaign_chain` with RLS | None | Fails if run twice |
| Column `giveaways.legacy_unfunded` | Published giveaways set to `true` | Low |
| Trigger `entries_require_funded` | New giveaways need a lock before entries | **Old app cannot take entries on giveaways published after this** |
| Trigger `giveaways_keep_funded` | Funded giveaways cannot be cancelled | Low |

No `delete`, `drop` or change to existing columns. CI applies it over existing giveaways and
entries, and also tests the rollback (`scripts/migration-upgrade.sh`).

Run it in the SQL Editor as one selection, once. Production's migrations were applied by hand,
so do not use `supabase db push`.

## Second migration: `20261229090000_managed_campaigns.sql` (requests and testing campaigns)

Adds tables, functions, a private `evidence` storage bucket and admin-only publishing. It changes
and deletes no existing row. It needs no new server variable.

- Run it in the SQL Editor after `20261226180000`, after the backup, as one selection, once.
- **From then on only admins can publish or change a giveaway**, including ones already published.
  The old app's publish form is refused for everyone else. Entering is not affected.
- Right after it, add the first admin (the owner's profile ID, found in `public.profiles`):
  `insert into public.admins (user_id) values ('<profile id>');`
- Rollback: `scripts/rollback/20261229090000_down.sql` lets organizers publish again. It deletes
  no data.

There is no lint step: the repository has no linter configured.

## Backup (before the migration)
Do not count on an automatic backup on the free plan. In the SQL Editor run this, export the
result, and keep the file private. **Never commit it or paste it in chat: it holds user data.**

```sql
select jsonb_build_object(
  'taken_at', now(),
  'profiles',   (select coalesce(jsonb_agg(t), '[]') from public.profiles t),
  'organizers', (select coalesce(jsonb_agg(t), '[]') from public.organizers t),
  'giveaways',  (select coalesce(jsonb_agg(t), '[]') from public.giveaways t),
  'entries',    (select coalesce(jsonb_agg(t), '[]') from public.entries t),
  'draws',      (select coalesce(jsonb_agg(t), '[]') from public.draws t)
) as backup;
```

It covers app tables, not login accounts, which this migration does not touch. It is a record to
repair from by hand, not a one-click restore.

## Release (about 15 minutes, at a quiet time)
1. [ ] Note the current production deployment in Vercel (on 27 Dec: `dpl_FvgFM5GNbGv5gqovBoc9AnxozKZw`).
2. [ ] Take the backup. Note:
       `select (select count(*) from giveaways), (select count(*) from entries);`
3. [ ] Run the migration.
4. [ ] Run the count again: unchanged, unless someone entered meanwhile.
5. [ ] Merge `task-005-draw` into `main` **immediately**. Until the new app is live, the old one
       cannot take entries on a giveaway published in this gap.
6. [ ] Wait for the Vercel deployment to be Ready.
7. [ ] Two phones: X login, create, lock, enter, see entry ID, freeze, draw, claim in Albedo,
       download evidence, verify.
8. [ ] Stop and roll back if login, entry or lock fails.

## Rollback
Order matters. The old app **and** the new triggers together break entries on new giveaways.

1. Vercel → Deployments → the earlier deployment → **Instant Rollback**. Afterwards Vercel may stop
   assigning new deployments to the domain until you promote one.
2. SQL Editor: run `scripts/rollback/20261226180000_down.sql`. It deletes no data.
3. Revert the merge on `main` so the next push does not redeploy it.
4. Keep the three variables and the new table: they are needed to recover locked test XLM.
5. Releasing again: run `scripts/rollback/20261226180000_reapply.sql`, not the migration.

Funds are in the contract and unaffected by a rollback.

| State when rolled back | How the reward is recovered |
| --- | --- |
| Locked, not frozen | Refund 7 days after closing |
| Frozen, not drawn | Anyone can finalize; otherwise refund 30 days after the drand round |
| Drawn, not claimed | Claim only if the app is restored within 7 days; otherwise refund |

Refund steps: [TESTNET_DEPLOYMENT.md](TESTNET_DEPLOYMENT.md#refunding-after-a-deadline).

## Not tested
Instant Rollback, the production backup query and the real X and Albedo screens have not been run.
