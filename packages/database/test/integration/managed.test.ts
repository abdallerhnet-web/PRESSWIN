/** Managed requests and testing campaigns on a real local Supabase, including private file storage. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { linkXIdentity, makeAdmin } from "../support";

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};
const url = env("API_URL");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("Refusing to run against a non-local database");
const client = (key: string) => createClient(url, key, { auth: { persistSession: false } });
const anon = client(env("ANON_KEY"));
const service = client(env("SERVICE_ROLE_KEY"));
const run = randomUUID().slice(0, 8);

interface Person { db: SupabaseClient; id: string }
async function signUp(name: string): Promise<Person> {
  const db = client(env("ANON_KEY"));
  const { data, error } = await db.auth.signUp({ email: `m-${name}-${run}@example.com`, password: "correct-horse-battery" });
  assert.ifError(error);
  linkXIdentity(data.user!.id, `m_${name}_${run}`, `m${name}_${run}`);
  return { db, id: data.user!.id };
}

let admin: Person, organizer: Person, tester: Person, other: Person;
before(async () => {
  [admin, organizer, tester, other] = [await signUp("admin"), await signUp("org"), await signUp("tester"), await signUp("other")];
  makeAdmin(admin.id);
});

async function ok<T>(call: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await call;
  assert.equal(error?.message, undefined);
  return data;
}
const refused = async (call: PromiseLike<{ error: { message: string } | null }>, why: RegExp) =>
  assert.match((await call).error?.message ?? "NOT REFUSED", why);

test("request to confirmed payment, with every shortcut refused", async () => {
  const request = await ok(organizer.db.rpc("submit_request", { p: {
    kind: "testing", title: "Test our app", description: "Please test the sign-up screen", link: "https://example.com",
    objective: "Find bugs", category: "website", instructions: "Open it", tasks: "Sign up", eligibility: "Anyone",
    devices: "Any phone", evidence_required: "A screenshot", reward_per_task: "5", tester_slots: "1",
    deadline: new Date(Date.now() + 86_400_000).toISOString(),
  } })) as string;
  const setStatus = (who: Person, to: string) => who.db.rpc("admin_set_request_status", { p_request: request, p_to: to });

  await refused(setStatus(organizer, "under_review"), /admin/);
  await refused(organizer.db.from("campaign_requests").update({ status: "published" }).eq("id", request), /permission denied/);
  assert.deepEqual((await other.db.from("campaign_requests").select("id").eq("id", request)).data, []);
  await refused(organizer.db.from("admins").insert({ user_id: organizer.id }), /permission denied/);

  await ok(setStatus(admin, "under_review"));
  await ok(setStatus(admin, "approved"));
  await refused(admin.db.rpc("admin_publish_testing", { p_request: request }), /not at that step/);
  await ok(admin.db.rpc("admin_quote_fee", { p_request: request, p_amount: 50, p_currency: "USD" }));
  await ok(organizer.db.rpc("requester_action", { p_request: request, p_action: "agree_fee" }));
  await ok(admin.db.rpc("admin_record_fee", { p_request: request, p_reference: `FEE-${run}` }));
  await ok(setStatus(admin, "awaiting_funding"));
  const fund = (amount: number) => admin.db.rpc("admin_verify_funding",
    { p_request: request, p_amount: amount, p_method: "bank", p_reference: `FUND-${run}` });
  await refused(fund(4), /below/);
  await ok(fund(5));
  await ok(organizer.db.rpc("requester_action", { p_request: request, p_action: "approve_final" }));
  const campaign = await ok(admin.db.rpc("admin_publish_testing", { p_request: request })) as string;
  assert.equal((await ok(anon.from("testing_campaigns").select("id").eq("id", campaign)))?.length, 1);

  await refused(organizer.db.rpc("reserve_slot", { p_campaign: campaign }), /own campaign/);
  const task = await ok(tester.db.rpc("reserve_slot", { p_campaign: campaign })) as string;
  await refused(other.db.rpc("reserve_slot", { p_campaign: campaign }), /slots are taken/);
  assert.deepEqual((await other.db.from("testing_tasks").select("id").eq("id", task)).data, []);

  const path = `${tester.id}/${task}/shot.png`;
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const upload = (who: Person, to: string) => who.db.storage.from("evidence").upload(to, png, { contentType: "image/png" });
  assert.ok((await upload(other, `${other.id}/${task}/x.png`)).error, "cannot upload to another tester's task");
  assert.equal((await upload(tester, path)).error, null);
  await ok(tester.db.rpc("add_evidence", { p_task: task, p_path: path }));
  assert.ok((await other.db.storage.from("evidence").download(path)).error, "other users cannot read evidence");
  assert.ok((await organizer.db.storage.from("evidence").download(path)).error, "the organizer cannot read evidence");
  assert.ok((await anon.storage.from("evidence").download(path)).error, "visitors cannot read evidence");
  assert.equal((await admin.db.storage.from("evidence").download(path)).error, null);

  const submit = () => tester.db.rpc("submit_task", { p_task: task, p_feedback: "It works", p_bug_report: "", p_checklist: "", p_urls: "" });
  await ok(submit());
  await refused(submit(), /cannot be submitted/);
  const review = (who: Person, to: string, reason = "") => who.db.rpc("admin_review_task", { p_task: task, p_to: to, p_reason: reason });
  const pay = (who: Person, reference: string) => who.db.rpc("admin_record_payment", { p_task: task, p_method: "bank", p_reference: reference });
  await refused(review(tester, "approved"), /admin/);
  await refused(review(organizer, "approved"), /admin/);
  await refused(review(admin, "more_info"), /reason/);
  await ok(review(admin, "more_info", "Add the device model"));
  await ok(submit());
  await refused(pay(admin, `P-${run}`), /approved, unpaid/);
  await ok(review(admin, "approved"));
  await refused(setStatus(admin, "completed"), /still open/);
  await refused(pay(tester, `P-${run}`), /admin/);
  await ok(pay(admin, `P-${run}`));
  await refused(pay(admin, `P2-${run}`), /approved, unpaid/);

  const paid = await ok(tester.db.from("testing_payments").select("amount, reference").eq("task_id", task));
  assert.deepEqual(paid, [{ amount: 5, reference: `P-${run}` }]);
  assert.deepEqual((await organizer.db.from("testing_payments").select("id").eq("task_id", task)).data, []);
  assert.deepEqual(await ok(organizer.db.rpc("request_progress", { p_request: request })), [{ status: "paid", total: 1 }]);
  await ok(setStatus(admin, "completed"));
  assert.deepEqual((await tester.db.from("audit_events").select("id")).data, []);
  await refused(service.from("audit_events").delete().eq("entity_id", task), /cannot be changed|permission denied/);
});
