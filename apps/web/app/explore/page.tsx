import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { GiveawayCard } from "@/components/giveaway-card";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { listGiveaways } from "@/lib/giveaways";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage() {
  const giveaways = await listGiveaways();
  return (
    <PageShell title="Explore giveaways" intro="Open campaigns will be listed here.">
      {giveaways.length === 0 ? (
        <EmptyState
          title="No giveaways yet"
          body="Giveaways are not live yet."
          action={<ButtonLink href="/how-it-works" variant="outline">How it will work</ButtonLink>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {giveaways.map((g) => <GiveawayCard key={g.id} giveaway={g} />)}
        </div>
      )}
    </PageShell>
  );
}
