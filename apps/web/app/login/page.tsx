import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { PageShell } from "@/components/page-shell";
import { SetupNotice } from "@/components/setup-notice";
import { safeNextPath } from "@/lib/auth-validation";
import { readSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <PageShell title="Log in" intro="No crypto wallet needed.">
      {readSupabaseEnv() ? (
        <AuthForm
          action={login}
          submitLabel="Log in"
          next={safeNextPath(next)}
          notice={error === "confirm" ? "That confirmation link did not work. Try logging in." : undefined}
          fields={[
            { name: "email", label: "Email", type: "email", autoComplete: "email" },
            { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
          ]}
        />
      ) : (
        <SetupNotice />
      )}
      <p className="mt-4 text-sm text-muted">
        New here? <Link href="/register" className="text-accent underline">Create an account</Link>
      </p>
    </PageShell>
  );
}
