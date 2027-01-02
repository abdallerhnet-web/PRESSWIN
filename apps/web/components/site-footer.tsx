import { BRAND } from "@presswin/shared";
import Link from "next/link";
import { getLocale, getT } from "@/lib/i18n/server";

export async function SiteFooter() {
  const [locale, t] = [await getLocale(), await getT()];
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        <p className="font-semibold text-foreground">{BRAND.name}</p>
        <p><bdi dir="ltr">{BRAND.tagline}</bdi></p>
        <p className="mt-2">{t("In development, on Stellar testnet. Prizes are test XLM with no real value.")}</p>
        {locale !== "en" && (
          <p className="mt-2">{t("This translation has not been checked by a native speaker. The English version is the reference.")}</p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-4">
          <Link href="/testing" className="flex min-h-11 items-center underline">{t("Testing")}</Link>
          <Link href="/request" className="flex min-h-11 items-center underline">{t("Create / Fund")}</Link>
          <Link href="/how-it-works" className="flex min-h-11 items-center underline">{t("How it works")}</Link>
          <Link href="/dashboard" className="flex min-h-11 items-center underline">{t("Dashboard")}</Link>
          <Link href="/terms" className="flex min-h-11 items-center underline">{t("Terms")}</Link>
          <Link href="/privacy" className="flex min-h-11 items-center underline">{t("Privacy")}</Link>
        </p>
      </div>
    </footer>
  );
}
