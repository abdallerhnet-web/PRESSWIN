# Staging in GitHub Codespaces (free, works from a phone)

Staging is a private copy of PRESSWIN that runs inside a Codespace: its own database, its own testnet
contract, its own keys. It does not read or change the production database, Vercel or `main`.

## What runs

| Part | Where | Reachable from outside |
| --- | --- | --- |
| Door (`scripts/staging-proxy.mjs`), port 8080 | Codespace | **Yes, public** |
| App, port 3000 | Codespace | Only through the door |
| Local Supabase | Codespace | Only its two X login addresses, through the door |
| Contract | Stellar testnet | Public by nature |
| Operator, recovery and winner keys | `~/.presswin-staging` in the codespace | No |

## One-time setup

1. **Create the codespace.** Repository page → branch `task-005-draw` → Code → Codespaces →
   Create codespace. Choose the 2-core machine. The first build takes several minutes.
   In its terminal, print your callback address:
   `echo "https://${CODESPACE_NAME}-8080.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}/auth/v1/callback"`
2. **X app.** At console.x.com create a **separate** app for staging: OAuth 2.0, type Web App,
   **Request email turned on** (the login asks for the `users.email` scope), callback set to the
   address from step 1. Website, terms and privacy: `https://presswin.vercel.app`, `/terms`, `/privacy`.
   > Do not edit the production app. **Never regenerate its secret**: production login would stop.
3. **Secrets.** GitHub → your photo → Settings → Codespaces → New secret:
   `STAGING_X_CLIENT_ID` and `STAGING_X_CLIENT_SECRET`, each allowed for `abdallerhnet-web/PRESSWIN`.
   Never paste them into chat or a file. Then stop the codespace and start it again so it loads them.
4. In its terminal: `bash scripts/staging.sh`
5. Check that the printed **callback** address matches the one in the X app.
6. Open the printed **staging** address. On the first visit GitHub shows a warning page: continue.

## Each later session

Open the same codespace and run `bash scripts/staging.sh`. The address stays the same, data and
contract are kept. If the page asks for a GitHub sign-in: Ports tab → 8080 → Port visibility → Public.
`bash scripts/staging.sh --fresh` deploys a new contract; old staging campaigns then stop working.

## Test checklist

Needs three X accounts (one creator, two participants) and, for the winner, an existing testnet wallet:
create one in Albedo on testnet and fund it with Friendbot.

- [ ] X login works on the phone for all three accounts
- [ ] Creator publishes with a closing time about 10 minutes ahead
- [ ] Creator locks 10 test XLM
- [ ] Both participants enter and see an entry ID
- [ ] After closing: freeze, wait 2 minutes, draw
- [ ] The winner claims with Albedo (if no window opens, use "Use another wallet")
- [ ] The loser sees that they did not win
- [ ] Proof page: "Verify this draw" shows four ticks; **Download evidence** works
- [ ] A fourth lock is refused while three are held

## Cost and limits

- A free GitHub account includes 120 core-hours a month, about 60 hours on a 2-core machine, and
  15 GB of storage. Stop the codespace when done.
- A codespace stops when idle and GitHub deletes unused ones after a while. **Staging is for testing
  and recording, not a permanent link for judges.**
- The public address is open to anyone who has it. Use test accounts, and stop it when done.
- CI (`staging check`) builds the same container and checks the door with a dummy X app. A real
  Codespace, real X login and Albedo are only tested when you run the checklist.
