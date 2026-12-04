-- Self-test of the class content stages, joining by code, teachers without a code, class guests and the battle
-- words (schema v24, supabase/v24-dli-class-content.sql). Run in the Supabase SQL editor after v24. It plays made-up people, checks
-- what each may and may not do, then ends with an error on purpose: that rolls everything back, so no test data is
-- left behind. The error message is the report:
--   RESULTS ok=N bad=[...]      (" none" means every rule held)

do $$
declare
  ut uuid := gen_random_uuid();  -- the class's teacher
  ua uuid := gen_random_uuid();  -- a student of the class
  un uuid := gen_random_uuid();  -- someone signed in, neither a student nor a teacher yet
  uq uuid := gen_random_uuid();  -- another newcomer, for a class with no language
  got jsonb; cls uuid; bare uuid; p_draft uuid; p_page uuid; p_old uuid; n int; i int; t text;
  path_audio text; path_page text; v_code text; v_bare_code text; v_staff text;
  gp text; gp2 text; gid uuid; p_words uuid;
  ok int := 0;
  bad text := '';
begin
  -- ---------------------------------------------------------------- setup (as the admin)
  perform set_config('request.jwt.claims', '', true);
  insert into auth.users (id, aud, role, email)
  select u, 'authenticated', 'authenticated', u::text || '@test.invalid' from unnest(array[ut, ua, un, uq]) u;
  insert into public.profiles (id) select u from unnest(array[ut, ua, un, uq]) u on conflict do nothing;
  update public.profiles set username = 't' || left(replace(id::text, '-', ''), 12) where id = any (array[ut, ua, un, uq]);
  insert into public.dli_students (user_id, language, agreed_version) values (ua, 'ar', 2);

  -- ---------------------------------------------------------------- 1. nothing runs signed out; the tables stay closed
  select string_agg(p.proname, ',') into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname in ('dli_classroom', 'dli_class_posts', 'dli_room_add', 'dli_post', 'dli_room_stage',
      'dli_room_shape', 'dli_become_teacher', 'dli_create_class', 'dli_set_class_language', 'dli_use_code', 'dli_join_class')
    and has_function_privilege('anon', p.oid, 'execute');
  if t is null then ok := ok + 1; else bad := bad || ' signed-out-can-run:' || t; end if;
  select count(*) into n from pg_policies p where p.schemaname = 'public' and p.tablename in ('dli_class_posts', 'dli_classes');
  if n = 0 then ok := ok + 1; else bad := bad || ' the-tables-have-rules=' || n; end if;
  select count(*) into n from pg_policies p where p.schemaname = 'storage' and p.policyname = 'dli-class: class reads'
    and p.qual like '%dli_file_open%';
  if n = 1 then ok := ok + 1; else bad := bad || ' the-file-rule-ignores-stages'; end if;

  -- ---------------------------------------------------------------- 2. a teacher without any code
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.dli_become_teacher();
  if got->'teacher' is not null and got->'teacher' <> 'null'::jsonb then ok := ok + 1; else bad := bad || ' not-a-teacher-after-ticking'; end if;
  got := public.dli_create_class('Arabic 101', 'ar');
  cls := (got->>'id')::uuid;
  v_code := got->>'code';
  v_staff := got->>'staff_code';
  if cls is not null and got->>'language' = 'ar' then ok := ok + 1; else bad := bad || ' class-not-made:' || got::text; end if;
  got := public.dli_create_class('No language yet');
  bare := (got->>'id')::uuid;
  v_bare_code := got->>'code';
  if bare is not null and got->>'language' is null then ok := ok + 1; else bad := bad || ' class-without-language-not-made'; end if;
  begin
    perform public.dli_create_class('Klingon', 'tlh');
    bad := bad || ' a-language-that-is-not-dli';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  insert into public.dli_class_students (class_id, user_id) values (cls, ua);
  path_audio := cls::text || '/' || gen_random_uuid()::text || '.gz';
  path_page := cls::text || '/' || gen_random_uuid()::text || '.gz';

  -- ---------------------------------------------------------------- 3. items in stages
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  p_draft := (public.dli_room_add(cls, '{"title":"Lesson 4 audio","kind":"podcast"}'::jsonb, path_audio,
    '[{"w":"market","important":true,"meaning":"souq"}]'::jsonb, null, 'draft')->>'id')::uuid;
  p_page := (public.dli_room_add(cls, '{"title":"News article","kind":"page","url":"https://example.org/1"}'::jsonb, path_page,
    '[{"w":"milk","important":true}]'::jsonb, null, 'draft')->>'id')::uuid;
  p_old := (public.dli_room_add(cls, '{"title":"Old way","kind":"page"}'::jsonb)->>'id')::uuid;  -- (an app from before v24)
  if p_draft is not null and p_page is not null and p_old is not null then ok := ok + 1; else bad := bad || ' adds-failed'; end if;
  begin
    perform public.dli_room_add(cls, '{"title":"x","kind":"page"}'::jsonb, null, '[]'::jsonb, null, 'secret');
    bad := bad || ' an-unknown-stage';
  exception when others then ok := ok + 1;
  end;
  perform public.dli_room_shape(p_draft, '[{"s":0,"e":2.5,"n":4},{"s":2.5,"e":5,"n":3}]'::jsonb);
  begin
    perform public.dli_room_shape(p_draft, '{"not":"a list"}'::jsonb);
    bad := bad || ' a-shape-that-is-not-a-list';
  exception when others then ok := ok + 1;
  end;
  got := public.dli_classroom(cls);
  if jsonb_array_length(got->'items') = 3 then ok := ok + 1; else bad := bad || ' teacher-sees-' || jsonb_array_length(got->'items'); end if;
  execute 'reset role';
  if (select p.stage from public.dli_class_posts p where p.id = p_old) = 'review' then ok := ok + 1; else bad := bad || ' old-call-not-in-review'; end if;

  -- the student: no drafts
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.dli_classroom(cls);
  select count(*) into n from jsonb_array_elements(got->'items') x where x->>'stage' = 'draft';
  if n = 0 and jsonb_array_length(got->'items') = 1 then ok := ok + 1; else bad := bad || ' student-sees-drafts'; end if;
  got := public.dli_class_posts(cls);
  if jsonb_array_length(got) = 1 then ok := ok + 1; else bad := bad || ' old-list-shows-' || jsonb_array_length(got); end if;
  begin
    perform public.dli_room_stage(p_draft, 'review');
    bad := bad || ' a-student-changed-a-stage';
  exception when others then ok := ok + 1;
  end;
  begin
    perform public.dli_room_shape(p_draft, null);
    bad := bad || ' a-student-changed-a-shape';
  exception when others then ok := ok + 1;
  end;
  if not private.dli_file_open(ua, path_audio) and not private.dli_file_open(ua, path_page) then ok := ok + 1;
  else bad := bad || ' student-reads-a-draft-file'; end if;
  execute 'reset role';

  -- viewable: the audio shows without its file or notes; the reading item shows its text, not its notes
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.dli_room_stage(p_draft, 'viewable') = 'viewable' and public.dli_room_stage(p_page, 'viewable') = 'viewable' then ok := ok + 1;
  else bad := bad || ' to-viewable-failed'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.dli_classroom(cls);
  select x into got from jsonb_array_elements(public.dli_classroom(cls)->'items') x where x->>'id' = p_draft::text;
  if got is not null and got->'path' = 'null'::jsonb and got->'notes' = '[]'::jsonb and jsonb_array_length(got->'shape') = 2 then ok := ok + 1;
  else bad := bad || ' viewable-audio-shows:' || coalesce(got::text, 'nothing'); end if;
  select x into got from jsonb_array_elements(public.dli_classroom(cls)->'items') x where x->>'id' = p_page::text;
  if got is not null and got->>'path' = path_page and got->'notes' = '[]'::jsonb then ok := ok + 1;
  else bad := bad || ' viewable-page-shows:' || coalesce(got::text, 'nothing'); end if;
  if not private.dli_file_open(ua, path_audio) and private.dli_file_open(ua, path_page) then ok := ok + 1;
  else bad := bad || ' viewable-files-wrong'; end if;
  if jsonb_array_length(public.dli_class_posts(cls)) = 1 then ok := ok + 1; else bad := bad || ' old-list-shows-viewable'; end if;
  execute 'reset role';

  -- back to draft is allowed; review opens everything and is final
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.dli_room_stage(p_page, 'draft') = 'draft' then ok := ok + 1; else bad := bad || ' back-to-draft-failed'; end if;
  perform public.dli_room_stage(p_draft, 'review');
  t := '';
  begin
    perform public.dli_room_stage(p_draft, 'viewable');
  exception when others then t := sqlerrm;
  end;
  if t like '%dli_review_final%' then ok := ok + 1; else bad := bad || ' review-was-undone:' || t; end if;
  begin
    perform public.dli_room_stage(p_draft, 'open');
    bad := bad || ' an-unknown-stage-set';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select x into got from jsonb_array_elements(public.dli_classroom(cls)->'items') x where x->>'id' = p_draft::text;
  if got->>'path' = path_audio and jsonb_array_length(got->'notes') = 1 and private.dli_file_open(ua, path_audio) then ok := ok + 1;
  else bad := bad || ' review-still-shut'; end if;
  select count(*) into n from jsonb_array_elements(public.dli_classroom(cls)->'items') x where x->>'id' = p_page::text;
  if n = 0 then ok := ok + 1; else bad := bad || ' back-in-draft-still-shown'; end if;
  execute 'reset role';
  if not private.dli_file_open(un, path_audio) then ok := ok + 1; else bad := bad || ' an-outsider-reads-a-file'; end if;

  -- ---------------------------------------------------------------- 4. joining by code, in one step
  perform set_config('request.jwt.claims', json_build_object('sub', un, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.dli_join_class('nope42');
  if got->>'status' = 'no' then ok := ok + 1; else bad := bad || ' a-wrong-code:' || got::text; end if;
  got := public.dli_join_class(lower(v_code));
  if got->>'status' = 'joined' and (got->>'class')::uuid = cls then ok := ok + 1; else bad := bad || ' join-failed:' || got::text; end if;
  execute 'reset role';
  if (select s.language from public.dli_students s where s.user_id = un) = 'ar'
     and (select s.agreed_version from public.dli_students s where s.user_id = un) = 2 then ok := ok + 1;
  else bad := bad || ' joined-without-agreeing'; end if;
  if (select count(*) from private.dli_tries r where r.user_id = un) = 1 then ok := ok + 1; else bad := bad || ' wrong-code-not-counted'; end if;
  -- a class with no language: asked, then in
  perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  got := public.dli_join_class(v_bare_code);
  if got->>'status' = 'need_language' then ok := ok + 1; else bad := bad || ' no-language-not-asked:' || got::text; end if;
  got := public.dli_join_class(v_bare_code, 'zh');
  if got->>'status' = 'joined' then ok := ok + 1; else bad := bad || ' join-with-language-failed:' || got::text; end if;
  -- a newcomer who types another teacher's code becomes a teacher of that class
  got := public.dli_use_code(v_staff);
  if got->>'status' = 'coteacher' and private.dli_teaches(uq, cls) then ok := ok + 1; else bad := bad || ' staff-code:' || got::text; end if;
  -- wrong codes are capped at 20 a day
  for i in 1 .. 21 loop
    got := public.dli_join_class('QQQQQ' || (i % 8 + 2)::text);
  end loop;
  if got->>'status' = 'wait' then ok := ok + 1; else bad := bad || ' no-cap-on-wrong-codes:' || got::text; end if;
  execute 'reset role';

  -- ---------------------------------------------------------------- 5. class guests (no account at all)
  -- only the guest functions are open to the signed-out; nothing else of theirs
  select string_agg(p.proname, ',') into t from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname in ('dli_set_guests', 'dli_class_guests', 'dli_remove_guest', 'dli_set_battle_words')
    and has_function_privilege('anon', p.oid, 'execute');
  if t is null then ok := ok + 1; else bad := bad || ' signed-out-can-run:' || t; end if;
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname in ('dli_guest_join', 'dli_guest_me', 'dli_guest_rename', 'dli_guest_classroom', 'dli_guest_leave')
    and has_function_privilege('anon', p.oid, 'execute');
  if n = 5 then ok := ok + 1; else bad := bad || ' guest-functions-open-to-anon=' || n; end if;
  if not has_function_privilege('anon', 'private.dli_guest_of(text)', 'execute')
     and not has_function_privilege('anon', 'private.dli_room_view(uuid, uuid, boolean)', 'execute')
     and has_function_privilege('anon', 'private.dli_guest_file_open(text)', 'execute') then ok := ok + 1;
  else bad := bad || ' private-guest-helpers-open'; end if;
  select count(*) into n from pg_policies p where p.schemaname = 'storage' and p.policyname = 'dli-class: guests read'
    and p.roles = '{anon}' and p.qual like '%dli_guest_file_open%';
  if n = 1 then ok := ok + 1; else bad := bad || ' no-guest-file-rule'; end if;

  -- the link is off until the teacher turns it on; a student can't
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.headers', '{"x-forwarded-for": "203.0.113.9, 10.0.0.1"}', true);
  execute 'set local role anon';
  got := public.dli_guest_join(v_code);
  if got->>'status' = 'closed' then ok := ok + 1; else bad := bad || ' guests-before-the-switch:' || got::text; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.dli_set_guests(cls, true);
    bad := bad || ' a-student-opened-the-link';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.dli_set_guests(cls, true);
  if (public.dli_classroom(cls)->>'guests_open')::boolean then ok := ok + 1; else bad := bad || ' switch-not-on'; end if;
  execute 'reset role';

  -- a guest joins by the link: a random name, a pass kept only as its hash, the class as a student sees it
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  got := public.dli_guest_join(lower(v_code));
  gp := got->>'pass';
  if got->>'status' = 'joined' and length(gp) = 64 and got->'guest'->>'name' ~ '^Guest [A-Z][a-z]+ [0-9]{1,2}$'
     and (got->'class'->>'id')::uuid = cls and got->'class'->>'language' = 'ar' then ok := ok + 1;
  else bad := bad || ' guest-join:' || got::text; end if;
  gid := (got->'guest'->>'id')::uuid;
  t := got->'guest'->>'name';
  got := public.dli_guest_classroom(gp);
  select count(*) into n from jsonb_array_elements(got->'items') x where x->>'stage' = 'draft';
  if n = 0 and jsonb_array_length(got->'items') >= 1 and got->'guests_open' = 'null'::jsonb then ok := ok + 1;
  else bad := bad || ' guest-sees-drafts-or-switch'; end if;
  select x into got from jsonb_array_elements(public.dli_guest_classroom(gp)->'items') x where x->>'id' = p_draft::text;
  if got->>'path' = path_audio and private.dli_guest_file_open(path_audio) and not private.dli_guest_file_open(path_page) then ok := ok + 1;
  else bad := bad || ' guest-files-wrong'; end if;
  if public.dli_guest_rename(gp) <> t then ok := ok + 1; else bad := bad || ' same-name-after-rolling'; end if;
  if public.dli_guest_me(gp)->'guest'->>'id' = gid::text and public.dli_guest_me(gp)->'pass' is null then ok := ok + 1;
  else bad := bad || ' guest-me-wrong'; end if;
  if public.dli_guest_me(repeat('a', 64))->>'status' = 'gone' then ok := ok + 1; else bad := bad || ' a-made-up-pass-works'; end if;
  begin
    perform public.dli_guest_classroom(repeat('b', 64));
    bad := bad || ' a-made-up-pass-sees-the-class';
  exception when others then ok := ok + 1;
  end;
  begin
    perform public.dli_classroom(cls);
    bad := bad || ' anon-ran-dli_classroom';
  exception when others then ok := ok + 1;
  end;
  got := public.dli_guest_join(v_code);
  gp2 := got->>'pass';
  execute 'reset role';
  if not exists (select 1 from private.dli_guests g where g.pass_hash = gp or g.pass_hash = gp2) then ok := ok + 1;
  else bad := bad || ' a-pass-kept-as-is'; end if;

  -- the teacher sees and removes guests; the link off stops new ones, guests already in stay
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if jsonb_array_length(public.dli_class_guests(cls)) = 2 then ok := ok + 1; else bad := bad || ' teacher-sees-guests-wrong'; end if;
  perform public.dli_remove_guest(cls, gid);
  perform public.dli_set_guests(cls, false);
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  if public.dli_guest_me(gp)->>'status' = 'gone' then ok := ok + 1; else bad := bad || ' removed-guest-still-in'; end if;
  if public.dli_guest_me(gp2)->>'status' = 'joined' then ok := ok + 1; else bad := bad || ' link-off-removed-a-guest'; end if;
  if public.dli_guest_join(v_code)->>'status' = 'closed' then ok := ok + 1; else bad := bad || ' link-off-still-lets-in'; end if;
  execute 'reset role';

  -- limits: 20 new an hour, 60 in all, 20 wrong codes a day from one address
  update public.dli_classes c set guests_open = true where c.id = cls;
  insert into private.dli_guests (class_id, name, pass_hash)
  select cls, 'Guest Test ' || k, md5(k::text || clock_timestamp()::text) from generate_series(1, 19) k;
  execute 'set local role anon';
  got := public.dli_guest_join(v_code);
  if got->>'status' = 'busy' then ok := ok + 1; else bad := bad || ' no-hourly-cap:' || got::text; end if;
  execute 'reset role';
  update private.dli_guests g set created_at = now() - interval '2 hours' where g.class_id = cls;
  insert into private.dli_guests (class_id, name, pass_hash, created_at)
  select cls, 'Guest Old ' || k, md5('old' || k::text || clock_timestamp()::text), now() - interval '2 hours' from generate_series(1, 40) k;
  execute 'set local role anon';
  got := public.dli_guest_join(v_code);
  if got->>'status' = 'full' then ok := ok + 1; else bad := bad || ' no-cap-of-60:' || got::text; end if;
  for i in 1 .. 21 loop
    got := public.dli_guest_join('QQQQQ' || (i % 8 + 2)::text);
  end loop;
  if got->>'status' = 'wait' then ok := ok + 1; else bad := bad || ' no-cap-on-wrong-guest-codes:' || got::text; end if;
  perform set_config('request.headers', '{"x-forwarded-for": "198.51.100.7"}', true);
  if public.dli_guest_join('QQQQQ2')->>'status' = 'no' then ok := ok + 1; else bad := bad || ' the-cap-is-not-per-address'; end if;
  execute 'reset role';
  if not exists (select 1 from private.dli_guest_tries r where r.who like '%203.0.113%') then ok := ok + 1;
  else bad := bad || ' an-address-kept-as-is'; end if;

  -- ---------------------------------------------------------------- 6. the battle words
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  p_words := (public.dli_room_add(cls, '{"title":"Lesson 4 words","kind":"words"}'::jsonb, null,
    '[{"w":"market","meaning":"souq"},{"w":"milk","meaning":"laban"}]'::jsonb, null, 'draft')->>'id')::uuid;
  begin
    perform public.dli_set_battle_words(cls, p_words);
    bad := bad || ' battle-words-from-a-draft';
  exception when others then ok := ok + 1;
  end;
  begin
    perform public.dli_set_battle_words(cls, p_draft);
    bad := bad || ' battle-words-from-audio';
  exception when others then ok := ok + 1;
  end;
  perform public.dli_room_stage(p_words, 'review');
  perform public.dli_set_battle_words(cls, p_words);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.dli_classroom(cls)->>'battle' = p_words::text then ok := ok + 1; else bad := bad || ' student-sees-no-battle-words'; end if;
  begin
    perform public.dli_set_battle_words(cls, null);
    bad := bad || ' a-student-picked-battle-words';
  exception when others then ok := ok + 1;
  end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  if public.dli_guest_classroom(gp2)->>'battle' = p_words::text then ok := ok + 1; else bad := bad || ' guest-sees-no-battle-words'; end if;
  execute 'reset role';

  raise exception 'RESULTS ok=% bad=[%] (everything was rolled back)', ok, coalesce(nullif(bad, ''), ' none');
end $$;
