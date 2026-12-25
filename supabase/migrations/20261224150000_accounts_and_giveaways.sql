-- PRESSWIN Task 002: accounts, giveaways, entries, draws and Row Level Security.

create type public.giveaway_status as enum
  ('draft', 'awaiting_funding', 'open', 'frozen', 'drawn', 'completed', 'cancelled');
create type public.entry_status as enum ('pending', 'eligible', 'rejected');
create type public.draw_status as enum ('pending', 'frozen', 'finalized');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create table public.giveaways (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers (id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  prize_description text not null check (char_length(prize_description) between 1 and 500),
  prize_type text not null check (prize_type in ('crypto', 'physical', 'digital', 'other')),
  prize_value numeric(20, 7) check (prize_value >= 0),
  entry_start timestamptz not null,
  entry_end timestamptz not null,
  status public.giveaway_status not null default 'draft',
  stellar_campaign_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (entry_end > entry_start)
);
create index giveaways_organizer_idx on public.giveaways (organizer_id);
create index giveaways_status_end_idx on public.giveaways (status, entry_end);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  social_platform text not null check (social_platform in ('email', 'google', 'x', 'discord')),
  social_user_id text not null check (char_length(social_user_id) between 1 and 200),
  entry_status public.entry_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint entries_one_per_user unique (giveaway_id, user_id),
  constraint entries_one_per_social_account unique (giveaway_id, social_platform, social_user_id),
  unique (id, giveaway_id)
);
create index entries_user_idx on public.entries (user_id);

create table public.draws (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null unique references public.giveaways (id) on delete restrict,
  entries_snapshot_hash text not null check (entries_snapshot_hash ~ '^[0-9a-f]{64}$'),
  randomness_reference text,
  randomness_proof text,
  winner_entry_id uuid,
  status public.draw_status not null default 'pending',
  created_at timestamptz not null default now(),
  -- The winner must be an entry of the same giveaway.
  foreign key (winner_entry_id, giveaway_id) references public.entries (id, giveaway_id)
);
create index draws_winner_idx on public.draws (winner_entry_id);

-- Helpers live in a schema the API does not expose. SECURITY DEFINER avoids
-- policies on different tables recursing into each other.
create schema private;
grant usage on schema private to anon, authenticated;

create function private.is_my_organizer(oid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizers
                 where id = oid and user_id = (select auth.uid()));
$$;

create function private.owns_giveaway(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.giveaways g
                 join public.organizers o on o.id = g.organizer_id
                 where g.id = gid and o.user_id = (select auth.uid()));
$$;

create function private.has_entered(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.entries
                 where giveaway_id = gid and user_id = (select auth.uid()));
$$;

create function private.is_published(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.giveaways
                 where id = gid and status in ('open', 'frozen', 'drawn', 'completed'));
$$;

create function private.organizer_is_public(oid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.giveaways
                 where organizer_id = oid and status in ('open', 'frozen', 'drawn', 'completed'));
$$;

create function private.accepts_entries(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.giveaways
                 where id = gid and status = 'open' and now() >= entry_start and now() < entry_end);
$$;

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger giveaways_updated_at before update on public.giveaways
  for each row execute function private.set_updated_at();

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  fallback text := 'user_' || left(replace(new.id::text, '-', ''), 24);
  wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  shown text := left(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 60);
begin
  if wanted !~ '^[a-z0-9_]{3,30}$' or wanted like 'user\_%' then
    wanted := fallback;
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, wanted, coalesce(shown, wanted))
  on conflict (username) do nothing;
  if not found then
    insert into public.profiles (id, username, display_name)
    values (new.id, fallback, coalesce(shown, fallback));
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Limits what an organizer can do. Trusted server roles are not restricted here.
create function private.guard_giveaway() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'New giveaways must start as drafts' using errcode = '42501';
    end if;
  elsif tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Only drafts can be deleted' using errcode = '42501';
    end if;
  elsif old.status = 'draft' then
    if new.status not in ('draft', 'open', 'cancelled') then
      raise exception 'Organizers cannot set this status' using errcode = '42501';
    end if;
    if new.status = 'open' and new.entry_end <= now() then
      raise exception 'Entry period has already ended' using errcode = '23514';
    end if;
  elsif old.status = 'open' then
    if new.status <> 'cancelled' or
       (new.organizer_id, new.title, new.description, new.prize_description,
        new.prize_type, new.prize_value, new.entry_start, new.entry_end)
       is distinct from
       (old.organizer_id, old.title, old.description, old.prize_description,
        old.prize_type, old.prize_value, old.entry_start, old.entry_end) then
      raise exception 'A published giveaway can only be cancelled' using errcode = '42501';
    end if;
  else
    raise exception 'This giveaway can no longer be changed' using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$$;
create trigger giveaways_guard before insert or update or delete on public.giveaways
  for each row execute function private.guard_giveaway();

-- Once entries are frozen nobody, including the server, can change the list.
create function private.lock_frozen_entries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.giveaways
  where (id = new.giveaway_id or id = old.giveaway_id)
    and status in ('frozen', 'drawn', 'completed')
  for share;
  if found then
    raise exception 'Entries are frozen' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger entries_freeze_lock before insert or update or delete on public.entries
  for each row execute function private.lock_frozen_entries();

alter table public.profiles enable row level security;
alter table public.organizers enable row level security;
alter table public.giveaways enable row level security;
alter table public.entries enable row level security;
alter table public.draws enable row level security;

-- Grants are explicit so behavior does not depend on a project's defaults.
revoke all on public.profiles, public.organizers, public.giveaways, public.entries, public.draws
  from anon, authenticated;
grant all on public.profiles, public.organizers, public.giveaways, public.entries, public.draws
  to service_role;

grant select on public.organizers, public.giveaways, public.draws to anon, authenticated;
grant select on public.profiles, public.entries to authenticated;
grant update (username, display_name, avatar_url) on public.profiles to authenticated;
grant insert (user_id, display_name, description) on public.organizers to authenticated;
grant update (display_name, description) on public.organizers to authenticated;
grant delete on public.organizers, public.giveaways to authenticated;
grant insert (organizer_id, title, description, prize_description, prize_type, prize_value,
              entry_start, entry_end, status) on public.giveaways to authenticated;
grant update (title, description, prize_description, prize_type, prize_value,
              entry_start, entry_end, status) on public.giveaways to authenticated;
grant insert (giveaway_id, user_id, social_platform, social_user_id) on public.entries to authenticated;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy organizers_select on public.organizers for select to anon, authenticated
  using (user_id = (select auth.uid()) or private.organizer_is_public(id));
create policy organizers_insert_own on public.organizers for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy organizers_update_own on public.organizers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy organizers_delete_own on public.organizers for delete to authenticated
  using (user_id = (select auth.uid()));

create policy giveaways_select on public.giveaways for select to anon, authenticated
  using (status in ('open', 'frozen', 'drawn', 'completed')
         or private.is_my_organizer(organizer_id)
         or (status = 'cancelled' and private.has_entered(id)));
create policy giveaways_insert_own on public.giveaways for insert to authenticated
  with check (private.is_my_organizer(organizer_id));
create policy giveaways_update_own on public.giveaways for update to authenticated
  using (private.is_my_organizer(organizer_id))
  with check (private.is_my_organizer(organizer_id));
create policy giveaways_delete_own on public.giveaways for delete to authenticated
  using (private.is_my_organizer(organizer_id));

create policy entries_select on public.entries for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_giveaway(giveaway_id));
-- Until X login exists, a participant can only enter as their own email account.
create policy entries_insert_own on public.entries for insert to authenticated
  with check (user_id = (select auth.uid())
              and social_platform = 'email'
              and social_user_id = (select auth.uid())::text
              and private.accepts_entries(giveaway_id)
              and not private.owns_giveaway(giveaway_id));
-- No update or delete policy on entries: participants cannot change any entry.

-- Draws are read-only for users. Only the server (service role) writes them.
create policy draws_select on public.draws for select to anon, authenticated
  using (private.is_published(giveaway_id) or private.owns_giveaway(giveaway_id));
