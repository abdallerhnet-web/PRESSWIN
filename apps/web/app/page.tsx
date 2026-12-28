import { DrawSteps } from "@/components/draw-steps";
import { RewardList } from "@/components/reward-list";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PATHS = [
  {
    title: "Participate",
    body: "Find a campaign and join with your X account. Save your entry ID, see the result and check it. Only winners need a Stellar wallet to claim.",
    href: "/explore",
    action: "Find campaigns",
  },
  {
    title: "Create / Fund",
    body: "For creators, communities and organizations. Publish a campaign, lock the test reward, close entries and draw. Funding with your own money is not available yet.",
    href: "/create",
    action: "Create a campaign",
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="py-12 text-center sm:py-20">
        <Badge>Testnet MVP, built on Stellar</Badge>
        <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tighter sm:text-7xl">
          Press. Enter. <span className="text-accent">Win.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-muted">
          We are building global infrastructure for community-funded rewards. Today you can run and join prize
          campaigns that anyone can check, with a test reward in XLM from PRESSWIN.
        </p>
      </section>

      <section className="grid gap-4 pb-16 sm:grid-cols-2" aria-label="Choose your path">
        {PATHS.map((path) => (
          <Card key={path.title} className="flex flex-col items-start">
            <h2 className="text-2xl font-bold tracking-tight">{path.title}</h2>
            <p className="mt-2 flex-1 leading-7 text-muted">{path.body}</p>
            <ButtonLink href={path.href} className="mt-5">{path.action}</ButtonLink>
          </Card>
        ))}
      </section>

      <section className="pb-16" aria-labelledby="flow">
        <h2 id="flow" className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">How a draw works</h2>
        <DrawSteps />
        <ButtonLink href="/how-it-works" variant="outline" className="mt-5">What you still have to trust</ButtonLink>
      </section>

      <RewardList />
    </div>
  );
}
