import type { GiveawayId } from "@presswin/shared";
import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { getGiveaway } from "@/lib/giveaways";

export const metadata: Metadata = { title: "Giveaway" };

export default async function GiveawayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const giveaway = await getGiveaway(id as GiveawayId);

  return (
    <PageShell
      title={giveaway?.title ?? "Giveaway not available"}
      intro={giveaway?.description ?? "Prize, rules, closing time and draw record will appear on this page."}
    >
      {giveaway === null && (
        <EmptyState
          title="Nothing to show yet"
          body="This giveaway does not exist, or giveaways are not live yet."
          action={<ButtonLink href="/explore" variant="outline">Back to explore</ButtonLink>}
        />
      )}
    </PageShell>
  );
}
