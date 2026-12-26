# PRESSWIN

**Press. Enter. Win.** Transparent giveaways on Stellar.

## Status

Tasks 001 to 005: foundation, database, X login, giveaway creation and entry, and a testnet prize lock, draw,
claim and proof page. Testnet only and not audited.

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

The app builds without environment variables; account pages then say they are not set up.

## Supabase and X setup (hosted, works from a phone browser)

X is the only production login.

1. **Supabase project:** create one at https://supabase.com/dashboard.
2. **Migrations:** in SQL Editor, run each file in `supabase/migrations/` once, in name order.
3. **Callback URL:** Authentication, Providers, X / Twitter (OAuth 2.0) shows
   `https://<project-ref>.supabase.co/auth/v1/callback`.
4. **X app:** at https://developer.x.com create an app and set up user authentication: type Web App,
   that callback URL, website `<app address>`, terms `<app address>/terms`, privacy `<app address>/privacy`,
   and turn on "Request email from users". Copy the OAuth 2.0 Client ID and Client Secret.
5. **Supabase provider:** enable X / Twitter (OAuth 2.0), paste the Client ID and Secret, and turn on
   "Allow users without email". The secret goes nowhere else.
6. **Turn off the Email provider.** Otherwise accounts can be made through the API without X.
7. **Auth URLs:** set Site URL to the app address and add `<app address>/auth/callback` to Redirect URLs.
8. **App variables** (`apps/web/.env.local` or the host), then rebuild:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key, never the secret key)
   and `NEXT_PUBLIC_APP_URL`.

## Testing authentication

Manual: continue with X, check the dashboard shows your handle, log out, confirm `/dashboard` sends you
to `/login`.

Automated (Docker, Supabase CLI and `psql` needed; CI runs this on every push):

```bash
supabase start
bash scripts/e2e.sh
```

This tests a local Supabase with email test users given X identities. It does not log in to real X and
does not test your hosted project.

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

## Stellar testnet (Task 005)

1. Run any new file in `supabase/migrations/` in the Supabase SQL Editor before deploying.
2. Create a testnet account and fund it with Friendbot. This is the operator.
3. Set in Vercel, server only: `STELLAR_OPERATOR_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `PRESSWIN_CONTRACT_ID`.
4. Deploy the contract with that operator's public key (see `.github/workflows/testnet-check.yml` for the arguments).

Without those three variables, giveaways cannot be funded and so accept no entries.
