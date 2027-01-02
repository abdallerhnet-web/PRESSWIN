import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Area, Field, Info, Select } from "@/components/field";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { isUuid } from "@/lib/giveaway-input";
import { isOverdue, REQUEST_STATUS, type RequestStatus } from "@/lib/managed";
import { viewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

const NEXT: Partial<Record<RequestStatus, string[]>> = {
  submitted: ["under_review", "rejected", "cancelled"],
  under_review: ["more_info", "approved", "rejected", "cancelled"],
  more_info: ["under_review", "rejected", "cancelled"],
  approved: ["cancelled"],
  awaiting_agreement: ["cancelled"],
  awaiting_service_fee: ["cancelled"],
  preparing: ["awaiting_funding", "cancelled"],
  awaiting_funding: ["cancelled"],
  funding_verified: ["cancelled"],
  ready_for_publication: ["cancelled"],
  published: ["completed"],
};

const REVIEW: Record<string, string[]> = {
  reserved: ["rejected"],
  in_progress: ["rejected"],
  submitted: ["under_review", "approved", "more_info", "rejected"],
  under_review: ["approved", "more_info", "rejected"],
  more_info: ["rejected"],
  approved: ["payment_processing"],
};

/** English only. */
export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await viewer(`/admin/requests/${id}`);
  if ((await supabase.rpc("is_admin")).data !== true || !isUuid(id)) notFound();
  const { data: r } = await supabase.from("campaign_requests").select("*, profiles(display_name, x_username)").eq("id", id).maybeSingle();
  if (!r) notFound();
  const [fee, funding, notes, campaign] = await Promise.all([
    supabase.from("service_fees").select("*").eq("request_id", id).maybeSingle(),
    supabase.from("request_funding").select("*").eq("request_id", id).maybeSingle(),
    supabase.from("request_notes").select("id, note, created_at").eq("request_id", id).order("created_at"),
    supabase.from("testing_campaigns").select("id, reward_per_task, currency, funded_amount, slots").eq("request_id", id).maybeSingle(),
  ]);
  const tasks = campaign.data
    ? (await supabase.from("testing_tasks").select("*, profiles(x_username), testing_evidence(path), testing_payments(amount, currency, method, reference, paid_at)")
        .eq("campaign_id", campaign.data.id).order("reserved_at")).data ?? []
    : [];
  // Short-lived links; storage rules allow admins and the owner only.
  const paths = tasks.flatMap((task) => task.testing_evidence.map((e: { path: string }) => e.path));
  const signed = paths.length ? (await supabase.storage.from("evidence").createSignedUrls(paths, 300)).data ?? [] : [];
  const url = (path: string) => signed.find((s) => s.path === path)?.signedUrl;
  const ids = [id, ...tasks.map((task) => task.id)];
  const audit = (await supabase.from("audit_events").select("*").in("entity_id", ids).order("id", { ascending: false }).limit(100)).data ?? [];
  const status = r.status as RequestStatus;
  const owner = [r.profiles].flat()[0];
  const count = (s: string) => tasks.filter((task) => task.status === s).length;

  return (
    <div lang="en" dir="ltr">
    <PageShell title={r.title} intro={`${r.kind} request · ${REQUEST_STATUS[status][0]}`}>
      <div className="flex max-w-2xl flex-col gap-6">
        <Card>
          <dl className="flex flex-col gap-2">
            <Info label="Organizer" value={`${owner?.display_name ?? ""} @${owner?.x_username ?? ""}`} />
            {["description", "link", "objective", "category", "instructions", "tasks", "eligibility", "devices", "regions",
              "evidence_required", "reward_description", "reward_per_task", "tester_slots", "total_budget", "currency", "deadline", "notes", "reply"]
              .map((key) => <Info key={key} label={key.replaceAll("_", " ")} value={r[key] == null ? "" : String(r[key])} />)}
            <Info label="Service fee" value={fee.data ? `${fee.data.amount} ${fee.data.currency}, ${fee.data.status} ${fee.data.paid_at ?? ""} ${fee.data.reference ?? ""}` : "not quoted"} />
            <Info label="Reward funding" value={funding.data ? `${funding.data.amount} ${funding.data.currency} via ${funding.data.method}, ${funding.data.reference}` : "not verified"} />
          </dl>
        </Card>
        {NEXT[status] && (
          <Card>
            <ActionForm fields={{ op: "admin_status", id }} label="Change status">
              <Select label="New status" name="to">{NEXT[status]!.map((to) => <option key={to} value={to}>{REQUEST_STATUS[to as RequestStatus][0]}</option>)}</Select>
              <Area label="Message to organizer (required for more information, reject, cancel)" name="message" maxLength={1000} />
            </ActionForm>
          </Card>
        )}
        {(status === "approved" || status === "awaiting_agreement") && (
          <Card>
            <ActionForm fields={{ op: "admin_quote", id }} label="Send quotation">
              <Field label="Service fee" name="amount" type="number" min="0.01" step="0.01" required />
              <Field label="Currency" name="currency" defaultValue="USD" required />
            </ActionForm>
          </Card>
        )}
        {status === "awaiting_service_fee" && (
          <Card>
            <ActionForm fields={{ op: "admin_fee", id }} label="Record fee as paid">
              <Field label="Payment reference (only after the money arrived)" name="reference" required minLength={3} />
            </ActionForm>
          </Card>
        )}
        {status === "awaiting_funding" && (
          <Card>
            <ActionForm fields={{ op: "admin_funding", id }} label="Record received funding">
              <Field label={`Amount received (${r.currency})`} name="amount" type="number" min="0.01" step="0.01" required />
              <Field label="Method" name="method" required />
              <Field label="Reference" name="reference" required minLength={3} />
            </ActionForm>
          </Card>
        )}
        {status === "ready_for_publication" && (
          <Card>
            {r.kind === "testing" ? <ActionForm fields={{ op: "admin_publish_testing", id }} label="Publish testing campaign" /> : (
              <ActionForm fields={{ op: "admin_publish_reward", id }} label="Link published campaign">
                <Field label="Campaign ID (from its page address; reward must be locked)" name="giveaway" required />
              </ActionForm>
            )}
          </Card>
        )}
        <Card>
          <h2 className="font-semibold">Internal notes</h2>
          <ul>{(notes.data ?? []).map((n) => <li key={n.id} dir="auto" className="mt-2 whitespace-pre-wrap">{n.note}</li>)}</ul>
          <ActionForm fields={{ op: "admin_note", id }} label="Add note" variant="outline">
            <Area label="Note" name="note" required maxLength={2000} />
          </ActionForm>
        </Card>
        {campaign.data && (
          <Card>
            <h2 className="font-semibold">Completion report</h2>
            <p>Slots used: {tasks.length - count("rejected")} of {campaign.data.slots}. Approved and unpaid: {count("approved") + count("payment_processing")}. Paid: {count("paid")}. Rejected: {count("rejected")}.</p>
            <p>Committed: {(count("approved") + count("payment_processing") + count("paid")) * campaign.data.reward_per_task} of {campaign.data.funded_amount} {campaign.data.currency} funded.</p>
          </Card>
        )}
        {tasks.map((task) => {
          const paid = [task.testing_payments].flat().filter(Boolean)[0];
          return (
            <Card key={task.id}>
              <h3 className="font-semibold">@{[task.profiles].flat()[0]?.x_username} · {task.status}
                {isOverdue(task.status, task.payment_due_at) && <span className="text-foreground font-semibold"> · OVERDUE</span>}</h3>
              <dl className="mt-2 flex flex-col gap-2">
                <Info label="Feedback" value={task.feedback} />
                <Info label="Bug report" value={task.bug_report} />
                <Info label="Checklist" value={task.checklist} />
                <Info label="Links" value={task.urls} />
                <Info label="Reason" value={task.review_reason} />
                <Info label="Approved at" value={task.approved_at} />
                <Info label="Payment due" value={task.payment_due_at} />
                <Info label="Payment" value={paid ? `${paid.amount} ${paid.currency} via ${paid.method}, ${paid.reference}, ${paid.paid_at}` : ""} />
              </dl>
              {task.testing_evidence.map((e: { path: string }, i: number) => (
                <a key={e.path} href={url(e.path) ?? undefined} target="_blank" rel="noreferrer" className="mr-3 underline">File {i + 1}</a>
              ))}
              {REVIEW[task.status] && (
                <ActionForm fields={{ op: "admin_review", id: task.id }} label="Save decision">
                  <Select label="Decision" name="to">{REVIEW[task.status]!.map((to) => <option key={to} value={to}>{to.replaceAll("_", " ")}</option>)}</Select>
                  <Area label="Reason (required for more information or reject)" name="reason" maxLength={1000} />
                </ActionForm>
              )}
              {(task.status === "approved" || task.status === "payment_processing") && (
                <ActionForm fields={{ op: "admin_payment", id: task.id }} label={`Confirm ${campaign.data!.reward_per_task} ${campaign.data!.currency} was paid`}>
                  <Field label="Method" name="method" required />
                  <Field label="Transaction reference" name="reference" required minLength={3} />
                </ActionForm>
              )}
            </Card>
          );
        })}
        <Card>
          <h2 className="font-semibold">Audit history</h2>
          <ul className="mt-2 text-sm">
            {audit.map((a) => <li key={a.id} className="break-all">{a.created_at} · {a.action} · {a.from_status ?? ""} → {a.to_status ?? ""} · by {a.actor}</li>)}
          </ul>
        </Card>
      </div>
    </PageShell>
    </div>
  );
}
