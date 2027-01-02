import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { GiveawayCard } from "@/components/giveaway-card";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { listGiveaways } from "@/lib/giveaways";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Participate") };
}

export default async function ExplorePage() {
  const t = await getT();
  const giveaways = await listGiveaways();
  return (
    <PageShell title={t("Participate")} intro={t("Join open campaigns with your X account. No wallet needed to enter.")}>
      <nav aria-label={t("Campaign type")} className="mb-6 flex flex-wrap gap-3">
        <ButtonLink href="/explore" aria-current="page">{t("Reward campaigns")}</ButtonLink>
        <ButtonLink href="/testing" variant="outline">{t("Testing opportunities")}</ButtonLink>
      </nav>
      <p className="mb-6 max-w-xl text-sm text-muted">{t("Reward campaigns pick winners by a draw. Testing opportunities pay for approved work.")}</p>
      {giveaways === null ? (
        <EmptyState title={t("Could not load campaigns")} body={t("Try again shortly.")} />
      ) : giveaways.length === 0 ? (
        <EmptyState
          title={t("No campaigns yet")}
          body={t("Be the first to publish one.")}
          action={<ButtonLink href="/request" variant="outline">{t("Request a campaign")}</ButtonLink>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {giveaways.map((g) => <GiveawayCard key={g.id} giveaway={g} />)}
        </div>
      )}
    </PageShell>
  );
}
