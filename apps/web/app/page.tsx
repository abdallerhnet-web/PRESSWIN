import type { CSSProperties } from "react";
import { DrawSteps } from "@/components/draw-steps";
import { Marquee } from "@/components/magic/marquee";
import { ShineBorder } from "@/components/magic/shine-border";
import { RewardList } from "@/components/reward-list";
import { Stamp } from "@/components/stamp";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DRAW_STEPS } from "@/lib/fairness";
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

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

export default async function HomePage() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.3fr_1fr]">
        <div className="relative">
          <Badge>{t("Testnet MVP, built on Stellar")}</Badge>
          <div className="relative">
          <h1 dir="ltr" lang="en" className="mt-6 text-[clamp(4.5rem,24vw,11rem)] leading-[0.95] text-accent">
            <span className="rise block" style={delay(0)}>Press.</span>{" "}
            <span className="rise block text-foreground" style={delay(90)}>Enter.</span>{" "}
            <span className="rise block" style={delay(180)}>Win.</span>
          </h1>
          {/* Beside "Win.", the shortest line, so it covers no text. */}
          <Stamp className="stamp-in pointer-events-none absolute bottom-2 right-0 size-24 rotate-12 text-foreground/80 sm:size-36" />
          </div>
          <p className="rise mt-6 max-w-xl text-lg leading-8 text-muted" style={delay(280)}>
            {t("We are building global infrastructure for community-funded rewards. Today you can run and join prize campaigns that anyone can check, with a test reward in XLM from PRESSWIN.")}
          </p>
        </div>
        <Card className="rise receipt relative rotate-1" style={delay(360)}>
          <ShineBorder borderWidth={3} duration={8} shineColor={["#8f1612", "#e0a458", "#8f1612"]} />
          <p className="text-center text-lg font-black uppercase tracking-[0.3em]">
            <bdi dir="ltr" lang="en">PRESSWIN</bdi>
          </p>
          <p className="mt-1 text-center text-xs font-bold uppercase">{t("How a draw works")}</p>
          <ol className="mt-4 border-y-2 border-dashed border-border py-2 font-mono text-sm uppercase">
            {DRAW_STEPS.map((step, i) => (
              <li key={step.title} className="rise flex justify-between gap-4 py-1" style={delay(520 + i * 70)}>
                <span>{t(step.title)}</span>
                <span aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              </li>
            ))}
          </ol>
          <div aria-hidden className="barcode mt-4" />
        </Card>
      </section>

      {/* Decoration: the same steps are listed in the receipt above. */}
      <div aria-hidden dir="ltr" className="-mx-5 mb-10 -rotate-1 bg-foreground text-background">
        <Marquee pauseOnHover className="py-3 [--duration:24s] [--gap:2rem]">
          {DRAW_STEPS.map((step) => (
            <span key={step.title} className="flex items-center gap-8 whitespace-nowrap text-lg font-black uppercase">
              <span dir="auto">{t(step.title)}</span>
              <span className="text-[#e0a458]">★</span>
            </span>
          ))}
        </Marquee>
      </div>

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
