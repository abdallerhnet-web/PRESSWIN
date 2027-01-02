import { DRAW_STEPS } from "@/lib/fairness";
import { getT } from "@/lib/i18n/server";

export async function DrawSteps() {
  const t = await getT();
  return (
    <ol className="timeline">
      {DRAW_STEPS.map((step) => (
        <li key={step.title}>
          <div className="glass px-4 py-3">
            <h3 className="text-sm font-semibold">{t(step.title)}</h3>
            <p className="mt-1 text-sm leading-6 text-muted">{t(step.body)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
