"use server";

import { redirect } from "next/navigation";
import type { AuthState } from "@/lib/auth-state";
import { parseCredentials, parseRegistration, safeNextPath } from "@/lib/auth-validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const NOT_CONFIGURED = "Sign-in is not set up on this deployment yet.";

export async function register(_state: AuthState, form: FormData): Promise<AuthState> {
  const values = {
    email: String(form.get("email") ?? ""),
    username: String(form.get("username") ?? ""),
    displayName: String(form.get("displayName") ?? ""),
  };
  const input = parseRegistration(form);
  if ("error" in input) return { error: input.error, values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { username: input.username, display_name: input.displayName },
      emailRedirectTo: `${appUrl}/auth/confirm`,
    },
  });
  if (error) return { error: "Could not create the account. Try logging in, or try again later.", values };
  if (data.session) redirect("/dashboard");
  return { message: "Check your email to confirm your account." };
}

export async function login(_state: AuthState, form: FormData): Promise<AuthState> {
  const { email, password } = parseCredentials(form);
  const values = { email };
  if (!email || !password) return { error: "Enter your email and password.", values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.code === "email_not_confirmed" ? "Confirm your email first." : "Email or password is incorrect.",
      values,
    };
  }
  redirect(safeNextPath(form.get("next")));
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
