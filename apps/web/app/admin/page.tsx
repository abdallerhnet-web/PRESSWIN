import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { Card } from "@/components/ui/card";
import { CampaignList } from "./campaign-list";
import { isOverdue, REQUEST_STATUS, type RequestStatus } from "@/lib/managed";
import { viewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

/** English only. The database refuses every admin read and write for anyone else. */
export default async function AdminPage() {
  const { supabase, user } = await viewer("/admin");
  if ((await supabase.rpc("is_admin")).data !== true) notFound();
  const [requests, tasks] = await Promise.all([
    supabase.from("campaign_requests").select("id, title, kind, status, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("testing_tasks").select("id, status, payment_due_at, testing_campaigns(title, request_id)")
      .in("status", ["submitted", "under_review", "approved", "payment_processing"]).order("submitted_at").limit(200),
  ]);
  return (
    <div lang="en" dir="ltr">
    <PageShell title="Admin" intro="Requests, submissions and payments.">
      <div className="flex max-w-xl flex-col gap-6">
        <section>
          <h2 className="text-xl font-semibold">Work waiting</h2>
          {tasks.error ? <p role="alert">Could not load.</p> : !tasks.data.length ? <p className="text-muted">Nothing is waiting.</p> : (
            <ul className="mt-2 flex flex-col gap-2">
              {tasks.data.map((task) => {
                const campaign = [task.testing_campaigns].flat()[0];
                return (
                  <li key={task.id}>
                    <Link href={`/admin/requests/${campaign?.request_id}`} className="underline">{campaign?.title}</Link>: {task.status}
                    {isOverdue(task.status, task.payment_due_at) && <strong className="text-foreground font-semibold"> · PAYMENT OVERDUE</strong>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section>
          <h2 className="text-xl font-semibold">Campaign requests</h2>
          {requests.error ? <p role="alert">Could not load.</p> : !requests.data.length ? <p className="text-muted">No requests yet.</p> : (
            <ul className="mt-2 flex flex-col gap-2">
              {requests.data.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/requests/${r.id}`}>
                    <Card className="p-4">
                      <p dir="auto" className="font-semibold">{r.title}</p>
                      <p className="text-sm text-muted">{r.kind} · {REQUEST_STATUS[r.status as RequestStatus][0]}</p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <CampaignList userId={user.id} />
        <Link href="/create" className="underline">Create a reward campaign (then link it to its request)</Link>
      </div>
    </PageShell>
    </div>
  );
}
