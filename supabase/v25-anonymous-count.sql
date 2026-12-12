-- Schema v25: counting the people who use Tamkeen without signing in to Friends (the owner, 2026-12-11, option A:
-- "an anonymous daily code, sure, we'll do that. And I also want to be able to know the number of people who don't
-- sign in"). Run once in the Supabase SQL editor (safe to re-run), after v14-creator.sql.
--
-- HOW IT COUNTS: an app that is not signed in to Friends makes a random code on the device, a new one every day
-- (UTC), and says "I'm here" with it about once a minute while it is on screen (web/js/social.js anonBeat). The
-- code is 32 random letters and numbers and nothing else: no account, no email, no device name, no internet address.
-- A new code each day means nobody can be followed from one day to the next. Signed-in people are counted as before
-- (public.presence, the heartbeat). Learners whose age check says under 16 send nothing.
--
-- WHAT IS KEPT:
--   private.anon_here   one row per code: whether that device is signed in to Google (sync) without Friends, when
--                       the code was first and last seen. Deleted a day after it was last seen.
--   private.anon_days   per day, two numbers: devices not signed in at all, devices signed in to Google only.
--                       Totals only, kept 90 days.
-- Nobody can read either table through the API. The creator reads the totals through creator_visitors().
--
-- WHAT IT ADDS:
--   here(device_code, in_use, synced_drive)   anyone, signed in or not: "I'm here" (in_use false: "gone").
--                                              At most 300 new codes a minute in all, so a flood of made-up codes
--                                              can't swell the count by much (it only touches the creator's figure).
--   creator_visitors()                         a creator only: online now and today, signed in and not, and the
--                                              daily figures of the last 14 days. Numbers only.
-- Self-test: supabase/test_rls_anon_count.sql.

do $$
begin
  if to_regprocedure('private.is_creator(uuid)') is null then
    raise exception 'Run v14-creator.sql first (the creator''s view): this file adds to it.';
  end if;
end $$;

create schema if not exists private;

create table if not exists private.anon_here (
  code        text primary key check (code ~ '^[0-9a-f]{32}$'),
  synced      boolean not null default false,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists anon_here_last_seen on private.anon_here (last_seen);
create index if not exists anon_here_first_seen on private.anon_here (first_seen);
alter table private.anon_here enable row level security;

create table if not exists private.anon_days (
  day            date primary key,
  not_signed_in  integer not null default 0,
  sync_only      integer not null default 0
);
alter table private.anon_days enable row level security;

revoke all on private.anon_here, private.anon_days from public, anon, authenticated;

-- "I'm here" from a device that isn't signed in to Friends. Says nothing back; a bad code is ignored.
create or replace function public.here(device_code text, in_use boolean default true, synced_drive boolean default false)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_new integer;
  v_added integer;
begin
  if device_code is null or device_code !~ '^[0-9a-f]{32}$' then return; end if;
  -- Signed in to Friends: counted by the heartbeat instead (public.presence).
  if auth.uid() is not null then return; end if;
  update private.anon_here h
     set last_seen = case when in_use then now() else now() - interval '1 hour' end,
         synced = coalesce(synced_drive, false)
   where h.code = device_code;
  if found or not coalesce(in_use, true) then return; end if;
  -- A new code: at most 300 a minute across everyone.
  select count(*) into v_new from private.anon_here h where h.first_seen > now() - interval '1 minute';
  if v_new >= 300 then return; end if;
  insert into private.anon_here (code, synced) values (device_code, coalesce(synced_drive, false))
  on conflict (code) do nothing;
  get diagnostics v_added = row_count;
  if v_added > 0 then
    insert into private.anon_days as d (day, not_signed_in, sync_only)
    values ((now() at time zone 'utc')::date, case when synced_drive then 0 else 1 end, case when synced_drive then 1 else 0 end)
    on conflict (day) do update set not_signed_in = d.not_signed_in + excluded.not_signed_in,
                                    sync_only = d.sync_only + excluded.sync_only;
  end if;
  -- Tidy now and then: codes a day after they were last seen, daily totals after 90 days.
  if random() < 0.02 then
    delete from private.anon_here h where h.last_seen < now() - interval '1 day';
    delete from private.anon_days d where d.day < (now() at time zone 'utc')::date - 90;
  end if;
end $$;

-- The creator's figures: counts only.
--   online_signed_in    people signed in to Friends seen in the last 150 seconds (as creator_stats "online")
--   online_not_signed_in, online_sync_only   devices not signed in to Friends seen in the last 150 seconds
--   today_signed_in     people signed in to Friends seen since midnight (UTC)
--   today_not_signed_in, today_sync_only     devices not signed in to Friends that said "I'm here" today (UTC)
--   days                the last 14 days' totals of devices not signed in to Friends
create or replace function public.creator_visitors() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_on_in integer := 0;
  v_on_out integer := 0;
  v_on_sync integer := 0;
  v_day_in integer := 0;
  v_day_out integer := 0;
  v_day_sync integer := 0;
  v_days jsonb := '[]'::jsonb;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not private.is_creator(me) then raise exception 'not_creator'; end if;
  if to_regclass('public.presence') is not null then
    select count(*) filter (where p.last_seen > now() - interval '150 seconds'),
           count(*) filter (where (p.last_seen at time zone 'utc')::date = v_today)
      into v_on_in, v_day_in from public.presence p;
  end if;
  select count(*) filter (where not h.synced), count(*) filter (where h.synced)
    into v_on_out, v_on_sync from private.anon_here h where h.last_seen > now() - interval '150 seconds';
  select coalesce(d.not_signed_in, 0), coalesce(d.sync_only, 0) into v_day_out, v_day_sync
    from private.anon_days d where d.day = v_today;
  select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'not_signed_in', d.not_signed_in, 'sync_only', d.sync_only)
                            order by d.day desc), '[]'::jsonb)
    into v_days from private.anon_days d where d.day > v_today - 14;
  return jsonb_build_object('at', now(),
    'online_signed_in', v_on_in, 'online_not_signed_in', v_on_out, 'online_sync_only', v_on_sync,
    'today_signed_in', v_day_in, 'today_not_signed_in', coalesce(v_day_out, 0), 'today_sync_only', coalesce(v_day_sync, 0),
    'days', v_days);
end $$;

revoke all on function public.here(text, boolean, boolean) from public;
grant execute on function public.here(text, boolean, boolean) to anon, authenticated;
revoke all on function public.creator_visitors() from public, anon;
grant execute on function public.creator_visitors() to authenticated;

-- Tell the API about the new functions straight away.
notify pgrst, 'reload schema';

select 'v25 anonymous count: in place' as result,
       (select count(*) from private.anon_here) as codes_now,
       (select count(*) from private.creators) as creators;
