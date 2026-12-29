-- Returns publishing to the previous behaviour. Deletes no data; new tables stay.
drop policy if exists giveaways_admin_insert on public.giveaways;
drop policy if exists giveaways_admin_update on public.giveaways;
