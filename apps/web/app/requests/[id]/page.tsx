import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Area, Info } from "@/components/field";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { isUuid } from "@/lib/giveaway-input";
import { getT } from "@/lib/i18n/server";
import { REQUEST_STATUS, TASK_STATUS, type RequestStatus, type TaskStatus } from "@/lib/managed";
import { viewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export default async function RequestStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await viewer(`/requests/${id}`);
  if (!isUuid(id)) notFound();
  const { data: r } = await supabase.from("campaign_requests").select("*").eq("id", id).eq("requester_id", user.id).maybeSingle();
  if (!r) notFound();
  const [fee, funding, progress] = await Promise.all([
    supabase.from("service_fees").select("amount, currency, status").eq("request_id", id).maybeSingle(),
    supabase.from("request_funding").select("amount, currency, verified_at").eq("request_id", id).maybeSingle(),
    supabase.rpc("request_progress", { p_request: id }),
  ]);
  const t = await getT();
  const status = r.status as RequestStatus;
  const [name, next] = REQUEST_STATUS[status];
  const cancellable = ["submitted", "under_review", "more_info", "approved", "awaiting_agreement", "awaiting_service_fee"].includes(status);
  const counts = (progress.data ?? []) as { status: TaskStatus; total: number }[];

  return (
    <PageShell title={r.title} intro={t(r.kind === "testing" ? "Testing campaign" : "Reward campaign")}>
      <div className="flex max-w-xl flex-col gap-6">
        <Card>
          <Badge>{t(name)}</Badge>
          <p className="mt-3">{t(next)}</p>
          {r.message && <dl className="mt-3"><Info label={t("Message from PRESSWIN")} value={r.message} /></dl>}
          {status === "more_info" && (
            <ActionForm fields={{ op: "requester", action: "reply", id }} label={t("Send reply")}>
              <Area label={t("Your reply")} name="reply" required maxLength={2000} />
            </ActionForm>
          )}
          {status === "awaiting_agreement" && <ActionForm fields={{ op: "requester", action: "agree_fee", id }} label={t("I agree to this fee")} />}
          {status === "funding_verified" && <ActionForm fields={{ op: "requester", action: "approve_final", id }} label={t("Approve final details")} />}
        </Card>
        <Card>
          <dl className="flex flex-col gap-3">
            <Info label={t("Service fee")} value={fee.data ? `${fee.data.amount} ${fee.data.currency} (${t(fee.data.status === "paid" ? "Paid" : "Quoted, not paid")})` : t("Not quoted yet")} />
            <Info label={t("Reward funding")} value={funding.data ? `${funding.data.amount} ${funding.data.currency} (${t("Recorded by PRESSWIN, not verified on-chain")})` : t("Proposed only, not funded")} />
            {r.total_budget && <Info label={t("Maximum reward budget")} value={`${r.total_budget} ${r.currency}`} />}
            <Info label={t("Description")} value={r.description} />
            <Info label={t("Eligibility requirements")} value={r.eligibility} />
            <Info label={t("Required tasks")} value={r.tasks} />
            <Info label={t("Reward you want to give")} value={r.reward_description} />
          </dl>
        </Card>
        {counts.length > 0 && (
          <Card>
            <h2 className="font-semibold">{t("Tester progress")}</h2>
            <ul className="mt-2">{counts.map((c) => <li key={c.status}>{t(TASK_STATUS[c.status][0])}: {c.total}</li>)}</ul>
          </Card>
        )}
        {cancellable && <ActionForm fields={{ op: "requester", action: "cancel", id }} label={t("Cancel request")} variant="outline" />}
      </div>
    </PageShell>
  );
}
