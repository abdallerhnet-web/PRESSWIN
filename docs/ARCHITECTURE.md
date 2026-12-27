# Architecture

```
Browser -> Next.js (server components and actions) -> Supabase (Postgres + Auth)
                              |
                              +-> packages/stellar -> Soroban RPC -> presswin-core
Proof page (in the browser) -> public entry list + Stellar + drand -> recomputes the winner
```

## Decisions
| Decision | Reason |
| --- | --- |
| pnpm workspaces and Turborepo | One repo, cached tasks |
| Packages ship TypeScript source | No package build step; Next transpiles what it imports |
| UI reads through `apps/web/lib` | Business logic stays out of components |
| Packages never read `process.env` | Secrets are injected by server code only |
| Verification code kept in packages | It does not depend on the app's server |
| Testnet fixed in code | No accidental mainnet use |
| Hand-written shadcn-style components | The shadcn CLI could not run; `components.json` allows `shadcn add` later |
| System font stack | No font download at build time |

## Boundaries
- Postgres is the source of truth for profiles and entries. The chain is the source of truth for
  escrow, the frozen snapshot, the draw and payouts.
- Only the server holds the service-role key and any signing key.
- Personal data never goes on-chain.
