import { BRAND } from "@presswin/shared";
import { DrawSteps } from "@/components/draw-steps";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const AUDIENCES = [
  { title: "Creators", body: "Reward your audience and show how the winner was picked." },
  { title: "Communities", body: "Run member giveaways with rules everyone can read up front." },
  { title: "Brands", body: "Run campaigns with a record you can point to afterwards." },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="py-16 text-center sm:py-28">
        <Badge>Built on Stellar. In development.</Badge>
        <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tighter sm:text-7xl">
          Press. Enter. <span className="text-accent">Win.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-muted">
          {BRAND.name} is building giveaways you can check for yourself. Enter with your social account, no wallet needed.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <ButtonLink href="/explore">Explore giveaways</ButtonLink>
          <ButtonLink href="/how-it-works" variant="outline">See how fairness works</ButtonLink>
        </div>
      </section>

      <section className="pb-16" aria-labelledby="flow">
        <h2 id="flow" className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">How a draw will work</h2>
        <DrawSteps />
      </section>

      <section className="grid gap-4 pb-16 sm:grid-cols-3" aria-label="Who it is for">
        {AUDIENCES.map((a) => (
          <Card key={a.title}>
            <h2 className="font-semibold">{a.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{a.body}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}
