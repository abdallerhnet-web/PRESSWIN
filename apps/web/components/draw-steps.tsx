import { Card } from "@/components/ui/card";
import { DRAW_STEPS } from "@/lib/fairness";

export function DrawSteps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {DRAW_STEPS.map((step, index) => (
        <li key={step.title}>
          <Card className="h-full">
            <span className="text-sm font-bold text-accent">{String(index + 1).padStart(2, "0")}</span>
            <h3 className="mt-3 font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{step.body}</p>
          </Card>
        </li>
      ))}
    </ol>
  );
}
