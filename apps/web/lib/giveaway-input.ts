/** Pure validation and time rules for giveaways. The database enforces them again. */

export const PRIZE_TYPES = ["crypto", "physical", "digital", "other"] as const;
export type PrizeType = (typeof PRIZE_TYPES)[number];

export interface GiveawayFields {
  title: string;
  description: string;
  prize: string;
  prizeType: string;
  /** Value of a datetime-local input, in the organizer's time zone. */
  closesAt: string;
  /** Date.getTimezoneOffset() for that moment: minutes, UTC minus local. */
  tzOffset: string;
}

export type ParsedGiveaway =
  | { ok: true; value: { title: string; description: string; prize: string; prizeType: PrizeType; closesAt: string } }
  | { ok: false; error: string };

/** Returns the UTC instant, or null when either part is malformed. */
export function toUtcIso(local: string, tzOffset: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) || !/^-?\d{1,3}$/.test(tzOffset)) return null;
  const offset = Number(tzOffset);
  const asUtc = new Date(`${local}:00.000Z`);
  if (Math.abs(offset) > 840 || Number.isNaN(asUtc.getTime()) || !asUtc.toISOString().startsWith(local)) return null;
  return new Date(asUtc.getTime() + offset * 60_000).toISOString();
}

/** Counts characters the way the database does, so one emoji is one character. */
const length = (value: string) => [...value].length;

export function parseGiveaway(fields: GiveawayFields, now = Date.now()): ParsedGiveaway {
  const title = fields.title.trim();
  const description = fields.description.trim();
  const prize = fields.prize.trim();
  const fail = (error: string): ParsedGiveaway => ({ ok: false, error });

  if (length(title) < 3 || length(title) > 120) return fail("Title must be 3 to 120 characters.");
  if (length(description) > 5000) return fail("Description must be at most 5,000 characters.");
  if (length(prize) < 1 || length(prize) > 500) return fail("Prize must be 1 to 500 characters.");
  const prizeType = PRIZE_TYPES.find((type) => type === fields.prizeType);
  if (!prizeType) return fail("Choose a prize type.");
  const closesAt = toUtcIso(fields.closesAt, fields.tzOffset);
  if (!closesAt) return fail("Choose a closing date and time.");
  if (Date.parse(closesAt) <= now) return fail("Closing time must be in the future.");

  return { ok: true, value: { title, description, prize, prizeType, closesAt } };
}

export function isAcceptingEntries(
  g: { status: string; opensAt: string; closesAt: string },
  now = Date.now(),
): boolean {
  return g.status === "open" && now >= Date.parse(g.opensAt) && now < Date.parse(g.closesAt);
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
