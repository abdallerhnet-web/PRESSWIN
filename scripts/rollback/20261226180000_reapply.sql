-- Use only when releasing again after 20261226180000_down.sql was run. Do NOT
-- rerun the migration: its table and column already exist.
begin;
-- Giveaways published while rolled back keep working, like other old ones.
update public.giveaways set legacy_unfunded = true
  where status <> 'draft' and stellar_campaign_id is null;
create function private.require_funded() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.giveaways
    where id = new.giveaway_id and (stellar_campaign_id is not null or legacy_unfunded)
  ) then
    raise exception 'This giveaway is not accepting entries' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger entries_require_funded before insert on public.entries
  for each row execute function private.require_funded();

create function private.keep_funded_open() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated')
     and old.stellar_campaign_id is not null and new.status = 'cancelled' then
    raise exception 'A funded giveaway cannot be cancelled' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger giveaways_keep_funded before update on public.giveaways
  for each row execute function private.keep_funded_open();
commit;
