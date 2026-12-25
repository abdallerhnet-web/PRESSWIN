import { createBrowserClient } from "@supabase/ssr";
import { readSupabaseEnv } from "./env";

/** For Client Components. Row Level Security applies. */
export function createSupabaseBrowserClient() {
  const env = readSupabaseEnv();
  return env ? createBrowserClient(env.url, env.anonKey) : null;
}
