import Link from "next/link";
import { DrawSteps } from "@/components/draw-steps";
import { HeroDraw } from "@/components/hero-draw";
import { RewardList } from "@/components/reward-list";
import { ButtonLink } from "@/components/ui/button";
import { PRIZE_LABEL } from "@/lib/chain/config";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { listGiveaways } from "@/lib/giveaways";
import { getT } from "@/lib/i18n/server";

export default async function HomePage() {
  const t = await getT();
  const example = ((await listGiveaways()) ?? []).find((g) => g.campaignId && isAcceptingEntries(g));
  const facts = [
    [t("Entry fee"), t("Entering costs nothing. You only log in with X."), t("Free")],
    [t("Network"), t("The test reward is locked on Stellar testnet."), "Stellar"],
    [t("Result check"), t("Anyone can re-run the draw from the proof page."), t("You")],
  ] as const;
  const points = [
    t("No wallet needed to enter"),
    t("One entry per X account"),
    t("A public random number picks the winner"),
    t("The winner signs with their own wallet"),
  ];

  return (
    <>
      <section className="hero px-5 pt-12 text-center sm:pt-20">
        <div className="mx-auto max-w-3xl">
          <h1 dir="ltr" lang="en" className="hero-title font-display text-5xl font-medium leading-[1.12] tracking-tight sm:text-7xl">
            <span className="block">Press.</span>
            <span className="block">Enter.</span>
            <span className="block">Win.</span>
          </h1>
          <div className="mt-6">
            <HeroDraw>
              <ButtonLink href="/explore">{t("Find campaigns")}</ButtonLink>
              <ButtonLink href="/request" variant="outline">{t("Request a campaign")}</ButtonLink>
            </HeroDraw>
          </div>
          <dl className="glass grid divide-y divide-border text-start sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {facts.map(([name, note, value]) => (
              <div key={name} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <dt className="text-sm font-semibold">{name}</dt>
                  <dd className="mt-1 text-xs leading-5 text-muted">{note}</dd>
                </div>
                <dd className="font-display text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5">
        <section className="py-16" aria-labelledby="together">
          <h2 id="together" className="font-display text-4xl font-medium leading-tight tracking-tight">
            {t("Enter together,")}
            <span className="block text-muted">{t("check it yourself")}</span>
          </h2>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {points.map((point) => (
              <li key={point} className="glass flex items-center gap-3 px-4 py-3.5 text-sm">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-border text-accent">✓</span>
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <DrawSteps />
          </div>
          {example && (
            <Link href={`/giveaway/${encodeURIComponent(example.id)}`} className="glass glow mt-8 block max-w-sm break-words p-4">
              <span className="text-xs text-muted">{t("Live example from a campaign page")}</span>
              <span dir="auto" className="mt-2 block font-semibold">{example.title}</span>
              <span className="mt-1 block text-sm text-accent">{t(PRIZE_LABEL)}</span>
            </Link>
          )}
          <ButtonLink href="/how-it-works" variant="outline" className="mt-8">{t("What you still have to trust")}</ButtonLink>
        </section>

        <section className="pb-16" aria-labelledby="supported">
          <h2 id="supported" className="font-display text-2xl font-medium">{t("What works today")}</h2>
          <p className="mt-3 leading-7 text-muted">{t("Reward draws run on Stellar testnet with test XLM that has no real value. Testing rewards are paid manually by PRESSWIN after it approves your work, and each payment is recorded with its reference.")}</p>
        </section>

        <RewardList />
      </div>
    </>
  );
}
