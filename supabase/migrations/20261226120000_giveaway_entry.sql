-- PRESSWIN Task 004: publish a giveaway and list its participants.
-- Additive: two functions only. No table or policy changes.

-- SECURITY INVOKER: runs as the caller, so Row Level Security and the giveaway guard still apply.
-- One function call is one transaction, so a failure leaves nothing behind.
create function public.create_giveaway(
  p_title text, p_description text, p_prize_description text, p_prize_type text, p_entry_end timestamptz
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  org_id uuid;
  new_id uuid;
begin
  if not private.has_x_account() then
    raise exception 'Log in with X to create a giveaway' using errcode = '42501';
  end if;

  select id into org_id from public.organizers where user_id = uid;
  if org_id is null then
    insert into public.organizers (user_id, display_name)
    select id, display_name from public.profiles where id = uid
    on conflict (user_id) do nothing;
    select id into org_id from public.organizers where user_id = uid;
  end if;

  insert into public.giveaways
    (organizer_id, title, description, prize_description, prize_type, entry_start, entry_end)
  values
    (org_id, btrim(p_title), btrim(p_description), btrim(p_prize_description), p_prize_type, now(), p_entry_end)
  returning id into new_id;
  update public.giveaways set status = 'open' where id = new_id;
  return new_id;
end;
$$;
revoke all on function public.create_giveaway(text, text, text, text, timestamptz) from public, anon;
grant execute on function public.create_giveaway(text, text, text, text, timestamptz) to authenticated;

-- Profiles are private, so the owner reads participants through this function only.
create function public.list_participants(p_giveaway_id uuid)
returns table (x_username text, display_name text, avatar_url text, entered_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.owns_giveaway(p_giveaway_id) then
    raise exception 'Only the organizer can view participants' using errcode = '42501';
  end if;
  return query
    select p.x_username, p.display_name, p.avatar_url, e.created_at
    from public.entries e
    join public.profiles p on p.id = e.user_id
    where e.giveaway_id = p_giveaway_id
    order by e.created_at
    limit 1000;
end;
$$;
revoke all on function public.list_participants(uuid) from public, anon;
grant execute on function public.list_participants(uuid) to authenticated;
