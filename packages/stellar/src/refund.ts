import { roundTime } from "./drand";

/** Mirrors the contract's RECOVERY_WINDOW. */
export const RECOVERY_SECONDS = 30 * 86_400;

/** When the contract will allow a refund (Unix seconds), or null if it never will from this state. */
export function refundableAfter(c: { status: string; drawDeadline: number; claimDeadline: number; round: number }): number | null {
  if (c.status === "Funded") return c.drawDeadline;
  if (c.status === "Frozen") return roundTime(c.round) + RECOVERY_SECONDS;
  if (c.status === "Finalized") return c.claimDeadline;
  return null;
}
