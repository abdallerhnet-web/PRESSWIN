-- Lets an admin take a campaign out of the public lists without deleting anything.
-- Entries, Stellar records and the campaign's own pages are untouched, so a winner
-- can still claim. No grant on the column: only the server writes it.
alter table public.giveaways add column hidden boolean not null default false;
