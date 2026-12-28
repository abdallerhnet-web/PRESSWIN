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
    <PageShell title="Participate" intro="Join open campaigns with your X account. No wallet needed to enter.">
      {giveaways === null ? (
        <EmptyState title="Could not load campaigns" body="Try again shortly." />
      ) : giveaways.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          body="Be the first to publish one."
          action={<ButtonLink href="/create" variant="outline">Create a reward campaign</ButtonLink>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {giveaways.map((g) => <GiveawayCard key={g.id} giveaway={g} />)}
        </div>
      )}
    </PageShell>
  );
}
