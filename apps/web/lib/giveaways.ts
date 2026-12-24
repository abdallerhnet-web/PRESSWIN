import type { Giveaway, GiveawayId } from "@presswin/shared";

/** Data access boundary. No database is connected yet, so results are truthfully empty. */
export async function listGiveaways(): Promise<readonly Giveaway[]> {
  return [];
}

export async function getGiveaway(_id: GiveawayId): Promise<Giveaway | null> {
  return null;
}
