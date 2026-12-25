import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readSupabaseEnv } from "./env";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** For Server Components, Server Actions and Route Handlers. Acts as the signed-in user. */
export async function createSupabaseServerClient() {
  const env = readSupabaseEnv();
  if (!env) return null;
  const store = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: CookieToSet[]) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}
