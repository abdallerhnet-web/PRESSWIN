# Product blueprint

PRESSWIN lets creators, communities and brands run giveaways whose prize and draw can be checked.
Participants enter with a social account and need no wallet to enter.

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
| 003 | Campaigns and entries | Create, publish, enter, one entry per account, rate limits |
| 004 | Escrow contract (testnet) | Create, fund, refund with tests |
| 005 | Verifiable draw | Snapshot on-chain, drand verification, independent verifier |
| 006 | Claims | Winner address binding, payout, expiry |
| 007 | Hardening | External audit, abuse controls, legal review, then mainnet decision |

## Open decisions (needed early)
1. **Claiming without a wallet.** Entry needs no wallet; an on-chain prize needs an address. Guide the
   winner to create one, or create embedded or passkey wallets?
2. **First social provider.** Each has different API cost and rules on rewarding follows or reposts.
3. **Prize assets.** XLM only, or also USDC (winners then need a trustline for classic accounts).
4. **Legal scope.** Promotion and lottery rules differ by country and state. Get advice before real prizes.
5. **Fees.** Who pays network fees at claim time.
