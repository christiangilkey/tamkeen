-- Schema v23: live raid bosses (prototype "raid_live"). Several players fight the week's raid boss together in one
-- live battle. Run once in the Supabase SQL editor (safe to re-run), AFTER v8-safety.sql (it uses
-- private.are_connected, private.blocked_between and private.note_use). Self-test: supabase/test_rls_raid.sql.
--
-- IN PLAIN WORDS
--   One player opens a raid (raid_open). Their friends and guild-mates who are online see it in raid_invites and may
--   join (raid_join) while it is gathering: at most RAID_MAX (8) players, for 3 minutes. Everyone in it keeps their
--   place by asking raid_poll every few seconds (a place not asked about for 12 seconds is given up). The opener
--   starts it (raid_start) once 2 or more are in; at 8 it starts by itself. The devices then meet on a Supabase
--   Realtime broadcast channel named after the raid (`raid-<id>`, an id only the members are told) and fight; the
--   opener's device runs the battle (the host), and if it drops the next member in joining order takes over.
--   Each member reports how it ended once (raid_report): 'won' (the boss went down while I was there), 'lost'
--   (we all fainted or time ran out), 'quit' or 'broken'. When everyone has reported, or 15 minutes after the start,
--   the raid is settled: won when someone says won and more say won than lost. Everyone who said won is written
--   down as having beaten this week's boss (raid_wins), which friends and guild-mates see on Home (raid_week).
--   Rewards are given by the app, on the device, from that player's own right answers (as every battle's are); the
--   server keeps only who beat which week's boss.
--
-- WHO MAY DO WHAT
--   Join: only someone connected to the opener (friend or guild-mate, private.are_connected) and blocked by nobody
--   in the raid either way. Never a stranger. Signed out (and so under 16: agegate.js never lets them sign in): nothing.
--   See a raid: only its members (usernames, who is host, the arena seed); open raids only those allowed to join.
--   See who beat this week's boss: only friends and guild-mates (and myself).
--
-- WHAT IT ADDS (row-level security on, no reading or writing rule: everything goes through the functions)
--   public.raid_parties   one raid: opener, boss, week, arena seed, state, when, outcome
--   public.raid_members   who is in it, when they were last seen, what each reported
--   public.raid_wins      who beat which week's boss (one row per player and week)
--   raid_open(boss, week)  raid_invites()  raid_join(raid)  raid_poll(raid)  raid_start(raid)  raid_leave(raid)
--   raid_report(raid, said)  raid_week(week)

create schema if not exists private;
grant usage on schema private to authenticated, service_role;

do $$
begin
  if to_regprocedure('private.are_connected(uuid, uuid)') is null or to_regprocedure('private.blocked_between(uuid, uuid)') is null
     or to_regprocedure('private.note_use(uuid, text, integer, integer, bigint)') is null then
    raise exception 'Run supabase/v8-safety.sql first: raids need its friends, guilds and blocks.';
  end if;
end $$;


-- ======================================================================= 1. the tables
create table if not exists public.raid_parties (
  id          uuid primary key default gen_random_uuid(),
  opener      uuid references public.profiles(id) on delete set null,
  boss        text not null check (boss in ('forgetting', 'marid', 'ifrit', 'silat', 'nasnas')),  -- raid.js RAID_BOSSES
  week        integer not null check (week > 0),
  seed        integer not null,
  state       text not null default 'open' check (state in ('open', 'started', 'settled', 'closed')),
  created_at  timestamptz not null default now(),
  started_at  timestamptz,
  players     integer not null default 0 check (players >= 0 and players <= 8),       -- how many started (RAID_MAX)
  outcome     text check (outcome in ('won', 'lost', 'void')),
  settled_at  timestamptz
);
-- (The bosses changed on 2026-12-04: the Word Jar, the Hush and the Snuffer gave way to four from Arabic mythology
-- (picture 47, less the Ghul and the Rukh, cut the same day). If this
-- file was run before, the table keeps its old list, so it is put right here; an old raid on a boss that is gone
-- counts as The Forgetting's, the boss every week falls back to.)
update public.raid_parties set boss = 'forgetting' where boss not in ('forgetting', 'marid', 'ifrit', 'silat', 'nasnas');
alter table public.raid_parties drop constraint if exists raid_parties_boss_check;
alter table public.raid_parties add constraint raid_parties_boss_check check (boss in ('forgetting', 'marid', 'ifrit', 'silat', 'nasnas'));
create index if not exists raid_parties_open on public.raid_parties (created_at) where state = 'open';
create index if not exists raid_parties_opener on public.raid_parties (opener, created_at desc);

create table if not exists public.raid_members (
  raid_id    uuid not null references public.raid_parties(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  seen_at    timestamptz not null default now(),
  said       text check (said in ('won', 'lost', 'quit', 'broken')),
  said_at    timestamptz,
  primary key (raid_id, user_id)
);
create index if not exists raid_members_user on public.raid_members (user_id, joined_at desc);

create table if not exists public.raid_wins (
  user_id  uuid not null references public.profiles(id) on delete cascade,
  week     integer not null,
  boss     text not null,
  raid_id  uuid references public.raid_parties(id) on delete set null,
  at       timestamptz not null default now(),
  primary key (user_id, week)
);
create index if not exists raid_wins_week on public.raid_wins (week);

alter table public.raid_parties enable row level security;
alter table public.raid_members enable row level security;
alter table public.raid_wins enable row level security;
revoke all on public.raid_parties, public.raid_members, public.raid_wins from anon, authenticated;


-- ======================================================================= 2. helpers
-- The week as the server counts it (weeks since 1970, from Monday, UTC). The app counts in its own time zone
-- (rules.weekNumber), so a week the app sends is accepted when it is within one of this.
create or replace function private.raid_week_now() returns integer
language sql stable set search_path = '' as $$
  select floor((floor(extract(epoch from now()) / 86400) + 3) / 7)::integer;
$$;

-- Am I in this raid?
create or replace function private.raid_member(raid uuid, person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.raid_members m where m.raid_id = raid and m.user_id = person);
$$;

-- May `person` (the one asking) join raid `p`? Connected to its opener, nobody in it blocked either way.
create or replace function private.raid_may_join(p public.raid_parties, person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.opener is not null and person is not null and person <> p.opener
     and private.are_connected(person, p.opener)
     and not exists (select 1 from public.raid_members m where m.raid_id = p.id and private.blocked_between(person, m.user_id));
$$;

-- Settle a raid once everyone has reported, or 15 minutes after it started. Safe to call again.
create or replace function private.raid_settle(raid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.raid_parties;
  v_won integer;
  v_lost integer;
  v_open integer;
  v_outcome text;
begin
  select * into p from public.raid_parties x where x.id = raid for update;
  if not found or p.state <> 'started' then return; end if;
  select count(*) filter (where m.said = 'won'), count(*) filter (where m.said = 'lost'), count(*) filter (where m.said is null)
    into v_won, v_lost, v_open
  from public.raid_members m where m.raid_id = p.id;
  if v_open > 0 and p.started_at > now() - interval '15 minutes' then return; end if;   -- still waiting for reports
  v_outcome := case when v_won > 0 and v_won > v_lost then 'won' when v_lost > 0 and v_lost >= v_won then 'lost' else 'void' end;
  update public.raid_parties x set state = 'settled', outcome = v_outcome, settled_at = now() where x.id = p.id;
  if v_outcome = 'won' then
    -- (the first win of a week stands; a later one changes nothing)
    insert into public.raid_wins (user_id, week, boss, raid_id)
    select m.user_id, p.week, p.boss, p.id from public.raid_members m where m.raid_id = p.id and m.said = 'won'
    on conflict (user_id, week) do nothing;
  end if;
end $$;

-- Tidy up round me: settle my old raids, close gatherings nobody started, forget very old raids.
create or replace function private.raid_tidy(me uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  x uuid;
begin
  for x in select p.id from public.raid_parties p join public.raid_members m on m.raid_id = p.id
           where m.user_id = me and p.state = 'started' and p.started_at < now() - interval '15 minutes'
  loop
    perform private.raid_settle(x);
  end loop;
  -- a gathering: places not kept for 12 seconds are given up; one with nobody left, or 3 minutes old, closes
  delete from public.raid_members m using public.raid_parties p
  where m.raid_id = p.id and p.state = 'open' and m.seen_at < now() - interval '12 seconds';
  update public.raid_parties p set state = 'closed'
  where p.state = 'open' and (p.created_at < now() - interval '3 minutes'
                              or not exists (select 1 from public.raid_members m where m.raid_id = p.id));
  delete from public.raid_parties p where p.created_at < now() - interval '30 days';
  delete from public.raid_wins w where w.at < now() - interval '120 days';
end $$;

-- A raid as its members see it: {raid, state, boss, week, seed, opener, host, players, members:[{id, username, me,
-- said}] in joining order, outcome}. Only for a member.
create or replace function private.raid_view(raid uuid, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('raid', p.id, 'state', p.state, 'boss', p.boss, 'week', p.week, 'seed', p.seed,
    'opener', p.opener, 'host', p.opener = me, 'players', p.players, 'outcome', p.outcome,
    'age', floor(extract(epoch from now() - p.created_at)),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'username', coalesce(pr.username::text, ''),
                                                              'me', m.user_id = me, 'said', m.said) order by m.joined_at, m.user_id)
                         from public.raid_members m left join public.profiles pr on pr.id = m.user_id
                         where m.raid_id = p.id), '[]'::jsonb))
  from public.raid_parties p
  where p.id = raid and exists (select 1 from public.raid_members m where m.raid_id = p.id and m.user_id = me);
$$;


-- ======================================================================= 3. what the app calls
-- Open a raid on a boss (this week's in the app). Leaves any gathering I was in. Returns the raid (raid_view).
create or replace function public.raid_open(boss text, week integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_id uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if boss is null or boss not in ('forgetting', 'marid', 'ifrit', 'silat', 'nasnas') then raise exception 'raid_bad_boss'; end if;
  if week is null or abs(week - private.raid_week_now()) > 1 then raise exception 'raid_bad_week'; end if;
  perform private.raid_tidy(me);
  perform private.note_use(me, 'raid_open', 100);           -- (a guard against a runaway loop, not a real limit)
  delete from public.raid_members m using public.raid_parties p
  where m.raid_id = p.id and m.user_id = me and p.state = 'open';
  insert into public.raid_parties (opener, boss, week, seed)
  values (me, boss, week, floor(random() * 2147483646)::integer + 1) returning id into v_id;
  insert into public.raid_members (raid_id, user_id) values (v_id, me);
  return private.raid_view(v_id, me);
end $$;

-- Raids I may join now: [{raid, boss, opener, members:[usernames], age}], gathering, not full, newest first.
create or replace function public.raid_invites() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  perform private.raid_tidy(me);
  return (select coalesce(jsonb_agg(jsonb_build_object('raid', p.id, 'boss', p.boss, 'week', p.week,
            'opener', coalesce((select pr.username::text from public.profiles pr where pr.id = p.opener), ''),
            'members', (select coalesce(jsonb_agg(coalesce(pr.username::text, '') order by m.joined_at), '[]'::jsonb)
                        from public.raid_members m left join public.profiles pr on pr.id = m.user_id where m.raid_id = p.id),
            'age', floor(extract(epoch from now() - p.created_at))) order by p.created_at desc), '[]'::jsonb)
          from public.raid_parties p
          where p.state = 'open' and p.created_at > now() - interval '3 minutes'
            and not private.raid_member(p.id, me)
            and (select count(*) from public.raid_members m where m.raid_id = p.id) < 8
            and private.raid_may_join(p, me));
end $$;

-- Join a gathering raid. Leaves any other gathering I was in. Returns the raid (raid_view).
create or replace function public.raid_join(raid uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  p public.raid_parties;
begin
  if me is null then raise exception 'Not signed in'; end if;
  perform private.raid_tidy(me);
  select * into p from public.raid_parties x where x.id = raid for update;
  if not found or p.state <> 'open' or p.created_at < now() - interval '3 minutes' then raise exception 'raid_gone'; end if;
  if private.raid_member(p.id, me) then return private.raid_view(p.id, me); end if;
  if not private.raid_may_join(p, me) then raise exception 'raid_not_allowed'; end if;
  if (select count(*) from public.raid_members m where m.raid_id = p.id) >= 8 then raise exception 'raid_full'; end if;
  perform private.note_use(me, 'raid_join', 300);
  delete from public.raid_members m using public.raid_parties o
  where m.raid_id = o.id and m.user_id = me and o.state = 'open';
  insert into public.raid_members (raid_id, user_id) values (p.id, me);
  -- (8 in: it starts by itself)
  if (select count(*) from public.raid_members m where m.raid_id = p.id) >= 8 then
    update public.raid_parties x set state = 'started', started_at = now(), players = 8 where x.id = p.id and x.state = 'open';
  end if;
  return private.raid_view(p.id, me);
end $$;

-- Still here (every few seconds while gathering and during the battle). Returns the raid (raid_view), or
-- {state: 'gone'} when I'm no longer in it.
create or replace function public.raid_poll(raid uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  update public.raid_members m set seen_at = now() where m.raid_id = raid and m.user_id = me;
  perform private.raid_tidy(me);
  if not private.raid_member(raid, me) then return jsonb_build_object('state', 'gone'); end if;
  return private.raid_view(raid, me);
end $$;

-- The opener starts the battle (2 or more in). Returns the raid (raid_view).
create or replace function public.raid_start(raid uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n integer;
begin
  if me is null then raise exception 'Not signed in'; end if;
  perform private.raid_tidy(me);
  select count(*) into n from public.raid_members m where m.raid_id = raid;
  if n < 2 then raise exception 'raid_too_few'; end if;
  update public.raid_parties x set state = 'started', started_at = now(), players = least(n, 8)
  where x.id = raid and x.opener = me and x.state = 'open';
  if not found then
    if not exists (select 1 from public.raid_parties x where x.id = raid and x.opener = me) then raise exception 'raid_not_opener'; end if;
  end if;
  return private.raid_view(raid, me);
end $$;

-- Leave. While gathering I simply go (the opener leaving closes it for everyone). After the start it is a 'quit'.
create or replace function public.raid_leave(raid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  p public.raid_parties;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select * into p from public.raid_parties x where x.id = raid;
  if not found or not private.raid_member(raid, me) then return; end if;
  if p.state = 'open' then
    if p.opener = me then
      update public.raid_parties x set state = 'closed' where x.id = raid and x.state = 'open';
    else
      delete from public.raid_members m where m.raid_id = raid and m.user_id = me;
    end if;
  elsif p.state = 'started' then
    update public.raid_members m set said = 'quit', said_at = now() where m.raid_id = raid and m.user_id = me and m.said is null;
    perform private.raid_settle(raid);
  end if;
end $$;

-- How the battle ended for me: 'won', 'lost', 'quit' or 'broken'. My first report stands. Returns the raid
-- (raid_view) with its outcome once everyone has reported.
create or replace function public.raid_report(raid uuid, said text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  if said is null or said not in ('won', 'lost', 'quit', 'broken') then raise exception 'raid_bad'; end if;
  if not private.raid_member(raid, me) then raise exception 'raid_no_raid'; end if;
  update public.raid_members m set said = raid_report.said, said_at = now()
  where m.raid_id = raid and m.user_id = me and m.said is null
    and exists (select 1 from public.raid_parties x where x.id = raid and x.state = 'started');
  perform private.raid_settle(raid);
  return private.raid_view(raid, me);
end $$;

-- This week's raid on Home: {mine: true|false (I beat it), boss, beaten: [usernames of friends and guild-mates who
-- beat it this week], open: number of raids my friends and guild-mates are gathering now}.
create or replace function public.raid_week(week integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  if week is null or abs(week - private.raid_week_now()) > 1 then raise exception 'raid_bad_week'; end if;
  return jsonb_build_object(
    'mine', exists (select 1 from public.raid_wins w where w.user_id = me and w.week = raid_week.week),
    'beaten', (select coalesce(jsonb_agg(x.username order by x.at), '[]'::jsonb)
               from (select pr.username::text as username, w.at from public.raid_wins w join public.profiles pr on pr.id = w.user_id
                     where w.week = raid_week.week and w.user_id <> me and pr.username is not null
                       and private.are_connected(me, w.user_id)
                     order by w.at limit 50) x),
    'open', (select count(*) from public.raid_parties p
             where p.state = 'open' and p.created_at > now() - interval '3 minutes' and private.raid_may_join(p, me)));
end $$;


-- ======================================================================= 4. who may run what
revoke all on function private.raid_week_now(), private.raid_member(uuid, uuid), private.raid_may_join(public.raid_parties, uuid),
  private.raid_settle(uuid), private.raid_tidy(uuid), private.raid_view(uuid, uuid) from public, anon, authenticated;
revoke all on function public.raid_open(text, integer), public.raid_invites(), public.raid_join(uuid), public.raid_poll(uuid),
  public.raid_start(uuid), public.raid_leave(uuid), public.raid_report(uuid, text), public.raid_week(integer) from public, anon;
grant execute on function public.raid_open(text, integer), public.raid_invites(), public.raid_join(uuid), public.raid_poll(uuid),
  public.raid_start(uuid), public.raid_leave(uuid), public.raid_report(uuid, text), public.raid_week(integer) to authenticated;

notify pgrst, 'reload schema';

select 'v23 live raid bosses: in place' as result,
       (select count(*) from public.raid_parties) as raids,
       (select count(*) from public.raid_wins) as wins;
