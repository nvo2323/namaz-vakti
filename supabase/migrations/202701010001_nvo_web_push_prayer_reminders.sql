create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table if not exists public.nvo_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null unique,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  location_name text not null default '',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  timezone text not null default 'Europe/Istanbul',
  enabled boolean not null default true,
  schedule_refreshed_at timestamptz,
  last_test_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nvo_push_reminders (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.nvo_push_subscriptions(id) on delete cascade,
  prayer_date date not null,
  prayer_key text not null check (prayer_key in ('sabah','ogle','ikindi','aksam','yatsi')),
  prayer_name text not null,
  prayer_at timestamptz not null,
  send_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed','expired')),
  attempts integer not null default 0 check (attempts >= 0),
  last_attempt_at timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (subscription_id, prayer_date, prayer_key)
);

create index if not exists nvo_push_reminders_due_idx
  on public.nvo_push_reminders (send_at)
  where status = 'pending';
create index if not exists nvo_push_subscriptions_refresh_idx
  on public.nvo_push_subscriptions (schedule_refreshed_at)
  where enabled = true;

alter table public.nvo_push_subscriptions enable row level security;
alter table public.nvo_push_reminders enable row level security;
revoke all on table public.nvo_push_subscriptions from public, anon, authenticated;
revoke all on table public.nvo_push_reminders from public, anon, authenticated;
grant select, insert, update, delete on table public.nvo_push_subscriptions to service_role;
grant select, insert, update, delete on table public.nvo_push_reminders to service_role;

create or replace function public.nvo_get_push_vapid_config()
returns jsonb language sql security definer set search_path = ''
as $function$
  select jsonb_build_object(
    'privateJwk',
    (select decrypted_secret::jsonb from vault.decrypted_secrets
      where name = 'nvo_push_vapid_private_jwk' limit 1),
    'subject',
    'https://nvo2323.github.io/namaz-vakti/'
  );
$function$;

create or replace function public.nvo_verify_push_cron_token(p_candidate text)
returns boolean language sql security definer set search_path = ''
as $function$
  select coalesce(
    (select decrypted_secret = p_candidate from vault.decrypted_secrets
      where name = 'nvo_push_cron_token' limit 1),
    false
  );
$function$;

create or replace function public.nvo_claim_due_push_reminders(p_limit integer default 100)
returns table (
  reminder_id uuid, subscription_id uuid, prayer_name text, prayer_date date,
  prayer_key text, endpoint text, p256dh text, auth text, location_name text
)
language sql security definer set search_path = ''
as $function$
  with due as (
    select r.id
      from public.nvo_push_reminders r
      join public.nvo_push_subscriptions s on s.id = r.subscription_id
     where r.status = 'pending'
       and r.send_at <= now()
       and r.send_at > now() - interval '5 minutes'
       and s.enabled = true
     order by r.send_at
     for update of r skip locked
     limit least(greatest(coalesce(p_limit, 100), 1), 250)
  ),
  claimed as (
    update public.nvo_push_reminders r
       set status = 'sending',
           attempts = r.attempts + 1,
           last_attempt_at = now()
      from due where r.id = due.id
      returning r.id, r.subscription_id, r.prayer_name, r.prayer_date, r.prayer_key
  )
  select c.id, c.subscription_id, c.prayer_name, c.prayer_date, c.prayer_key,
         s.endpoint, s.p256dh, s.auth, s.location_name
    from claimed c
    join public.nvo_push_subscriptions s on s.id = c.subscription_id;
$function$;

revoke all on function public.nvo_get_push_vapid_config() from public, anon, authenticated;
revoke all on function public.nvo_verify_push_cron_token(text) from public, anon, authenticated;
revoke all on function public.nvo_claim_due_push_reminders(integer) from public, anon, authenticated;
grant execute on function public.nvo_get_push_vapid_config() to service_role;
grant execute on function public.nvo_verify_push_cron_token(text) to service_role;
grant execute on function public.nvo_claim_due_push_reminders(integer) to service_role;
