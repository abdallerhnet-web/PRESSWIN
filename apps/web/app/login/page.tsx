import type { Metadata } from "next";
import Link from "next/link";
import { loginWithX } from "@/app/auth/actions";
import { PageShell } from "@/components/page-shell";
import { SetupNotice } from "@/components/setup-notice";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LOGIN_ERRORS, toLoginErrorRef } from "@/lib/auth-callback";
import { getT } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/auth-redirect";
import { readSupabaseEnv } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Log in") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const t = await getT();
  const { next, error } = await searchParams;
  const ref = error ? toLoginErrorRef(error) : null;

  return (
    <PageShell title={t("Log in")} intro={t("Use your X account. No password and no crypto wallet needed.")}>
      {readSupabaseEnv() ? (
        <Card className="max-w-md">
          <form action={loginWithX} className="flex flex-col gap-3">
            <input type="hidden" name="next" value={safeNextPath(next)} />
            {ref && (
              <p role="alert" className="text-sm text-foreground font-semibold">
                {t("X login did not finish.")} {t(LOGIN_ERRORS[ref])} (Ref: {ref})
              </p>
            )}
            <button type="submit" className={buttonVariants()}>{t("Continue with X")}</button>
          </form>
          <p className="mt-3 text-sm text-muted">
            {t("By continuing you agree to the")} <Link href="/terms" className="text-foreground underline">{t("Terms")}</Link> {t("and")}{" "}
            <Link href="/privacy" className="text-foreground underline">{t("Privacy Policy")}</Link>
          </p>
        </Card>
      ) : (
        <SetupNotice />
      )}
    </PageShell>
  );
}
