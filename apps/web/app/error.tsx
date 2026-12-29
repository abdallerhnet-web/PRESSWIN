"use client";

import { useT } from "@/components/i18n-provider";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";

/** Shown instead of the framework's English error screen. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <PageShell title={t("Something went wrong")} intro={t("Try again shortly.")}>
      <button type="button" className={buttonVariants()} onClick={() => reset()}>{t("Try again")}</button>
    </PageShell>
  );
}
