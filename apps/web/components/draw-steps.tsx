import { Card } from "@/components/ui/card";
import { DRAW_STEPS } from "@/lib/fairness";
import { getT } from "@/lib/i18n/server";

export async function DrawSteps() {
  const t = await getT();
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {DRAW_STEPS.map((step, index) => (
        <li key={step.title}>
          <Card className="h-full">
            <span className="text-sm font-bold text-accent">{String(index + 1).padStart(2, "0")}</span>
            <h3 className="mt-3 font-semibold">{t(step.title)}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{t(step.body)}</p>
          </Card>
        </li>
      ))}
    </ol>
  );
}
