-- PRESSWIN Task 003: X is the only production login.
-- Additive: no table, column or row is removed.

alter table public.profiles
  add column x_user_id text unique check (char_length(x_user_id) between 1 and 200),
  add column x_username text;

-- X identity data comes from auth.identities, which only the Auth server writes.
-- auth.users.raw_user_meta_data is not used: users can edit it themselves.
create function private.apply_x_identity(uid uuid, x_id text, data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  handle text := nullif(btrim(data ->> 'user_name'), '');
  shown text := left(coalesce(nullif(btrim(data ->> 'full_name'), ''), nullif(btrim(data ->> 'name'), ''), handle), 60);
  picture text := coalesce(data ->> 'avatar_url', data ->> 'picture');
begin
  update public.profiles
  set x_user_id = x_id,
      x_username = handle,
      display_name = coalesce(shown, display_name),
      avatar_url = case when picture ~ '^https://' then picture end
  where id = uid;
end;
$$;

create function private.sync_x_identity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.provider = 'x' then
      update public.profiles set x_user_id = null, x_username = null where id = old.user_id;
    end if;
    return old;
  end if;
  if new.provider = 'x' then
    perform private.apply_x_identity(new.user_id, new.provider_id, new.identity_data);
  end if;
  return new;
end;
$$;

-- Runs after on_auth_user_created, because Auth inserts the user before the identity.
-- The update trigger refreshes a changed handle or avatar at each login.
create trigger on_x_identity_changed after insert or update or delete on auth.identities
  for each row execute function private.sync_x_identity();

-- Accounts that already have an X identity.
select private.apply_x_identity(user_id, provider_id, identity_data)
from auth.identities where provider = 'x';

-- Profile fields now come from X, so users cannot edit them.
drop policy profiles_update_own on public.profiles;
revoke update (username, display_name, avatar_url) on public.profiles from authenticated;

create function private.has_x_account() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = (select auth.uid()) and x_user_id is not null);
$$;

-- Creating an organizer (and so any giveaway) needs an X account.
drop policy organizers_insert_own on public.organizers;
create policy organizers_insert_own on public.organizers for insert to authenticated
  with check (user_id = (select auth.uid()) and private.has_x_account());

-- Entries are no longer inserted directly. The browser sends only a giveaway id.
drop policy entries_insert_own on public.entries;
revoke insert (giveaway_id, user_id, social_platform, social_user_id) on public.entries from authenticated;

create function public.enter_giveaway(p_giveaway_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  x_id text;
  new_id uuid;
begin
  select x_user_id into x_id from public.profiles where id = uid;
  if x_id is null then
    raise exception 'Log in with X to enter' using errcode = '42501';
  end if;

  -- The share lock makes a concurrent freeze or cancel wait for this entry.
  perform 1 from public.giveaways
  where id = p_giveaway_id and status = 'open' and now() >= entry_start and now() < entry_end
  for share;
  if not found then
    raise exception 'This giveaway is not accepting entries' using errcode = '42501';
  end if;
  if private.owns_giveaway(p_giveaway_id) then
    raise exception 'Organizers cannot enter their own giveaway' using errcode = '42501';
  end if;

  insert into public.entries (giveaway_id, user_id, social_platform, social_user_id)
  values (p_giveaway_id, uid, 'x', x_id)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.enter_giveaway(uuid) from public, anon;
grant execute on function public.enter_giveaway(uuid) to authenticated;
