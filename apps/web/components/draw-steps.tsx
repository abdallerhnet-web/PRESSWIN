import { DRAW_STEPS } from "@/lib/fairness";
import { getT } from "@/lib/i18n/server";

export async function DrawSteps() {
  const t = await getT();
  return (
    <ol className="ms-4 max-w-xl">
      {DRAW_STEPS.map((step, index) => (
        <li key={step.title} className="relative border-s-2 border-border ps-8 pb-8 last:border-transparent last:pb-0">
          <span className="absolute -start-[1.05rem] top-0 grid size-8 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{index + 1}</span>
          <h3 className="font-semibold">{t(step.title)}</h3>
          <p className="mt-1 text-sm leading-6 text-muted">{t(step.body)}</p>
        </li>
      ))}
    </ol>
  );
}
