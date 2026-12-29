"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fileType, httpsLines, MAX_FILE_BYTES, toIso, USER_ERRORS } from "@/lib/managed";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ActState {
  error: string | null;
  done: boolean;
}

const bad = (error: string): ActState => ({ error, done: false });

/**
 * Every managed write. Authorization is decided by the database function, which
 * reads the user from the session; nothing here trusts a status or amount from the form.
 */
export async function act(_previous: ActState, form: FormData): Promise<ActState> {
  const s = (name: string) => String(form.get(name) ?? "").trim();
  const supabase = await createSupabaseServerClient();
  const user = (await supabase?.auth.getUser())?.data.user;
  if (!supabase || !user) redirect("/login");

  const id = s("id");
  let call: [string, Record<string, unknown>];
  switch (s("op")) {
    case "submit_request": {
      const deadline = toIso(s("deadline"), s("tzOffset"));
      if (!deadline) return bad("Check the form and try again.");
      if (s("link") && !httpsLines(s("link"))) return bad("Links must start with https://");
      const fields = ["kind", "title", "description", "link", "objective", "category", "instructions", "tasks",
        "eligibility", "devices", "regions", "evidence_required", "reward_description", "reward_per_task",
        "currency", "tester_slots", "notes"];
      call = ["submit_request", { p: { ...Object.fromEntries(fields.map((f) => [f, s(f)])), deadline } }];
      break;
    }
    case "requester":
      call = ["requester_action", { p_request: id, p_action: s("action"), p_reply: s("reply") }];
      break;
    case "reserve":
      call = ["reserve_slot", { p_campaign: id }];
      break;
    case "start":
      call = ["start_task", { p_task: id }];
      break;
    case "upload": {
      const file = form.get("file");
      if (!(file instanceof File) || !file.size || file.size > MAX_FILE_BYTES) {
        return bad("Choose a PNG, JPEG, WebP or PDF file under 4 MB.");
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = fileType(bytes);
      if (!type) return bad("Choose a PNG, JPEG, WebP or PDF file under 4 MB.");
      const path = `${user.id}/${id}/${randomUUID()}.${type.ext}`;
      const up = await supabase.storage.from("evidence").upload(path, bytes, { contentType: type.mime });
      if (up.error) return bad("That file cannot be attached");
      call = ["add_evidence", { p_task: id, p_path: path }];
      break;
    }
    case "submit_task":
      if (!httpsLines(s("urls"))) return bad("Links must start with https://");
      call = ["submit_task", { p_task: id, p_feedback: s("feedback"), p_bug_report: s("bug_report"), p_checklist: s("checklist"), p_urls: s("urls") }];
      break;
    case "admin_status":
      call = ["admin_set_request_status", { p_request: id, p_to: s("to"), p_message: s("message") }];
      break;
    case "admin_quote":
      call = ["admin_quote_fee", { p_request: id, p_amount: s("amount"), p_currency: s("currency") }];
      break;
    case "admin_fee":
      call = ["admin_record_fee", { p_request: id, p_reference: s("reference") }];
      break;
    case "admin_funding":
      call = ["admin_verify_funding", { p_request: id, p_amount: s("amount"), p_method: s("method"), p_reference: s("reference") }];
      break;
    case "admin_note":
      call = ["admin_add_note", { p_request: id, p_note: s("note") }];
      break;
    case "admin_publish_testing":
      call = ["admin_publish_testing", { p_request: id }];
      break;
    case "admin_publish_reward":
      call = ["admin_publish_reward", { p_request: id, p_giveaway: s("giveaway") }];
      break;
    case "admin_review":
      call = ["admin_review_task", { p_task: id, p_to: s("to"), p_reason: s("reason") }];
      break;
    case "admin_payment":
      call = ["admin_record_payment", { p_task: id, p_method: s("method"), p_reference: s("reference") }];
      break;
    default:
      return bad("Check the form and try again.");
  }

  const { data, error } = await supabase.rpc(call[0], call[1]);
  if (error) {
    console.error(`[managed] ${call[0]} failed: ${error.code}`);
    if (s("op").startsWith("admin_")) return bad(error.message);
    if (error.code === "23505") return bad("You already reserved this task.");
    return bad((USER_ERRORS as readonly string[]).includes(error.message) ? error.message : "Check the form and try again.");
  }
  revalidatePath("/", "layout");
  if (call[0] === "submit_request") redirect(`/requests/${String(data)}`);
  return { error: null, done: true };
}
