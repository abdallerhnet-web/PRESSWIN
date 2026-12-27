"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAccountAddress } from "@presswin/stellar/campaign";
import { advanceDraw, isWinner, lockPrize, recordClaim, refundPrize, UserError } from "@/lib/chain/campaign";
import { chain } from "@/lib/chain/config";
import { isUuid } from "@/lib/giveaway-input";
import { getGiveaway } from "@/lib/giveaways";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ActionResult {
  error: string | null;
  xdr?: string;
  done?: boolean;
}

/** The signed-in user and the giveaway, both read on the server. */
async function context(id: string) {
  if (!isUuid(id)) redirect("/explore");
  const supabase = await createSupabaseServerClient();
  const user = (await supabase?.auth.getUser())?.data.user;
  if (!supabase || !user) redirect(`/login?next=/giveaway/${id}`);
  const c = chain();
  const giveaway = await getGiveaway(id);
  if (!c || !giveaway) throw new UserError("Stellar payments are not set up yet.");
  return { supabase, user, c, giveaway };
}

function explain(error: unknown): ActionResult {
  // redirect() works by throwing.
  if (error && typeof error === "object" && "digest" in error) throw error;
  if (error instanceof UserError) return { error: error.message };
  console.error(`[stellar] ${error instanceof Error ? error.message : "unknown error"}`);
  return { error: "Stellar did not complete that. Wait a moment and try again." };
}

async function ownerStep(form: FormData, step: typeof lockPrize): Promise<ActionResult> {
  const id = String(form.get("giveawayId") ?? "");
  try {
    const { supabase, user, c, giveaway } = await context(id);
    const mine = await supabase.from("organizers").select("id").eq("user_id", user.id).maybeSingle<{ id: string }>();
    if (mine.data?.id !== giveaway.organizerId) throw new UserError("Only the organizer can do that.");
    await step(c, giveaway);
    revalidatePath(`/giveaway/${id}`);
    return { error: null, done: true };
  } catch (error) {
    return explain(error);
  }
}

export async function lockPrizeAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  return ownerStep(form, lockPrize);
}

export async function advanceDrawAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  return ownerStep(form, advanceDraw);
}

export async function refundPrizeAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  return ownerStep(form, refundPrize);
}

export async function prepareClaimAction(giveawayId: string, wallet: string): Promise<ActionResult> {
  try {
    const { user, c, giveaway } = await context(giveawayId);
    if (!giveaway.campaignId || !(await isWinner(c, giveaway.id, user.id))) {
      throw new UserError("Only the winner can claim.");
    }
    // A payout that succeeded but was not recorded is recorded now, not repeated.
    const onChain = await c.stellar.get(giveaway.campaignId);
    if (onChain.status === "Claimed" && onChain.claimedBy) {
      await recordClaim(c, giveaway.id, onChain.claimedBy, null);
      return { error: null, done: true };
    }
    if (!isAccountAddress(wallet)) throw new UserError("Enter a Stellar address starting with G.");
    return { error: null, xdr: await c.stellar.prepareClaim(giveaway.campaignId, wallet) };
  } catch (error) {
    return explain(error);
  }
}

export async function submitClaimAction(giveawayId: string, wallet: string, signedXdr: string): Promise<ActionResult> {
  try {
    const { user, c, giveaway } = await context(giveawayId);
    if (!giveaway.campaignId || !(await isWinner(c, giveaway.id, user.id))) {
      throw new UserError("Only the winner can claim.");
    }
    if (!isAccountAddress(wallet) || signedXdr.length > 20_000) throw new UserError("That is not a signed claim.");
    const tx = await c.stellar.submitClaim(giveaway.campaignId, wallet, signedXdr.trim());
    await recordClaim(c, giveaway.id, wallet, tx);
    revalidatePath(`/giveaway/${giveawayId}`);
    return { error: null, done: true };
  } catch (error) {
    return explain(error);
  }
}
