import { DrawSteps } from "@/components/draw-steps";
import { RewardList } from "@/components/reward-list";
import { GiveawayCard } from "@/components/giveaway-card";
import { PressDraw } from "@/components/press-draw";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { listGiveaways } from "@/lib/giveaways";
import { getT } from "@/lib/i18n/server";

const PATHS = [
  {
    title: "Explore & Win",
    body: "Enter reward campaigns decided by a draw you can check, or test products and get paid for approved work. You log in with X.",
    links: [["/explore", "Find campaigns"], ["/testing", "Testing opportunities"]],
  },
  {
    title: "Create & Fund",
    body: "Ask PRESSWIN to run a reward or testing campaign for you. We review it, quote a service fee, check the reward funding and publish it. Reward money is separate from our fee.",
    links: [["/request?kind=reward", "Reward campaign"], ["/request?kind=testing", "Testing campaign"]],
  },
] as const;

export default async function HomePage() {
  const t = await getT();
  const open = ((await listGiveaways()) ?? []).filter((g) => (g.campaignId || g.legacy) && isAcceptingEntries(g)).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-2">
        <div>
          <h1 dir="ltr" lang="en" className="font-display text-[3.25rem] font-extrabold leading-[1.08] sm:text-7xl">
            <span className="block">Press.</span>
            <span className="block">Enter.</span>
            <span className="block text-accent">Win.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-muted">
            {t("Join a prize draw with your X account, then check the result yourself. Rewards are test XLM with no real value.")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/explore">{t("Find campaigns")}</ButtonLink>
            <ButtonLink href="/request" variant="outline">{t("Request a campaign")}</ButtonLink>
          </div>
        </div>
        <PressDraw />
      </section>

      {open.length > 0 && (
        <section className="pb-16" aria-labelledby="open">
          <h2 id="open" className="mb-6 font-display text-2xl font-bold">{t("Open now")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((g) => <GiveawayCard key={g.id} giveaway={g} />)}
          </div>
        </section>
      )}

      <section className="grid gap-4 pb-16 sm:grid-cols-2" aria-label={t("Choose your path")}>
        {PATHS.map((path) => (
          <Card key={path.title} className="flex flex-col items-start">
            <h2 className="font-display text-2xl font-bold">{t(path.title)}</h2>
            <p className="mt-2 flex-1 leading-7 text-muted">{t(path.body)}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {path.links.map(([href, label], i) => (
                <ButtonLink key={href} href={href} variant={i ? "outline" : "primary"}>{t(label)}</ButtonLink>
              ))}
            </div>
          </Card>
        ))}
      </section>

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
