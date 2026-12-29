import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { CATEGORIES } from "@/lib/managed";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Testing opportunities") };
}

export default async function TestingPage() {
  const t = await getT();
  const supabase = await createSupabaseServerClient();
  const list = supabase
    ? await supabase.from("testing_campaigns").select("id, title, category, reward_per_task, currency, status, deadline")
        .order("published_at", { ascending: false }).limit(60)
    : { data: [], error: null };
  return (
    <PageShell title={t("Testing opportunities")} intro={t("Paid tasks, not a draw: you test a product and are paid for work that is approved.")}>
      {list.error ? (
        <EmptyState title={t("Could not load campaigns")} body={t("Try again shortly.")} />
      ) : !list.data?.length ? (
        <EmptyState title={t("No testing opportunities yet")} body={t("Check back soon.")}
          action={<ButtonLink href="/request?kind=testing" variant="outline">{t("Request a campaign")}</ButtonLink>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.data.map((c) => (
            <Link key={c.id} href={`/testing/${c.id}`}>
              <Card className="h-full break-words hover:border-accent/50">
                <Badge>{t(c.status === "open" && Date.parse(c.deadline) > Date.now() ? "Open" : "Closed")}</Badge>
                <h2 dir="auto" className="mt-3 text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-muted">{t(CATEGORIES[c.category as keyof typeof CATEGORIES])}</p>
                <p className="mt-2"><bdi dir="ltr">{c.reward_per_task} {c.currency}</bdi> · {t("Reward per approved task")}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}
