"use server";

import { redirect } from "next/navigation";
import { isUuid } from "@/lib/giveaway-input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function enterGiveaway(form: FormData): Promise<void> {
  const id = String(form.get("giveawayId") ?? "");
  if (!isUuid(id)) redirect("/explore");

  const supabase = await createSupabaseServerClient();
  const auth = await supabase?.auth.getUser();
  if (!supabase || !auth?.data.user) redirect(`/login?next=/giveaway/${id}`);

  // The database checks the X account, closing time, ownership and duplicates.
  const { error } = await supabase.rpc("enter_giveaway", { p_giveaway_id: id });
  if (!error) redirect(`/giveaway/${id}`);

  let reason = "failed";
  if (error.code === "23505") reason = "duplicate";
  else if (error.message.includes("not accepting")) reason = "closed";
  else if (error.message.includes("own giveaway")) reason = "own";
  else if (error.message.includes("Log in with X")) reason = "nox";
  if (reason === "failed") console.error(`[giveaways] entry failed: ${error.code}`);
  redirect(`/giveaway/${id}?enter=${reason}`);
}
