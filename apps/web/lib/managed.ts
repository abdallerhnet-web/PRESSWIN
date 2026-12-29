/** Labels and input rules for managed requests and testing campaigns. The database enforces the same rules. */

export const REQUEST_STATUS = {
  submitted: ["Submitted", "PRESSWIN will review your request."],
  under_review: ["Under review", "PRESSWIN is reviewing your request."],
  more_info: ["More information required", "Read the message from PRESSWIN and reply."],
  approved: ["Approved", "PRESSWIN will send you a service fee quotation."],
  awaiting_agreement: ["Awaiting your agreement", "Check the service fee and agree to it or cancel."],
  awaiting_service_fee: ["Awaiting service fee", "Pay the agreed fee as arranged with PRESSWIN. It is recorded here once confirmed."],
  preparing: ["Preparing campaign", "PRESSWIN is preparing your campaign."],
  awaiting_funding: ["Awaiting reward funding", "Provide the reward funding as arranged with PRESSWIN."],
  funding_verified: ["Funding verified", "Check the final details and approve them."],
  ready_for_publication: ["Ready for publication", "PRESSWIN will publish your campaign."],
  published: ["Published", "Follow progress here."],
  rejected: ["Rejected", "This request is closed."],
  completed: ["Completed", "This campaign is finished."],
  cancelled: ["Cancelled", "This request is closed."],
} as const;
export type RequestStatus = keyof typeof REQUEST_STATUS;

export const TASK_STATUS = {
  reserved: ["Slot reserved", "Read the instructions, then start the task."],
  in_progress: ["In progress", "Complete the task and submit your evidence."],
  submitted: ["Submitted", "Waiting for PRESSWIN to review your work."],
  under_review: ["Under review", "PRESSWIN is checking your work."],
  more_info: ["More information required", "Read the reason, then submit again."],
  approved: ["Approved", "Your reward is waiting to be paid."],
  rejected: ["Rejected", "This task is closed. The reason is shown below."],
  payment_processing: ["Payment processing", "PRESSWIN is making your payment."],
  paid: ["Paid", "PRESSWIN confirmed your payment."],
} as const;
export type TaskStatus = keyof typeof TASK_STATUS;

export const CATEGORIES = {
  website: "Website testing",
  mobile_app: "Mobile app testing",
  web_app: "Web app testing",
  game: "Game testing",
  web3: "Web3 and dApp testing",
  prototype: "Prototype testing",
  bug_report: "Bug reporting",
  ux_feedback: "UX feedback",
  product_feedback: "Product feedback",
  feature_test: "Feature testing",
} as const;

/** Messages raised by the database functions, shown to users as they are. */
export const USER_ERRORS = [
  "Log in with X first",
  "Too many open requests",
  "The deadline must be in the future",
  "This request is not at that step",
  "Write a reply",
  "This campaign is closed",
  "Organizers cannot test their own campaign",
  "All tester slots are taken",
  "This task cannot be started",
  "This task cannot be submitted",
  "The deadline has passed",
  "Written feedback is required",
  "That file cannot be attached",
  "At most 5 files",
  "You already reserved this task.",
  "Check the form and try again.",
  "Choose a PNG, JPEG, WebP or PDF file under 4 MB.",
  "Links must start with https://",
] as const;

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Trusts the file's first bytes, not its name or declared type. */
export function fileType(bytes: Uint8Array): { mime: string; ext: string } | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: "png" };
  if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg" };
  if (starts(0x25, 0x50, 0x44, 0x46)) return { mime: "application/pdf", ext: "pdf" };
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export const httpsLines = (text: string) =>
  text.split(/\s+/).filter(Boolean).every((line) => line.startsWith("https://") && URL.canParse(line));

/** A datetime-local value plus the browser's offset in minutes, as an ISO time. Null if unreadable. */
export function toIso(local: string, offset: string): string | null {
  const time = Date.parse(`${local}Z`);
  const minutes = Number(offset || 0);
  if (Number.isNaN(time) || !Number.isFinite(minutes) || Math.abs(minutes) > 900) return null;
  return new Date(time + minutes * 60_000).toISOString();
}

export function isOverdue(status: string, due: string | null, now = Date.now()): boolean {
  return (status === "approved" || status === "payment_processing") && due !== null && Date.parse(due) < now;
}
