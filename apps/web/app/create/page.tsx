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

  const t = await getT();

  return (
    <PageShell title={t("Create a reward campaign")} intro={t("Set rules and a closing time. The reward locked today is 10 test XLM from PRESSWIN; you cannot add your own funds yet.")}>
      <Card className="max-w-lg">
        <CreateGiveawayForm />
      </Card>
    </PageShell>
  );
}
