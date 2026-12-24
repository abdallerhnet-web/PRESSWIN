export const DRAW_STEPS = [
  {
    title: "Fund the prize",
    body: "The organizer locks the prize in a Stellar smart contract before entries open.",
  },
  {
    title: "Collect entries",
    body: "People enter with a social account. No crypto wallet is needed to enter.",
  },
  {
    title: "Freeze the list",
    body: "At closing time, a fingerprint of the final entry list is recorded on Stellar, together with a future public randomness round.",
  },
  {
    title: "Draw the winner",
    body: "When that round is published, it decides the winner. Anyone will be able to re-run the calculation.",
  },
  {
    title: "Claim or refund",
    body: "Winners claim within a set window. Winners need a Stellar address at this point. Unclaimed prizes go back to the organizer.",
  },
] as const;
