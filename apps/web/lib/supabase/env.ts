export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/** True for keys that bypass Row Level Security and must never be public. */
function isSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return (JSON.parse(json) as { role?: unknown }).role === "service_role";
  } catch {
    return false;
  }
}

/** Returns null when Supabase is not configured. Throws when it is configured wrongly. */
export function readSupabaseEnv(): SupabaseEnv | null {
  // Literal property access lets Next.js inline these into the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url && !anonKey) return null;
  if (!url || !anonKey) {
    throw new Error("Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (!/^https?:\/\//.test(url) || !URL.canParse(url)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be an http(s) URL");
  }
  if (isSecretKey(anonKey)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY holds a secret key. Use the publishable or anon key.");
  }
  return { url, anonKey };
}
