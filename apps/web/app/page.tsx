import { DrawSteps } from "@/components/draw-steps";
import { RewardList } from "@/components/reward-list";
import Link from "next/link";
import { GiveawayCard } from "@/components/giveaway-card";
import { PressDraw } from "@/components/press-draw";
import { ButtonLink } from "@/components/ui/button";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { listGiveaways } from "@/lib/giveaways";
import { getT } from "@/lib/i18n/server";

export default async function HomePage() {
  const t = await getT();
  const open = ((await listGiveaways()) ?? []).filter((g) => (g.campaignId || g.legacy) && isAcceptingEntries(g)).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-x-10 gap-y-7 py-7 sm:py-16 lg:grid-cols-2">
        <h1 dir="ltr" lang="en" className="font-display text-[2.5rem] font-extrabold leading-[1.12] sm:text-6xl lg:self-end">
          Press. Enter. <span className="block text-accent">Win.</span>
        </h1>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PressDraw />
        </div>
        <div className="lg:self-start">
          <p className="max-w-md text-lg leading-8 text-muted">
            {t("Join a prize draw with your X account, then check the result yourself. Rewards are test XLM with no real value.")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/explore">{t("Find campaigns")}</ButtonLink>
            <ButtonLink href="/request" variant="outline">{t("Request a campaign")}</ButtonLink>
          </div>
          <Link href="/testing" className="mt-3 inline-flex min-h-11 items-center underline">{t("Testing opportunities")}</Link>
        </div>
      </section>

      {open.length > 0 && (
        <section className="pb-16" aria-labelledby="open">
          <h2 id="open" className="mb-6 font-display text-2xl font-bold">{t("Open now")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((g) => <GiveawayCard key={g.id} giveaway={g} />)}
          </div>
        </section>
      )}

      <section className="pb-16" aria-labelledby="supported">
        <h2 id="supported" className="font-display text-2xl font-bold">{t("What works today")}</h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted">{t("Reward draws run on Stellar testnet with test XLM that has no real value. Testing rewards are paid manually by PRESSWIN after it approves your work, and each payment is recorded with its reference.")}</p>
      </section>

      <section className="pb-16" aria-labelledby="flow">
        <h2 id="flow" className="mb-6 font-display text-2xl font-bold">{t("How a draw works")}</h2>
        <DrawSteps />
        <ButtonLink href="/how-it-works" variant="outline" className="mt-5">{t("What you still have to trust")}</ButtonLink>
      </section>

      <RewardList />
    </div>
  );
}
