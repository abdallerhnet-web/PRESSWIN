# Database schema (planned)

No migrations exist yet; they belong to Task 002. All tables use `uuid` ids, `timestamptz` times
and `numeric(39,0)` for base-unit amounts. Row Level Security is enabled on every table, deny by default.

| Table | Key columns | Constraints |
| --- | --- | --- |
| users | id (= auth.users.id), display_name, avatar_url, provider | |
| organizers | id, user_id, name, slug, verified_at | unique slug |
| giveaways | id, organizer_id, title, description, status, opens_at, closes_at, claim_deadline, winner_count | closes_at > opens_at; claim_deadline > closes_at; winner_count > 0 |
| prizes | id, giveaway_id, position, asset_code, asset_issuer, amount | unique (giveaway_id, position); amount > 0 |
| entries | id, giveaway_id, user_id, status, rejection_reason | unique (giveaway_id, user_id) |
| draws | id, giveaway_id, snapshot_hash, entry_count, randomness_round, randomness_signature, frozen_at, finalized_at | unique giveaway_id |
| winners | id, draw_id, entry_id, position, claim_status, claim_address | unique (draw_id, position), unique (draw_id, entry_id) |
| transactions | id, giveaway_id, kind, status, network, hash | unique (network, hash) |
| audit_events | id, giveaway_id, actor_id, action, metadata | append-only |

## Access rules
- Public can read published giveaways and prizes.
- Users can read their own entries. Entry inserts go through server code that checks timing and rules.
- Organizers can read their own campaigns, with minimal participant data.
- Only the server writes draws, winners, transactions and audit events.
- A trigger rejects entry changes once a giveaway is frozen.
