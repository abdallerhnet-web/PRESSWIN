import type { Metadata } from "next";
import Link from "next/link";
import { register } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { PageShell } from "@/components/page-shell";
import { SetupNotice } from "@/components/setup-notice";
import { readSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <PageShell title="Create account" intro="Sign up with email. No crypto wallet needed.">
      {readSupabaseEnv() ? (
        <AuthForm
          action={register}
          submitLabel="Create account"
          fields={[
            { name: "displayName", label: "Display name", type: "text", autoComplete: "name" },
            { name: "username", label: "Username", type: "text", autoComplete: "username" },
            { name: "email", label: "Email", type: "email", autoComplete: "email" },
            { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password" },
          ]}
        />
      ) : (
        <SetupNotice />
      )}
      <p className="mt-4 text-sm text-muted">
        Have an account? <Link href="/login" className="text-accent underline">Log in</Link>
      </p>
    </PageShell>
  );
}
