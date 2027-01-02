/** Server only. A client that bypasses Row Level Security, given out to admins alone. */
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function adminDb() {
  const supabase = await createSupabaseServerClient();
  if (!supabase || (await supabase.rpc("is_admin")).data !== true) return null;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !url) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
