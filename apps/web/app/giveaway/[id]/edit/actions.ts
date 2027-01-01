"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUuid, parseGiveaway } from "@/lib/giveaway-input";
import { editable } from "./editable";

/** Saves changes to a published campaign whose reward is not locked yet. */
export async function editCampaign(form: FormData): Promise<void> {
  const text = (name: string) => String(form.get(name) ?? "");
  const id = text("giveawayId");
  if (!isUuid(id)) redirect("/explore");
  const found = await editable(id);
  // Editing does not depend on Stellar being set up.
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!found || !serviceKey || !url) redirect(`/giveaway/${id}`);
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const parsed = parseGiveaway({
    title: text("title"),
    description: text("description"),
    prize: text("prize"),
    prizeType: found.row.prize_type,
    closesAt: text("closesAt"),
    tzOffset: "0",
  });
  if (!parsed.ok) redirect(`/giveaway/${id}/edit?failed=1`);

  // Organizers cannot change a published row, so the server writes it. The filters
  // refuse the write if the reward was locked in the meantime: locked rules never change.
  const saved = await db.from("giveaways").update({
    title: parsed.value.title,
    description: parsed.value.description,
    prize_description: parsed.value.prize,
    entry_end: parsed.value.closesAt,
  }).eq("id", id).eq("organizer_id", found.row.organizer_id).eq("status", "open")
    .is("stellar_campaign_id", null).select("id");
  if (saved.error || !saved.data.length) redirect(`/giveaway/${id}/edit?failed=1`);
  revalidatePath(`/giveaway/${id}`);
  redirect(`/giveaway/${id}`);
}

/** Withdraws a campaign that holds no reward. The database allows nothing else. */
export async function cancelCampaign(form: FormData): Promise<void> {
  const id = String(form.get("giveawayId") ?? "");
  if (!isUuid(id)) redirect("/explore");
  const found = await editable(id);
  if (!found) redirect(`/giveaway/${id}`);
  const { error } = await found.supabase.from("giveaways").update({ status: "cancelled" }).eq("id", id);
  if (error) redirect(`/giveaway/${id}/edit?failed=1`);
  revalidatePath("/explore");
  redirect("/explore");
}
