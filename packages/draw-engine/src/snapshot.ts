import type { EntryId, GiveawayId } from "@presswin/shared";

const VERSION = "presswin:snapshot:v1";

export interface Snapshot {
  hash: string;
  entryCount: number;
  orderedEntryIds: readonly EntryId[];
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Commits to the exact set of eligible entries. Input order does not matter.
 * This does NOT select a winner and uses no randomness.
 */
export async function createSnapshot(
  giveawayId: GiveawayId,
  entryIds: readonly EntryId[],
): Promise<Snapshot> {
  if (entryIds.length === 0) throw new Error("Snapshot needs at least one entry");
  if (entryIds.some((id) => id.length === 0 || id.includes("\n"))) {
    throw new Error("Invalid entry id");
  }
  if (giveawayId.includes("\n")) throw new Error("Invalid giveaway id");
  if (new Set(entryIds).size !== entryIds.length) throw new Error("Duplicate entry id");

  // Default sort compares code units, so it is identical on every machine.
  const orderedEntryIds = [...entryIds].sort();
  const hash = await sha256Hex([VERSION, giveawayId, ...orderedEntryIds].join("\n"));
  return { hash, entryCount: orderedEntryIds.length, orderedEntryIds };
}
