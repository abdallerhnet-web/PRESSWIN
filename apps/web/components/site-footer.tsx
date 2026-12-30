import { BRAND } from "@presswin/shared";
import Link from "next/link";
import { getLocale, getT } from "@/lib/i18n/server";

export async function SiteFooter() {
  const [locale, t] = [await getLocale(), await getT()];
  return (
    <footer className="border-t-2 border-foreground">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        <p className="font-semibold text-foreground">{BRAND.name}</p>
        <p><bdi dir="ltr">{BRAND.tagline}</bdi></p>
        <p className="mt-2">{t("In development, on Stellar testnet. Prizes are test XLM with no real value.")}</p>
        {locale !== "en" && (
          <p className="mt-2">{t("This translation has not been checked by a native speaker. The English version is the reference.")}</p>
        )}
        <p className="mt-2 flex gap-4">
          <Link href="/terms" className="flex min-h-11 items-center underline">{t("Terms")}</Link>
          <Link href="/privacy" className="flex min-h-11 items-center underline">{t("Privacy")}</Link>
        </p>
      </div>
    </footer>
  );
}
