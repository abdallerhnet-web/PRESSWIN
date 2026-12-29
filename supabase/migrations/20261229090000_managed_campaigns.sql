-- PRESSWIN: managed campaign requests and testing campaigns.
-- Additive: new tables, functions and policies. No existing row or column is changed.
-- From now on only PRESSWIN admins can publish or change giveaways.

create table public.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant all on public.admins to service_role;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Restrictive: applies on top of the existing owner policies.
create policy giveaways_admin_insert on public.giveaways as restrictive
  for insert to authenticated with check (public.is_admin());
create policy giveaways_admin_update on public.giveaways as restrictive
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.campaign_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete restrict,
  kind text not null check (kind in ('reward', 'testing')),
  status text not null default 'submitted' check (status in (
    'submitted', 'under_review', 'more_info', 'approved', 'awaiting_agreement', 'awaiting_service_fee',
    'preparing', 'awaiting_funding', 'funding_verified', 'ready_for_publication', 'published',
    'rejected', 'completed', 'cancelled')),
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 4000),
  link text not null default '' check (link = '' or (link ~ '^https://[^\s]+$' and char_length(link) <= 500)),
  objective text not null default '' check (char_length(objective) <= 1000),
  category text not null default '' check (category in ('', 'website', 'mobile_app', 'web_app', 'game',
    'web3', 'prototype', 'bug_report', 'ux_feedback', 'product_feedback', 'feature_test')),
  instructions text not null default '' check (char_length(instructions) <= 4000),
  tasks text not null default '' check (char_length(tasks) <= 4000),
  eligibility text not null check (char_length(eligibility) between 2 and 1000),
  devices text not null default '' check (char_length(devices) <= 500),
  regions text not null default '' check (char_length(regions) <= 500),
  evidence_required text not null default '' check (char_length(evidence_required) <= 1000),
  reward_description text not null default '' check (char_length(reward_description) <= 500),
  reward_per_task numeric(12, 2) check (reward_per_task > 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3,5}$'),
  tester_slots int check (tester_slots between 1 and 1000),
  total_budget numeric(15, 2) generated always as (reward_per_task * tester_slots) stored,
  deadline timestamptz not null,
  notes text not null default '' check (char_length(notes) <= 2000),
  reply text not null default '' check (char_length(reply) <= 2000),
  message text not null default '' check (char_length(message) <= 1000),
  giveaway_id uuid unique references public.giveaways (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'testing' or (link <> '' and category <> '' and objective <> '' and instructions <> ''
    and tasks <> '' and devices <> '' and evidence_required <> ''
    and reward_per_task is not null and tester_slots is not null)),
  check (kind <> 'reward' or reward_description <> '')
);
create index campaign_requests_requester_idx on public.campaign_requests (requester_id);

create table public.service_fees (
  request_id uuid primary key references public.campaign_requests (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3,5}$'),
  status text not null default 'quoted' check (status in ('quoted', 'paid')),
  agreed_at timestamptz,
  paid_at timestamptz,
  reference text,
  recorded_by uuid
);
create table public.request_funding (
  request_id uuid primary key references public.campaign_requests (id) on delete restrict,
  amount numeric(15, 2) not null check (amount > 0),
  currency text not null,
  method text not null check (char_length(method) between 2 and 80),
  reference text not null check (char_length(reference) between 3 and 200),
  verified_by uuid not null,
  verified_at timestamptz not null default now()
);
create table public.request_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.campaign_requests (id) on delete restrict,
  author uuid not null,
  note text not null check (char_length(note) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table public.testing_campaigns (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.campaign_requests (id) on delete restrict,
  title text not null,
  description text not null,
  link text not null,
  category text not null,
  instructions text not null,
  tasks text not null,
  eligibility text not null,
  devices text not null,
  regions text not null,
  evidence_required text not null,
  reward_per_task numeric(12, 2) not null check (reward_per_task > 0),
  currency text not null,
  slots int not null check (slots > 0),
  funded_amount numeric(15, 2) not null,
  deadline timestamptz not null,
  status text not null default 'open' check (status in ('open', 'completed')),
  published_at timestamptz not null default now(),
  check (funded_amount >= reward_per_task * slots)
);
create table public.testing_tasks (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.testing_campaigns (id) on delete restrict,
  tester_id uuid not null references public.profiles (id) on delete restrict,
  status text not null default 'reserved' check (status in ('reserved', 'in_progress', 'submitted',
    'under_review', 'more_info', 'approved', 'rejected', 'payment_processing', 'paid')),
  feedback text not null default '' check (char_length(feedback) <= 5000),
  bug_report text not null default '' check (char_length(bug_report) <= 5000),
  checklist text not null default '' check (char_length(checklist) <= 3000),
  urls text not null default '' check (char_length(urls) <= 2000),
  review_reason text not null default '' check (char_length(review_reason) <= 1000),
  reserved_at timestamptz not null default now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  payment_due_at timestamptz,
  unique (campaign_id, tester_id)
);
create index testing_tasks_tester_idx on public.testing_tasks (tester_id);
create table public.testing_evidence (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.testing_tasks (id) on delete restrict,
  path text not null unique,
  created_at timestamptz not null default now()
);
create table public.testing_payments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null unique references public.testing_tasks (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null,
  method text not null check (char_length(method) between 2 and 80),
  reference text not null check (char_length(reference) between 3 and 200),
  recorded_by uuid not null,
  paid_at timestamptz not null default now(),
  unique (method, reference)
);
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id uuid not null,
  from_status text,
  to_status text,
  created_at timestamptz not null default now()
);

create function private.owns_request(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.campaign_requests where id = rid and requester_id = (select auth.uid()));
$$;
create function private.owns_task(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.testing_tasks where id = tid and tester_id = (select auth.uid()));
$$;
create function private.can_add_evidence(tid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.testing_tasks where id::text = tid and tester_id = (select auth.uid())
                 and status in ('reserved', 'in_progress', 'more_info'));
$$;

-- Users can only read. Every write goes through a function below.
do $$
declare t text;
begin
  foreach t in array array['campaign_requests', 'service_fees', 'request_funding', 'request_notes',
    'testing_campaigns', 'testing_tasks', 'testing_evidence', 'testing_payments', 'audit_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant select on public.testing_campaigns to anon;

create policy read on public.campaign_requests for select to authenticated
  using (requester_id = (select auth.uid()) or public.is_admin());
create policy read on public.service_fees for select to authenticated
  using (private.owns_request(request_id) or public.is_admin());
create policy read on public.request_funding for select to authenticated
  using (private.owns_request(request_id) or public.is_admin());
create policy read on public.request_notes for select to authenticated using (public.is_admin());
create policy read on public.testing_campaigns for select to anon, authenticated using (true);
create policy read on public.testing_tasks for select to authenticated
  using (tester_id = (select auth.uid()) or public.is_admin());
create policy read on public.testing_evidence for select to authenticated
  using (private.owns_task(task_id) or public.is_admin());
create policy read on public.testing_payments for select to authenticated
  using (private.owns_task(task_id) or public.is_admin());
create policy read on public.audit_events for select to authenticated using (public.is_admin());
create policy profiles_select_admin on public.profiles for select to authenticated using (public.is_admin());

create function private.keep_audit() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Audit history cannot be changed' using errcode = '42501';
end $$;
create trigger audit_events_keep before update or delete on public.audit_events
  for each row execute function private.keep_audit();

create function private.audit(p_action text, p_entity text, p_id uuid, p_from text, p_to text) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_events (actor, action, entity, entity_id, from_status, to_status)
  values ((select auth.uid()), p_action, p_entity, p_id, p_from, p_to);
$$;
create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only a PRESSWIN admin can do that' using errcode = '42501';
  end if;
end $$;
create function private.require_x() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_x_account() then
    raise exception 'Log in with X first' using errcode = '42501';
  end if;
end $$;

create function private.move_request(rid uuid, p_action text, p_from text[], p_to text) returns public.campaign_requests
language plpgsql security definer set search_path = '' as $$
declare r public.campaign_requests;
begin
  select * into r from public.campaign_requests where id = rid for update;
  if not found or not (r.status = any (p_from)) then
    raise exception 'This request is not at that step' using errcode = '22023';
  end if;
  update public.campaign_requests set status = p_to, updated_at = now() where id = rid;
  perform private.audit(p_action, 'request', rid, r.status, p_to);
  return r;
end $$;

-- Organizer side ----------------------------------------------------------

create function public.submit_request(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  new_id uuid;
begin
  perform private.require_x();
  if (select count(*) from public.campaign_requests where requester_id = uid
      and status not in ('rejected', 'completed', 'cancelled')) >= 10 then
    raise exception 'Too many open requests' using errcode = '22023';
  end if;
  if (p ->> 'deadline')::timestamptz <= now() then
    raise exception 'The deadline must be in the future' using errcode = '23514';
  end if;
  insert into public.campaign_requests (requester_id, kind, title, description, link, objective, category,
    instructions, tasks, eligibility, devices, regions, evidence_required, reward_description,
    reward_per_task, currency, tester_slots, deadline, notes)
  values (uid, p ->> 'kind', btrim(p ->> 'title'), btrim(p ->> 'description'), btrim(coalesce(p ->> 'link', '')),
    btrim(coalesce(p ->> 'objective', '')), coalesce(p ->> 'category', ''), btrim(coalesce(p ->> 'instructions', '')),
    btrim(coalesce(p ->> 'tasks', '')), btrim(coalesce(p ->> 'eligibility', '')), btrim(coalesce(p ->> 'devices', '')),
    btrim(coalesce(p ->> 'regions', '')), btrim(coalesce(p ->> 'evidence_required', '')),
    btrim(coalesce(p ->> 'reward_description', '')), (nullif(p ->> 'reward_per_task', ''))::numeric,
    coalesce(nullif(p ->> 'currency', ''), 'USD'), (nullif(p ->> 'tester_slots', ''))::int,
    (p ->> 'deadline')::timestamptz, btrim(coalesce(p ->> 'notes', '')))
  returning id into new_id;
  perform private.audit('submit', 'request', new_id, null, 'submitted');
  return new_id;
end $$;

create function public.requester_action(p_request uuid, p_action text, p_reply text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.owns_request(p_request) then
    raise exception 'Not your request' using errcode = '42501';
  end if;
  if p_action = 'agree_fee' then
    perform private.move_request(p_request, p_action, array['awaiting_agreement'], 'awaiting_service_fee');
    update public.service_fees set agreed_at = now() where request_id = p_request;
  elsif p_action = 'reply' then
    if btrim(p_reply) = '' then
      raise exception 'Write a reply' using errcode = '23514';
    end if;
    perform private.move_request(p_request, p_action, array['more_info'], 'under_review');
    update public.campaign_requests set reply = btrim(p_reply) where id = p_request;
  elsif p_action = 'approve_final' then
    perform private.move_request(p_request, p_action, array['funding_verified'], 'ready_for_publication');
  elsif p_action = 'cancel' then
    perform private.move_request(p_request, p_action, array['submitted', 'under_review', 'more_info', 'approved',
      'awaiting_agreement', 'awaiting_service_fee'], 'cancelled');
  else
    raise exception 'Unknown action' using errcode = '22023';
  end if;
end $$;

-- Counts only: organizers never see testers' private submissions.
create function public.request_progress(p_request uuid) returns table (status text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.owns_request(p_request) or public.is_admin()) then
    raise exception 'Not your request' using errcode = '42501';
  end if;
  return query select t.status, count(*) from public.testing_tasks t
    join public.testing_campaigns c on c.id = t.campaign_id
    where c.request_id = p_request group by t.status;
end $$;

-- Admin side --------------------------------------------------------------

create function public.admin_set_request_status(p_request uuid, p_to text, p_message text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  allowed text[];
  r public.campaign_requests;
begin
  perform private.require_admin();
  allowed := case p_to
    when 'under_review' then array['submitted', 'more_info']
    when 'more_info' then array['under_review']
    when 'approved' then array['under_review']
    when 'awaiting_funding' then array['preparing']
    when 'rejected' then array['submitted', 'under_review', 'more_info']
    when 'cancelled' then array['submitted', 'under_review', 'more_info', 'approved', 'awaiting_agreement',
      'awaiting_service_fee', 'preparing', 'awaiting_funding', 'funding_verified', 'ready_for_publication']
    when 'completed' then array['published']
  end;
  if allowed is null then
    raise exception 'That status cannot be set directly' using errcode = '22023';
  end if;
  if p_to in ('more_info', 'rejected', 'cancelled') and btrim(p_message) = '' then
    raise exception 'Give a reason' using errcode = '23514';
  end if;
  r := private.move_request(p_request, 'set_status', allowed, p_to);
  update public.campaign_requests set message = btrim(p_message) where id = p_request;
  if p_to = 'completed' then
    if exists (select 1 from public.testing_tasks t join public.testing_campaigns c on c.id = t.campaign_id
               where c.request_id = p_request
                 and t.status in ('submitted', 'under_review', 'more_info', 'approved', 'payment_processing')) then
      raise exception 'Some submissions or payments are still open' using errcode = '22023';
    end if;
    update public.testing_campaigns set status = 'completed' where request_id = p_request;
  end if;
end $$;

create function public.admin_quote_fee(p_request uuid, p_amount numeric, p_currency text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  perform private.move_request(p_request, 'quote_fee', array['approved', 'awaiting_agreement'], 'awaiting_agreement');
  insert into public.service_fees (request_id, amount, currency) values (p_request, p_amount, p_currency)
  on conflict (request_id) do update set amount = excluded.amount, currency = excluded.currency;
end $$;

create function public.admin_record_fee(p_request uuid, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if char_length(btrim(p_reference)) < 3 then
    raise exception 'A payment reference is required' using errcode = '23514';
  end if;
  perform private.move_request(p_request, 'record_fee', array['awaiting_service_fee'], 'preparing');
  update public.service_fees set status = 'paid', paid_at = now(), reference = btrim(p_reference),
    recorded_by = (select auth.uid()) where request_id = p_request;
end $$;

create function public.admin_verify_funding(p_request uuid, p_amount numeric, p_method text, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.campaign_requests;
begin
  perform private.require_admin();
  r := private.move_request(p_request, 'verify_funding', array['awaiting_funding'], 'funding_verified');
  if r.kind = 'testing' and p_amount < r.total_budget then
    raise exception 'Funding is below the maximum reward budget' using errcode = '23514';
  end if;
  insert into public.request_funding (request_id, amount, currency, method, reference, verified_by)
  values (p_request, p_amount, r.currency, btrim(p_method), btrim(p_reference), (select auth.uid()));
end $$;

create function public.admin_add_note(p_request uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  insert into public.request_notes (request_id, author, note) values (p_request, (select auth.uid()), btrim(p_note));
  perform private.audit('note', 'request', p_request, null, null);
end $$;

create function public.admin_publish_testing(p_request uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  r public.campaign_requests;
  funded numeric;
  new_id uuid;
begin
  perform private.require_admin();
  r := private.move_request(p_request, 'publish', array['ready_for_publication'], 'published');
  select amount into funded from public.request_funding where request_id = p_request;
  if r.kind <> 'testing' or r.deadline <= now() or funded is null or funded < r.total_budget
     or not exists (select 1 from public.service_fees where request_id = p_request and status = 'paid') then
    raise exception 'This campaign is not ready to publish' using errcode = '22023';
  end if;
  insert into public.testing_campaigns (request_id, title, description, link, category, instructions, tasks,
    eligibility, devices, regions, evidence_required, reward_per_task, currency, slots, funded_amount, deadline)
  values (p_request, r.title, r.description, r.link, r.category, r.instructions, r.tasks, r.eligibility,
    r.devices, r.regions, r.evidence_required, r.reward_per_task, r.currency, r.tester_slots, funded, r.deadline)
  returning id into new_id;
  return new_id;
end $$;

-- A reward request is published by linking a giveaway the admin created and locked on Stellar.
create function public.admin_publish_reward(p_request uuid, p_giveaway uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.campaign_requests;
begin
  perform private.require_admin();
  r := private.move_request(p_request, 'publish', array['ready_for_publication'], 'published');
  if r.kind <> 'reward' or not private.owns_giveaway(p_giveaway) or not exists (
       select 1 from public.giveaways where id = p_giveaway and stellar_campaign_id is not null) then
    raise exception 'Choose a campaign of yours with a locked reward' using errcode = '22023';
  end if;
  update public.campaign_requests set giveaway_id = p_giveaway where id = p_request;
end $$;

-- Testers -----------------------------------------------------------------

create function public.slots_taken(p_campaign uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.testing_tasks where campaign_id = p_campaign and status <> 'rejected';
$$;

create function public.reserve_slot(p_campaign uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.testing_campaigns;
  new_id uuid;
begin
  perform private.require_x();
  select * into c from public.testing_campaigns where id = p_campaign for update;
  if not found or c.status <> 'open' or c.deadline <= now() then
    raise exception 'This campaign is closed' using errcode = '22023';
  end if;
  if private.owns_request(c.request_id) then
    raise exception 'Organizers cannot test their own campaign' using errcode = '42501';
  end if;
  if public.slots_taken(p_campaign) >= c.slots then
    raise exception 'All tester slots are taken' using errcode = '22023';
  end if;
  insert into public.testing_tasks (campaign_id, tester_id) values (p_campaign, (select auth.uid()))
  returning id into new_id;
  perform private.audit('reserve', 'task', new_id, null, 'reserved');
  return new_id;
end $$;

create function public.start_task(p_task uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.testing_tasks set status = 'in_progress'
  where id = p_task and tester_id = (select auth.uid()) and status = 'reserved';
  if not found then
    raise exception 'This task cannot be started' using errcode = '22023';
  end if;
  perform private.audit('start', 'task', p_task, 'reserved', 'in_progress');
end $$;

create function public.add_evidence(p_task uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.testing_tasks where id = p_task for update;
  if not private.can_add_evidence(p_task::text)
     or p_path not like (select auth.uid())::text || '/' || p_task::text || '/%'
     or not exists (select 1 from storage.objects where bucket_id = 'evidence' and name = p_path) then
    raise exception 'That file cannot be attached' using errcode = '42501';
  end if;
  if (select count(*) from public.testing_evidence where task_id = p_task) >= 5 then
    raise exception 'At most 5 files' using errcode = '22023';
  end if;
  insert into public.testing_evidence (task_id, path) values (p_task, p_path);
end $$;

create function public.submit_task(p_task uuid, p_feedback text, p_bug_report text, p_checklist text, p_urls text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.testing_tasks;
  ends timestamptz;
begin
  select * into t from public.testing_tasks where id = p_task and tester_id = (select auth.uid()) for update;
  if not found or t.status not in ('reserved', 'in_progress', 'more_info') then
    raise exception 'This task cannot be submitted' using errcode = '22023';
  end if;
  select deadline into ends from public.testing_campaigns where id = t.campaign_id;
  if t.status <> 'more_info' and ends <= now() then
    raise exception 'The deadline has passed' using errcode = '22023';
  end if;
  if btrim(p_feedback) = '' then
    raise exception 'Written feedback is required' using errcode = '23514';
  end if;
  update public.testing_tasks set status = 'submitted', feedback = btrim(p_feedback),
    bug_report = btrim(p_bug_report), checklist = btrim(p_checklist), urls = btrim(p_urls), submitted_at = now()
  where id = p_task;
  perform private.audit('submit', 'task', p_task, t.status, 'submitted');
end $$;

create function public.admin_review_task(p_task uuid, p_to text, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.testing_tasks;
  c public.testing_campaigns;
  ok boolean;
begin
  perform private.require_admin();
  -- Campaign first, then task: the lock that keeps approvals within the funded budget.
  select * into c from public.testing_campaigns
  where id = (select campaign_id from public.testing_tasks where id = p_task) for update;
  select * into t from public.testing_tasks where id = p_task for update;
  if t.id is null then
    raise exception 'No such task' using errcode = '22023';
  end if;
  if t.tester_id = (select auth.uid()) then
    raise exception 'You cannot review your own work' using errcode = '42501';
  end if;
  ok := case p_to
    when 'under_review' then t.status = 'submitted'
    when 'more_info' then t.status in ('submitted', 'under_review')
    when 'approved' then t.status in ('submitted', 'under_review')
    -- Also releases an abandoned slot.
    when 'rejected' then t.status in ('reserved', 'in_progress', 'submitted', 'under_review', 'more_info')
    when 'payment_processing' then t.status = 'approved'
    else false
  end;
  if not ok then
    raise exception 'That change is not allowed' using errcode = '22023';
  end if;
  if p_to in ('more_info', 'rejected') and btrim(p_reason) = '' then
    raise exception 'Give a reason' using errcode = '23514';
  end if;
  if p_to = 'approved' and c.reward_per_task * (1 + (select count(*) from public.testing_tasks
       where campaign_id = c.id and status in ('approved', 'payment_processing', 'paid'))) > c.funded_amount then
    raise exception 'The funded budget is used up' using errcode = '23514';
  end if;
  update public.testing_tasks set status = p_to,
    review_reason = case when p_to in ('more_info', 'rejected') then btrim(p_reason) else review_reason end,
    approved_at = case when p_to = 'approved' then now() else approved_at end,
    payment_due_at = case when p_to = 'approved' then now() + interval '24 hours' else payment_due_at end
  where id = p_task;
  perform private.audit('review', 'task', p_task, t.status, p_to);
end $$;

-- Records a payment made outside PRESSWIN. The amount comes from the campaign, never the caller.
create function public.admin_record_payment(p_task uuid, p_method text, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.testing_tasks;
begin
  perform private.require_admin();
  select * into t from public.testing_tasks where id = p_task for update;
  if not found or t.status not in ('approved', 'payment_processing') then
    raise exception 'Only approved, unpaid work can be paid' using errcode = '22023';
  end if;
  if t.tester_id = (select auth.uid()) then
    raise exception 'You cannot confirm your own payment' using errcode = '42501';
  end if;
  insert into public.testing_payments (task_id, amount, currency, method, reference, recorded_by)
  select p_task, reward_per_task, currency, btrim(p_method), btrim(p_reference), (select auth.uid())
  from public.testing_campaigns where id = t.campaign_id;
  update public.testing_tasks set status = 'paid' where id = p_task;
  perform private.audit('record_payment', 'task', p_task, t.status, 'paid');
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('submit_request', 'requester_action', 'request_progress',
      'admin_set_request_status', 'admin_quote_fee', 'admin_record_fee', 'admin_verify_funding', 'admin_add_note',
      'admin_publish_testing', 'admin_publish_reward', 'slots_taken', 'reserve_slot', 'start_task',
      'add_evidence', 'submit_task', 'admin_review_task', 'admin_record_payment') loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.slots_taken(uuid) to anon;

-- Private evidence files: a tester's own folder, readable by that tester and admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 4194304, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
create policy evidence_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text
              and private.can_add_evidence((storage.foldername(name))[2]));
create policy evidence_read on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
