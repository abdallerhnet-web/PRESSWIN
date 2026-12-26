import type { Metadata } from "next";
import Link from "next/link";
import { loginWithX } from "@/app/auth/actions";
import { PageShell } from "@/components/page-shell";
import { SetupNotice } from "@/components/setup-notice";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LOGIN_ERRORS, toLoginErrorRef } from "@/lib/auth-callback";
import { safeNextPath } from "@/lib/auth-redirect";
import { readSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const ref = error ? toLoginErrorRef(error) : null;

  return (
    <PageShell title="Log in" intro="Use your X account. No password and no crypto wallet needed.">
      {readSupabaseEnv() ? (
        <Card className="max-w-md">
          <form action={loginWithX} className="flex flex-col gap-4">
            <input type="hidden" name="next" value={safeNextPath(next)} />
            {ref && (
              <p role="alert" className="text-sm text-red-400">
                X login did not finish. {LOGIN_ERRORS[ref]} (Ref: {ref})
              </p>
            )}
            <button type="submit" className={buttonVariants()}>Continue with X</button>
          </form>
          <p className="mt-4 text-sm text-muted">
            By continuing you agree to the <Link href="/terms" className="text-accent underline">Terms</Link> and{" "}
            <Link href="/privacy" className="text-accent underline">Privacy Policy</Link>.
          </p>
        </Card>
      ) : (
        <SetupNotice />
      )}
    </PageShell>
  );
}
