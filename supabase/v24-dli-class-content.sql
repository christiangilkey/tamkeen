-- Schema v24: the Class tab shares content in stages, anyone signed in joins a class by its code, and anyone who
-- ticks "I'm a DLI teacher" can start classes (no teacher code). The owner's answers, 2026-12-03/04 (Class
-- decisions 1-43). Run once in the Supabase SQL editor (safe to re-run), AFTER v17-dli-classroom.sql.
--
-- WHAT IT ADDS
--   stages         every classroom item (v15/v17's public.dli_class_posts) gets a stage:
--                    draft     only the class's teachers see it (they mark it up first)
--                    viewable  students see it in "assessment mode": no transcript, no notes, no popup dictionary.
--                              The words' file of a reading item (a page, a book, a text) opens, since the text is
--                              what they read; the words' file of audio and video stays shut. `shape` (the length
--                              of each line, no words) lets their app draw blank word boxes to save from.
--                    review    everything opens: the words' file and the teacher's notes. Review is final: an item
--                              can't go back (decision 2 A).
--                  Items from before v24 count as review (fully open, as before: decision 41).
--                  An app from before v24 adds items straight into review, as it always did.
--   files          the "dli-class" storage rule now follows the stages: a student reads an item's file only when
--                  that item is open to them (above). Teachers read every file of their classes.
--   teachers       dli_become_teacher: ticking "I'm a DLI teacher" is enough (decisions 7 B and 29 A). Making a
--                  class or typing another teacher's class code also makes you one. The teacher code still works
--                  for apps from before v24.
--   class language a class can carry its DLI language (dli_create_class's `language`, decision 43): a student who
--                  joins by its code takes it and isn't asked.
--   joining        dli_join_class: type the class code, agree on the screen that lists what is shared, and you
--                  are in, in one step, for anyone signed in (decision 6 A). Wrong codes still count, 20 a day.
--
-- WHO MAY DO WHAT (enforced here, not in the app)
--   a teacher of the class     add items at any stage, change their stage (draft <-> viewable, then review for
--                              good), give their shape; everything v17 allowed
--   a student of the class     see items that are viewable or in review; their files and notes as above
--   anyone signed in           become a teacher; make classes (20 each); join a class by its code
--   signed out                 nothing
-- Nothing new about a student is stored. Words a student saves for later stay on their device (decision 3 A).
-- Self-test: supabase/test_rls_dli_class_content.sql.

do $$
begin
  if to_regclass('public.dli_class_folders') is null then
    raise exception 'Run supabase/v17-dli-classroom.sql first: the stages are built on its classroom.';
  end if;
end $$;


-- ======================================================================= 1. columns
alter table public.dli_class_posts add column if not exists stage text not null default 'review';
alter table public.dli_class_posts add column if not exists shape jsonb;
alter table public.dli_classes add column if not exists language text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'dli_class_posts_stage_ok') then
    alter table public.dli_class_posts add constraint dli_class_posts_stage_ok check (stage in ('draft', 'viewable', 'review'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dli_class_posts_shape_ok') then
    alter table public.dli_class_posts add constraint dli_class_posts_shape_ok
      check (shape is null or (jsonb_typeof(shape) = 'array' and octet_length(shape::text) <= 60000));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'dli_classes_language_ok') then
    alter table public.dli_classes add constraint dli_classes_language_ok
      check (language is null or language in ('ar', 'zh', 'fa', 'fr', 'ko', 'ru', 'es'));
  end if;
end $$;


-- ======================================================================= 2. helpers (private)
-- Is an item's words' file open to a student at this stage? Reading items show their text from "viewable" on;
-- audio and video only at "review".
create or replace function private.dli_stage_file_open(stage text, item jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select stage = 'review' or (stage = 'viewable' and coalesce(item->>'kind', '') in ('page', 'book', 'text'));
$$;

-- May `person` read the class file `name` ("<class id>/<file id>.gz")? Its teachers always; its students when the
-- item that uses it is open to them.
create or replace function private.dli_file_open(person uuid, name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select person is not null and (
    private.dli_teaches(person, private.dli_class_of(split_part(name, '/', 1)))
    or (exists (select 1 from public.dli_class_students s
                where s.user_id = person and s.class_id = private.dli_class_of(split_part(name, '/', 1)))
        and exists (select 1 from public.dli_class_posts p
                    where p.class_id = private.dli_class_of(split_part(name, '/', 1)) and p.path = name
                      and private.dli_stage_file_open(p.stage, p.item))));
$$;

revoke all on function private.dli_stage_file_open(text, jsonb), private.dli_file_open(uuid, text) from public, anon;
-- (the file rule runs as the person asking, so they must be allowed to ask this one)
grant execute on function private.dli_file_open(uuid, text) to authenticated;
revoke all on function private.dli_stage_file_open(text, jsonb) from authenticated;


-- ======================================================================= 3. the files follow the stages
drop policy if exists "dli-class: class reads" on storage.objects;
create policy "dli-class: class reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'dli-class' and private.dli_file_open((select auth.uid()), name));


-- ======================================================================= 4. reading
-- The classroom of one of my classes: {folders, items: [{id, item, path, notes, shape, stage, folder, sender, mine,
-- created_at, updated_at}]}. A teacher gets everything. A student gets no drafts; `path` only when its file is
-- open to them, `notes` only at review (else []), `shape` from "viewable" on.
create or replace function public.dli_classroom(class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_teach boolean;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not private.dli_member(me, class) then raise exception 'dli_not_your_class'; end if;
  v_teach := private.dli_teaches(me, class);
  return jsonb_build_object(
    'folders', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name) order by f.created_at, f.id), '[]'::jsonb)
                from public.dli_class_folders f where f.class_id = class),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'item', x.item,
                'path', case when v_teach or private.dli_stage_file_open(x.stage, x.item) then x.path end,
                'notes', case when v_teach or x.stage = 'review' then x.notes else '[]'::jsonb end,
                'shape', x.shape, 'stage', x.stage, 'folder', x.folder_id,
                'sender', case when x.sender is null then '' else private.dli_handle(x.sender) end,
                'mine', x.sender = me, 'created_at', x.created_at, 'updated_at', x.updated_at)
                order by x.created_at desc, x.id), '[]'::jsonb)
              from (select * from public.dli_class_posts p where p.class_id = class and (v_teach or p.stage <> 'draft')
                    order by p.created_at desc limit 300) x));
end $$;

-- (v15's list, for an app from before v17/v24, which knows nothing of stages: a student sees only what is in review.)
create or replace function public.dli_class_posts(class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_teach boolean;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not private.dli_member(me, class) then raise exception 'dli_not_your_class'; end if;
  v_teach := private.dli_teaches(me, class);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'item', x.item, 'path', x.path,
            'sender', case when x.sender is null then '' else private.dli_handle(x.sender) end, 'mine', x.sender = me,
            'created_at', x.created_at) order by x.created_at desc), '[]'::jsonb)
          from (select * from public.dli_class_posts p where p.class_id = class and (v_teach or p.stage = 'review')
                order by p.created_at desc limit 50) x);
end $$;


-- ======================================================================= 5. items in stages
-- v17's dli_room_add with one more part, `stage` ("review" when left out, as every app before v24 expects).
drop function if exists public.dli_room_add(uuid, jsonb, text, jsonb, uuid);
create or replace function public.dli_room_add(class uuid, item jsonb, path text default null, notes jsonb default '[]'::jsonb,
                                               folder uuid default null, stage text default 'review') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_item jsonb := item;
  v_path text := nullif(btrim(coalesce(path, '')), '');
  v_notes jsonb := coalesce(notes, '[]'::jsonb);
  v_folder uuid := folder;
  v_stage text := coalesce(stage, 'review');
  v_id uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(me, class) then raise exception 'dli_not_your_class'; end if;
  if v_item is null or jsonb_typeof(v_item) <> 'object' or octet_length(v_item::text) > 4000
     or jsonb_typeof(v_notes) <> 'array' or octet_length(v_notes::text) > 120000
     or not private.dli_room_path_ok(class, v_path) or v_stage not in ('draft', 'viewable', 'review') then
    raise exception 'dli_bad_post';
  end if;
  if v_folder is not null and not exists (select 1 from public.dli_class_folders f where f.id = v_folder and f.class_id = class) then
    v_folder := null; -- (a folder removed meanwhile: the item goes to the top)
  end if;
  if (select count(*) from public.dli_class_posts p where p.sender = me and p.created_at > now() - interval '1 day') >= 100 then
    raise exception 'dli_post_limit';
  end if;
  if (select count(*) from public.dli_class_posts p where p.class_id = class) >= 300 then raise exception 'dli_room_full'; end if;
  insert into public.dli_class_posts (class_id, sender, item, path, notes, folder_id, stage)
  values (class, me, v_item, v_path, v_notes, v_folder, v_stage) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

-- (v15's call goes on working: the same as before, straight into review.)
create or replace function public.dli_post(class uuid, item jsonb, path text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  v_id := (public.dli_room_add(class, item, path, '[]'::jsonb, null, 'review')->>'id')::uuid;
  return jsonb_build_object('id', v_id, 'old', '[]'::jsonb);
end $$;

-- A teacher of the class moves an item to another stage. Draft and viewable go back and forth; review is final.
-- Answers the stage it is now in.
create or replace function public.dli_room_stage(post uuid, stage text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_class uuid;
  v_was text;
  v_stage text := stage;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select p.class_id, p.stage into v_class, v_was from public.dli_class_posts p where p.id = post;
  if v_class is null then raise exception 'dli_no_post'; end if;
  if not private.dli_teaches(me, v_class) then raise exception 'dli_not_your_class'; end if;
  if v_stage is null or v_stage not in ('draft', 'viewable', 'review') then raise exception 'dli_bad_stage'; end if;
  if v_was = 'review' and v_stage <> 'review' then raise exception 'dli_review_final'; end if;
  if v_was is distinct from v_stage then
    update public.dli_class_posts p set stage = v_stage, updated_at = now() where p.id = post;
  end if;
  return v_stage;
end $$;

-- A teacher of the class gives an audio or video item its shape: a list, one entry per line, of how long it is
-- and how many words it has (no words), 60,000 bytes at most; null takes it away. The app checks every entry.
create or replace function public.dli_room_shape(post uuid, shape jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_class uuid;
  v_shape jsonb := shape;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select p.class_id into v_class from public.dli_class_posts p where p.id = post;
  if v_class is null then raise exception 'dli_no_post'; end if;
  if not private.dli_teaches(me, v_class) then raise exception 'dli_not_your_class'; end if;
  if v_shape is not null and (jsonb_typeof(v_shape) <> 'array' or octet_length(v_shape::text) > 60000) then
    raise exception 'dli_bad_post';
  end if;
  update public.dli_class_posts p set shape = v_shape, updated_at = now() where p.id = post;
end $$;


-- ======================================================================= 6. teachers without a code
-- "I'm a DLI teacher", ticked: I am one. Answers dli_me().
create or replace function public.dli_become_teacher() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  insert into public.profiles (id) values (me) on conflict do nothing;
  insert into public.dli_teachers (user_id) values (me) on conflict do nothing;
  return public.dli_me();
end $$;

-- Start a class (20 each at most), with its DLI language if given. Whoever makes one is a teacher from then on.
-- Answers {id, name, code, staff_code, language}.
drop function if exists public.dli_create_class(text);
create or replace function public.dli_create_class(name text, language text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_name text := private.dli_name(name);
  v_lang text := nullif(btrim(coalesce(language, '')), '');
  v_id uuid;
  v_code text;
  v_staff text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if length(v_name) < 1 or length(v_name) > 60 or v_name ~ '[[:cntrl:]<>]' then raise exception 'dli_bad_name'; end if;
  if v_lang is not null and v_lang not in ('ar', 'zh', 'fa', 'fr', 'ko', 'ru', 'es') then raise exception 'dli_bad_language'; end if;
  if (select count(*) from public.dli_class_teachers t where t.user_id = me) >= 20 then raise exception 'dli_class_limit'; end if;
  insert into public.profiles (id) values (me) on conflict do nothing;
  insert into public.dli_teachers (user_id) values (me) on conflict do nothing;
  loop
    v_code := private.dli_code(6);
    v_staff := 'CO' || private.dli_code(8);
    exit when not exists (select 1 from public.dli_classes c where c.code = v_code or c.staff_code = v_staff);
  end loop;
  insert into public.dli_classes (name, code, staff_code, language) values (v_name, v_code, v_staff, v_lang) returning id into v_id;
  insert into public.dli_class_teachers (class_id, user_id) values (v_id, me);
  return jsonb_build_object('id', v_id, 'name', v_name, 'code', v_code, 'staff_code', v_staff, 'language', v_lang);
end $$;

-- A teacher of the class sets or changes its DLI language (null: none).
create or replace function public.dli_set_class_language(class uuid, language text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_lang text := nullif(btrim(coalesce(language, '')), '');
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(auth.uid(), class) then raise exception 'dli_not_your_class'; end if;
  if v_lang is not null and v_lang not in ('ar', 'zh', 'fa', 'fr', 'ko', 'ru', 'es') then raise exception 'dli_bad_language'; end if;
  update public.dli_classes c set language = v_lang where c.id = class;
end $$;

-- v10's code box, with one change: another teacher's class code ("CO…") makes whoever types it a teacher, instead
-- of answering "need_teacher" (no teacher code any more).
create or replace function public.dli_use_code(code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c text := private.dli_tidy(code);
  cfg private.dli_config%rowtype;
  cls public.dli_classes%rowtype;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.dli_tries t where t.user_id = me and t.at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('status', 'wait');
  end if;
  select * into cfg from private.dli_config limit 1;

  if length(c) = 23 and left(c, 3) = 'OWN' and cfg.owner_code_hash is not null and cfg.owner_code_until > now()
     and encode(sha256(convert_to(c, 'UTF8')), 'hex') = cfg.owner_code_hash then
    insert into public.profiles (id) values (me) on conflict do nothing;
    insert into private.dli_owners (user_id) values (me) on conflict do nothing;
    insert into public.dli_teachers (user_id) values (me) on conflict do nothing;
    update private.dli_config set owner_code_hash = null, owner_code_until = null where only_one;
    return jsonb_build_object('status', 'owner');
  end if;

  if length(c) = 15 and left(c, 3) = 'TCH' and cfg.teacher_code is not null and c = cfg.teacher_code then
    insert into public.profiles (id) values (me) on conflict do nothing;
    insert into public.dli_teachers (user_id) values (me) on conflict do nothing;
    return jsonb_build_object('status', 'teacher');
  end if;

  if length(c) = 10 and left(c, 2) = 'CO' then
    select * into cls from public.dli_classes k where k.staff_code = c;
    if found then
      if (select count(*) from public.dli_class_teachers t where t.class_id = cls.id) >= 10 then
        return jsonb_build_object('status', 'full');
      end if;
      insert into public.profiles (id) values (me) on conflict do nothing;
      insert into public.dli_teachers (user_id) values (me) on conflict do nothing;
      insert into public.dli_class_teachers (class_id, user_id) values (cls.id, me) on conflict do nothing;
      return jsonb_build_object('status', 'coteacher', 'class', cls.id, 'name', cls.name);
    end if;
  end if;

  if length(c) = 6 then
    select * into cls from public.dli_classes k where k.code = c;
    if found then
      if not exists (select 1 from public.dli_students s where s.user_id = me) then
        insert into private.dli_tries (user_id) values (me);
        return jsonb_build_object('status', 'need_student');
      end if;
      if exists (select 1 from public.dli_class_students s where s.class_id = cls.id and s.user_id = me) then
        return jsonb_build_object('status', 'joined', 'class', cls.id, 'name', cls.name);
      end if;
      if (select count(*) from public.dli_class_students s where s.class_id = cls.id) >= 60
         or (select count(*) from public.dli_class_students s where s.user_id = me) >= 10 then
        return jsonb_build_object('status', 'full');
      end if;
      insert into public.dli_class_students (class_id, user_id) values (cls.id, me);
      return jsonb_build_object('status', 'joined', 'class', cls.id, 'name', cls.name);
    end if;
  end if;

  insert into private.dli_tries (user_id) values (me);
  delete from private.dli_tries t where t.at < now() - interval '2 days';
  return jsonb_build_object('status', 'no');
end $$;


-- ======================================================================= 7. joining by code, in one step
-- The Class tab's code box (decision 6 A): the class code, and agreeing to share (the screen the app shows lists
-- what is shared; `wording` is its number). Someone who isn't a DLI student yet becomes one with the class's
-- language, or `language` when the class has none. Answers {status}:
--   "joined"          in the class (+ class, name)
--   "need_language"   the class has no language and none was given: ask, then call again (+ name)
--   "full"            the class has 60 students, or I am in 10 classes
--   "wait"            20 wrong codes today: try again tomorrow
--   "no"              not a class code
create or replace function public.dli_join_class(code text, language text default null, wording integer default 2) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c text := private.dli_tidy(code);
  v_lang text := nullif(btrim(coalesce(language, '')), '');
  v_wording integer := least(greatest(coalesce(wording, 2), 1), 1000);
  cls public.dli_classes%rowtype;
  stu public.dli_students%rowtype;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.dli_tries t where t.user_id = me and t.at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('status', 'wait');
  end if;
  if length(c) = 6 then
    select * into cls from public.dli_classes k where k.code = c;
  end if;
  if cls.id is null then
    insert into private.dli_tries (user_id) values (me);
    delete from private.dli_tries t where t.at < now() - interval '2 days';
    return jsonb_build_object('status', 'no');
  end if;
  select * into stu from public.dli_students s where s.user_id = me;
  v_lang := coalesce(stu.language, cls.language, v_lang);
  if v_lang is null or v_lang not in ('ar', 'zh', 'fa', 'fr', 'ko', 'ru', 'es') then
    return jsonb_build_object('status', 'need_language', 'name', cls.name);
  end if;
  if not exists (select 1 from public.dli_class_students s where s.class_id = cls.id and s.user_id = me)
     and ((select count(*) from public.dli_class_students s where s.class_id = cls.id) >= 60
          or (select count(*) from public.dli_class_students s where s.user_id = me) >= 10) then
    return jsonb_build_object('status', 'full');
  end if;
  perform public.dli_agree(v_lang, v_wording); -- (agreeing: a new student, or a newer wording; the language stays)
  insert into public.dli_class_students (class_id, user_id) values (cls.id, me) on conflict do nothing;
  return jsonb_build_object('status', 'joined', 'class', cls.id, 'name', cls.name);
end $$;


-- ======================================================================= 8. who may run what
-- Signed-in people only, never the signed-out public; each function checks the rest itself.
revoke all on function public.dli_classroom(uuid), public.dli_class_posts(uuid),
  public.dli_room_add(uuid, jsonb, text, jsonb, uuid, text), public.dli_post(uuid, jsonb, text),
  public.dli_room_stage(uuid, text), public.dli_room_shape(uuid, jsonb), public.dli_become_teacher(),
  public.dli_create_class(text, text), public.dli_set_class_language(uuid, text), public.dli_use_code(text),
  public.dli_join_class(text, text, integer) from public, anon;
grant execute on function public.dli_classroom(uuid), public.dli_class_posts(uuid),
  public.dli_room_add(uuid, jsonb, text, jsonb, uuid, text), public.dli_post(uuid, jsonb, text),
  public.dli_room_stage(uuid, text), public.dli_room_shape(uuid, jsonb), public.dli_become_teacher(),
  public.dli_create_class(text, text), public.dli_set_class_language(uuid, text), public.dli_use_code(text),
  public.dli_join_class(text, text, integer) to authenticated;

-- Tell the API about the new functions straight away.
notify pgrst, 'reload schema';

select 'v24 DLI class content: in place' as result,
       (select count(*) from public.dli_class_posts p where p.stage = 'review') as items_open,
       (select count(*) from public.dli_classes) as classes;
