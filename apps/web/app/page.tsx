import { DrawSteps } from "@/components/draw-steps";
import { RewardList } from "@/components/reward-list";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="py-12 text-center sm:py-20">
        <Badge>{t("Testnet MVP, built on Stellar")}</Badge>
        <h1 dir="ltr" lang="en" className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tighter sm:text-7xl">
          Press. Enter. <span className="text-accent">Win.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-muted">
          {t("We are building global infrastructure for community-funded rewards. Today you can run and join prize campaigns that anyone can check, with a test reward in XLM from PRESSWIN.")}
        </p>
      </section>

      <section className="grid gap-4 pb-16 sm:grid-cols-2" aria-label={t("Choose your path")}>
        {PATHS.map((path) => (
          <Card key={path.title} className="flex flex-col items-start">
            <h2 className="text-2xl font-bold tracking-tight">{t(path.title)}</h2>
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
        <h2 id="supported" className="text-2xl font-bold tracking-tight">{t("What works today")}</h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted">{t("Reward draws run on Stellar testnet with test XLM that has no real value. Testing rewards are paid manually by PRESSWIN after it approves your work, and each payment is recorded with its reference.")}</p>
      </section>

      <section className="pb-16" aria-labelledby="flow">
        <h2 id="flow" className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">{t("How a draw works")}</h2>
        <DrawSteps />
        <ButtonLink href="/how-it-works" variant="outline" className="mt-5">{t("What you still have to trust")}</ButtonLink>
      </section>

      <RewardList />
    </div>
  );
}
