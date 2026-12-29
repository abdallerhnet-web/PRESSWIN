/**
 * What PRESSWIN can pay out today and what is only planned. Display data: the
 * contract, the database and the payout code do not read it. Mark a reward
 * "live" only once it can be locked and claimed end to end.
 */
import type { Msg } from "@/lib/i18n";

export interface RewardType {
  id: string;
  name: Msg;
  note: Msg;
  status: "live" | "planned";
}

export const REWARD_TYPES: readonly RewardType[] = [
  { id: "xlm", name: "XLM", note: "10 test XLM on Stellar testnet, funded by PRESSWIN. No real value.", status: "live" },
  { id: "funded", name: "Community funding", note: "Creators and communities put in their own funds.", status: "planned" },
  { id: "stablecoins", name: "Stablecoins", note: "Rewards that aim to hold a steady value.", status: "planned" },
  { id: "handles", name: "Rewards to X handles", note: "Send a reward to someone by their X name.", status: "planned" },
  { id: "gift-cards", name: "Gift cards", note: "Store and service gift cards.", status: "planned" },
  { id: "nfts", name: "NFTs and collectibles", note: "Digital items you can own.", status: "planned" },
  { id: "other", name: "Other eligible assets", note: "Only where the law allows, including any tokenised stocks or shares.", status: "planned" },
];
