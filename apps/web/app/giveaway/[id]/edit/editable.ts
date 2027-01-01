/** Server only. The campaign, if the signed-in user is its admin owner and may still change it. */
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface Row {
  organizer_id: string;
  title: string;
  description: string;
  prize_description: string;
  prize_type: string;
  entry_end: string;
}

export async function editable(id: string) {
  const supabase = await createSupabaseServerClient();
  const user = (await supabase?.auth.getUser())?.data.user;
  if (!supabase || !user) return null;
  if ((await supabase.rpc("is_admin")).data !== true) return null;
  const mine = await supabase.from("organizers").select("id").eq("user_id", user.id).maybeSingle<{ id: string }>();
  if (!mine.data) return null;
  const { data } = await supabase.from("giveaways")
    .select("organizer_id, title, description, prize_description, prize_type, entry_end")
    .eq("id", id).eq("organizer_id", mine.data.id).eq("status", "open")
    .is("stellar_campaign_id", null).maybeSingle<Row>();
  return data ? { supabase, row: data } : null;
}
