# Database schema

Source of truth: `supabase/migrations/`. Ids are `uuid`, times are `timestamptz`.

| Table | Columns | Rules |
| --- | --- | --- |
| profiles | id (auth.users), username, display_name, avatar_url, created_at, updated_at, x_user_id, x_username | unique x_user_id; X fields are copied from the X identity by trigger; `username` is an internal id |
| organizers | id, user_id (profiles), display_name, description, created_at | one per user |
| giveaways | id, organizer_id, title, description, prize_description, prize_type, prize_value, entry_start, entry_end, status, stellar_campaign_id, legacy_unfunded, created_at, updated_at | entry_end > entry_start; prize_type is crypto, physical, digital or other |
| entries | id, giveaway_id, user_id, social_platform, social_user_id, entry_status, created_at | unique (giveaway_id, user_id) and (giveaway_id, social_platform, social_user_id) |
| draws | id, giveaway_id, entries_snapshot_hash, randomness_reference, randomness_proof, winner_entry_id, status, created_at | one per giveaway; winner must belong to it |
| campaign_chain | giveaway_id, contract_id, prize_stroops, rules_text, fund_tx, freeze_tx, draw_tx, claim_tx, claimed_by, refund_tx, created_at | readable once published; only the server writes |

`prize_value` has no currency yet. Decide the unit before showing it to users.

## Status
`draft, awaiting_funding, open, frozen, drawn, completed, cancelled`. "Published" means open,
frozen, drawn or completed. Organizers may move draft to open or cancelled, and open to cancelled.
Everything else is server-only. Published terms cannot be edited.

## Row Level Security
| Table | Visitor | Signed-in user | Organizer (own) |
| --- | --- | --- | --- |
| profiles | none | read own | same |
| organizers | read if published a giveaway | same | create (X account needed), update, delete |
| giveaways | read published | read published; cancelled ones they entered | create drafts, edit drafts, publish, cancel, delete drafts |
| entries | none | read own; enter with `enter_giveaway(id)` while open | read entries of own giveaways |
| draws | read for published | read for published | read only |

- Nobody can update or delete an entry through the API. Organizers cannot enter their own giveaway.
- Only the server (secret key, bypasses RLS) writes draws and campaign_chain.
- Entries are refused until the reward is locked, except for giveaways published before that rule (`legacy_unfunded`).
- A trigger blocks entry changes once a giveaway is frozen, drawn or completed, including server changes.

## Functions
- `create_giveaway(...)`: creates the organizer record if needed and publishes, as the caller, in one transaction.
- `enter_giveaway(id)`: the only way to add an entry.
- `list_participants(id)`: owner only; X name, handle, picture and entry time (up to 1,000).

## Known limits
- Account deletion is blocked for people with an entry in a frozen or finished giveaway, and for
  organizers with giveaways.
- One entry per X account is not one entry per person. Bot accounts are possible.
- Organizers can cancel an open giveaway only while its reward is not locked.
- Organizer `user_id` (a random id) is readable for organizers with published giveaways.
