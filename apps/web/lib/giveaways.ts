import type { Giveaway, GiveawayId, OrganizerId } from "@presswin/shared";
import { isUuid } from "@/lib/giveaway-input";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Data access boundary for public giveaway reads. Row Level Security applies. */

const COLUMNS =
  "id, organizer_id, title, description, prize_description, prize_type, entry_start, entry_end, status, created_at, stellar_campaign_id, legacy_unfunded, organizers(display_name)";
const PUBLISHED = ["open", "frozen", "drawn", "completed"];
const LIMIT = 50;
/** Funded, or published before funding was required. */
const LISTABLE = "stellar_campaign_id.not.is.null,legacy_unfunded.is.true";

export type ListedGiveaway = Giveaway & { organizerName: string; campaignId: string | null; legacy: boolean };

interface Row {
  id: string;
  organizer_id: string;
  title: string;
  description: string;
  prize_description: string;
  prize_type: Giveaway["prizeType"];
  entry_start: string;
  entry_end: string;
  status: Giveaway["status"];
  created_at: string;
  stellar_campaign_id: string | null;
  legacy_unfunded: boolean;
  organizers: { display_name: string } | null;
}

function fromRow(row: Row): ListedGiveaway {
  return {
    id: row.id as GiveawayId,
    organizerId: row.organizer_id as OrganizerId,
    title: row.title,
    description: row.description,
    prizeDescription: row.prize_description,
    prizeType: row.prize_type,
    status: row.status,
    opensAt: row.entry_start,
    closesAt: row.entry_end,
    createdAt: row.created_at,
    organizerName: row.organizers?.display_name ?? "Unknown organizer",
    campaignId: row.stellar_campaign_id,
    legacy: row.legacy_unfunded,
  };
}

/** Hidden campaigns are left out. Open giveaways first (closing soonest), then closed ones. Returns null if they cannot be loaded. */
export async function listGiveaways(): Promise<readonly ListedGiveaway[] | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const now = new Date().toISOString();

  const open = await supabase.from("giveaways").select(COLUMNS)
    .eq("hidden", false).eq("status", "open").gt("entry_end", now).or(LISTABLE)
    .order("entry_end").limit(LIMIT).returns<Row[]>();
  const closed = await supabase.from("giveaways").select(COLUMNS)
    .eq("hidden", false).in("status", PUBLISHED).lte("entry_end", now).or(LISTABLE)
    .order("entry_end", { ascending: false }).limit(LIMIT).returns<Row[]>();
  if (open.error || closed.error) {
    console.error(`[giveaways] list failed: ${(open.error ?? closed.error)?.code}`);
    return null;
  }
  return [...open.data, ...closed.data].slice(0, LIMIT).map(fromRow);
}

export async function getGiveaway(id: string): Promise<ListedGiveaway | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase || !isUuid(id)) return null;
  const { data, error } = await supabase.from("giveaways").select(COLUMNS).eq("id", id).maybeSingle<Row>();
  if (error) console.error(`[giveaways] read failed: ${error.code}`);
  return data ? fromRow(data) : null;
}
