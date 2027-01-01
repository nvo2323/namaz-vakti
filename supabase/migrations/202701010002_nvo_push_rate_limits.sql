-- Web Push için kaynak IP başına kötüye kullanım sınırları.
-- IP adreslerinin kendisi saklanmaz; Edge Function'dan HMAC-SHA256 özeti gelir.
create schema if not exists private authorization postgres;

revoke all on schema private from public, anon, authenticated, service_role;

create table if not exists private.nvo_push_rate_limits (
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  bucket text not null check (bucket in ('register_minute', 'register_hour', 'test_hour')),
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0),
  last_seen_at timestamptz not null,
  primary key (ip_hash, bucket)
);

create index if not exists nvo_push_rate_limits_last_seen_idx
  on private.nvo_push_rate_limits (last_seen_at);

revoke all on table private.nvo_push_rate_limits from public, anon, authenticated, service_role;

create or replace function public.nvo_consume_push_rate_limit(
  p_ip_hash text,
  p_action text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bucket text;
  v_limit integer;
  v_window_seconds integer;
  v_hits integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  if p_action not in ('register', 'test') then
    return false;
  end if;

  delete from private.nvo_push_rate_limits
  where last_seen_at < pg_catalog.now() - interval '7 days';

  if p_action = 'register' then
    v_bucket := 'register_minute';
    v_limit := 6;
    v_window_seconds := 60;
  else
    v_bucket := 'test_hour';
    v_limit := 6;
    v_window_seconds := 3600;
  end if;

  insert into private.nvo_push_rate_limits as current_bucket
    (ip_hash, bucket, window_started_at, hit_count, last_seen_at)
  values
    (p_ip_hash, v_bucket, pg_catalog.now(), 1, pg_catalog.now())
  on conflict (ip_hash, bucket) do update
  set
    window_started_at = case
      when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => v_window_seconds)
        then pg_catalog.now()
      else current_bucket.window_started_at
    end,
    hit_count = case
      when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => v_window_seconds)
        then 1
      else current_bucket.hit_count + 1
    end,
    last_seen_at = pg_catalog.now()
  returning hit_count into v_hits;

  if v_hits > v_limit then
    return false;
  end if;

  if p_action = 'register' then
    v_bucket := 'register_hour';
    v_limit := 20;
    v_window_seconds := 3600;

    insert into private.nvo_push_rate_limits as current_bucket
      (ip_hash, bucket, window_started_at, hit_count, last_seen_at)
    values
      (p_ip_hash, v_bucket, pg_catalog.now(), 1, pg_catalog.now())
    on conflict (ip_hash, bucket) do update
    set
      window_started_at = case
        when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => v_window_seconds)
          then pg_catalog.now()
        else current_bucket.window_started_at
      end,
      hit_count = case
        when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => v_window_seconds)
          then 1
        else current_bucket.hit_count + 1
      end,
      last_seen_at = pg_catalog.now()
    returning hit_count into v_hits;

    if v_hits > v_limit then
      return false;
    end if;
  end if;

  return true;
end;
$$;

revoke all on function public.nvo_consume_push_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.nvo_consume_push_rate_limit(text, text) to service_role;
