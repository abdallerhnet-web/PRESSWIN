import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Countdown } from "@/components/countdown";
import { Area, Field, Info } from "@/components/field";
import { LocalTime } from "@/components/local-time";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isUuid } from "@/lib/giveaway-input";
import { getT } from "@/lib/i18n/server";
import { isOverdue, TASK_STATUS, type TaskStatus } from "@/lib/managed";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TestingCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase || !isUuid(id)) notFound();
  const { data: c } = await supabase.from("testing_campaigns").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const t = await getT();
  const taken = await supabase.rpc("slots_taken", { p_campaign: id });
  const left = Math.max(0, c.slots - Number(taken.data ?? c.slots));
  const user = (await supabase.auth.getUser()).data.user;
  // Admins can read every task, so filter to this user.
  const task = user
    ? (await supabase.from("testing_tasks").select("*, testing_evidence(id), testing_payments(amount, currency, method, reference, paid_at)")
        .eq("campaign_id", id).eq("tester_id", user.id).maybeSingle()).data
    : null;
  const open = c.status === "open" && Date.parse(c.deadline) > Date.now();
  const status = task?.status as TaskStatus | undefined;
  const editable = status === "reserved" || status === "in_progress" || status === "more_info";
  // testing_payments is one-to-one, so it arrives as an object or null.
  const paid = [task?.testing_payments].flat().filter(Boolean)[0];

  return (
    <PageShell title={c.title} intro={t("Paid tasks, not a draw: you test a product and are paid for work that is approved.")}>
      <div className="flex max-w-xl flex-col gap-6">
        <Card>
          <Badge>{t(open ? "Open" : "Closed")}</Badge>
          <p className="mt-3 text-xl font-semibold"><bdi dir="ltr">{c.reward_per_task} {c.currency}</bdi> · {t("Reward per approved task")}</p>
          <p>{t("Available slots: {n}", { n: left })}</p>
          <p>{t("Deadline")}: <LocalTime iso={c.deadline} /></p>
          {open && <Countdown closesAt={c.deadline} serverNow={Date.now()} />}
          <p className="mt-3 text-sm text-muted">{t("Organizer-written content is shown as written and is not translated.")}</p>
        </Card>
        <Card>
          <dl className="flex flex-col gap-3">
            <Info label={t("Description")} value={c.description} />
            <Info label={t("Website, app or testing link")} value={c.link} />
            <Info label={t("Testing instructions")} value={c.instructions} />
            <Info label={t("Required tasks")} value={c.tasks} />
            <Info label={t("Eligibility requirements")} value={c.eligibility} />
            <Info label={t("Supported devices and operating systems")} value={c.devices} />
            <Info label={t("Geographic restrictions (optional)")} value={c.regions} />
            <Info label={t("Evidence required")} value={c.evidence_required} />
            <Info label={t("Reward funding")} value={`${c.funded_amount} ${c.currency} (${t("Recorded by PRESSWIN, not verified on-chain")})`} />
            <Info label={t("Review and payment terms")} value={t("PRESSWIN reviews each submission. Approved work is paid manually outside this site, with a target of 24 hours after approval. This is not a guarantee. A payment shows as Paid only after PRESSWIN records its reference.")} />
          </dl>
        </Card>
        <Card>
          {!user ? (
            <ButtonLink href={`/login?next=/testing/${id}`}>{t("Log in with X to apply")}</ButtonLink>
          ) : !task || !status ? (
            open && left > 0 ? (
              <ActionForm fields={{ op: "reserve", id }} label={t("Reserve a slot")}>
                <p className="text-sm text-muted">{t("Read the requirements first. Reserving a slot means you intend to do the task.")}</p>
              </ActionForm>
            ) : <p>{t("No slots are available.")}</p>
          ) : (
            <>
              <h2 className="text-xl font-semibold">{t("Your task")}: {t(TASK_STATUS[status][0])}</h2>
              <p className="text-sm text-muted">{t(TASK_STATUS[status][1])}</p>
              <dl className="mt-3 flex flex-col gap-2">
                <Info label={t("Reason")} value={status === "more_info" || status === "rejected" ? task.review_reason : ""} />
                <Info label={t("Written feedback")} value={task.feedback} />
                <Info label={t("Files attached")} value={task.testing_evidence.length ? String(task.testing_evidence.length) : ""} />
              </dl>
              {task.payment_due_at && !paid && (
                <p className="mt-3">{t("Payment target")}: <LocalTime iso={task.payment_due_at} />
                  {isOverdue(status, task.payment_due_at) && <strong className="block text-foreground font-semibold">{t("Overdue")}</strong>}</p>
              )}
              {paid && (
                <dl className="mt-3 flex flex-col gap-2">
                  <Info label={t("Paid")} value={`${paid.amount} ${paid.currency}`} />
                  <Info label={t("Payment method")} value={paid.method} />
                  <Info label={t("Payment reference")} value={paid.reference} />
                </dl>
              )}
              {status === "reserved" && <ActionForm fields={{ op: "start", id: task.id }} label={t("Start task")} />}
              {editable && (
                <>
                  <ActionForm fields={{ op: "upload", id: task.id }} label={t("Attach file")} variant="outline">
                    <Field label={t("Screenshot or proof (PNG, JPEG, WebP or PDF, up to 4 MB)")} name="file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required />
                  </ActionForm>
                  <ActionForm fields={{ op: "submit_task", id: task.id }} label={t("Submit evidence")}>
                    <Area label={t("Written feedback")} name="feedback" required maxLength={5000} defaultValue={task.feedback} />
                    <Area label={t("Bug report (optional)")} name="bug_report" maxLength={5000} defaultValue={task.bug_report} />
                    <Area label={t("Checklist answers (optional)")} name="checklist" maxLength={3000} defaultValue={task.checklist} />
                    <Area label={t("Links, one per line (optional)")} name="urls" maxLength={2000} defaultValue={task.urls} />
                  </ActionForm>
                </>
              )}
            </>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
