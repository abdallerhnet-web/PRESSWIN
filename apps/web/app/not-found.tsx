import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <PageShell title={t("Page not found")} intro={t("That page does not exist.")}>
      <ButtonLink href="/">{t("Go home")}</ButtonLink>
    </PageShell>
  );
}
