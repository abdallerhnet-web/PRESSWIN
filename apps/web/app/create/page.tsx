import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateGiveawayForm } from "@/components/create-giveaway-form";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create a giveaway" };
export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const supabase = await createSupabaseServerClient();
  const auth = await supabase?.auth.getUser();
  if (!auth?.data.user) redirect("/login?next=/create");

  return (
    <PageShell title="Create a giveaway" intro="Set a prize, rules and closing time.">
      <Card className="max-w-lg">
        <CreateGiveawayForm />
      </Card>
    </PageShell>
  );
}
