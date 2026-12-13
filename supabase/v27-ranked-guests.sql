-- Schema v27: ranked battles for guests (prototype "ranked_guests"). Players who are not signed in can play ranked
-- too, against anyone searching. Run once in the Supabase SQL editor (safe to re-run), AFTER v18-ranked.sql and
-- v19-ranked-no-pair-limit.sql. Self-test afterwards: supabase/test_rls_ranked_guests.sql (ends with RESULTS ok=… bad=[ none]).
--
-- THE OWNER'S PICKS (2026-12-12)
--   R1 A  A guest is a secret pass kept on their device (as class guests in v24): the server keeps only its sha256.
--         A guest is never a Supabase user, so Friends, chat, guilds and classes are untouched.
--   R2 A  A guest has a private, provisional rating on their pass. It is never on the leaderboard and can't make
--         them the champion. Signing in carries it into the account once (only while the account has no ranked
--         battles yet, and at most CARRY_MAX points). A signed-in player's rating moves only in battles against
--         signed-in players: a battle against a guest is unrated for them.
--   R3 A  When nobody is found, the app offers a practice rival on the device itself: nothing here.
--   R4 A  No age question for guests (the owner's exception, as class guests); ranked has no chat or messages.
--   R5 A  Random guest names only ("Guest Falcon 12"); nothing typed, nothing to moderate.
--   The same two players may still battle as often as they like (v19; the owner: "make it infinite").
--
-- LIMITS ON GUESTS
--   5 new guest passes a day from one address (the address is kept only as its sha256)
--   60 searches a day on one pass
--   25 battles with a guest in them a day, everyone together (the free plan's live messages: about 800 battles a
--      month in all)
--   a pass not used for 30 days is deleted, with its rating
-- Signed-in players can block a guest (ranked_block_guest): the two are never paired again.
--
-- WHAT IT ADDS
--   private.ranked_guests        a guest: name, pass hash, provisional rating, searches today
--   private.ranked_guest_queue   guests looking for a match now
--   private.ranked_guest_tries   new passes, by hashed address (for the limit)
--   private.ranked_guest_blocks  a signed-in player's blocks on guests
--   ranked_matches               + a_guest, b_guest, a_is_guest, b_is_guest (which side is a guest)
--   ranked_guest_new()  ranked_guest_me(pass)  ranked_guest_join(pass)  ranked_guest_poll(pass)  ranked_guest_leave(pass)
--   ranked_guest_report(pass, match, said)  ranked_guest_result(pass, match)        (anyone, with a pass)
--   ranked_guest_claim(pass)  ranked_block_guest(guest)                              (signed in)
-- WHAT IT REPLACES (same names, inputs and rights; signed-in play works as before)
--   private.ranked_settle(uuid)   a guest's side moves the guest's rating; a signed-in side moves only against a signed-in one
--   public.ranked_poll()          also pairs with guests (through private.ranked_poll_for)
--   public.ranked_result(uuid)    also says whether the battle was rated for me

create schema if not exists private;

do $$
begin
  if to_regprocedure('private.ranked_settle(uuid)') is null or to_regprocedure('public.ranked_poll()') is null then
    raise exception 'Run supabase/v18-ranked.sql (and v19) first: this builds on its tables and functions.';
  end if;
end $$;


-- ======================================================================= 1. the tables
create table if not exists private.ranked_guests (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 40),
  pass_hash  text not null unique,
  rating     integer not null default 0 check (rating >= 0 and rating <= 100000),
  games      integer not null default 0 check (games >= 0),
  wins       integer not null default 0 check (wins >= 0),
  search_day date not null default (now() at time zone 'utc')::date,
  searches   integer not null default 0,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists ranked_guests_seen on private.ranked_guests (seen_at);

create table if not exists private.ranked_guest_queue (
  guest_id  uuid primary key references private.ranked_guests(id) on delete cascade,
  rating    integer not null default 0,
  joined_at timestamptz not null default now(),
  seen_at   timestamptz not null default now(),
  match_id  uuid
);

create table if not exists private.ranked_guest_tries (
  who text not null,                          -- the sha256 of the address a new pass came from, never the address
  at  timestamptz not null default now()
);
create index if not exists ranked_guest_tries_who on private.ranked_guest_tries (who, at);

create table if not exists private.ranked_guest_blocks (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  guest_id   uuid not null references private.ranked_guests(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, guest_id)
);

alter table public.ranked_matches add column if not exists a_guest uuid references private.ranked_guests(id) on delete set null;
alter table public.ranked_matches add column if not exists b_guest uuid references private.ranked_guests(id) on delete set null;
alter table public.ranked_matches add column if not exists a_is_guest boolean not null default false;
alter table public.ranked_matches add column if not exists b_is_guest boolean not null default false;
create index if not exists ranked_matches_a_guest on public.ranked_matches (a_guest, created_at desc) where a_guest is not null;
create index if not exists ranked_matches_b_guest on public.ranked_matches (b_guest, created_at desc) where b_guest is not null;
create index if not exists ranked_matches_guests_day on public.ranked_matches (created_at) where a_is_guest or b_is_guest;

alter table private.ranked_guests enable row level security;
alter table private.ranked_guest_queue enable row level security;
alter table private.ranked_guest_tries enable row level security;
alter table private.ranked_guest_blocks enable row level security;
revoke all on private.ranked_guests, private.ranked_guest_queue, private.ranked_guest_tries, private.ranked_guest_blocks
  from public, anon, authenticated;


-- ======================================================================= 2. guests
-- The guest a pass belongs to (null: none, or deleted). Notes that they were here.
create or replace function private.ranked_guest_of(pass text) returns private.ranked_guests
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype;
begin
  if pass is null or length(pass) <> 64 then return null; end if;
  update private.ranked_guests x set seen_at = now()
  where x.pass_hash = encode(sha256(convert_to(pass, 'UTF8')), 'hex')
  returning * into g;
  return g;
end $$;

-- A random guest name no guest has now: "Guest " + an animal + a number from 1 to 99.
create or replace function private.ranked_guest_name() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  animals constant text[] := array['Falcon', 'Otter', 'Fox', 'Heron', 'Lynx', 'Panda', 'Robin', 'Badger', 'Gecko',
    'Owl', 'Hare', 'Koala', 'Puffin', 'Bison', 'Crane', 'Dolphin', 'Ferret', 'Ibis', 'Jaguar', 'Lemur', 'Marten',
    'Newt', 'Ocelot', 'Quokka', 'Raven', 'Seal', 'Tapir', 'Wren', 'Yak', 'Zebra'];
  v text;
begin
  for i in 1 .. 50 loop
    v := 'Guest ' || animals[1 + floor(random() * array_length(animals, 1))::int] || ' ' || (1 + floor(random() * 99))::int;
    exit when not exists (select 1 from private.ranked_guests g where g.name = v);
  end loop;
  return v;
end $$;

-- Where a request came from, hashed (the API passes the address on in x-forwarded-for; as v24's dli_asker).
create or replace function private.ranked_asker() returns text
language sql stable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(nullif(btrim(split_part(
    coalesce(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ''), ',', 1)), ''), 'unknown'),
    'UTF8')), 'hex');
$$;

-- What a guest's device shows: {name, rating, games, wins} (and the pass, once, when it is new).
create or replace function private.ranked_guest_card(g private.ranked_guests, pass text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('status', 'ok', 'pass', pass, 'name', g.name, 'rating', g.rating,
    'games', g.games, 'wins', g.wins));
$$;

-- Settle a guest's matches whose time is up; tidy the guest queue; forget passes not used for 30 days.
create or replace function private.ranked_guest_tidy(me uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  x uuid;
begin
  for x in select m.id from public.ranked_matches m
           where m.settled_at is null and (m.a_guest = me or m.b_guest = me) and m.created_at < now() - interval '10 minutes'
  loop
    perform private.ranked_settle(x);
  end loop;
  delete from private.ranked_guest_queue q where q.seen_at < now() - interval '2 minutes';
  delete from private.ranked_guests g where g.seen_at < now() - interval '30 days';
  delete from private.ranked_guest_tries t where t.at < now() - interval '2 days';
end $$;


-- ======================================================================= 3. settling a match (replaces v19's)
-- Works out a match's outcome once both have reported (or 10 minutes have passed) and moves the points. Safe to
-- call again: a settled match is left alone. A guest's side moves the guest's own rating (against whoever they met);
-- a signed-in side moves only when the other side is signed in too (a battle against a guest is unrated for them).
create or replace function private.ranked_settle(match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  m public.ranked_matches;
  v_outcome text;
  v_silent uuid;
  v_ca integer := 0;
  v_cb integer := 0;
  v_claim text;
begin
  select * into m from public.ranked_matches x where x.id = match for update;
  if not found or m.settled_at is not null then return; end if;

  if m.a_said is not null and m.b_said is not null then
    v_outcome := case
      when m.a_said = 'quit' and m.b_said = 'quit' then 'void'
      when m.a_said = 'quit' then 'b'
      when m.b_said = 'quit' then 'a'
      when m.a_said = 'won' and m.b_said = 'lost' then 'a'
      when m.a_said = 'lost' and m.b_said = 'won' then 'b'
      else 'void' end;
  elsif m.a_said = 'quit' then v_outcome := 'b';          -- a quit: that stands without waiting for b
  elsif m.b_said = 'quit' then v_outcome := 'a';
  elsif m.created_at < now() - interval '10 minutes' then
    -- Only one of them reported (or neither). Nothing changes, except for someone who keeps vanishing while the
    -- other says they won: from the third time in a day it counts as their loss.
    v_outcome := 'void';
    if m.a_said is null and m.b_said is not null then v_silent := coalesce(m.a, m.a_guest); v_claim := m.b_said;
    elsif m.b_said is null and m.a_said is not null then v_silent := coalesce(m.b, m.b_guest); v_claim := m.a_said; end if;
    if v_silent is not null and v_claim = 'won' and (
      select count(*) from public.ranked_matches x
      where x.silent = v_silent and x.id <> m.id and x.settled_at > now() - interval '24 hours') >= 2 then
      v_outcome := case when v_silent = coalesce(m.a, m.a_guest) then 'b' else 'a' end;
    end if;
  else
    return;                                                 -- still waiting for the other report
  end if;

  if v_outcome in ('a', 'b') then
    v_ca := private.ranked_change(m.a_rating, m.b_rating, v_outcome = 'a', m.a_games);
    v_cb := private.ranked_change(m.b_rating, m.a_rating, v_outcome = 'b', m.b_games);
    if not m.a_is_guest and m.b_is_guest then v_ca := 0; end if;   -- (signed in against a guest: unrated for them)
    if not m.b_is_guest and m.a_is_guest then v_cb := 0; end if;
  end if;

  update public.ranked_matches x set outcome = v_outcome, silent = v_silent, a_change = v_ca, b_change = v_cb,
    settled_at = now() where x.id = m.id;
  if v_outcome not in ('a', 'b') then return; end if;

  -- Move the ratings from where they are now (another match may have settled in between), never below 0.
  if m.a_is_guest then
    update private.ranked_guests g set rating = greatest(g.rating + v_ca, 0), games = g.games + 1,
      wins = g.wins + (v_outcome = 'a')::integer where g.id = m.a_guest;
  elsif m.a is not null and not m.b_is_guest then
    insert into public.ranked_ratings as r (user_id, rating, games, wins) values (m.a, greatest(v_ca, 0), 1, (v_outcome = 'a')::integer)
    on conflict (user_id) do update set rating = greatest(r.rating + v_ca, 0), games = r.games + 1,
      wins = r.wins + (v_outcome = 'a')::integer, updated_at = now() where r.user_id = m.a;
  end if;
  if m.b_is_guest then
    update private.ranked_guests g set rating = greatest(g.rating + v_cb, 0), games = g.games + 1,
      wins = g.wins + (v_outcome = 'b')::integer where g.id = m.b_guest;
  elsif m.b is not null and not m.a_is_guest then
    insert into public.ranked_ratings as r (user_id, rating, games, wins) values (m.b, greatest(v_cb, 0), 1, (v_outcome = 'b')::integer)
    on conflict (user_id) do update set rating = greatest(r.rating + v_cb, 0), games = r.games + 1,
      wins = r.wins + (v_outcome = 'b')::integer, updated_at = now() where r.user_id = m.b;
  end if;
end $$;


-- ======================================================================= 4. the queue, for both (replaces v19's poll)
-- One step of looking for a match, for a signed-in player (p_user) or a guest (p_guest): keeps my place, pairs me
-- with the nearest rating among signed-in players and guests online now (by the same widening window as before),
-- never with someone either of us has blocked. Answers as ranked_poll always has, plus `rated` (does this battle
-- move my rating?) and the rival's `guest` (true for a guest, whose name is a random one).
create or replace function private.ranked_poll_for(p_user uuid, p_guest uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  is_guest boolean := p_guest is not null;
  v_rating integer;
  v_joined timestamptz;
  v_match uuid;
  v_games integer;
  v_waited double precision;
  v_window integer;
  o_user public.ranked_queue;
  o_guest private.ranked_guest_queue;
  v_seed integer;
  m public.ranked_matches;
  mine_a boolean;
  v_rival_guest boolean;
  v_rival_user uuid;
  v_rival_gid uuid;
begin
  if is_guest then
    select q.rating, q.joined_at, q.match_id into v_rating, v_joined, v_match
    from private.ranked_guest_queue q where q.guest_id = p_guest for update;
    if not found then return jsonb_build_object('status', 'out'); end if;
    update private.ranked_guest_queue q set seen_at = now() where q.guest_id = p_guest;
  else
    select q.rating, q.joined_at, q.match_id into v_rating, v_joined, v_match
    from public.ranked_queue q where q.user_id = p_user for update;
    if not found then return jsonb_build_object('status', 'out'); end if;
    update public.ranked_queue q set seen_at = now() where q.user_id = p_user;
  end if;

  if v_match is null then
    v_waited := extract(epoch from now() - v_joined);
    v_window := private.ranked_window(v_waited);
    -- the nearest signed-in player online now, unpaired, near enough (by the wider of our two windows), not blocked
    select * into o_user from public.ranked_queue x
    where (is_guest or x.user_id <> p_user) and x.match_id is null and x.seen_at > now() - interval '12 seconds'
      and (v_window is null or private.ranked_window(extract(epoch from now() - x.joined_at)) is null
           or abs(x.rating - v_rating) <= greatest(v_window, private.ranked_window(extract(epoch from now() - x.joined_at))))
      and (case when is_guest
                then not exists (select 1 from private.ranked_guest_blocks k where k.user_id = x.user_id and k.guest_id = p_guest)
                else not private.blocked_between(p_user, x.user_id) end)
    order by abs(x.rating - v_rating), x.joined_at
    limit 1
    for update skip locked;
    -- and the nearest guest
    select * into o_guest from private.ranked_guest_queue x
    where (not is_guest or x.guest_id <> p_guest) and x.match_id is null and x.seen_at > now() - interval '12 seconds'
      and (v_window is null or private.ranked_window(extract(epoch from now() - x.joined_at)) is null
           or abs(x.rating - v_rating) <= greatest(v_window, private.ranked_window(extract(epoch from now() - x.joined_at))))
      and (is_guest or not exists (select 1 from private.ranked_guest_blocks k where k.user_id = p_user and k.guest_id = x.guest_id))
    order by abs(x.rating - v_rating), x.joined_at
    limit 1
    for update skip locked;

    v_games := case when is_guest then coalesce((select g.games from private.ranked_guests g where g.id = p_guest), 0)
                    else (private.ranked_rating(p_user)).games end;
    v_seed := floor(random() * 2147483646)::integer + 1;
    -- (the one already waiting runs the battle: "a", the host)
    if o_user.user_id is not null and (o_guest.guest_id is null or abs(o_user.rating - v_rating) <= abs(o_guest.rating - v_rating)) then
      insert into public.ranked_matches (a, b, b_guest, b_is_guest, a_rating, b_rating, a_games, b_games, seed)
      values (o_user.user_id, case when is_guest then null else p_user end, p_guest, is_guest,
              o_user.rating, v_rating, (private.ranked_rating(o_user.user_id)).games, v_games, v_seed)
      returning id into v_match;
      update public.ranked_queue x set match_id = v_match where x.user_id = o_user.user_id;
    elsif o_guest.guest_id is not null then
      insert into public.ranked_matches (a, a_guest, a_is_guest, b, b_guest, b_is_guest, a_rating, b_rating, a_games, b_games, seed)
      values (null, o_guest.guest_id, true, case when is_guest then null else p_user end, p_guest, is_guest,
              o_guest.rating, v_rating, coalesce((select g.games from private.ranked_guests g where g.id = o_guest.guest_id), 0), v_games, v_seed)
      returning id into v_match;
      update private.ranked_guest_queue x set match_id = v_match where x.guest_id = o_guest.guest_id;
    elsif v_waited >= 60 then                                -- GIVE_UP_S 60
      if is_guest then delete from private.ranked_guest_queue x where x.guest_id = p_guest;
      else delete from public.ranked_queue x where x.user_id = p_user; end if;
      return jsonb_build_object('status', 'none');
    else
      return jsonb_build_object('status', 'waiting', 'waited', floor(v_waited), 'window', v_window);
    end if;
    if is_guest then update private.ranked_guest_queue x set match_id = v_match where x.guest_id = p_guest;
    else update public.ranked_queue x set match_id = v_match where x.user_id = p_user; end if;
  end if;

  select * into m from public.ranked_matches x where x.id = v_match;
  if not found or m.settled_at is not null then
    if is_guest then delete from private.ranked_guest_queue x where x.guest_id = p_guest;
    else delete from public.ranked_queue x where x.user_id = p_user; end if;
    return jsonb_build_object('status', 'out');
  end if;
  mine_a := case when is_guest then m.a_is_guest and m.a_guest = p_guest else not m.a_is_guest and m.a = p_user end;
  v_rival_guest := case when mine_a then m.b_is_guest else m.a_is_guest end;
  v_rival_user := case when mine_a then m.b else m.a end;
  v_rival_gid := case when mine_a then m.b_guest else m.a_guest end;
  return jsonb_build_object('status', 'matched', 'match', m.id, 'seed', m.seed, 'host', mine_a,
    'rated', is_guest or not v_rival_guest,
    'me', jsonb_build_object('rating', case when mine_a then m.a_rating else m.b_rating end,
                             'games', case when mine_a then m.a_games else m.b_games end),
    'rival', jsonb_build_object(
      'id', case when v_rival_guest then null else v_rival_user end,
      'guest', v_rival_guest,
      'guest_id', case when v_rival_guest then v_rival_gid end,
      'username', case when v_rival_guest
                       then coalesce((select g.name from private.ranked_guests g where g.id = v_rival_gid), 'Guest')
                       else coalesce((select p.username::text from public.profiles p where p.id = v_rival_user), '') end,
      'rating', case when mine_a then m.b_rating else m.a_rating end,
      'games', case when mine_a then m.b_games else m.a_games end));
end $$;

-- Still looking (signed in): as before, now also pairing with guests.
create or replace function public.ranked_poll() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  return private.ranked_poll_for(me, null);
end $$;

-- A match of mine, as it stands (signed in), now with `rated`: false when the rival was a guest.
create or replace function public.ranked_result(match uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  m public.ranked_matches;
begin
  if me is null then raise exception 'Not signed in'; end if;
  perform private.ranked_settle(match);
  select * into m from public.ranked_matches x
  where x.id = match and ((x.a = me and not x.a_is_guest) or (x.b = me and not x.b_is_guest));
  if not found then raise exception 'ranked_no_match'; end if;
  if m.settled_at is null then return jsonb_build_object('status', 'waiting'); end if;
  return jsonb_build_object('status', 'settled',
    'outcome', case when m.outcome = 'void' then 'void' when (m.outcome = 'a') = (m.a = me) then 'won' else 'lost' end,
    'change', case when m.a = me then m.a_change else m.b_change end,
    'rated', not m.a_is_guest and not m.b_is_guest,
    'rating', (private.ranked_rating(me)).rating);
end $$;


-- ======================================================================= 5. what a guest's device calls
-- A new guest (anyone, no sign-in): {status: 'ok', pass, name, rating: 0, games: 0, wins: 0}. The pass is shown
-- this once; the device keeps it. 5 new passes a day from one address, else 'ranked_guest_wait'.
create or replace function public.ranked_guest_new() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_who text := private.ranked_asker();
  v_pass text;
  g private.ranked_guests%rowtype;
begin
  if (select count(*) from private.ranked_guest_tries t where t.who = v_who and t.at > now() - interval '1 day') >= 5 then
    raise exception 'ranked_guest_wait';
  end if;
  insert into private.ranked_guest_tries (who) values (v_who);
  v_pass := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into private.ranked_guests (name, pass_hash)
  values (private.ranked_guest_name(), encode(sha256(convert_to(v_pass, 'UTF8')), 'hex'))
  returning * into g;
  return private.ranked_guest_card(g, v_pass);
end $$;

-- A guest coming back: their card (without the pass), or {status: 'gone'} (a pass deleted after 30 days unused, or
-- carried into an account).
create or replace function public.ranked_guest_me(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
begin
  if g.id is null then return jsonb_build_object('status', 'gone'); end if;
  perform private.ranked_guest_tidy(g.id);
  select * into g from private.ranked_guests x where x.id = g.id;
  return private.ranked_guest_card(g);
end $$;

-- Look for a match as a guest: as ranked_join. 60 searches a day on a pass ('daily_limit'); 25 battles with a guest
-- in them a day, everyone together ('ranked_guests_full').
create or replace function public.ranked_guest_join(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
  v_today date := (now() at time zone 'utc')::date;
begin
  if g.id is null then raise exception 'ranked_guest_gone'; end if;
  perform private.ranked_guest_tidy(g.id);
  if g.search_day = v_today and g.searches >= 60 then raise exception 'daily_limit'; end if;
  if (select count(*) from public.ranked_matches x
      where (x.a_is_guest or x.b_is_guest) and x.created_at >= v_today::timestamp at time zone 'utc') >= 25 then
    raise exception 'ranked_guests_full';
  end if;
  update private.ranked_guests x set search_day = v_today,
    searches = case when x.search_day = v_today then x.searches + 1 else 1 end where x.id = g.id;
  insert into private.ranked_guest_queue as q (guest_id, rating) values (g.id, g.rating)
  on conflict (guest_id) do update set rating = excluded.rating, joined_at = now(), seen_at = now(), match_id = null
  where q.guest_id = g.id;
  return private.ranked_poll_for(null, g.id);
end $$;

create or replace function public.ranked_guest_poll(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
begin
  if g.id is null then raise exception 'ranked_guest_gone'; end if;
  return private.ranked_poll_for(null, g.id);
end $$;

-- Stop looking (a guest). A match found but not yet started is called off (nothing changes for either).
create or replace function public.ranked_guest_leave(pass text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
  v_match uuid;
begin
  if g.id is null then return; end if;
  delete from private.ranked_guest_queue x where x.guest_id = g.id returning x.match_id into v_match;
  if v_match is not null then
    update public.ranked_matches x set
      a_said = coalesce(x.a_said, case when x.a_is_guest and x.a_guest = g.id then 'broken' end),
      b_said = coalesce(x.b_said, case when x.b_is_guest and x.b_guest = g.id then 'broken' end),
      a_said_at = coalesce(x.a_said_at, case when x.a_is_guest and x.a_guest = g.id then now() end),
      b_said_at = coalesce(x.b_said_at, case when x.b_is_guest and x.b_guest = g.id then now() end)
    where x.id = v_match and x.settled_at is null and ((x.a_is_guest and x.a_guest = g.id) or (x.b_is_guest and x.b_guest = g.id));
    perform private.ranked_settle(v_match);
  end if;
end $$;

-- A guest's match, as it stands: {status: 'waiting'} or {status: 'settled', outcome, change, rated: true, rating}.
create or replace function private.ranked_guest_answer(gid uuid, match uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  m public.ranked_matches;
  mine_a boolean;
begin
  perform private.ranked_settle(match);
  select * into m from public.ranked_matches x
  where x.id = match and ((x.a_is_guest and x.a_guest = gid) or (x.b_is_guest and x.b_guest = gid));
  if not found then raise exception 'ranked_no_match'; end if;
  if m.settled_at is null then return jsonb_build_object('status', 'waiting'); end if;
  mine_a := m.a_is_guest and m.a_guest = gid;
  return jsonb_build_object('status', 'settled',
    'outcome', case when m.outcome = 'void' then 'void' when (m.outcome = 'a') = mine_a then 'won' else 'lost' end,
    'change', case when mine_a then m.a_change else m.b_change end,
    'rated', true,
    'rating', coalesce((select g.rating from private.ranked_guests g where g.id = gid), 0));
end $$;

-- How a guest's match ended, from their side: 'won', 'lost', 'quit' or 'broken' (the first report stands).
create or replace function public.ranked_guest_report(pass text, match uuid, said text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
begin
  if g.id is null then raise exception 'ranked_guest_gone'; end if;
  if said is null or said not in ('won', 'lost', 'quit', 'broken') then raise exception 'ranked_bad'; end if;
  update public.ranked_matches x set a_said = said, a_said_at = now()
  where x.id = match and x.a_is_guest and x.a_guest = g.id and x.a_said is null and x.settled_at is null;
  update public.ranked_matches x set b_said = said, b_said_at = now()
  where x.id = match and x.b_is_guest and x.b_guest = g.id and x.b_said is null and x.settled_at is null;
  delete from private.ranked_guest_queue x where x.guest_id = g.id;
  return private.ranked_guest_answer(g.id, match);
end $$;

create or replace function public.ranked_guest_result(pass text, match uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.ranked_guests%rowtype := private.ranked_guest_of(pass);
begin
  if g.id is null then raise exception 'ranked_guest_gone'; end if;
  return private.ranked_guest_answer(g.id, match);
end $$;


-- ======================================================================= 6. signed-in players and guests
-- Signing in with a guest pass on the device: the guest's rating carries into the account once, only while the
-- account has no ranked battles yet, and at most CARRY_MAX 600 points (Gold; a guest rating is easier to build).
-- The pass is used up either way. {status: 'carried', rating} | {status: 'kept', rating} | {status: 'gone'}.
create or replace function public.ranked_guest_claim(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g private.ranked_guests%rowtype;
  r public.ranked_ratings;
begin
  if me is null then raise exception 'Not signed in'; end if;
  g := private.ranked_guest_of(pass);
  if g.id is null then return jsonb_build_object('status', 'gone'); end if;
  r := private.ranked_rating(me);
  delete from private.ranked_guests x where x.id = g.id;
  if r.games > 0 or g.games = 0 then
    return jsonb_build_object('status', 'kept', 'rating', r.rating);
  end if;
  insert into public.ranked_ratings as x (user_id, rating, games, wins) values (me, least(g.rating, 600), g.games, g.wins)
  on conflict (user_id) do update set rating = least(g.rating, 600), games = g.games, wins = g.wins, updated_at = now()
  where x.user_id = me and x.games = 0;
  return jsonb_build_object('status', 'carried', 'rating', (private.ranked_rating(me)).rating);
end $$;

-- Block a guest I met (their id comes with the match): we are never paired again.
create or replace function public.ranked_block_guest(guest uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.ranked_matches x
                 where ((x.a = me and x.b_guest = guest) or (x.b = me and x.a_guest = guest))) then
    raise exception 'ranked_no_match';                     -- (only a guest I have met)
  end if;
  insert into private.ranked_guest_blocks (user_id, guest_id) values (me, guest) on conflict do nothing;
end $$;


-- ======================================================================= 7. who may run what
revoke all on function private.ranked_guest_of(text), private.ranked_guest_name(), private.ranked_asker(),
  private.ranked_guest_card(private.ranked_guests, text), private.ranked_guest_tidy(uuid), private.ranked_settle(uuid),
  private.ranked_poll_for(uuid, uuid), private.ranked_guest_answer(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ranked_poll(), public.ranked_result(uuid), public.ranked_guest_claim(text),
  public.ranked_block_guest(uuid) from public, anon;
grant execute on function public.ranked_poll(), public.ranked_result(uuid), public.ranked_guest_claim(text),
  public.ranked_block_guest(uuid) to authenticated;
-- The guest functions are the only ranked ones anyone may run without signing in: each needs a guest's pass
-- (ranked_guest_new makes one, with its limit), and opens that guest's own queue place, matches and rating only.
revoke all on function public.ranked_guest_new(), public.ranked_guest_me(text), public.ranked_guest_join(text),
  public.ranked_guest_poll(text), public.ranked_guest_leave(text), public.ranked_guest_report(text, uuid, text),
  public.ranked_guest_result(text, uuid) from public;
grant execute on function public.ranked_guest_new(), public.ranked_guest_me(text), public.ranked_guest_join(text),
  public.ranked_guest_poll(text), public.ranked_guest_leave(text), public.ranked_guest_report(text, uuid, text),
  public.ranked_guest_result(text, uuid) to anon, authenticated;

notify pgrst, 'reload schema';

select 'v27 ranked guests: in place' as result,
       (select count(*) from private.ranked_guests) as guests,
       (select count(*) from public.ranked_matches) as matches;
