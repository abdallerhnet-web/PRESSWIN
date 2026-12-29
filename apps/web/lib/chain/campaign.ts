/** Server only. Moves a giveaway through lock, freeze, draw and claim. */
import { createSnapshot } from "@presswin/draw-engine";
import type { EntryId, GiveawayId } from "@presswin/shared";
import { toHex } from "@presswin/stellar/campaign";
import { fetchSignature, roundAt, roundTime } from "@presswin/stellar/drand";
import { refundableAfter } from "@presswin/stellar/refund";
import { sha256 } from "@presswin/stellar/verify";
import { OPERATOR_LIMIT } from "@/lib/disclosure";
import { PRIZE_LABEL, PRIZE_STROOPS, type Chain } from "./config";
import type { ListedGiveaway } from "@/lib/giveaways";

export class UserError extends Error {}

const seconds = () => Math.floor(Date.now() / 1000);
const hash = async (text: string) => toHex(await sha256(new TextEncoder().encode(text)));

/** Matches the contract's MAX_ACTIVE, which is what enforces it. */
const MAX_ACTIVE = 3;
/** The organizer's random database id, hashed. No name or X data goes on chain. */
export const organizerKeyFor = (organizerId: string) => hash(`presswin:organizer:${organizerId}`);

export const campaignIdFor = (giveawayId: string) => hash(`presswin:campaign:${giveawayId}`);

function fail(error: { message: string } | null) {
  if (error) throw new Error(`Database: ${error.message}`);
}

export async function lockPrize(c: Chain, g: ListedGiveaway): Promise<void> {
  if (g.campaignId) return;
  // A draft can still be edited and a cancelled campaign is over: neither may hold a reward.
  if (g.status !== "open") throw new UserError("Only a published, open campaign can be locked.");
  const entryEnd = Math.floor(Date.parse(g.closesAt) / 1000);
  // A giveaway from before funding was required may be locked after it closed.
  // The contract needs a future time, so it gets one just ahead.
  if (entryEnd <= seconds() && !g.legacy) throw new UserError("This giveaway has already closed.");
  const closesAt = Math.max(entryEnd, seconds() + 90);
  if (closesAt > seconds() + 89 * 86_400) throw new UserError("Lock it within 89 days of the closing time.");

  const rules = JSON.stringify({
    version: 1,
    giveawayId: g.id,
    title: g.title,
    description: g.description,
    organizerAdvertisedRewardNotEscrowed: g.prizeDescription,
    lockedPrize: PRIZE_LABEL,
    lockedPrizeFundedBy: "PRESSWIN (testnet demonstration, no real value)",
    lockedAfterEntriesOpened: g.legacy,
    closesAt: g.closesAt,
    entry: "One entry per X account.",
    selection: "One winner, drawn from drand quicknet and verified by the Stellar contract.",
    claim: "The winner signs with their own Stellar wallet within 7 days of the draw. PRESSWIN approves which wallet is the winner's.",
    knownLimitation: OPERATOR_LIMIT,
    refund: "No early cancellation. The reward returns to PRESSWIN's recovery wallet if not frozen within 7 days of closing, not drawn within 30 days of freezing, or not claimed within 7 days of the draw.",
  });
  const rulesHash = await hash(rules);
  const campaignId = await campaignIdFor(g.id);
  // A retry after a half-finished attempt finds the campaign already on chain.
  const existing = await c.stellar.get(campaignId).catch(() => null);
  const organizer = await organizerKeyFor(g.organizerId);
  if (!existing && (await c.stellar.activeLocks(organizer)) >= MAX_ACTIVE) {
    throw new UserError(`You already have ${MAX_ACTIVE} locked rewards. A slot frees when one is claimed or returned.`);
  }
  const fundTx = existing ? null : await c.stellar.createAndFund(campaignId, PRIZE_STROOPS, closesAt, rulesHash, organizer);

  // Read the lock back from the contract before opening entries.
  const locked = await c.stellar.get(campaignId);
  if (locked.status !== "Funded" || locked.amount !== PRIZE_STROOPS || locked.rulesHash !== rulesHash) {
    throw new Error("The lock on Stellar does not match this giveaway");
  }

  fail((await c.db.from("campaign_chain").upsert({
    giveaway_id: g.id,
    contract_id: c.contractId,
    prize_stroops: Number(PRIZE_STROOPS),
    rules_text: rules,
    ...(fundTx && { fund_tx: fundTx }),
  })).error);
  fail((await c.db.from("giveaways").update({ stellar_campaign_id: campaignId }).eq("id", g.id)).error);
}

/** Every entry id of a giveaway, read in pages. */
export async function entryIds(c: Chain, giveawayId: string): Promise<EntryId[]> {
  const ids: EntryId[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await c.db.from("entries").select("id")
      .eq("giveaway_id", giveawayId).order("id").range(from, from + 999);
    fail(error);
    ids.push(...(data ?? []).map((row) => row.id as EntryId));
    if (!data || data.length < 1000) return ids;
  }
}

/** Does the next step of the draw, based on what the contract says. Safe to repeat. */
export async function advanceDraw(c: Chain, g: ListedGiveaway): Promise<void> {
  if (!g.campaignId) throw new UserError("The prize is not locked yet.");
  if (Date.now() < Date.parse(g.closesAt)) throw new UserError("Entries are still open.");
  if (g.status === "cancelled") throw new UserError("This giveaway was cancelled.");
  let onChain = await c.stellar.get(g.campaignId);

  if (onChain.status === "Refunded") throw new UserError("The reward was already returned.");
  if (onChain.status === "Funded") {
    if (seconds() < onChain.closesAt) throw new UserError("Try again in two minutes.");
    if (seconds() > onChain.drawDeadline) throw new UserError("The draw window has passed. The reward can be returned.");
    // Check first, so an empty giveaway is not left frozen.
    if (!(await entryIds(c, g.id)).length) throw new UserError("Nobody entered, so there is nothing to draw.");
    // Lock the entry list in the database before reading it.
    fail((await c.db.from("giveaways").update({ status: "frozen" }).eq("id", g.id)).error);
    const ids = await entryIds(c, g.id);
    const snapshot = await createSnapshot(g.id as GiveawayId, ids);
    const tx = await c.stellar.freeze(g.campaignId, snapshot.hash, snapshot.entryCount, roundAt(seconds() + 120));
    fail((await c.db.from("campaign_chain").update({ freeze_tx: tx }).eq("giveaway_id", g.id)).error);
    return;
  }

  if (onChain.status === "Frozen") {
    if (seconds() < roundTime(onChain.round) + 3) {
      throw new UserError("The random number is not published yet. Try again in two minutes.");
    }
    const tx = await c.stellar.finalize(g.campaignId, await fetchSignature(onChain.round));
    fail((await c.db.from("campaign_chain").update({ draw_tx: tx }).eq("giveaway_id", g.id)).error);
    onChain = await c.stellar.get(g.campaignId);
  }

  if (onChain.winnerIndex === null) return;
  const snapshot = await createSnapshot(g.id as GiveawayId, await entryIds(c, g.id));
  if (snapshot.hash !== onChain.snapshotHash) throw new Error("Entry list differs from the frozen snapshot");
  fail((await c.db.from("draws").upsert({
    giveaway_id: g.id,
    entries_snapshot_hash: snapshot.hash,
    randomness_reference: String(onChain.round),
    randomness_proof: onChain.signature,
    winner_entry_id: snapshot.orderedEntryIds[onChain.winnerIndex],
    status: "finalized",
  }, { onConflict: "giveaway_id" })).error);
  if (g.status !== "completed") {
    fail((await c.db.from("giveaways").update({ status: "drawn" }).eq("id", g.id)).error);
  }
}

/** True only for the account whose entry was drawn. */
export async function isWinner(c: Chain, giveawayId: string, userId: string): Promise<boolean> {
  const draw = await c.db.from("draws").select("winner_entry_id").eq("giveaway_id", giveawayId).maybeSingle();
  if (!draw.data?.winner_entry_id) return false;
  const entry = await c.db.from("entries").select("user_id").eq("id", draw.data.winner_entry_id).maybeSingle();
  return entry.data?.user_id === userId;
}

export async function recordClaim(c: Chain, giveawayId: string, wallet: string, tx: string | null): Promise<void> {
  fail((await c.db.from("campaign_chain").update({ claimed_by: wallet, ...(tx && { claim_tx: tx }) }).eq("giveaway_id", giveawayId)).error);
  fail((await c.db.from("giveaways").update({ status: "completed" }).eq("id", giveawayId)).error);
}

/** Returns an unclaimed or undrawn reward to the recovery wallet. */
export async function refundPrize(c: Chain, g: ListedGiveaway): Promise<void> {
  if (!g.campaignId) throw new UserError("Nothing is locked.");
  const onChain = await c.stellar.get(g.campaignId);
  // An earlier attempt reached Stellar but was not recorded.
  if (onChain.status === "Refunded") return;
  const after = refundableAfter(onChain);
  if (after === null || seconds() <= after) throw new UserError("The reward cannot be returned yet.");
  const tx = await c.stellar.refund(g.campaignId);
  fail((await c.db.from("campaign_chain").update({ refund_tx: tx }).eq("giveaway_id", g.id)).error);
}
