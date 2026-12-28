import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { REWARD_TYPES, type RewardType } from "@/lib/rewards";

function List({ rewards, label }: { rewards: readonly RewardType[]; label: string }) {
  return (
    <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rewards.map((reward) => (
        <li key={reward.id}>
          <Card className="h-full p-4">
            <Badge>{label}</Badge>
            <h3 className="mt-3 font-semibold">{reward.name}</h3>
            <p className="mt-1 text-sm leading-6 text-muted">{reward.note}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function RewardList() {
  return (
    <section className="pb-16" aria-labelledby="rewards">
      <h2 id="rewards" className="text-2xl font-bold tracking-tight sm:text-3xl">Rewards</h2>
      <h3 className="mt-6 font-semibold">Working today</h3>
      <List rewards={REWARD_TYPES.filter((r) => r.status === "live")} label="Testnet" />
      <h3 className="mt-8 font-semibold">Roadmap: not available yet</h3>
      <List rewards={REWARD_TYPES.filter((r) => r.status === "planned")} label="Planned" />
    </section>
  );
}
