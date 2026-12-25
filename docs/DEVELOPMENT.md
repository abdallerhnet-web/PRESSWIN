# PRESSWIN

**Press. Enter. Win.** Transparent giveaways on Stellar.

## Status

Tasks 001 and 002: foundation, database and email accounts. There is no giveaway creation UI, entry UI,
X login, draw or payout.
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

The app builds without environment variables; account pages then say they are not set up.

## Supabase setup (hosted, works from a phone browser)

1. Create a project at https://supabase.com/dashboard. Save the database password privately.
2. **Migrations:** open SQL Editor, paste each file in `supabase/migrations/` in name order, and run it
   once. With a computer you can instead run `supabase link --project-ref <ref>` then `supabase db push`.
   Do not mix the two methods: SQL Editor runs are not recorded in the CLI migration history.
3. **Keys:** copy the Project URL and the publishable key (Project Settings, API Keys).
4. **Variables:** set these in `apps/web/.env.local`, or in your host's environment settings, then rebuild.
   - `NEXT_PUBLIC_SUPABASE_URL`: the Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the publishable key (never the secret or service_role key)
   - `NEXT_PUBLIC_APP_URL`: the address of the app
5. **Auth URLs** (Authentication, URL Configuration): set Site URL to the app address and add
   `<app address>/auth/confirm` to Redirect URLs.
6. **Email:** Supabase's built-in mailer is for testing only. It sends very few emails, and only to
   members of your Supabase team. For a hackathon demo either turn off "Confirm email" (Authentication,
   Email provider), which lets anyone register with an address they do not own, or add custom SMTP.
   The default confirmation link must be opened in the same browser that registered.

## Testing authentication

Manual: register, check the dashboard shows your name, log out, confirm `/dashboard` sends you to
`/login`, log in again. Then check the Table Editor shows one row in `profiles`.

Automated (Docker and Supabase CLI needed; CI runs this on every push):

```bash
supabase start
bash scripts/e2e.sh
```

This tests a local Supabase, not your hosted project.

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
