import type { Metadata } from "next";
import { DrawSteps } from "@/components/draw-steps";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { OPERATOR_LIMIT } from "@/lib/disclosure";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("How it works") };
}

const LIMITS = [
  OPERATOR_LIMIT,
  "The organizer starts the draw. If they do not, nobody is paid and the reward returns to PRESSWIN.",
  "This runs on Stellar testnet and is not audited. Nothing here has real value.",
  "Only PRESSWIN's test reward is locked. Rewards an organizer advertises are not deposited or verified.",
  "The draw is not trustless. PRESSWIN and the organizer decide which entries are eligible before the list is frozen.",
  "Social login makes fake accounts harder, not impossible.",
  "The randomness comes from an external public beacon (drand), which you have to trust as a group.",
] as const;

export default async function HowItWorksPage() {
  const t = await getT();
  return (
    <PageShell title={t("How fairness works")} intro={t("What you can check, and what you still have to trust.")}>
      <DrawSteps />
      <Card className="mt-6">
        <h2 className="text-lg font-semibold">{t("Limits you should know")}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-6 text-muted">
          {LIMITS.map((l) => <li key={l}>{t(l)}</li>)}
        </ul>
      </Card>
    </PageShell>
  );
}
