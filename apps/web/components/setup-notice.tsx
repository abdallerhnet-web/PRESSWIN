import { EmptyState } from "@/components/empty-state";
import { getT } from "@/lib/i18n/server";

export async function SetupNotice() {
  const t = await getT();
  return (
    <EmptyState
      title={t("Accounts are not set up yet")}
      body={t("This deployment has no Supabase project configured. See docs/DEVELOPMENT.md.")}
    />
  );
}
