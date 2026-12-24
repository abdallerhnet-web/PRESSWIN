import type { Metadata } from "next";
import { DrawSteps } from "@/components/draw-steps";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "How it works" };

const LIMITS = [
  "This is the planned design. It is not built or audited yet.",
  "The draw is not trustless. PRESSWIN and the organizer decide which entries are eligible before the list is frozen.",
  "Social login makes fake accounts harder, not impossible.",
  "The randomness comes from an external public beacon (drand), which you have to trust as a group.",
] as const;

export default function HowItWorksPage() {
  return (
    <PageShell title="How fairness works" intro="What we plan to make checkable, and what you still have to trust.">
      <DrawSteps />
      <Card className="mt-6">
        <h2 className="text-lg font-semibold">Limits you should know</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          {LIMITS.map((l) => <li key={l}>{l}</li>)}
        </ul>
      </Card>
    </PageShell>
  );
}
