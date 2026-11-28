-- Self-test of the trophy fish (schema v21, supabase/v21-trophy-fish.sql). Run in the Supabase SQL editor after v21.
-- It plays made-up people, checks what each may and may not see, then ends with an error on purpose: that rolls
-- everything back, so no test data is left behind. The error message is the report:
--   RESULTS ok=N bad=[...]      (" none" means every rule held)
-- (The made-up catches are kept for weeks 999990 and 999991, far in the future, so no real player's catch is in them.)

do $$
declare
  ua uuid := gen_random_uuid();  -- the biggest real catch
  ub uuid := gen_random_uuid();  -- the second biggest
  uc uuid := gen_random_uuid();  -- someone looking (no catch)
  ud uuid := gen_random_uuid();  -- a koi far longer than any koi grows (a cheat)
  ue uuid := gen_random_uuid();  -- a kind the game doesn't have
  uf uuid := gen_random_uuid();  -- a rarity between steps
  ug uuid := gen_random_uuid();  -- a bigger catch, but from another week
  uh uuid := gen_random_uuid();  -- an Eternal Geode whale, 1232 cm (the longest any fish grows)
  wk int := 999990;
  na text; nb text; nh text;
  got jsonb; t text; n int;
  ok int := 0;
  bad text := '';
begin
  -- ---------------------------------------------------------------- setup (as the admin)
  perform set_config('request.jwt.claims', '', true);
  insert into auth.users (id, aud, role, email)
  select u, 'authenticated', 'authenticated', u::text || '@test.invalid' from unnest(array[ua, ub, uc, ud, ue, uf, ug, uh]) u;
  insert into public.profiles (id) select u from unnest(array[ua, ub, uc, ud, ue, uf, ug, uh]) u on conflict do nothing;
  update public.profiles set username = 't' || left(replace(id::text, '-', ''), 12) where id = any (array[ua, ub, uc, ud, ue, uf, ug, uh]);
  select username::text into na from public.profiles where id = ua;
  select username::text into nb from public.profiles where id = ub;
  select username::text into nh from public.profiles where id = uh;
  insert into public.game_profiles (user_id, aquarium) values
    (ua, jsonb_build_object('week', wk, 'best', '{"sp": "sturgeon", "t": 6, "cm": 290}'::jsonb)),     -- (a sturgeon at 6 grows to 299.2)
    (ub, jsonb_build_object('week', wk, 'best', '{"sp": "pike", "t": 3, "cm": 120}'::jsonb)),
    (ud, jsonb_build_object('week', wk, 'best', '{"sp": "koi", "t": 0, "cm": 500}'::jsonb)),          -- (a Common koi: 60 at most)
    (ue, jsonb_build_object('week', wk, 'best', '{"sp": "made_up_fish", "t": 2, "cm": 400}'::jsonb)),
    (uf, jsonb_build_object('week', wk, 'best', '{"sp": "marlin", "t": 2.5, "cm": 340}'::jsonb)),
    (ug, jsonb_build_object('week', wk - 1, 'best', '{"sp": "leviathan", "t": 4, "cm": 700}'::jsonb))
  on conflict (user_id) do update set aquarium = excluded.aquarium where public.game_profiles.user_id = excluded.user_id;

  -- ---------------------------------------------------------------- 1. nothing runs signed out; the kinds table is closed
  select string_agg(p.proname, ',') into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname = 'trophy_fish' and has_function_privilege('anon', p.oid, 'execute');
  if t is null then ok := ok + 1; else bad := bad || ' signed-out-can-run:' || t; end if;
  if not has_table_privilege('authenticated', 'private.fish_kinds', 'select') and not has_table_privilege('authenticated', 'private.fish_kinds', 'update')
  then ok := ok + 1; else bad := bad || ' kinds-table-reachable'; end if;
  select count(*) into n from private.fish_kinds;
  if n = 54 then ok := ok + 1; else bad := bad || ' kinds=' || n; end if;

  -- ---------------------------------------------------------------- 2. everyone signed in sees the biggest real catch
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.trophy_fish(wk);
  if got->>'username' = na and got->>'sp' = 'sturgeon' and (got->>'t')::int = 6 and (got->>'cm')::numeric = 290 and not (got->>'me')::boolean
  then ok := ok + 1; else bad := bad || ' looker-sees-wrong:' || coalesce(got::text, 'null'); end if;
  if not (got ? 'id' or got ? 'user_id' or got ? 'email' or got ? 'tank') then ok := ok + 1; else bad := bad || ' shows-more-than-the-catch'; end if;
  -- (the cheat, the unknown kind, the rarity between steps and last week's catch were all longer: none of them won)
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  got := public.trophy_fish(wk);
  if got->>'username' = na and (got->>'me')::boolean then ok := ok + 1; else bad := bad || ' catcher-does-not-see-self:' || coalesce(got::text, 'null'); end if;
  begin
    perform 1 from private.fish_kinds limit 1;
    bad := bad || ' read-the-kinds';
  exception when others then ok := ok + 1;
  end;
  begin
    perform 1 from public.game_profiles where user_id = ub and aquarium is not null;
    if found then bad := bad || ' read-a-strangers-profile'; else ok := ok + 1; end if;
  exception when others then ok := ok + 1;
  end;

  -- ---------------------------------------------------------------- 3. blocked either way: the next biggest instead
  execute 'reset role';
  insert into public.blocks (blocker, blocked) values (ua, uc);
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  got := public.trophy_fish(wk);
  if got->>'username' = nb and got->>'sp' = 'pike' then ok := ok + 1; else bad := bad || ' blocked-catcher-shown:' || coalesce(got::text, 'null'); end if;
  execute 'reset role';
  delete from public.blocks where blocker = ua and blocked = uc;
  insert into public.blocks (blocker, blocked) values (uc, ua);
  execute 'set local role authenticated';
  got := public.trophy_fish(wk);
  if got->>'username' = nb then ok := ok + 1; else bad := bad || ' catcher-i-blocked-shown:' || coalesce(got::text, 'null'); end if;
  execute 'reset role';
  delete from public.blocks where blocker = uc and blocked = ua;

  -- ---------------------------------------------------------------- 4. the longest fish there is now saves, and wins its week
  begin
    insert into public.game_profiles (user_id, aquarium)
    values (uh, jsonb_build_object('week', wk + 1, 'best', '{"sp": "geode_whale", "t": 9, "cm": 1232}'::jsonb))
    on conflict (user_id) do update set aquarium = excluded.aquarium where public.game_profiles.user_id = excluded.user_id;
    ok := ok + 1;
  exception when others then bad := bad || ' could-not-save-the-longest-fish';
  end;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  got := public.trophy_fish(wk + 1);
  if got->>'username' = nh and (got->>'cm')::numeric = 1232 then ok := ok + 1; else bad := bad || ' longest-fish-skipped:' || coalesce(got::text, 'null'); end if;
  -- (a week nobody fished: nothing)
  got := public.trophy_fish(wk + 2);
  if got is null then ok := ok + 1; else bad := bad || ' empty-week-has-a-catch:' || got::text; end if;
  begin
    got := public.trophy_fish(-1);
    bad := bad || ' took-a-bad-week';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';

  -- ---------------------------------------------------------------- 5. signed out: nothing
  perform set_config('request.jwt.claims', '', true);
  begin
    got := public.trophy_fish(wk);
    bad := bad || ' answered-signed-out';
  exception when others then ok := ok + 1;
  end;

  raise exception 'RESULTS ok=% bad=[%]', ok, case when bad = '' then ' none' else bad end;
end $$;
