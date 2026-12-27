# DoraHacks submission (draft)

Stellar Hacks: Full Orbit. Closes **29 December 2026, 20:00 UTC (9:00 PM WAT)**. Target: 3:00 PM WAT.

The official form and rules could not be opened while preparing this, so field names may differ.

## Fields

**Name:** PRESSWIN

**One line:** Giveaways where anyone can check the draw, on Stellar.

**Category / tags:** Consumer, social, Soroban

**GitHub:** https://github.com/abdallerhnet-web/PRESSWIN/tree/task-005-draw

**Website / demo link:** https://github.com/abdallerhnet-web/PRESSWIN/tree/task-005-draw#try-it-in-one-minute-check-a-real-draw
(Do not give presswin.vercel.app as the Stellar demo unless the release has happened.)

**Demo video:** (optional; add the link)

**Contract ID:** CAZ4HMBSRMBL3ID4XIVCA2LI35UQXXZO4R64MOG2Q3NY3HJ4N4WFQMR5

**Description:**

> **Problem.** Online giveaways run on trust: nobody can tell if the prize existed, if the draw was
> fair or if their entry was counted.
>
> **What PRESSWIN does.** Creators publish a giveaway; people enter with X and no wallet. A Soroban
> contract holds the reward and commits to the rules and the entry list. A future drand round, verified
> on-chain with BLS12-381, picks the winner. Participants get an entry ID, and a one-file verifier lets
> anyone redo the draw without our website.
>
> **On Stellar.** Lock, freeze, draw, claim and refund rules are in the contract, with at most three
> locked rewards per organizer. Full runs on testnet are linked in the README.
>
> **Honest limits.** Testnet only, not audited. PRESSWIN funds a fixed 10 test XLM; creators cannot
> fund prizes yet. PRESSWIN builds the entry list and approves the winner's wallet, so it is not
> trustless. The public website does not yet include the Stellar steps.
>
> **Next.** Creator-funded rewards, and a key registered at entry so only the winner can claim.

**Team:** (your name; list others only if they really took part)

## Demo script (about 2 minutes)

Record on staging. Enter and lock beforehand so you do not film waiting.

| Time | Screen | Say |
| --- | --- | --- |
| 0:00 | Home | "Giveaways ask you to trust the host. PRESSWIN lets you check." |
| 0:12 | Create, then Lock 10 test XLM | "A creator publishes and the reward is locked in a Soroban contract. This is testnet money from PRESSWIN." |
| 0:30 | Second account: Enter, entry ID | "I enter with X, no wallet, and get my entry ID." |
| 0:45 | Freeze, then Draw (cut the wait) | "The list is frozen and tied to a random number that does not exist yet. The contract verifies it." |
| 1:05 | Winner claims in Albedo | "The winner signs with their own wallet. PRESSWIN also approves it, a trust point we disclose." |
| 1:25 | Proof page, Verify, Download evidence | "Anyone can check the result here." |
| 1:40 | Verifier output ending VERIFIED | "Or without our site, with one script." |
| 1:52 | README limits | "Testnet, not audited, not trustless yet. That is next." |

## Before pressing Submit

- [ ] Registered for the hackathon on DoraHacks and read the official rules
- [ ] README link opens while signed out
- [ ] Every contract and transaction link opens
- [ ] The description matches what is true that day
- [ ] Submitted, then opened the public BUIDL page to check it
