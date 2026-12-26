"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/giveaway/[id]/chain-actions";
import { buttonVariants } from "@/components/ui/button";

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
  const [state, submit, pending] = useActionState(action, { error: null });
  return (
    <form action={submit} className="mt-4">
      <input type="hidden" name="giveawayId" value={giveawayId} />
      <button type="submit" disabled={pending} className={buttonVariants()}>
        {pending ? "Waiting for Stellar…" : label}
      </button>
      <p className="mt-2 text-xs text-muted">{hint}</p>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
