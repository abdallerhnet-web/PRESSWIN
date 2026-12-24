import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface DatabaseCredentials {
  url: string;
  key: string;
}

/**
 * Callers pass credentials in; this package never reads the environment.
 * Pass the service-role key only from server code.
 */
export function createDatabaseClient({ url, key }: DatabaseCredentials): SupabaseClient {
  if (!url || !key) throw new Error("Supabase URL and key are required");
  return createClient(url, key, { auth: { persistSession: false } });
}
