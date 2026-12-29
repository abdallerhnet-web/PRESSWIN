# PRESSWIN

**Press. Enter. Win.** Giveaways where the draw can be checked, on Stellar.

PRESSWIN is community-funded reward infrastructure. The hackathon MVP focuses on **verifiable prize
campaigns**. Community funding is not built yet: the test reward comes from PRESSWIN.

Online giveaways usually ask people to trust the host: that a prize exists, that the winner was picked
fairly and that they were really in the draw. PRESSWIN records the rules, the entry list's fingerprint
and the random number on Stellar, so those claims can be checked.

**Stellar testnet only. Not audited. Nothing here has real value.**

## Two ways in

| Path | Who | What they do today |
| --- | --- | --- |
| **I'm participating** | Anyone with an X account | Enter with no wallet, get an entry ID, check the result. Only the winner needs a Stellar wallet |
| **I'm funding / creating** | Creators, communities, brands | Publish a reward campaign, lock the reward, freeze entries and draw, with a public proof page |

Today the locked reward is PRESSWIN's own 10 test XLM. Creators and communities cannot put in their own
funds yet ([what is incomplete](#incomplete-and-trusted-parts)).

## Try it in one minute: check a real draw

No accounts or keys. Node.js 22+ and pnpm 10:

```bash
pnpm install
node packages/stellar/verify-draw.mjs docs/evidence/2026-12-27-app-draw.json
```

It reads the campaign from Stellar testnet and the random number from drand, redoes the draw and ends
with `VERIFIED`. Change one entry ID in the file and it fails.

## How it works

```mermaid
flowchart LR
  P[Participant or creator] -->|X login| W[Next.js app]
  W --> D[(Supabase: giveaways and entries)]
  W -->|operator key, server only| C[Soroban contract on Stellar testnet]
  R[drand public randomness] --> C
  C -->|10 test XLM| Win[Winner's wallet]
  V[Anyone: verify-draw.mjs] --> C
  V --> R
```

| Step | What happens | Enforced by |
| --- | --- | --- |
| Create | The creator publishes a giveaway | Database |
| Fund | 10 test XLM is locked with a hash of the rules | Contract |
| Enter | One entry per X account, only after funding (except campaigns published before reward locking existed) | Database |
| Freeze | A hash of the entry list and a future drand round are recorded | Contract |
| Draw | The organizer starts it; the drand signature is verified and decides the winner | Contract |
| Claim | The winner signs with their own wallet; PRESSWIN approves that wallet | Contract |
| Return | An unfrozen, undrawn or unclaimed reward can go back to a fixed recovery address | Contract |

Each organizer can hold at most three locked rewards at once, enforced by the contract.
Details: [contract](docs/SMART_CONTRACT.md), [draw](docs/DRAW_FAIRNESS.md), [architecture](docs/ARCHITECTURE.md),
[testnet deployment](docs/TESTNET_DEPLOYMENT.md). Contract source: [contracts/presswin-core](contracts/presswin-core).

## Evidence on testnet

Recorded on 27 December 2026 by an automated browser test that ran the built app from publish to
verification ([workflow log](https://github.com/abdallerhnet-web/PRESSWIN/actions/runs/52162479995)):

- [Contract](https://stellar.expert/explorer/testnet/contract/CAZ4HMBSRMBL3ID4XIVCA2LI35UQXXZO4R64MOG2Q3NY3HJ4N4WFQMR5)
- [Fund](https://stellar.expert/explorer/testnet/tx/1a4221377bc3ca70cd167bed041ee02756c852cf261bce6d80ef9e6697d05ca6)
- [Freeze](https://stellar.expert/explorer/testnet/tx/0e6be0d3b027114cbaeeba7939282f0e28089dd01af812fa943e6ff30428116a)
- [Draw, drand signature verified on-chain](https://stellar.expert/explorer/testnet/tx/213cc971e82c5bb7416a16ec87b61ab1ca059e9db9c24c799d27c2e30ead3b20)
- [Claim](https://stellar.expert/explorer/testnet/tx/d73c0b080a97b1a63dd0369056588a57f3b0109a83863e9ea413637ef1eb8a49)

That contract was deployed for the test run. Earlier runs are kept in
[TESTNET_EVIDENCE.md](docs/TESTNET_EVIDENCE.md). The test uses email test users given X identities and
signs the claim with a test key; it does not cover the real X screen, the Albedo wallet window or phones.

## Verify a draw

Participants see their entry ID after entering. After the freeze, the proof page offers
**Download evidence**: the giveaway and campaign IDs, the committed rules and every entry ID. The
[standalone verifier](docs/VERIFY_A_DRAW.md) uses that file, Stellar and drand, with no PRESSWIN server:

```bash
node packages/stellar/verify-draw.mjs evidence.json --entry YOUR_ENTRY_ID
```

It checks the rules hash, the entry list hash, drand's signature and the winner calculation, and can
compare the deployed contract code with your own build (`--wasm`).

## How to run

### The whole app (staging)

The easiest way is GitHub Codespaces, which also works from a phone browser. It needs your own X app.
Follow [STAGING.md](docs/STAGING.md), then run one command:

```bash
bash scripts/staging.sh
```

It starts a local database, deploys its own testnet contract, builds the app and prints the address.
On your own Linux x86_64 machine the same command needs Docker, Node.js 22+, pnpm 10, Rust and the two
X variables below.

### Development

```bash
pnpm install
pnpm dev          # http://localhost:3000, needs apps/web/.env.local
pnpm typecheck && pnpm test
pnpm contract:test                     # needs Rust
pnpm contract:build                    # needs Stellar CLI (CI uses 30.0.1)
supabase start && bash scripts/e2e.sh  # database rules and app journeys, needs Docker and psql
```

The app builds with no variables; account pages then say they are not set up.

### Environment variables

Copy [.env.example](.env.example) to `apps/web/.env.local`. Never commit real values.

| Variable | Secret? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | No | Address of the app, used for the login return |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project address |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Publishable key, protected by Row Level Security |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | Server writes; bypasses Row Level Security |
| `PRESSWIN_CONTRACT_ID` | No | Deployed testnet contract |
| `STELLAR_OPERATOR_SECRET_KEY` | **Yes** | Signs lock, freeze, draw and claim approval. Testnet key only |
| `STAGING_X_CLIENT_ID` | No | Staging only: X app OAuth 2.0 client ID |
| `STAGING_X_CLIENT_SECRET` | **Yes** | Staging only: X app OAuth 2.0 client secret |

Staging fills in the first six itself. For your own hosted copy, see [DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Incomplete and trusted parts

**Not built**

- Creators cannot fund prizes. PRESSWIN's test wallet funds every reward, so this is not community
  funding. A prize a creator describes is not deposited or verified.
- The reward is fixed at 10 test XLM, one winner per campaign, no redraw.
- No mainnet, no audit, no rate limiting.
- Translations into Hausa, Nigerian Pidgin, French, Simplified and Traditional Chinese and Arabic have **not
  been checked by native speakers**. Terms and Privacy are in English only. English is the reference.

**You still have to trust PRESSWIN**

- It builds the entry list, so it could add or leave out entries before the freeze.
- It approves the winner's wallet. Whoever holds the operator key **could take an unclaimed reward**.

The full list is in [SECURITY_LIMITATIONS.md](docs/SECURITY_LIMITATIONS.md).

**Roadmap, none of it available yet:** community funding, stablecoins, rewards sent to X handles, gift cards,
NFTs and collectibles, other eligible assets where the law allows, and reviewed translations.

**Countdown and languages:** open campaigns count down to their closing time (display only: the server,
database and contract decide what is open). The interface is available in seven languages, with
right-to-left layout for Arabic. Text written by users is never translated.

**Public site:** https://presswin.vercel.app runs an earlier version with X login and entry but
**without** the Stellar steps.

## Layout

| Path | Contents |
| --- | --- |
| `contracts/presswin-core` | Soroban contract and tests |
| `apps/web` | Next.js app |
| `packages/stellar` | Contract calls, drand, verifier |
| `packages/draw-engine` | Entry list snapshot hashing |
| `packages/database`, `supabase` | Migrations, Row Level Security and tests |
| `scripts` | Staging, deployment, refunds, tests, rollback |

CI runs on every push and testnet checks run when the code changes, with no repository secrets:
[Actions](https://github.com/abdallerhnet-web/PRESSWIN/actions).

## Licence

[MIT](LICENSE)
