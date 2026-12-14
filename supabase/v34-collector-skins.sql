-- Schema v34: the Word Collector's skins (prototype "adv_collector_skins"; game/ADVENTURE-COLLECTOR-LOOK.md part 2).
-- Run once in the Supabase SQL editor (safe to re-run), AFTER v8-safety.sql.
--
-- Five new colourings a creature may wear (web/js/game/data.js VARIANTS): inkbound, jarlight, unwritten, fogwalker,
-- sealed. The database checks every creature shared with friends (private.valid_creature: game profiles, gifts,
-- battles), and a colouring it doesn't know makes the whole row be refused. So this redefines that one check with the
-- five added; nothing else in it changes, and no table, rule or data is touched. Until it is run, a player wearing a
-- skin would fail to share their game card (only the owner's devices can, while the prototype is hidden).
--
-- THE OWNER'S PICKS (2026-12-13): the skins are won by beating the Word Collector in Adventure and any creature may
-- wear one, like Nocturne (S1 A). Cosmetic only: never sold, never a rank.

create or replace function private.valid_creature(c jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  e record;
begin
  if c is null or jsonb_typeof(c) <> 'object' or octet_length(c::text) > 2500 then return false; end if;
  if jsonb_typeof(c->'seed') is distinct from 'number' then return false; end if;
  if not coalesce((c->>'type') = any (private.game_types()), false) then return false; end if;
  if c ? 'growth' then
    if jsonb_typeof(c->'growth') <> 'number' then return false; end if;
    if (c->>'growth')::numeric < 0 or (c->>'growth')::numeric > 10 then return false; end if;
  end if;
  if c ? 'variant' and jsonb_typeof(c->'variant') <> 'null' then
    if not coalesce((c->>'variant') = any (array['twin', 'nocturne', 'champion', 'glyph', 'synth', 'holo', 'papercut', 'broadcast', 'molten', 'chorus',
                                                   'inkbound', 'jarlight', 'unwritten', 'fogwalker', 'sealed']), false) then return false; end if;
  end if;
  if c ? 'partnerHue' and jsonb_typeof(c->'partnerHue') not in ('number', 'null') then return false; end if;
  if c ? 'name' then
    if jsonb_typeof(c->'name') <> 'string' then return false; end if;
    if char_length(c->>'name') > 20 then return false; end if;
  end if;
  if c ? 'show' and jsonb_typeof(c->'show') <> 'null' then
    if jsonb_typeof(c->'show') <> 'string' then return false; end if;
    if (c->>'show') !~ '^[a-z_]{1,20}$' then return false; end if;
  end if;
  if c ? 'equipped' then
    if jsonb_typeof(c->'equipped') <> 'object' then return false; end if;
    for e in select key, value from jsonb_each(c->'equipped') loop
      if e.key !~ '^[a-z_]{1,20}$' or jsonb_typeof(e.value) <> 'string' then return false; end if;
      if (e.value #>> '{}') !~ '^[a-z0-9_/-]{1,60}$' then return false; end if;
    end loop;
  end if;
  if c ? 'loadout' then
    if jsonb_typeof(c->'loadout') <> 'array' then return false; end if;
    if jsonb_array_length(c->'loadout') > 8 then return false; end if;
    for e in select value from jsonb_array_elements(c->'loadout') loop
      if jsonb_typeof(e.value) <> 'string' then return false; end if;
      if (e.value #>> '{}') !~ '^[a-z_]{1,24}$' then return false; end if;
    end loop;
  end if;
  if c ? 'known' and jsonb_typeof(c->'known') <> 'number' then return false; end if;
  if c ? 'cards' and jsonb_typeof(c->'cards') <> 'number' then return false; end if;
  return true;
end $$;
