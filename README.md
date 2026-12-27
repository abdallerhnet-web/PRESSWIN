# PRESSWIN

**Press. Enter. Win.** Giveaways on Stellar where the draw can be checked.

People enter with their X account and need no wallet. A Soroban contract holds the reward, verifies a
public random number and pays the winner once.

**Stellar testnet only. Not audited. Nothing here has real value.**

## How a campaign works

| Step | What happens | Where it is enforced |
| --- | --- | --- |
| Create | An organizer publishes a giveaway | Database |
| Fund | 10 test XLM is locked, with a hash of the rules | Contract |
| Enter | One entry per X account, only after funding | Database |
| Freeze | A hash of the entry list and a future drand round are recorded | Contract |
| Draw | The drand signature is verified and decides the winner | Contract |
| Claim | The winner signs with their own wallet; PRESSWIN approves that wallet | Contract |
| Verify | Anyone recomputes the result from the public proof page, or [without the website](docs/VERIFY_A_DRAW.md) | Browser or Node |

Each organizer can hold at most three locked rewards at once, enforced by the contract.

Rewards that are not frozen, drawn or claimed in time can be returned to a fixed recovery address.

## What is and is not true today

- PRESSWIN's test wallet funds every reward. **Organizers cannot fund prizes yet**, so this is not
  community funding. A prize an organizer describes is not deposited or verified.
- The reward is fixed at 10 test XLM, with one winner per campaign.
- **The draw is not trustless.** PRESSWIN builds the entry list and approves the winner's wallet. Whoever
  holds the operator key could take an unclaimed reward
  ([SL-1](docs/SECURITY_LIMITATIONS.md)).
- The public site, https://presswin.vercel.app, runs an earlier version with X login and entry but
  **without** the Stellar steps.

## Evidence on testnet

An automated browser test ran the built app from publish to verification on 27 December 2026, on a
contract deployed only for that run ([workflow log](https://github.com/abdallerhnet-web/PRESSWIN/actions/runs/52122542484)).

- [Contract](https://stellar.expert/explorer/testnet/contract/CC2YQ2MS3Y5HAEBOWNQRYRRSJHBSE6OOJ2W3NZ2P75H7LRA5OCZ6BLUT)
- [Fund](https://stellar.expert/explorer/testnet/tx/cf60657106ef28aa115fd1d9cd5d7e93055a9bff2719c45c1420d26160921c99)
- [Freeze](https://stellar.expert/explorer/testnet/tx/8108db2b941ec3f56e196db674f70a2d0082735328f0e3d0a91226d94d77324c)
- [Draw, with drand verified on-chain](https://stellar.expert/explorer/testnet/tx/c72356f06a6e0b3c0fb23f6ecb93ca7164fb9d50a084d77ee51d4abd2dbf083e)
- [Claim](https://stellar.expert/explorer/testnet/tx/5a06ad46b590a6738f7d107aedf8fd485a34acc976fc95b46a9fc1c2ec08591c)

The full output is kept in [TESTNET_EVIDENCE.md](docs/TESTNET_EVIDENCE.md).

The test uses email test users given X identities and signs the claim with a test key. It does not
cover the real X login screen, the Albedo wallet window or phones.

## Run the checks

No computer is needed to read the results: every push runs `CI`, and code changes pushed to
`task-005-draw` also run `testnet check`. Neither uses any repository secret. See the
[Actions tab](https://github.com/abdallerhnet-web/PRESSWIN/actions).

On a computer you need Node.js 22+, pnpm 10, Docker, the Supabase CLI, `psql`, Rust 1.91+ with the
`wasm32v1-none` target and Stellar CLI (CI uses 30.0.1).

```bash
pnpm install
pnpm typecheck && pnpm test
pnpm contract:test && pnpm contract:build
supabase start
bash scripts/e2e.sh        # database rules and app journeys, no Stellar
```

The browser test on testnet is `scripts/app-testnet.sh`. The `app` job in
[testnet-check.yml](.github/workflows/testnet-check.yml) shows every step needed before it.

`pnpm dev` starts the app at http://localhost:3000. Logging in needs your own X app and Supabase
project; see [DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Layout

| Path | Contents |
| --- | --- |
| `contracts/presswin-core` | Soroban contract and tests |
| `apps/web` | Next.js app |
| `packages/stellar` | Contract calls, drand and draw verification |
| `packages/draw-engine` | Entry list snapshot hashing |
| `packages/database`, `supabase` | Migrations, Row Level Security and tests |

More: [contract](docs/SMART_CONTRACT.md), [draw fairness](docs/DRAW_FAIRNESS.md),
[architecture](docs/ARCHITECTURE.md), [security limits](docs/SECURITY_LIMITATIONS.md),
[testnet deployment](docs/TESTNET_DEPLOYMENT.md).

## Licence

[MIT](LICENSE)
