export const DRAW_STEPS = [
  {
    title: "Lock the reward",
    body: "PRESSWIN locks 10 test XLM in a Stellar smart contract before entries open. It is a testnet demo reward, not the organizer's money.",
  },
  {
    title: "Collect entries",
    body: "People enter with their X account. No crypto wallet is needed to enter.",
  },
  {
    title: "Freeze the list",
    body: "At closing time, a fingerprint of the final entry list is recorded on Stellar, together with a future public randomness round.",
  },
  {
    title: "Draw the winner",
    body: "When that round is published, it decides the winner. Anyone can re-run the calculation.",
  },
  {
    title: "Claim or refund",
    body: "The winner signs with their own Stellar wallet within 7 days. Unclaimed or undrawn rewards return to PRESSWIN's recovery wallet.",
  },
] as const;
