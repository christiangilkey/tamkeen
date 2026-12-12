-- Self-test of the anonymous count (schema v25, supabase/v25-anonymous-count.sql). Run in the Supabase SQL editor
-- after v25. It plays signed-out devices, an ordinary user and a made-up creator, then ends with an error on purpose:
-- that rolls everything back, so no test data is left behind. The error message is the report:
--   RESULTS ok=N bad=[...]      (" none" means every rule held)

do $$
declare
  uc uuid := gen_random_uuid();  -- a creator
  ux uuid := gen_random_uuid();  -- an ordinary signed-in user
  c1 text := md5(random()::text); -- three made-up device codes (32 letters and numbers)
  c2 text := md5(random()::text);
  c3 text := md5(random()::text);
  cx text := md5(random()::text); -- the signed-in user's
  got jsonb; n int; t text;
  out_before int; sync_before int; day_before int;
  ok int := 0;
  bad text := '';
begin
  perform set_config('request.jwt.claims', '', true);
  insert into auth.users (id, aud, role, email)
  select u, 'authenticated', 'authenticated', u::text || '@test.invalid' from unnest(array[uc, ux]) u;
  insert into public.profiles (id) select u from unnest(array[uc, ux]) u on conflict do nothing;
  insert into private.creators (user_id) values (uc);
  select count(*) filter (where not h.synced), count(*) filter (where h.synced) into out_before, sync_before
    from private.anon_here h where h.last_seen > now() - interval '150 seconds';
  select coalesce(sum(d.not_signed_in), 0) into day_before from private.anon_days d where d.day = (now() at time zone 'utc')::date;

  -- 1. the tables have no way in; "here" is the only thing a signed-out device may run
  select count(*) into n from pg_policies q where q.schemaname = 'private' and q.tablename in ('anon_here', 'anon_days');
  if n = 0 then ok := ok + 1; else bad := bad || ' tables-have-rules'; end if;
  select string_agg(p.proname, ',') into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname = 'creator_visitors' and has_function_privilege('anon', p.oid, 'execute');
  if t is null then ok := ok + 1; else bad := bad || ' signed-out-can-read-figures'; end if;

  -- 2. signed-out devices say "I'm here": two not signed in, one signed in to Google only; a bad code is ignored
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  perform public.here(c1, true, false);
  perform public.here(c1, true, false);          -- the same device again: still one
  perform public.here(c2, true, false);
  perform public.here(c3, true, true);
  perform public.here('not a code', true, false);
  perform public.here(upper(c1), true, false);   -- capitals aren't a code the app makes
  begin
    select count(*) into n from private.anon_here;
    bad := bad || ' signed-out-read-the-codes';
  exception when others then ok := ok + 1;
  end;
  begin
    got := public.creator_visitors();
    bad := bad || ' signed-out-read-the-figures';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  select count(*) into n from private.anon_here h where h.code in (c1, c2, c3);
  if n = 3 then ok := ok + 1; else bad := bad || ' codes-kept:' || n; end if;
  select count(*) into n from private.anon_here h where h.code !~ '^[0-9a-f]{32}$';
  if n = 0 then ok := ok + 1; else bad := bad || ' bad-code-kept'; end if;

  -- 3. a signed-in user is counted by the heartbeat, not here; and can't read the figures
  perform set_config('request.jwt.claims', json_build_object('sub', ux, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.here(cx, true, false);
  begin
    got := public.creator_visitors();
    bad := bad || ' ordinary-user-read-the-figures';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  select count(*) into n from private.anon_here h where h.code = cx;
  if n = 0 then ok := ok + 1; else bad := bad || ' signed-in-counted-twice'; end if;

  -- 4. the creator gets numbers, and only numbers
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.creator_visitors();
  execute 'reset role';
  if (got->>'online_not_signed_in')::int = out_before + 2 and (got->>'online_sync_only')::int = sync_before + 1 then ok := ok + 1;
  else bad := bad || ' online-wrong:' || got::text; end if;
  if (got->>'today_not_signed_in')::int = day_before + 2 then ok := ok + 1; else bad := bad || ' today-wrong:' || got::text; end if;
  if jsonb_typeof(got->'days') = 'array' and jsonb_array_length(got->'days') between 1 and 14 then ok := ok + 1;
  else bad := bad || ' days-missing'; end if;
  if got::text not like '%' || c1 || '%' and got::text not like '%@%' and got::text not like '%' || ux::text || '%' then ok := ok + 1;
  else bad := bad || ' figures-name-someone'; end if;

  -- 5. "gone": the device stops counting as online at once, and stays in today's total
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  perform public.here(c2, false, false);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.creator_visitors();
  execute 'reset role';
  if (got->>'online_not_signed_in')::int = out_before + 1 and (got->>'today_not_signed_in')::int = day_before + 2 then ok := ok + 1;
  else bad := bad || ' gone-wrong:' || got::text; end if;

  raise exception 'RESULTS ok=% bad=[%] (everything was rolled back)', ok, coalesce(nullif(bad, ''), ' none');
end $$;
