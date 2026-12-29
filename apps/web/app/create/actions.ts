"use server";

import { redirect } from "next/navigation";
import { parseGiveaway, type GiveawayFields } from "@/lib/giveaway-input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CreateState {
  error: string | null;
  values: GiveawayFields;
}

export async function createGiveaway(_previous: CreateState, form: FormData): Promise<CreateState> {
  const text = (name: string) => String(form.get(name) ?? "");
  const values: GiveawayFields = {
    title: text("title"),
    description: text("description"),
    prize: text("prize"),
    prizeType: text("prizeType"),
    closesAt: text("closesAt"),
    tzOffset: text("tzOffset"),
  };

  // The user comes from the session, never from the form.
  const supabase = await createSupabaseServerClient();
  const auth = await supabase?.auth.getUser();
  if (!supabase || !auth?.data.user) redirect("/login?next=/create");

  const parsed = parseGiveaway(values);
  if (!parsed.ok) return { error: parsed.error, values };

  const { data, error } = await supabase.rpc("create_giveaway", {
    p_title: parsed.value.title,
    p_description: parsed.value.description,
    p_prize_description: parsed.value.prize,
    p_prize_type: parsed.value.prizeType,
    p_entry_end: parsed.value.closesAt,
  });
  if (error || typeof data !== "string") {
    console.error(`[giveaways] create failed: ${error?.code}`);
    const message = error?.code === "42501"
      ? "Only PRESSWIN can publish campaigns. Send a request instead."
      : "The campaign could not be published. Try again.";
    return { error: message, values };
  }
  redirect(`/giveaway/${data}`);
}
