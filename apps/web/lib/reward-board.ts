/** Server only. The latest funded campaigns with the Stellar record of each lock. */
import { chain, PRIZE_LABEL } from "@/lib/chain/config";
import { listGiveaways } from "@/lib/giveaways";
import { isAcceptingEntries } from "@/lib/giveaway-input";

export interface BoardRow {
  id: string;
  title: string;
  amount: typeof PRIZE_LABEL;
  state: "Locked" | "Paid to winner" | "Returned";
  open: boolean;
  tx: string;
}

/**
 * A row appears only when a lock transaction is recorded, so the page never
 * claims money that has no record. Reads the same public fields as the proof page.
 */
export async function rewardBoard(limit = 3): Promise<BoardRow[]> {
  const c = chain();
  const listed = ((await listGiveaways()) ?? []).filter((g) => g.campaignId);
  if (!c || listed.length === 0) return [];
  const { data, error } = await c.db
    .from("campaign_chain")
    .select("giveaway_id, fund_tx, claim_tx, refund_tx")
    .in("giveaway_id", listed.map((g) => g.id));
  if (error) console.error(`[board] read failed: ${error.code}`);
  const records = new Map((data ?? []).map((r) => [r.giveaway_id as string, r]));

  return listed.flatMap((g): BoardRow[] => {
    const record = records.get(g.id);
    if (!record?.fund_tx) return [];
    const paid = record.claim_tx as string | null;
    const returned = record.refund_tx as string | null;
    return [{
      id: g.id,
      title: g.title,
      amount: PRIZE_LABEL,
      state: paid ? "Paid to winner" : returned ? "Returned" : "Locked",
      open: isAcceptingEntries(g),
      tx: paid ?? returned ?? (record.fund_tx as string),
    }];
  }).slice(0, limit);
}
