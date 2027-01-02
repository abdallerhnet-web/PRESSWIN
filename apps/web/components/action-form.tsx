"use client";

import { useActionState, useState, type ReactNode } from "react";
import { act, type ActState } from "@/app/managed/actions";
import { useT } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Msg } from "@/lib/i18n";

const EMPTY: ActState = { error: null, done: false };

/** One managed action. `fields` become hidden inputs; `children` are the visible ones. */
export function ActionForm({ fields, label, variant, className, children }: {
  fields: Record<string, string>;
  label: string;
  variant?: "primary" | "outline";
  className?: string;
  children?: ReactNode;
}) {
  const t = useT();
  const [state, action, pending] = useActionState(act, EMPTY);
  const [tzOffset, setTzOffset] = useState("");
  return (
    // React resets a form after its action; keep what was typed so an error loses nothing.
    <form
      action={action}
      onReset={(e) => e.preventDefault()}
      onChange={(e) => {
        const input = e.target as unknown as HTMLInputElement;
        const chosen = input.type === "datetime-local" ? new Date(input.value) : null;
        if (chosen && !Number.isNaN(chosen.getTime())) setTzOffset(String(chosen.getTimezoneOffset()));
      }}
      className={className ?? "mt-3 flex flex-col gap-6"}
    >
      {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} readOnly />)}
      <input type="hidden" name="tzOffset" value={tzOffset} readOnly />
      {children}
      {state.error && <p role="alert" className="text-sm text-foreground font-semibold">{t(state.error as Msg)}</p>}
      {state.done && <p role="status" className="text-sm text-foreground">{t("Saved.")}</p>}
      <button type="submit" disabled={pending} className={buttonVariants({ variant })}>
        {pending ? t("Saving…") : label}
      </button>
    </form>
  );
}
