"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/giveaway/[id]/chain-actions";
import { useT } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Msg } from "@/lib/i18n";

/** One organizer button that sends a Stellar transaction. */
export function ChainStep({
  action,
  giveawayId,
  label,
  hint,
}: {
  action: (state: ActionResult, form: FormData) => Promise<ActionResult>;
  giveawayId: string;
  label: string;
  hint: string;
}) {
  const t = useT();
  const [state, submit, pending] = useActionState(action, { error: null });
  return (
    <form action={submit} className="mt-4">
      <input type="hidden" name="giveawayId" value={giveawayId} />
      <button type="submit" disabled={pending} className={buttonVariants()}>
        {pending ? t("Waiting for Stellar…") : label}
      </button>
      <p className="mt-2 text-sm text-muted">{hint}</p>
      {state.error && <p role="alert" className="mt-2 text-sm text-foreground font-semibold">{t(state.error as Msg)}</p>}
    </form>
  );
}
