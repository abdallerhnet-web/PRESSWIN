-- Undoes what stops the OLD app from working after migration 20261226180000.
-- Removes only the two triggers and their functions. No row, table or column is
-- removed, so campaign records and contract addresses are kept. Safe to run twice.
begin;
drop trigger if exists entries_require_funded on public.entries;
drop trigger if exists giveaways_keep_funded on public.giveaways;
drop function if exists private.require_funded();
drop function if exists private.keep_funded_open();
commit;
