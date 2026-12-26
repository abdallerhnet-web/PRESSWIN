"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { describeError, logLoginFailure } from "@/lib/auth-callback";
import { NEXT_COOKIE, safeNextPath } from "@/lib/auth-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function loginWithX(form: FormData): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "x",
    options: { redirectTo: `${appUrl}/auth/callback`, skipBrowserRedirect: true },
  });
  if (error || !data.url) {
    logLoginFailure(describeError("X-START", "start", error));
    redirect("/login?error=X-START");
  }

  // Kept in a cookie so the redirect URL stays exactly the one allowed in Supabase.
  (await cookies()).set(NEXT_COOKIE, safeNextPath(form.get("next")), {
    httpOnly: true,
    sameSite: "lax",
    secure: appUrl.startsWith("https://"),
    path: "/",
    maxAge: 600,
  });
  redirect(data.url);
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
