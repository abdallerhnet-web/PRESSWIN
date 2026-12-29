# DoraHacks submission (draft)

Stellar Hacks: Full Orbit. Closes **29 December 2026, 20:00 UTC (9:00 PM WAT)**. Target: 3:00 PM WAT.

The official form and rules could not be opened while preparing this, so field names may differ.

## Fields

**Project name:** PRESSWIN

**One line:** Verifiable prize campaigns on Stellar: the reward is locked on-chain and anyone can redo the draw.

**Category / tags:** Consumer, Social, Soroban

**GitHub:** https://github.com/abdallerhnet-web/PRESSWIN/tree/task-005-draw

**Demo link:** none yet. Leave empty. presswin.vercel.app runs an earlier version without the Stellar steps.

**Demo video:** optional.

**Contract ID (testnet):** CAZ4HMBSRMBL3ID4XIVCA2LI35UQXXZO4R64MOG2Q3NY3HJ4N4WFQMR5

**Transaction hashes (testnet):**

- Lock: 1a4221377bc3ca70cd167bed041ee02756c852cf261bce6d80ef9e6697d05ca6
- Freeze: 0e6be0d3b027114cbaeeba7939282f0e28089dd01af812fa943e6ff30428116a
- Draw: 213cc971e82c5bb7416a16ec87b61ab1ca059e9db9c24c799d27c2e30ead3b20
- Claim: d73c0b080a97b1a63dd0369056588a57f3b0109a83863e9ea413637ef1eb8a49

**Team:** Abdullahi Yakubu (solo). Built with AI assistance (Claude).

**Full description:**

PRESSWIN is community-funded reward infrastructure. This hackathon MVP focuses on verifiable prize campaigns. Community funding is not built yet: the reward is a fixed 10 test XLM from PRESSWIN.

PROBLEM
Online giveaways run on trust. People usually cannot check that the prize existed, that the draw was fair or that their entry was counted.

SOLUTION
Two paths.
I'm participating: sign in with X, enter without a wallet, get an entry ID and check the result. Only the winner needs a Stellar wallet.
I'm funding / creating: publish a giveaway, lock the reward, freeze the entries and draw, with a public proof page.

STELLAR INTEGRATION
A Soroban contract on testnet holds the reward and records a hash of the rules and of the entry list. A future drand quicknet round is verified on-chain with BLS12-381 and picks the winner. Claim, refund and a limit of three locked rewards per organizer are enforced in the contract.

INNOVATION
The check does not depend on our website. A participant can download the evidence and run one script that reads Stellar and drand, redoes the draw and confirms their entry ID was in the frozen list.

TARGET USERS AND MARKET
Creators, online communities and brands that run giveaways, and the people who enter them. We have not measured demand and do not claim users, partners or revenue.

WHAT IS TESTED
Automated tests run the app from publish to claim on testnet, verify the result independently and reject altered evidence. They also open the main pages in all seven languages at phone and desktop width. Real X login on the new version, a wallet extension or popup, and phones are not covered.

LIMITS
Testnet only, not audited, not trustless. PRESSWIN builds the entry list and approves the winner's wallet, so the operator key could take an unclaimed reward. There is no rate limiting.

NEXT
Creator and community funding, and a key registered at entry so only the winner can claim. Later, not built today: stablecoins, rewards to X handles, gift cards, NFTs, other eligible assets where the law allows, and reviewed translations.

LANGUAGES
The interface is available in English, Hausa, Nigerian Pidgin, French, Simplified Chinese, Traditional Chinese and Arabic. The translations have not been checked by native speakers.

## Demo script (about 2 minutes)

It shows only things that have passed automated tests, and can be recorded on a phone. It is a
walkthrough of recorded testnet evidence, not a live use of the app.

| Time | Screen | Say |
| --- | --- | --- |
| 0:00 | README top | "Giveaways ask you to trust the host. PRESSWIN lets you check." |
| 0:12 | README, Two ways in | "Participants enter with X. Creators publish and lock a reward. Today that reward is our own 10 test XLM." |
| 0:28 | stellar.expert: contract | "A Soroban contract on testnet holds the reward and runs the draw." |
| 0:40 | stellar.expert: lock, freeze, draw, claim | "Lock the reward, freeze the entries, draw from drand, pay the winner. This was an automated test run." |
| 1:05 | testnet check log: CHECK and PASS lines | "A separate script, with no PRESSWIN server, redoes the draw and finds the entry." |
| 1:25 | Same log: FAIL lines | "Swap, remove or add an entry, or change the rules, and it fails." |
| 1:38 | CI log: contract tests | "Fifteen contract tests, including the three-lock limit." |
| 1:48 | README limits | "Testnet, not audited, not trustless yet. Community funding is next." |

If the staging checklist in [STAGING.md](STAGING.md) passes, record the app screens instead.

## Before pressing Submit

- [ ] Registered on DoraHacks and read the official rules
- [ ] The GitHub link opens signed out and shows the full README
- [ ] Every contract and transaction link opens
- [ ] Submitted, then opened the public BUIDL page to check it
