-- Schema v21: the trophy fish at the pier (prototype "trophy_fish"; the owner, 2026-11-27: the biggest fish anyone
-- caught this week hangs at the dock, with who caught it; 2026-11-28: "Show to everyone signed in, no settings switch").
-- Run once in the Supabase SQL editor (safe to re-run), AFTER v9-fishing.sql (and so after v8-safety.sql).
-- Self-test: supabase/test_rls_trophy_fish.sql.
--
-- IN PLAIN WORDS
--   Every signed-in player sees this week's biggest catch at the village pier: the username of whoever caught it and
--   the fish itself (its kind, its rarity and its length, which is everything that changes how it looks). Until this
--   file is run the post shows the biggest catch among your friends and guild-mates (from v9, as the fishing board).
--   - It reads the "biggest catch this week" each player's app already keeps in their game profile (v9's aquarium
--     column, which friends could already see). Nothing new is stored, and no other part of anyone's game is shown.
--   - Everyone signed in, with no switch to hide (the owner's choice). People blocked either way are left out: the
--     catch I see is the biggest one from someone I haven't blocked and who hasn't blocked me.
--   - Under-16s: the app's age check (web/js/agegate.js) keeps them from signing in at all, so they never appear.
--   - Usernames only: no email, no id, no real name.
--   - A cheat guard: a catch longer than its kind could ever grow (its longest Common length, plus 6% for each rarity
--     step: fishing.js lengthOf) is skipped, as is a kind the game doesn't have or a rarity that isn't a whole step.
--     The kinds and their longest Common lengths are copied from web/js/game/fishdata.js (tests/js/trophyfish.test.mjs
--     fails if they drift apart); a new kind needs this file re-run.
--   - It also lifts v9's length check from 1000 to 1300 cm: an Eternal Geode whale can be 1232 cm long, and v9 refused
--     to save an aquarium holding one.
--
-- WHAT IT ADDS
--   private.fish_kinds        each kind's id and its longest Common length (a table only the functions read)
--   trophy_fish(p_week)       this week's biggest catch I may see: {username, me, sp, t, cm}, or null
-- Nothing is deleted or changed in the earlier tables.

do $$
begin
  if to_regprocedure('private.blocked_between(uuid, uuid)') is null then
    raise exception 'This database does not have v8 yet (private.blocked_between is missing): run supabase/v8-safety.sql, then supabase/v9-fishing.sql, then this file.';
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'game_profiles' and column_name = 'aquarium') then
    raise exception 'This database does not have v9 yet (game_profiles.aquarium is missing): run supabase/v9-fishing.sql, then this file.';
  end if;
end $$;


-- ======================================================================= 1. the fish kinds (from fishdata.js FISH)
create table if not exists private.fish_kinds (
  sp      text primary key check (sp ~ '^[a-z_]{1,24}$'),
  longest numeric not null check (longest > 0 and longest <= 1000)
);
revoke all on table private.fish_kinds from public, anon, authenticated;
insert into private.fish_kinds (sp, longest) values
  ('guppy', 6), ('clownfish', 14), ('ray', 90), ('seahorse', 9), ('goby', 6), ('tang', 28),
  ('lionfish', 38), ('marlin', 320), ('leviathan', 600), ('minnow', 8), ('koi', 60), ('pike', 110),
  ('betta', 7), ('tadpole', 5), ('perch', 35), ('catfish', 60), ('sturgeon', 220), ('bloom_dragon', 400),
  ('tetra', 5), ('puffer', 30), ('gar', 140), ('cinder_goby', 8), ('flame_betta', 7), ('snapper', 60),
  ('smoke_catfish', 55), ('arowana', 120), ('phoenix_fish', 240), ('danio', 6), ('angelfish', 20), ('eel', 200),
  ('static_shrimp', 5), ('killifish', 7), ('thunder_perch', 40), ('plasma_lionfish', 38), ('swordfish', 300), ('volt_kirin', 300),
  ('loach', 12), ('trout', 60), ('coelacanth', 200), ('quartz_crab', 8), ('opal_tetra', 5), ('slate_catfish', 55),
  ('cichlid', 25), ('iron_sturgeon', 240), ('geode_whale', 800), ('moonfish', 20), ('angler', 45), ('ghost_koi', 100),
  ('twilight_tetra', 5), ('wisp_jelly', 10), ('shadow_betta', 18), ('discus', 22), ('nebula_shark', 260), ('moon_seraph', 360)
on conflict (sp) do update set longest = excluded.longest where private.fish_kinds.sp = excluded.sp;


-- ======================================================================= 2. v9's length check, lifted to 1300 cm
create or replace function private.valid_fish(f jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if f is null or jsonb_typeof(f) <> 'object' then return false; end if;
  if jsonb_typeof(f->'sp') is distinct from 'string' or (f->>'sp') !~ '^[a-z_]{1,24}$' then return false; end if;
  if jsonb_typeof(f->'t') is distinct from 'number' or (f->>'t')::numeric < 0 or (f->>'t')::numeric > 9 then return false; end if;
  if jsonb_typeof(f->'cm') is distinct from 'number' or (f->>'cm')::numeric < 0 or (f->>'cm')::numeric > 1300 then return false; end if;
  return true;
end $$;


-- ======================================================================= 3. the trophy fish
-- `p_week`: this week's number as the app counts it (fishing.js weekNumber, the same for everyone, turning on Mondays).
-- Only catches kept for that week count; a catch from a week before (someone who hasn't fished since) never does.
create or replace function public.trophy_fish(p_week integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c record;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if p_week is null or p_week < 0 or p_week > 1000000 then raise exception 'trophy_bad_week'; end if;
  select g.user_id, p.username::text as username, g.aquarium->'best'->>'sp' as sp,
         (g.aquarium->'best'->>'t')::numeric as t, (g.aquarium->'best'->>'cm')::numeric as cm
    into c
    from public.game_profiles g
    join public.profiles p on p.id = g.user_id
    join private.fish_kinds k on k.sp = g.aquarium->'best'->>'sp'
   where p.username is not null
     and jsonb_typeof(g.aquarium->'week') = 'number' and (g.aquarium->>'week')::numeric = p_week
     and private.valid_fish(g.aquarium->'best')
     and (g.aquarium->'best'->>'t')::numeric = floor((g.aquarium->'best'->>'t')::numeric)       -- a whole rarity step
     and (g.aquarium->'best'->>'cm')::numeric > 0
     and (g.aquarium->'best'->>'cm')::numeric
         <= round(k.longest * (1 + 0.06 * (g.aquarium->'best'->>'t')::numeric), 1) + 0.05     -- no longer than it can grow
     and (g.user_id = me or not private.blocked_between(me, g.user_id))
   order by cm desc, t desc, p.username
   limit 1;
  if not found then return null; end if;
  return jsonb_build_object('username', c.username, 'me', c.user_id = me, 'sp', c.sp, 't', c.t::int, 'cm', c.cm);
end $$;


-- ======================================================================= 4. who may run what
revoke all on function public.trophy_fish(integer) from public, anon;
grant execute on function public.trophy_fish(integer) to authenticated;

notify pgrst, 'reload schema';

select 'v21 trophy fish: ready' as status, (select count(*) from private.fish_kinds) as fish_kinds;
