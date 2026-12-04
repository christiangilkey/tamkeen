-- Self-test of live raid bosses (schema v23, supabase/v23-raid-live.sql). Run in the Supabase SQL editor after v23.
-- It plays made-up people, checks what each may and may not do, then ends with an error on purpose: that rolls
-- everything back, so no test data is left behind. The error message is the report:
--   RESULTS ok=N bad=[...]      (" none" means every rule held)
-- (Everything here happens in one moment of the database's clock, so waiting is played by moving times back, as the admin.)

do $$
declare
  ua uuid := gen_random_uuid();  -- opens the raid
  ub uuid := gen_random_uuid();  -- ua's friend
  uc uuid := gen_random_uuid();  -- a stranger to everyone
  ud uuid := gen_random_uuid();  -- ua's friend, blocked by ub
  ue uuid := gen_random_uuid();  -- ua's friend, a stranger to ub
  fill uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  everyone uuid[];
  wk int;
  got jsonb; r1 uuid; r2 uuid; r3 uuid; n int; t text; ok_b boolean; na text; nb text;
  ok int := 0;
  bad text := '';
begin
  -- ---------------------------------------------------------------- setup (as the admin)
  everyone := array[ua, ub, uc, ud, ue] || fill;
  perform set_config('request.jwt.claims', '', true);
  insert into auth.users (id, aud, role, email) select u, 'authenticated', 'authenticated', u::text || '@test.invalid' from unnest(everyone) u;
  insert into public.profiles (id) select u from unnest(everyone) u on conflict do nothing;
  update public.profiles set username = 't' || left(replace(id::text, '-', ''), 12) where id = any (everyone);
  select username::text into na from public.profiles where id = ua;
  select username::text into nb from public.profiles where id = ub;
  insert into public.friendships (requester, addressee, status) values (ua, ub, 'accepted'), (ua, ud, 'accepted'), (ua, ue, 'accepted');
  insert into public.blocks (blocker, blocked) values (ub, ud);
  wk := private.raid_week_now();

  -- ---------------------------------------------------------------- 1. closed tables; nothing runs signed out
  select string_agg(p.proname, ',') into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname like 'raid\_%' and has_function_privilege('anon', p.oid, 'execute');
  if t is null then ok := ok + 1; else bad := bad || ' signed-out-can-run:' || t; end if;
  select count(*) into n from pg_policies p where p.schemaname = 'public' and p.tablename like 'raid\_%';
  if n = 0 then ok := ok + 1; else bad := bad || ' tables-have-rules=' || n; end if;
  select bool_and(c.relrowsecurity) into ok_b from pg_class c join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'public' and c.relname in ('raid_parties', 'raid_members', 'raid_wins');
  if ok_b then ok := ok + 1; else bad := bad || ' row-security-off'; end if;
  if not has_table_privilege('authenticated', 'public.raid_parties', 'select') and not has_table_privilege('authenticated', 'public.raid_wins', 'insert')
     and not has_table_privilege('authenticated', 'public.raid_members', 'update') then ok := ok + 1; else bad := bad || ' tables-reachable'; end if;

  -- ---------------------------------------------------------------- 2. opening a raid
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin got := public.raid_open('nobody', wk); bad := bad || ' opened-on-a-boss-that-isnt'; exception when others then ok := ok + 1; end;
  begin got := public.raid_open('forgetting', wk + 5); bad := bad || ' opened-on-a-far-week'; exception when others then ok := ok + 1; end;
  got := public.raid_open('forgetting', wk);
  r1 := (got->>'raid')::uuid;
  if got->>'state' = 'open' and (got->>'host')::boolean and jsonb_array_length(got->'members') = 1 then ok := ok + 1; else bad := bad || ' open:' || got::text; end if;

  -- ---------------------------------------------------------------- 3. who sees it and may join
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  if not exists (select 1 from jsonb_array_elements(public.raid_invites()) x where x->>'raid' = r1::text) then ok := ok + 1; else bad := bad || ' stranger-sees-it'; end if;
  begin got := public.raid_join(r1); bad := bad || ' stranger-joined'; exception when others then ok := ok + 1; end;
  got := public.raid_poll(r1);
  if got->>'state' = 'gone' then ok := ok + 1; else bad := bad || ' stranger-polled-it:' || got::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  if exists (select 1 from jsonb_array_elements(public.raid_invites()) x where x->>'raid' = r1::text and x->>'opener' = na) then ok := ok + 1; else bad := bad || ' friend-doesnt-see-it'; end if;
  got := public.raid_join(r1);
  if jsonb_array_length(got->'members') = 2 and not (got->>'host')::boolean then ok := ok + 1; else bad := bad || ' friend-join:' || got::text; end if;
  begin got := public.raid_start(r1); bad := bad || ' non-opener-started'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ud, 'role', 'authenticated')::text, true);
  if not exists (select 1 from jsonb_array_elements(public.raid_invites()) x where x->>'raid' = r1::text) then ok := ok + 1; else bad := bad || ' blocked-one-sees-it'; end if;
  begin got := public.raid_join(r1); bad := bad || ' blocked-one-joined'; exception when others then ok := ok + 1; end;

  -- ---------------------------------------------------------------- 4. starting, reporting, settling
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  got := public.raid_start(r1);
  if got->>'state' = 'started' and (got->>'players')::int = 2 then ok := ok + 1; else bad := bad || ' start:' || got::text; end if;
  begin
    update public.raid_wins set week = 1 where user_id = ua;
    bad := bad || ' wrote-the-wins';
  exception when others then ok := ok + 1;
  end;
  got := public.raid_report(r1, 'won');
  if got->>'outcome' is null then ok := ok + 1; else bad := bad || ' settled-on-one-report:' || got::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  begin got := public.raid_report(r1, 'won'); bad := bad || ' outsider-reported'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  got := public.raid_report(r1, 'won');
  if got->>'outcome' = 'won' then ok := ok + 1; else bad := bad || ' not-won:' || got::text; end if;
  got := public.raid_week(wk);
  if (got->>'mine')::boolean and got->'beaten' ? na then ok := ok + 1; else bad := bad || ' week-for-ub:' || got::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ue, 'role', 'authenticated')::text, true);
  got := public.raid_week(wk);
  if not (got->>'mine')::boolean and got->'beaten' ? na and not (got->'beaten' ? nb) then ok := ok + 1; else bad := bad || ' week-shows-a-stranger:' || got::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  got := public.raid_week(wk);
  if jsonb_array_length(got->'beaten') = 0 then ok := ok + 1; else bad := bad || ' stranger-sees-who-won:' || got::text; end if;

  -- ---------------------------------------------------------------- 5. a gathering too old is closed
  perform set_config('request.jwt.claims', json_build_object('sub', ue, 'role', 'authenticated')::text, true);
  got := public.raid_open('hush', wk);
  r2 := (got->>'raid')::uuid;
  execute 'reset role';
  update public.raid_parties set created_at = now() - interval '4 minutes' where id = r2;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  if not exists (select 1 from jsonb_array_elements(public.raid_invites()) x where x->>'raid' = r2::text) then ok := ok + 1; else bad := bad || ' old-gathering-still-shown'; end if;
  begin got := public.raid_join(r2); bad := bad || ' joined-an-old-gathering'; exception when others then ok := ok + 1; end;

  -- ---------------------------------------------------------------- 6. eight at most; at eight it starts by itself
  got := public.raid_open('snuffer', wk);
  r3 := (got->>'raid')::uuid;
  execute 'reset role';
  insert into public.raid_members (raid_id, user_id) select r3, u from unnest(fill) u;   -- (6 more: 7 in)
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', ue, 'role', 'authenticated')::text, true);
  got := public.raid_join(r3);
  if got->>'state' = 'started' and (got->>'players')::int = 8 then ok := ok + 1; else bad := bad || ' eight-didnt-start:' || got::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  begin got := public.raid_join(r3); bad := bad || ' a-ninth-joined'; exception when others then ok := ok + 1; end;

  -- ---------------------------------------------------------------- 7. leaving
  perform set_config('request.jwt.claims', json_build_object('sub', ue, 'role', 'authenticated')::text, true);
  perform public.raid_leave(r3);
  execute 'reset role';
  select said into t from public.raid_members where raid_id = r3 and user_id = ue;
  if t = 'quit' then ok := ok + 1; else bad := bad || ' leaving-a-started-raid-isnt-quit:' || coalesce(t, 'null'); end if;

  raise exception 'RESULTS ok=% bad=[%]', ok, case when bad = '' then ' none' else bad end;
end $$;
