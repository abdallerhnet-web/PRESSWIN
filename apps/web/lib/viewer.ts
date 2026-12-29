/** Server only. The signed-in user for a page; redirects visitors to log in. */
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function viewer(next: string) {
  const supabase = await createSupabaseServerClient();
  const user = (await supabase?.auth.getUser())?.data.user;
  if (!supabase || !user) redirect(`/login?next=${next}`);
  return { supabase, user };
}
