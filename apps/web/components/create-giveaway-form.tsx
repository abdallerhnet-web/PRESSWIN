"use client";

import { useActionState, useState } from "react";
import { createGiveaway, type CreateState } from "@/app/create/actions";
import { buttonVariants } from "@/components/ui/button";
import { PRIZE_TYPES } from "@/lib/giveaway-input";

const EMPTY: CreateState = {
  error: null,
  values: { title: "", description: "", prize: "", prizeType: "other", closesAt: "", tzOffset: "" },
};

const field = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-base text-foreground";

export function CreateGiveawayForm() {
  const [state, action, pending] = useActionState(createGiveaway, EMPTY);
  const [tzOffset, setTzOffset] = useState("");
  const { values } = state;

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      <label className="text-sm font-medium">
        Title
        <input name="title" required minLength={3} maxLength={120} defaultValue={values.title} className={field} />
      </label>
      <label className="text-sm font-medium">
        Description and rules (optional)
        <textarea name="description" rows={4} maxLength={5000} defaultValue={values.description} className={field} />
      </label>
      <label className="text-sm font-medium">
        Prize
        <input name="prize" required maxLength={500} defaultValue={values.prize} className={field} />
      </label>
      <label className="text-sm font-medium">
        Prize type
        <select key={values.prizeType} name="prizeType" defaultValue={values.prizeType} className={field}>
          {PRIZE_TYPES.map((type) => (
            <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        Closes (your local time)
        <input
          name="closesAt" type="datetime-local" required defaultValue={values.closesAt} className={field}
          onChange={(e) => {
            const chosen = new Date(e.target.value);
            setTzOffset(Number.isNaN(chosen.getTime()) ? "" : String(chosen.getTimezoneOffset()));
          }}
        />
      </label>
      <input type="hidden" name="tzOffset" value={tzOffset || values.tzOffset} readOnly />
      <p className="text-xs text-muted">
        Entries open once you lock the prize on the next screen. PRESSWIN locks and pays 10 test XLM from its own test
        wallet, not the prize you describe above. You cannot edit a giveaway after publishing. Your name is shown on it.
      </p>
      <button type="submit" disabled={pending} className={buttonVariants()}>
        {pending ? "Publishing..." : "Publish giveaway"}
      </button>
    </form>
  );
}
