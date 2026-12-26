-- PRESSWIN Task 005: Stellar campaign records, and no entries without locked funds.
-- Additive. giveaways.stellar_campaign_id is only writable by the server (service role).

create table public.campaign_chain (
  giveaway_id uuid primary key references public.giveaways (id) on delete restrict,
  contract_id text not null,
  prize_stroops bigint not null check (prize_stroops > 0),
  rules_text text not null,
  fund_tx text,
  freeze_tx text,
  draw_tx text,
  claim_tx text,
  claimed_by text,
  created_at timestamptz not null default now()
);
alter table public.campaign_chain enable row level security;
revoke all on public.campaign_chain from anon, authenticated;
grant select on public.campaign_chain to anon, authenticated;
grant all on public.campaign_chain to service_role;
create policy campaign_chain_select on public.campaign_chain for select to anon, authenticated
  using (private.is_published(giveaway_id) or private.owns_giveaway(giveaway_id));

-- NO FUNDS, NO CAMPAIGN: nobody can enter until the prize is locked on Stellar.
create function private.require_funded() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.giveaways where id = new.giveaway_id and stellar_campaign_id is not null
  ) then
    raise exception 'This giveaway is not accepting entries' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger entries_require_funded before insert on public.entries
  for each row execute function private.require_funded();
