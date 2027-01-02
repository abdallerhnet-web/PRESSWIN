import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { REWARD_TYPES, type RewardType } from "@/lib/rewards";

async function List({ rewards, label }: { rewards: readonly RewardType[]; label: string }) {
  const t = await getT();
  return (
    <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rewards.map((reward) => (
        <li key={reward.id}>
          <Card className="h-full p-4">
            <Badge>{label}</Badge>
            <h3 className="mt-3 font-semibold">{t(reward.name)}</h3>
            <p className="mt-1 text-sm leading-6 text-muted">{t(reward.note)}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export async function RewardList() {
  const t = await getT();
  return (
    <section className="pb-16" aria-labelledby="rewards">
      <h2 id="rewards" className="text-2xl font-bold tracking-tight sm:text-3xl">{t("Rewards")}</h2>
      <h3 className="mt-6 font-semibold">{t("Working today")}</h3>
      <List rewards={REWARD_TYPES.filter((r) => r.status === "live")} label={t("Testnet")} />
      <details className="mt-8">
        <summary className="min-h-11 cursor-pointer font-semibold">{t("Roadmap: not available yet")}</summary>
        <List rewards={REWARD_TYPES.filter((r) => r.status === "planned")} label={t("Planned")} />
      </details>
    </section>
  );
}
