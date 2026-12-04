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
--   guests         a teacher's "Let guests join" switch makes the class code a web address
--                  (learntamkeen.com/join/CODE) anyone can open without an account (decisions 20-33): the server
--                  makes them a guest of that class only, with a random name ("Guest Falcon 12"), and gives their
--                  browser a secret pass (decision 42 B: no Supabase guest sign-in, nothing to turn on). The pass opens
--                  that class's classroom as a student sees it, and nothing else. No age question (decision 21 B, the
--                  owner's own exception to 16+). 60 guests a class, 20 new an hour, 20 wrong codes a day from one
--                  address. The link off stops new guests; those in stay until the teacher removes them.
--   battle words   the word folder ("words" item, shared) a teacher picks for class battles (decision 16 A). The
--                  battles themselves run between the two players' apps, like ranked, with no rating: nothing here.
--
-- WHO MAY DO WHAT (enforced here, not in the app)
--   a teacher of the class     add items at any stage, change their stage (draft <-> viewable, then review for
--                              good), give their shape, turn the guest link on and off, see and remove guests,
--                              pick the battle words; everything v17 allowed
--   a student of the class     see items that are viewable or in review; their files and notes as above
--   anyone signed in           become a teacher; make classes (20 each); join a class by its code
--   a guest (signed out)       with the class code, while the link is on: become a guest; with their pass: their
--                              class's classroom as a student sees it, a new random name, leave. Nothing else.
--   signed out                 nothing else
-- Nothing new about a student is stored. Words a student or guest saves for later stay on their device (3 A, 24 A).
-- About a guest: the random name, when they came and were last seen, and the hash of their pass. Wrong codes are
-- counted by the hash of the address they came from, kept two days.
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
alter table public.dli_classes add column if not exists guests_open boolean not null default false;
alter table public.dli_classes add column if not exists battle_post uuid references public.dli_class_posts(id) on delete set null;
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
-- One class's classroom as `person` sees it (`teach`: a teacher of it; a guest is (null, false)):
-- {folders, items: [{id, item, path, notes, shape, stage, folder, sender, mine, created_at, updated_at}], battle,
--  guests_open (teachers only)}. A teacher gets everything. A student or guest gets no drafts; `path` only when its
-- file is open to them, `notes` only at review (else []), `shape` from "viewable" on. `battle`: the word folder the
-- teacher picked for class battles (always one in review), or null.
create or replace function private.dli_room_view(class uuid, person uuid, teach boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'folders', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name) order by f.created_at, f.id), '[]'::jsonb)
                from public.dli_class_folders f where f.class_id = class),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'item', x.item,
                'path', case when teach or private.dli_stage_file_open(x.stage, x.item) then x.path end,
                'notes', case when teach or x.stage = 'review' then x.notes else '[]'::jsonb end,
                'shape', x.shape, 'stage', x.stage, 'folder', x.folder_id,
                'sender', case when x.sender is null then '' else private.dli_handle(x.sender) end,
                'mine', coalesce(x.sender = person, false), 'created_at', x.created_at, 'updated_at', x.updated_at)
                order by x.created_at desc, x.id), '[]'::jsonb)
              from (select * from public.dli_class_posts p where p.class_id = class and (teach or p.stage <> 'draft')
                    order by p.created_at desc limit 300) x),
    'battle', (select c.battle_post from public.dli_classes c where c.id = class),
    'guests_open', case when teach then (select c.guests_open from public.dli_classes c where c.id = class) end);
$$;
revoke all on function private.dli_room_view(uuid, uuid, boolean) from public, anon, authenticated;

-- The classroom of one of my classes (above).
create or replace function public.dli_classroom(class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not private.dli_member(me, class) then raise exception 'dli_not_your_class'; end if;
  return private.dli_room_view(class, me, private.dli_teaches(me, class));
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


-- ======================================================================= 8. class guests (decisions 20-33, 42 B)
-- A teacher turns on "Let guests join" for a class. Its code as a web address (learntamkeen.com/join/CODE) then
-- lets anyone in without an account: the server makes them a guest of that class only, with a random name
-- ("Guest Falcon 12", decision 22), and hands their browser a secret pass. The pass is kept here only as its
-- sha256, and every guest function below takes it: it opens that one class's classroom (as a student sees it) and
-- nothing else, since a guest is not a Supabase user at all (no sign-in, no switch to turn on in Supabase: 42 B).
-- No age question and no teacher vouching for it (decisions 21 B and 31 B, the owner's own exception to 16+).
-- Limits (30 B): 60 guests a class, 20 new guests an hour a class, 20 wrong codes a day from one address.
-- Turning the link off stops new guests; guests already in stay until the teacher removes them (25 C).
-- (the switch: dli_classes.guests_open, added in section 1)

create table if not exists private.dli_guests (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.dli_classes(id) on delete cascade,
  name       text not null check (length(name) between 1 and 40),
  pass_hash  text not null unique,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists dli_guests_class on private.dli_guests (class_id, created_at);
create table if not exists private.dli_guest_tries (
  who text not null,                          -- the sha256 of the address a wrong code came from, never the address
  at  timestamptz not null default now()
);
create index if not exists dli_guest_tries_who on private.dli_guest_tries (who, at);
alter table private.dli_guests enable row level security;
alter table private.dli_guest_tries enable row level security;
revoke all on private.dli_guests, private.dli_guest_tries from public, anon, authenticated;

-- The guest a pass belongs to (null: none, or removed). Notes that they were here.
create or replace function private.dli_guest_of(pass text) returns private.dli_guests
language plpgsql security definer set search_path = '' as $$
declare
  g private.dli_guests%rowtype;
begin
  if pass is null or length(pass) <> 64 then return null; end if;
  update private.dli_guests x set seen_at = now()
  where x.pass_hash = encode(sha256(convert_to(pass, 'UTF8')), 'hex')
  returning * into g;
  return g;
end $$;

-- A random guest name not yet used in the class: "Guest " + an animal + a number from 1 to 99.
create or replace function private.dli_guest_name(class uuid) returns text
language plpgsql volatile set search_path = '' as $$
declare
  animals constant text[] := array['Falcon', 'Otter', 'Fox', 'Heron', 'Lynx', 'Panda', 'Robin', 'Badger', 'Gecko',
    'Owl', 'Hare', 'Koala', 'Puffin', 'Bison', 'Crane', 'Dolphin', 'Ferret', 'Ibis', 'Jaguar', 'Lemur', 'Marten',
    'Newt', 'Ocelot', 'Quokka', 'Raven', 'Seal', 'Tapir', 'Wren', 'Yak', 'Zebra'];
  v text;
begin
  for i in 1 .. 50 loop
    v := 'Guest ' || animals[1 + floor(random() * array_length(animals, 1))::int] || ' ' || (1 + floor(random() * 99))::int;
    exit when not exists (select 1 from private.dli_guests g where g.class_id = class and g.name = v);
  end loop;
  return v;
end $$;

-- Where a request came from, hashed (the API passes the address on in x-forwarded-for).
create or replace function private.dli_asker() returns text
language sql stable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(nullif(btrim(split_part(
    coalesce(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ''), ',', 1)), ''), 'unknown'),
    'UTF8')), 'hex');
$$;

-- May a guest's browser read the class file `name`? Only a file of a class that has guests, used by an item
-- that is open to students (the same stages as above). The path itself (two random ids) only ever reaches a guest
-- through dli_guest_classroom, which needs their pass.
create or replace function private.dli_guest_file_open(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dli_class_posts p
                 where p.class_id = private.dli_class_of(split_part(name, '/', 1)) and p.path = name
                   and private.dli_stage_file_open(p.stage, p.item)
                   and exists (select 1 from private.dli_guests g where g.class_id = p.class_id));
$$;

revoke all on function private.dli_guest_of(text), private.dli_guest_name(uuid), private.dli_asker(),
  private.dli_guest_file_open(text) from public, anon, authenticated;
-- (the file rule runs as the guest's browser, the signed-out "anon" role, so it must be allowed to ask this one)
grant usage on schema private to anon;
grant execute on function private.dli_guest_file_open(text) to anon;

drop policy if exists "dli-class: guests read" on storage.objects;
create policy "dli-class: guests read" on storage.objects
  for select to anon
  using (bucket_id = 'dli-class' and private.dli_guest_file_open(name));

-- What a guest's browser keeps: {status, pass, guest: {id, name}, class: {id, name, language}}.
create or replace function private.dli_guest_card(g private.dli_guests, pass text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', 'joined', 'pass', pass, 'guest', jsonb_build_object('id', g.id, 'name', g.name),
    'class', (select jsonb_build_object('id', c.id, 'name', c.name, 'language', c.language)
              from public.dli_classes c where c.id = g.class_id));
$$;
revoke all on function private.dli_guest_card(private.dli_guests, text) from public, anon, authenticated;

-- The guest link, opened (anyone, no sign-in). Answers the card above, or {status}:
--   "closed"  the class doesn't let guests in (now)     "full"  60 guests already
--   "busy"    20 new guests this hour: try again later   "wait"  20 wrong codes today from here
--   "no"      not a class code
create or replace function public.dli_guest_join(code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c text := private.dli_tidy(code);
  v_who text := private.dli_asker();
  cls public.dli_classes%rowtype;
  v_pass text;
  g private.dli_guests%rowtype;
begin
  if (select count(*) from private.dli_guest_tries t where t.who = v_who and t.at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('status', 'wait');
  end if;
  if length(c) = 6 then
    select * into cls from public.dli_classes k where k.code = c;
  end if;
  if cls.id is null then
    insert into private.dli_guest_tries (who) values (v_who);
    delete from private.dli_guest_tries t where t.at < now() - interval '2 days';
    return jsonb_build_object('status', 'no');
  end if;
  if not cls.guests_open then return jsonb_build_object('status', 'closed', 'name', cls.name); end if;
  if (select count(*) from private.dli_guests x where x.class_id = cls.id) >= 60 then
    return jsonb_build_object('status', 'full');
  end if;
  if (select count(*) from private.dli_guests x where x.class_id = cls.id and x.created_at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('status', 'busy');
  end if;
  v_pass := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into private.dli_guests (class_id, name, pass_hash)
  values (cls.id, private.dli_guest_name(cls.id), encode(sha256(convert_to(v_pass, 'UTF8')), 'hex'))
  returning * into g;
  return private.dli_guest_card(g, v_pass);
end $$;

-- A guest coming back: their card again (without the pass), or {status: "gone"} when the teacher removed them.
create or replace function public.dli_guest_me(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.dli_guests%rowtype := private.dli_guest_of(pass);
begin
  if g.id is null then return jsonb_build_object('status', 'gone'); end if;
  return private.dli_guest_card(g, null) - 'pass';
end $$;

-- A guest rolls a new random name (decision 22 B). Answers the new name.
create or replace function public.dli_guest_rename(pass text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  g private.dli_guests%rowtype := private.dli_guest_of(pass);
  v text;
begin
  if g.id is null then raise exception 'dli_guest_gone'; end if;
  v := private.dli_guest_name(g.class_id);
  update private.dli_guests x set name = v where x.id = g.id;
  return v;
end $$;

-- The guest's classroom: what a student of the class sees (no drafts, files and notes by stage).
create or replace function public.dli_guest_classroom(pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g private.dli_guests%rowtype := private.dli_guest_of(pass);
begin
  if g.id is null then raise exception 'dli_guest_gone'; end if;
  return private.dli_room_view(g.class_id, null, false);
end $$;

-- A guest leaves the class for good (their pass stops working).
create or replace function public.dli_guest_leave(pass text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g private.dli_guests%rowtype := private.dli_guest_of(pass);
begin
  if g.id is not null then delete from private.dli_guests x where x.id = g.id; end if;
end $$;

-- A teacher of the class turns the guest link on or off.
create or replace function public.dli_set_guests(class uuid, allow boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(auth.uid(), class) then raise exception 'dli_not_your_class'; end if;
  update public.dli_classes c set guests_open = coalesce(allow, false) where c.id = class;
end $$;

-- A teacher of the class: its guests [{id, name, created_at, seen_at}], newest first.
create or replace function public.dli_class_guests(class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(auth.uid(), class) then raise exception 'dli_not_your_class'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'created_at', g.created_at,
            'seen_at', g.seen_at) order by g.created_at desc), '[]'::jsonb)
          from private.dli_guests g where g.class_id = class);
end $$;

-- A teacher of the class removes a guest (their pass stops working at once).
create or replace function public.dli_remove_guest(class uuid, guest uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(auth.uid(), class) then raise exception 'dli_not_your_class'; end if;
  delete from private.dli_guests g where g.class_id = class and g.id = guest;
end $$;


-- ======================================================================= 9. the class's battle words (16 A)
-- The word folder a teacher picks for class battles: one of the class's word folders ("words" items), shared
-- (in review, so its words and meanings are open to students). Null: none, and there are no class battles.
-- (kept in dli_classes.battle_post, added in section 1)

create or replace function public.dli_set_battle_words(class uuid, post uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.dli_teaches(auth.uid(), class) then raise exception 'dli_not_your_class'; end if;
  if post is not null and not exists (select 1 from public.dli_class_posts p where p.id = post and p.class_id = class
                                      and p.item->>'kind' = 'words' and p.stage = 'review') then
    raise exception 'dli_bad_battle_words';
  end if;
  update public.dli_classes c set battle_post = post where c.id = class;
end $$;


-- ======================================================================= 10. who may run what
-- Signed-in people only, never the signed-out public; each function checks the rest itself.
revoke all on function public.dli_classroom(uuid), public.dli_class_posts(uuid),
  public.dli_room_add(uuid, jsonb, text, jsonb, uuid, text), public.dli_post(uuid, jsonb, text),
  public.dli_room_stage(uuid, text), public.dli_room_shape(uuid, jsonb), public.dli_become_teacher(),
  public.dli_create_class(text, text), public.dli_set_class_language(uuid, text), public.dli_use_code(text),
  public.dli_join_class(text, text, integer), public.dli_set_guests(uuid, boolean), public.dli_class_guests(uuid),
  public.dli_remove_guest(uuid, uuid), public.dli_set_battle_words(uuid, uuid) from public, anon;
grant execute on function public.dli_classroom(uuid), public.dli_class_posts(uuid),
  public.dli_room_add(uuid, jsonb, text, jsonb, uuid, text), public.dli_post(uuid, jsonb, text),
  public.dli_room_stage(uuid, text), public.dli_room_shape(uuid, jsonb), public.dli_become_teacher(),
  public.dli_create_class(text, text), public.dli_set_class_language(uuid, text), public.dli_use_code(text),
  public.dli_join_class(text, text, integer), public.dli_set_guests(uuid, boolean), public.dli_class_guests(uuid),
  public.dli_remove_guest(uuid, uuid), public.dli_set_battle_words(uuid, uuid) to authenticated;
-- The guest functions are the only ones anyone may run without signing in: each needs a class code or a guest's
-- pass, and opens one class's classroom only.
revoke all on function public.dli_guest_join(text), public.dli_guest_me(text), public.dli_guest_rename(text),
  public.dli_guest_classroom(text), public.dli_guest_leave(text) from public;
grant execute on function public.dli_guest_join(text), public.dli_guest_me(text), public.dli_guest_rename(text),
  public.dli_guest_classroom(text), public.dli_guest_leave(text) to anon, authenticated;

-- Tell the API about the new functions straight away.
notify pgrst, 'reload schema';

select 'v24 DLI class content: in place' as result,
       (select count(*) from private.dli_guests) as guests,
       (select count(*) from public.dli_class_posts p where p.stage = 'review') as items_open,
       (select count(*) from public.dli_classes) as classes;
