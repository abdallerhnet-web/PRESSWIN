# PRESSWIN

**Press. Enter. Win.** Transparent giveaways on Stellar.

## Status

Task 001 (foundation) only. There is no sign-in, database, giveaway creation, entry, draw or payout.
The contract is a skeleton that refuses every call.

## Requirements

- Node.js 22+
- pnpm 10 (`corepack enable`)
- For the contract: Rust 1.91+, `rustup target add wasm32v1-none` and [Stellar CLI](https://github.com/stellar/stellar-cli) 25.2.0+ (CI uses 30.0.1)

## Install and develop

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm typecheck
pnpm test
pnpm build && pnpm smoke
pnpm contract:test
pnpm contract:build
```

No environment variables are needed yet. Later, copy `.env.example` to `apps/web/.env.local`.

## Without a computer

Push this repository to GitHub. The workflow in `.github/workflows/ci.yml` installs, type-checks,
tests, builds, checks every route and compiles the contract. Read the result in the Actions tab.

## Layout

| Path | Contents |
| --- | --- |
| `apps/web` | Next.js app |
| `packages/shared` | Domain types |
| `packages/draw-engine` | Entry snapshot hashing (no winner selection yet) |
| `packages/database` | Supabase client factory |
| `packages/stellar` | Network config and RPC client |
| `contracts/presswin-core` | Soroban contract skeleton |
| `docs` | Design documents |
