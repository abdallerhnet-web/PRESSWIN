import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateGiveawayForm } from "@/components/create-giveaway-form";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Create a reward campaign") };
}
export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const supabase = await createSupabaseServerClient();
  const auth = await supabase?.auth.getUser();
  if (!auth?.data.user) redirect("/login?next=/create");

  // Organizers cannot publish: PRESSWIN manages every campaign.
  if ((await supabase!.rpc("is_admin")).data !== true) redirect("/request?kind=reward");
  const t = await getT();

  return (
    <PageShell title={t("Create a reward campaign")} intro={t("Set rules and a closing time. The reward locked today is 10 test XLM from PRESSWIN; you cannot add your own funds yet.")}>
      <Card className="max-w-lg">
        <CreateGiveawayForm />
      </Card>
      <Card className="mt-6 max-w-lg text-sm">
        <h2 className="font-semibold">{t("What happens next")}</h2>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-muted">
          <li>{t("Publish. Your campaign gets its own page.")}</li>
          <li>{t("Lock the reward on that page. Entries open only then.")}</li>
          <li>{t("People enter with X until the closing time.")}</li>
          <li>{t("Within 7 days of closing, freeze the entry list. Wait two minutes, then draw the winner.")}</li>
          <li>{t("The winner claims within 7 days. Anyone can verify the draw on the proof page.")}</li>
        </ol>
      </Card>
    </PageShell>
  );
}
