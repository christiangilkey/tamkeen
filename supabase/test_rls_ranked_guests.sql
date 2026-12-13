-- Self-test of ranked battles for guests (schema v27, supabase/v27-ranked-guests.sql). Run in the Supabase SQL editor
-- after v27. It plays made-up guests and signed-in people, checks what each may and may not do, then ends with an
-- error on purpose: that rolls everything back, so no test data is left behind. The error message is the report:
--   RESULTS ok=N bad=[...]      (" none" means every rule held)
-- (Everything here happens in one moment of the database's clock.)

do $$
declare
  ua uuid := gen_random_uuid();  -- signed in, meets a guest (unrated for them), then blocks that guest
  ub uuid := gen_random_uuid();  -- signed in, never played: takes a guest's rating on signing in
  uc uuid := gen_random_uuid();  -- signed in, has ranked battles: keeps their own rating
  ud uuid := gen_random_uuid();  -- signed in, takes a guest rated 900 (carried at most 600)
  p1 text; p2 text; p3 text; p4 text; p5 text; p6 text;
  g1 uuid; g3 uuid;
  got jsonb; m1 text; m2 text; n int; t text; ok_b boolean;
  ok int := 0;
  bad text := '';
begin
  -- ---------------------------------------------------------------- setup (as the admin)
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.headers', json_build_object('x-forwarded-for', '203.0.113.' || (1 + floor(random() * 250))::int)::text, true);
  insert into auth.users (id, aud, role, email)
  select u, 'authenticated', 'authenticated', u::text || '@test.invalid' from unnest(array[ua, ub, uc, ud]) u;
  insert into public.profiles (id) select u from unnest(array[ua, ub, uc, ud]) u on conflict do nothing;
  update public.profiles set username = 't' || left(replace(id::text, '-', ''), 12) where id = any (array[ua, ub, uc, ud]);
  insert into public.ranked_ratings (user_id, rating, games, wins) values (uc, 345, 7, 4)
  on conflict (user_id) do update set rating = 345, games = 7, wins = 4 where public.ranked_ratings.user_id = uc;
  delete from private.ranked_guest_queue;                 -- (a clean queue for the test: rolled back at the end)
  delete from public.ranked_queue;

  -- ---------------------------------------------------------------- 1. closed tables; only the guest calls run signed out
  select string_agg(p.proname, ',' order by p.proname) into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname like 'ranked\_%' and has_function_privilege('anon', p.oid, 'execute');
  if t = 'ranked_guest_join,ranked_guest_leave,ranked_guest_me,ranked_guest_new,ranked_guest_poll,ranked_guest_report,ranked_guest_result'
  then ok := ok + 1; else bad := bad || ' signed-out-runs:' || coalesce(t, '-'); end if;
  select bool_and(c.relrowsecurity) into ok_b from pg_class c join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'private' and c.relname in ('ranked_guests', 'ranked_guest_queue', 'ranked_guest_tries', 'ranked_guest_blocks');
  if ok_b then ok := ok + 1; else bad := bad || ' row-security-off'; end if;
  if not has_table_privilege('anon', 'private.ranked_guests', 'select') and not has_table_privilege('authenticated', 'private.ranked_guests', 'select')
     and not has_table_privilege('anon', 'private.ranked_guest_queue', 'insert')
     and not has_function_privilege('anon', 'private.ranked_poll_for(uuid, uuid)', 'execute')
     and not has_function_privilege('authenticated', 'private.ranked_settle(uuid)', 'execute')
  then ok := ok + 1; else bad := bad || ' private-reachable'; end if;
  if not has_function_privilege('anon', 'public.ranked_guest_claim(text)', 'execute')
     and not has_function_privilege('anon', 'public.ranked_block_guest(uuid)', 'execute')
  then ok := ok + 1; else bad := bad || ' signed-out-can-claim-or-block'; end if;

  -- ---------------------------------------------------------------- 2. a new guest, signed out
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  got := public.ranked_guest_new();
  p1 := got->>'pass';
  if length(p1) = 64 and got->>'name' like 'Guest % %' and (got->>'rating')::int = 0 and (got->>'games')::int = 0
  then ok := ok + 1; else bad := bad || ' new-guest:' || got::text; end if;
  got := public.ranked_guest_me(p1);
  if got->>'status' = 'ok' and not got ? 'pass' then ok := ok + 1; else bad := bad || ' me:' || got::text; end if;
  if public.ranked_guest_me('not a pass')->>'status' = 'gone' and public.ranked_guest_me(repeat('0', 64))->>'status' = 'gone'
  then ok := ok + 1; else bad := bad || ' a-wrong-pass-works'; end if;
  begin
    select count(*) into n from private.ranked_guests;
    bad := bad || ' signed-out-read-the-guests';
  exception when others then ok := ok + 1;
  end;
  begin
    perform public.ranked_join();
    bad := bad || ' signed-out-joined-signed-in-ranked';
  exception when others then ok := ok + 1;
  end;
  p2 := public.ranked_guest_new()->>'pass';
  p3 := public.ranked_guest_new()->>'pass';
  p4 := public.ranked_guest_new()->>'pass';
  p5 := public.ranked_guest_new()->>'pass';
  begin
    p6 := public.ranked_guest_new()->>'pass';             -- the 6th today from this address
    bad := bad || ' no-limit-on-new-guests';
  exception when others then
    if sqlerrm like '%ranked_guest_wait%' then ok := ok + 1; else bad := bad || ' new-guest-limit-says:' || sqlerrm; end if;
  end;
  execute 'reset role';
  select count(*) into n from private.ranked_guests g where g.pass_hash in (p1, p2) or g.name = p1;
  if n = 0 then ok := ok + 1; else bad := bad || ' pass-kept-as-is'; end if;
  select x.id into g1 from private.ranked_guests x where x.pass_hash = encode(sha256(convert_to(p1, 'UTF8')), 'hex');
  select x.id into g3 from private.ranked_guests x where x.pass_hash = encode(sha256(convert_to(p3, 'UTF8')), 'hex');

  -- ---------------------------------------------------------------- 3. two guests meet; the result moves their own ratings
  execute 'set local role anon';
  got := public.ranked_guest_join(p1);
  if got->>'status' = 'waiting' then ok := ok + 1; else bad := bad || ' guest-join:' || got::text; end if;
  got := public.ranked_guest_join(p2);
  if got->>'status' = 'matched' and (got->'rival'->>'guest')::boolean and got->'rival'->>'id' is null
     and got->'rival'->>'username' like 'Guest %' and (got->>'rated')::boolean and not (got->>'host')::boolean
  then ok := ok + 1; else bad := bad || ' guests-not-paired:' || got::text; end if;
  m1 := got->>'match';
  got := public.ranked_guest_poll(p1);
  if got->>'match' = m1 and (got->>'host')::boolean then ok := ok + 1; else bad := bad || ' host-not-told:' || got::text; end if;
  begin
    perform public.ranked_guest_report(p4, m1::uuid, 'won');   -- a guest who isn't in it
    bad := bad || ' outsider-reported';
  exception when others then ok := ok + 1;
  end;
  got := public.ranked_guest_report(p1, m1::uuid, 'won');
  if got->>'status' = 'waiting' then ok := ok + 1; else bad := bad || ' settled-on-one-report:' || got::text; end if;
  got := public.ranked_guest_report(p2, m1::uuid, 'lost');
  if got->>'status' = 'settled' and got->>'outcome' = 'lost' then ok := ok + 1; else bad := bad || ' loser-told:' || got::text; end if;
  got := public.ranked_guest_result(p1, m1::uuid);
  if got->>'outcome' = 'won' and (got->>'change')::int = 20 and (got->>'rating')::int = 20 then ok := ok + 1; else bad := bad || ' winner:' || got::text; end if;
  got := public.ranked_guest_report(p1, m1::uuid, 'lost');     -- a late second report changes nothing
  if got->>'outcome' = 'won' and (public.ranked_guest_me(p1)->>'rating')::int = 20 then ok := ok + 1; else bad := bad || ' second-report-counted'; end if;
  execute 'reset role';

  -- ---------------------------------------------------------------- 4. a guest meets a signed-in player: unrated for the signed-in one
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.ranked_join();
  if got->>'status' = 'waiting' then ok := ok + 1; else bad := bad || ' signed-in-join:' || got::text; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  got := public.ranked_guest_join(p3);
  if got->>'status' = 'matched' and got->'rival'->>'id' is null and not (got->'rival'->>'guest')::boolean and (got->>'rated')::boolean
  then ok := ok + 1; else bad := bad || ' guest-not-paired-with-player:' || got::text; end if;
  m2 := got->>'match';
  perform public.ranked_guest_report(p3, m2::uuid, 'won');
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.ranked_poll();
  if got->>'match' = m2 and not (got->>'rated')::boolean and (got->'rival'->>'guest')::boolean and got->'rival'->>'guest_id' = g3::text
  then ok := ok + 1; else bad := bad || ' player-not-told-unrated:' || got::text; end if;
  got := public.ranked_report(m2::uuid, 'lost');
  if got->>'outcome' = 'lost' and (got->>'change')::int = 0 and not (got->>'rated')::boolean and (got->>'rating')::int = 0
  then ok := ok + 1; else bad := bad || ' player-rating-moved-by-a-guest:' || got::text; end if;
  if (public.ranked_me()->>'games')::int = 0 then ok := ok + 1; else bad := bad || ' guest-battle-counted-for-player'; end if;
  execute 'reset role';
  if (select g.rating from private.ranked_guests g where g.id = g3) = 20 then ok := ok + 1; else bad := bad || ' guest-not-rated-against-player'; end if;

  -- ---------------------------------------------------------------- 5. blocking a guest
  execute 'set local role authenticated';
  begin
    perform public.ranked_block_guest(g1);                  -- never met
    bad := bad || ' blocked-a-stranger-guest';
  exception when others then ok := ok + 1;
  end;
  perform public.ranked_block_guest(g3);
  got := public.ranked_join();
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  got := public.ranked_guest_join(p3);
  if got->>'status' = 'waiting' then ok := ok + 1; else bad := bad || ' blocked-guest-paired:' || got::text; end if;
  perform public.ranked_guest_leave(p3);
  if public.ranked_guest_poll(p3)->>'status' = 'out' then ok := ok + 1; else bad := bad || ' leave-kept-place'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.ranked_leave();

  -- ---------------------------------------------------------------- 6. the leaderboard has no guests
  got := public.ranked_top(50);
  execute 'reset role';
  if not exists (select 1 from jsonb_array_elements(got) x where x->>'username' in
                 (select g.name from private.ranked_guests g)) then ok := ok + 1; else bad := bad || ' guest-on-the-leaderboard'; end if;
  execute 'set local role authenticated';

  -- ---------------------------------------------------------------- 7. signing in carries a guest's rating, once
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  got := public.ranked_guest_claim(p1);
  if got->>'status' = 'carried' and (got->>'rating')::int = 20 and (public.ranked_me()->>'games')::int = 1
  then ok := ok + 1; else bad := bad || ' not-carried:' || got::text; end if;
  if public.ranked_guest_claim(p1)->>'status' = 'gone' and public.ranked_guest_me(p1)->>'status' = 'gone'
  then ok := ok + 1; else bad := bad || ' pass-not-used-up'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  got := public.ranked_guest_claim(p2);
  if got->>'status' = 'kept' and (got->>'rating')::int = 345 then ok := ok + 1; else bad := bad || ' played-account-overwritten:' || got::text; end if;
  execute 'reset role';
  update private.ranked_guests g set rating = 900, games = 12, wins = 12
  where g.pass_hash = encode(sha256(convert_to(p4, 'UTF8')), 'hex');
  perform set_config('request.jwt.claims', json_build_object('sub', ud, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.ranked_guest_claim(p4);
  if got->>'status' = 'carried' and (got->>'rating')::int = 600 then ok := ok + 1; else bad := bad || ' carry-not-capped:' || got::text; end if;
  execute 'reset role';

  -- ---------------------------------------------------------------- 8. the daily limits
  update private.ranked_guests g set searches = 60, search_day = (now() at time zone 'utc')::date
  where g.pass_hash = encode(sha256(convert_to(p5, 'UTF8')), 'hex');
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin
    perform public.ranked_guest_join(p5);
    bad := bad || ' no-search-limit';
  exception when others then
    if sqlerrm like '%daily_limit%' then ok := ok + 1; else bad := bad || ' search-limit-says:' || sqlerrm; end if;
  end;
  execute 'reset role';
  insert into public.ranked_matches (a_guest, a_is_guest, b_is_guest, seed)
  select g3, true, true, 1 from generate_series(1, 25);
  execute 'set local role anon';
  begin
    perform public.ranked_guest_join(p3);
    bad := bad || ' no-daily-guest-cap';
  exception when others then
    if sqlerrm like '%ranked_guests_full%' then ok := ok + 1; else bad := bad || ' guest-cap-says:' || sqlerrm; end if;
  end;
  execute 'reset role';

  raise exception 'RESULTS ok=% bad=[%]', ok, case when bad = '' then ' none' else bad end;
end $$;
