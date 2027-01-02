"use client";

import { useActionState, useState } from "react";
import { createGiveaway, type CreateState } from "@/app/create/actions";
import { useT } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Msg } from "@/lib/i18n";

const EMPTY: CreateState = {
  error: null,
  values: { title: "", description: "", prize: "", prizeType: "other", closesAt: "", tzOffset: "" },
};

const field = "mt-1 w-full rounded-xl border border-muted bg-background px-4 py-3 text-base text-foreground";

export function CreateGiveawayForm() {
  const t = useT();
  const [state, action, pending] = useActionState(createGiveaway, EMPTY);
  const [tzOffset, setTzOffset] = useState("");
  const { values } = state;

  return (
    <form action={action} className="flex flex-col gap-6">
      {state.error && <p role="alert" className="text-sm text-foreground font-semibold">{t(state.error as Msg)}</p>}
      <label className="text-sm font-semibold">
        {t("Title")}
        <input dir="auto" name="title" required minLength={3} maxLength={120} defaultValue={values.title} className={field} />
      </label>
      <label className="text-sm font-semibold">
        {t("Description, rules and eligibility")}
        <textarea dir="auto" name="description" rows={4} maxLength={5000} defaultValue={values.description} className={field} />
      </label>
      <label className="text-sm font-semibold">
        {t("Advertised reward (display only)")}
        <input dir="auto" name="prize" required maxLength={500} defaultValue={values.prize} className={field} aria-describedby="prize-note" />
      </label>
      <p id="prize-note" className="-mt-3 text-sm text-muted">
        {t("Shown on your campaign and recorded in its rules. It is not locked or paid by PRESSWIN. This version locks a fixed 10 test XLM, whatever you write here.")}
      </p>
      {/* The column is required, but the type changes nothing today, so it is not asked. */}
      <input type="hidden" name="prizeType" value={values.prizeType} readOnly />
      <label className="text-sm font-semibold">
        {t("Closes (your local time)")}
        <input
          name="closesAt" type="datetime-local" required defaultValue={values.closesAt} className={field}
          onChange={(e) => {
            const chosen = new Date(e.target.value);
            setTzOffset(Number.isNaN(chosen.getTime()) ? "" : String(chosen.getTimezoneOffset()));
          }}
        />
      </label>
      <input type="hidden" name="tzOffset" value={tzOffset || values.tzOffset} readOnly />
      <p className="text-sm text-muted">
        {t("Entries open once you lock the 10 test XLM on the next screen. It comes from PRESSWIN's own test wallet. You cannot edit a campaign after the reward is locked. Your name is shown on it.")}
      </p>
      <button type="submit" disabled={pending} className={buttonVariants()}>
        {t(pending ? "Publishing..." : "Publish campaign")}
      </button>
    </form>
  );
}
