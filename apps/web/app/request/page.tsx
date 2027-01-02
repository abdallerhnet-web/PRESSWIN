import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Area, Field, Select } from "@/components/field";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";
import { CATEGORIES } from "@/lib/managed";
import { viewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Request a campaign") };
}

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const kind = (await searchParams).kind === "testing" ? "testing" : "reward";
  await viewer("/request");
  const t = await getT();
  const testing = kind === "testing";
  return (
    <PageShell title={t("Request a campaign")} intro={t("PRESSWIN reviews, prepares and publishes every campaign. Sending a request does not publish anything.")}>
      <nav className="mb-6 flex flex-wrap gap-3">
        <Link href="/request?kind=reward" aria-current={testing ? undefined : "page"} className={buttonVariants({ variant: testing ? "outline" : "primary" })}>{t("Reward campaign")}</Link>
        <Link href="/request?kind=testing" aria-current={testing ? "page" : undefined} className={buttonVariants({ variant: testing ? "primary" : "outline" })}>{t("Testing campaign")}</Link>
      </nav>
      <Card className="max-w-xl">
        <ActionForm key={kind} fields={{ op: "submit_request", kind }} label={t("Send request")} className="flex flex-col gap-3">
          <Field label={t("Project or product name")} name="title" required minLength={3} maxLength={120} />
          <Area label={t("Description")} name="description" required minLength={10} maxLength={4000} />
          <Field label={t("Website, app or testing link")} name="link" type="url" placeholder="https://" maxLength={500} required={testing} />
          <Area label={t("Eligibility requirements")} name="eligibility" required minLength={2} maxLength={1000} />
          {testing ? (
            <>
              <Area label={t("Campaign objective")} name="objective" required maxLength={1000} />
              <Select label={t("Product category")} name="category" required>
                {Object.entries(CATEGORIES).map(([value, name]) => <option key={value} value={value}>{t(name)}</option>)}
              </Select>
              <Area label={t("Testing instructions")} name="instructions" required maxLength={4000} />
              <Area label={t("Required tasks")} name="tasks" required maxLength={4000} />
              <Field label={t("Supported devices and operating systems")} name="devices" required maxLength={500} />
              <Field label={t("Geographic restrictions (optional)")} name="regions" maxLength={500} />
              <Area label={t("Evidence required")} name="evidence_required" required maxLength={1000} />
              <Field label={t("Reward per approved task")} name="reward_per_task" type="number" min="0.01" step="0.01" required />
              <Field label={t("Currency")} name="currency" defaultValue="USD" pattern="[A-Z]{3,5}" required />
              <Field label={t("Number of tester slots")} name="tester_slots" type="number" min="1" max="1000" required />
              <p className="text-sm text-muted">{t("Total reward budget is the reward times the slots. The PRESSWIN service fee is quoted separately.")}</p>
            </>
          ) : (
            <Area label={t("Reward you want to give")} name="reward_description" required maxLength={500} />
          )}
          <Field label={t("Deadline (your local time)")} name="deadline" type="datetime-local" required />
          <Area label={t("Additional instructions (optional)")} name="notes" maxLength={2000} />
        </ActionForm>
      </Card>
    </PageShell>
  );
}
