/** Column lists mirror supabase/migrations. Tests fail if the two drift apart. */
export const TABLE_COLUMNS = {
  profiles: [
    "id", "username", "display_name", "avatar_url", "created_at", "updated_at",
    "x_user_id", "x_username",
  ],
  organizers: ["id", "user_id", "display_name", "description", "created_at"],
  giveaways: [
    "id", "organizer_id", "title", "description", "prize_description", "prize_type", "prize_value",
    "entry_start", "entry_end", "status", "stellar_campaign_id", "created_at", "updated_at",
    "legacy_unfunded",
  ],
  entries: ["id", "giveaway_id", "user_id", "social_platform", "social_user_id", "entry_status", "created_at"],
  draws: [
    "id", "giveaway_id", "entries_snapshot_hash", "randomness_reference", "randomness_proof",
    "winner_entry_id", "status", "created_at",
  ],
  campaign_chain: [
    "giveaway_id", "contract_id", "prize_stroops", "rules_text", "fund_tx", "freeze_tx", "draw_tx",
    "claim_tx", "claimed_by", "refund_tx", "created_at",
  ],
} as const;

export type TableName = keyof typeof TABLE_COLUMNS;
