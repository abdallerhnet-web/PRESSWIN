# Product blueprint

PRESSWIN lets creators, communities and brands run giveaways whose prize and draw can be checked.
Participants log in with X, the only production login, and need no wallet to enter.

Today PRESSWIN funds a fixed testnet reward; organizer funding is not built. This page is the direction,
not a list of what works. See the README.

## Users
- **Organizer:** funds a prize, sets rules, runs the campaign.
- **Participant:** signs in socially and enters once.
- **Winner:** proves ownership of the winning entry and claims.
- **Verifier:** anyone re-checking a draw.

## Milestones
Each needs approval before it starts.

| # | Milestone | Done when |
| --- | --- | --- |
| 001 | Foundation | Repo, routes, types, docs, contract skeleton; CI green |
| 002 | Accounts and data | Supabase Auth, migrations, Row Level Security with tests |
| 003 | X login | X is the only production login |
| 004 | Campaigns and entries | Publish, enter, one entry per account, organizer sees participants |
| 005 | Winner selection | Verifiable draw with an independent verifier |
| Later | Escrow, claims, rate limits, hardening | Testnet escrow, payout, abuse controls, audit, legal review |

## Open decisions (needed early)
1. **Claiming without a wallet.** Entry needs no wallet; an on-chain prize needs an address. Guide the
   winner to create one, or create embedded or passkey wallets?
2. **X follow or repost rules.** Not in the first version: each X API read is paid.
3. **Prize assets.** XLM only, or also USDC (winners then need a trustline for classic accounts).
4. **Legal scope.** Promotion and lottery rules differ by country and state. Get advice before real prizes.
5. **Fees.** Who pays network fees at claim time.
