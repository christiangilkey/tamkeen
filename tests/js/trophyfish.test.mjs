// The trophy fish at the pier (prototype "trophy_fish": game/trophy.js, game/trophy-ui.js, yard.js TROPHY_POST,
// supabase/v21-trophy-fish.sql). The owner, 2026-11-28: "Show to everyone signed in, no settings switch", and "ensure
// that it shows the sprite of the fish that actually got caught".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { FISH, TIER_GROWTH } from "../../web/js/game/fishdata.js";
import { hangAt, readTrophy, trophyFromBoard } from "../../web/js/game/trophy.js";
import { TROPHY_DECK, TROPHY_POST, YARD_WALK, yardBlocked, yardMap } from "../../web/js/game/yard.js";
import { cellKey } from "../../web/js/game/room.js";
import { publicAquarium } from "../../web/js/game/fishing.js";
import { weekNumber } from "../../web/js/game/rules.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const SQL = read("supabase/v21-trophy-fish.sql");
const SELF = read("supabase/test_rls_trophy_fish.sql");
const UI = read("web/js/game/trophy-ui.js");
const HAB = read("web/js/game/habitat.js");

test("released for everyone in v0.79.2, with its SQL file and a self-test that rolls itself back", () => {
  assert.equal(PROTOTYPES.trophy_fish.released, true);
  assert.match(PROTOTYPES.trophy_fish.name, /v21-trophy-fish\.sql/);
  assert.match(SELF, /raise exception 'RESULTS ok=% bad=\[%\]'/);
  assert.match(read("CLAUDE.md"), /v21-trophy-fish\.sql/, "a row in the access matrix");
});

test("the SQL: every fish kind and its longest Common length exactly as the game has them; the growth per tier the game's", () => {
  const rows = [...SQL.matchAll(/\('([a-z_]+)', (\d+(?:\.\d+)?)\)/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(rows, FISH.map((f) => [f.id, f.cm[1]]), "update supabase/v21-trophy-fish.sql (and re-run it) when fishdata.js FISH changes");
  assert.equal(TIER_GROWTH, 0.06);
  assert.match(SQL, /round\(k\.longest \* \(1 \+ 0\.06 \* \(g\.aquarium->'best'->>'t'\)::numeric\), 1\) \+ 0\.05/, "no longer than it can grow at its tier");
  assert.match(SQL, /= floor\(\(g\.aquarium->'best'->>'t'\)::numeric\)/, "a whole tier step");
  const longest = Math.max(...FISH.map((f) => Math.round(f.cm[1] * (1 + TIER_GROWTH * 9) * 10) / 10));
  assert.ok(longest > 1000 && longest <= 1300, `the longest fish (${longest} cm) fits the lifted check`);
  assert.match(SQL, /\(f->>'cm'\)::numeric > 1300 then return false/);
});

test("the SQL: everyone signed in, usernames only, blocked either way left out, nothing to read directly", () => {
  assert.match(SQL, /create or replace function public\.trophy_fish\(p_week integer\) returns jsonb\s+language plpgsql stable security definer set search_path = ''/);
  assert.match(SQL, /if me is null then raise exception 'Not signed in'/);
  assert.match(SQL, /\(g\.user_id = me or not private\.blocked_between\(me, g\.user_id\)\)/);
  assert.match(SQL, /p\.username is not null/);
  assert.match(SQL, /return jsonb_build_object\('username', c\.username, 'me', c\.user_id = me, 'sp', c\.sp, 't', c\.t::int, 'cm', c\.cm\);/, "username and the fish, nothing else");
  const CODE = SQL.replace(/--[^\n]*/g, ""); // (the code, without its plain-words comments)
  assert.doesNotMatch(CODE, /email|create policy/i);
  assert.match(SQL, /revoke all on function public\.trophy_fish\(integer\) from public, anon;\s+grant execute on function public\.trophy_fish\(integer\) to authenticated;/);
  assert.match(SQL, /revoke all on table private\.fish_kinds from public, anon, authenticated;/);
  for (const m of SQL.matchAll(/\b(update|delete)\b[^;]*;/gi)) {
    if (/^update set/i.test(m[0]) || /do update/i.test(m[0]) || /^delete/i.test(m[0])) assert.match(m[0], /\bwhere\b/i, `with a WHERE: ${m[0].slice(0, 80)}`);
  }
  assert.doesNotMatch(CODE, /switch|show_name|hidden/i, "no settings switch (the owner's choice)");
});

test("the server's answer, checked: the exact fish; an unknown kind is no fish at all (the empty hook); lengths in range", () => {
  assert.deepEqual(readTrophy({ username: "riverfox", me: false, sp: "sturgeon", t: 6, cm: 290 }),
    { username: "riverfox", me: false, fish: { sp: "sturgeon", t: 6, cm: 290 }, pond: "Lily pond", everyone: true });
  assert.equal(readTrophy({ username: "a", sp: "made_up_fish", t: 2, cm: 40 }), null, "never another fish in its place");
  assert.equal(readTrophy({ username: "", sp: "koi", t: 1, cm: 40 }), null);
  assert.equal(readTrophy(null), null);
  assert.equal(readTrophy({ username: "a", sp: "koi", t: 0, cm: 500 }).fish.cm, 60, "no longer than a koi grows");
  assert.equal(readTrophy({ username: "a", sp: "koi", t: 99, cm: 5 }).fish.t, 9);
  assert.deepEqual(Object.keys(readTrophy({ username: "a", sp: "koi", t: 0, cm: 5, id: "x", email: "y" })).sort(), ["everyone", "fish", "me", "pond", "username"]);
  assert.match(UI, /more\.querySelector\("\.champ-name"\)\.textContent = tr\.username;/, "a username is shown as text, never as HTML");
  assert.equal(readTrophy({ username: "me", me: true, sp: "koi", t: 0, cm: 5 }).me, true);
});

test("before v21: my friends' biggest catch this week stands in (the fishing board's first)", () => {
  const now = new Date(2026, 10, 25, 12);
  const week = weekNumber(now);
  const aq = (best, w = week) => ({ tank: [], week: w, best, dex: 0 });
  const rows = [
    { id: "me", name: "You", me: true, aquarium: aq({ sp: "pike", t: 2, cm: 70 }) },
    { id: "a", name: "ana", aquarium: aq({ sp: "sturgeon", t: 1, cm: 150 }) },
    { id: "b", name: "bo", aquarium: aq({ sp: "marlin", t: 3, cm: 300 }, week - 1) }, // (last week: not this week's)
  ];
  assert.deepEqual(trophyFromBoard(rows, now), { username: "ana", me: false, fish: { sp: "sturgeon", t: 1, cm: 150 }, pond: "Lily pond", everyone: false });
  assert.equal(trophyFromBoard([], now), null);
  assert.equal(trophyFromBoard(null, now), null);
  // (what my own app sends is what the board and the server read: publicAquarium's this-week best)
  assert.deepEqual(Object.keys(publicAquarium({ fishing: { week: { n: week, best: null }, tank: [] } }, now)).sort(), ["best", "dex", "tank", "week"]);
});

test("the post and the card take the sprite from the stored kind and tier: the very fish caught, never a stand-in", () => {
  assert.match(UI, /fishSprite\(fish\.sp, fish\.t\)\.then\(\(sprite\) =>/, "the hook: the catch's own sprite (its tier's edge too)");
  assert.match(UI, /fig\.prepend\(fishPicture\(tr\.fish\.sp, tr\.fish\.t, 4\)\);/, "the card: the same fish, 4x");
  assert.match(UI, /if \(s\.kind === "trophy" && hanging && hanging\.key === `\$\{s\.trophy\.fish\.sp\}\|\$\{s\.trophy\.fish\.t\}`\)/, "drawn only for the catch it was made from");
  for (const f of FISH) assert.ok(!new RegExp(`["'\`]${f.id}["'\`]`).test(UI), `no fish named in the drawing code: ${f.id}`);
  assert.match(UI, /state = trophy \? \{ kind: "trophy", trophy \} : \{ kind: caught \? "unknown" : "none", trophy: null \};/, "a kind this device lacks: the empty hook");
  const at = hangAt(TROPHY_POST.hook, 26, 18);
  assert.deepEqual(at, { x: TROPHY_POST.hook.x - 9, y: TROPHY_POST.hook.y, w: 18, h: 26 }, "head up, its mouth's middle on the hook");
});

test("the pier reaches inland only with the prototype: a deck of planks, the post's foot in the way, the rest walked on", () => {
  const plain = yardMap(), trophy = yardMap(true);
  const at = (m, x, y) => m.tiles[y * m.cols + x];
  for (let y = TROPHY_DECK.y0; y <= TROPHY_DECK.y1; y++) {
    for (let x = TROPHY_DECK.x0; x <= TROPHY_DECK.x1; x++) {
      assert.equal(at(trophy, x, y), "bridge");
      assert.notEqual(at(plain, x, y), "bridge", "without the prototype the village is as before");
    }
  }
  assert.equal(yardMap(true), trophy, "made once");
  const key = (p) => cellKey(p, YARD_WALK);
  const blocked = yardBlocked(key, new Set(), true);
  assert.ok(blocked.has(key({ x: TROPHY_POST.tile.x * 16 + 8, y: TROPHY_POST.tile.y * 16 + 8 })), "the post's foot");
  assert.ok(!blocked.has(key(TROPHY_POST.front)), "where the creature stands to look");
  assert.ok(!yardBlocked(key).has(key({ x: TROPHY_POST.tile.x * 16 + 8, y: TROPHY_POST.tile.y * 16 + 8 })) || at(plain, 49, 4) !== "bridge");
  assert.match(HAB, /yardMap\(trophyOn\(\), boatOn\(\)(, trailOn\(\)(, coveOn\(\))?)?\)/); // (and the steam boat's pier, prototype "boat": boat.test.mjs)
  assert.match(HAB, /yardBlocked\(\(p\) => cellKey\(p, YARD_WALK_NOW\(\)\), blockedCells\((\[\.\.\.)?yardStanding\(\)(, \.\.\.circlePieces\(\)\])?, standWidth, YARD_WALK_NOW\(\)\), trophyOn\(\), boatOn\(\)(, trailOn\(\)(, coveOn\(\))?)?\)/);
  assert.match(HAB, /if \(trophyOn\(\)\) trophyScene\(out, \{ ctx, img: yimg \}\);/);
  assert.match(HAB, /else if \(inYard\(\) && trophyOn\(\) && trophyAt\(x, y\)\) \{/);
  assert.match(HAB, /if \(what === "trophy"\) \{ sfx\("tick"\); openTrophy\(\); return; \}/);
});

test("the post's picture: hand-drawn (its Aseprite source and plan kept), 32 x 48, where the yard says it stands", () => {
  const png = readFileSync(root("web/game-art/village/trophy_post.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [TROPHY_POST.w, TROPHY_POST.h]);
  assert.ok(existsSync(root("game/art-src/trophy/trophy_post.aseprite")));
  assert.match(read("game/art-src/trophy/plans/trophy_post.py"), /HOOK = \(24, 18\)/);
  assert.equal(TROPHY_POST.hook.x, TROPHY_POST.x + 24, "the hook's column in the picture");
  assert.equal(TROPHY_POST.foot, TROPHY_POST.y + TROPHY_POST.h - 1);
});

test("my biggest catch of the week is sent when it is caught, and the trophy post asks again (the owner, 2026-11-30)", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
  const pond = read("fishing-ui.js");
  // both ways a fish is landed (a pond question, a card answered beside the pond) send a new week's best
  assert.equal(pond.match(/\n {6}shareCatch\(got\);/g).length, 2);
  assert.match(pond, /const shareCatch = \(got\) => \{\n {4}if \(!got \|\| !got\.weekBest\) return;/, "only a catch that beats my week's record");
  assert.match(pond, /shareTimer = setTimeout\(\(\) => \{ import\("\.\/friends-game\.js"\)\.then\(\(m\) => m\.publishNow\(true\)\)/, "sent whatever was sent a moment ago");
  // once it is on the server, the post's answer is out of date
  assert.match(read("friends-game.js"), /if \(ok\) import\("\.\/trophy-ui\.js"\)\.then\(\(m\) => m\.trophyStale\(\)\)/);
  assert.match(read("trophy-ui.js"), /export function trophyStale\(\) \{ askedAt = 0; \}/);
});

test("the week's biggest catch is also a line on the Games screen's Aquarium card (the owner, 2026-11-30: he looked for it there)", () => {
  const ui = read("web/js/game/trophy-ui.js"), hab = read("web/js/game/habitat.js");
  // in words: who (me as "You"), the kind and its length; "no catch yet"; nothing when it can't be asked
  assert.match(ui, /export function trophyLine\(changed\) \{\n {2}if \(changed\) lineWatch = changed;\n {2}const s = trophyNow\(\);\n {2}if \(s\.kind === "none"\) return \{ none: true \};\n {2}if \(s\.kind !== "trophy"\) return null;/);
  assert.match(ui, /who: tr\.me \? t\("You"\) : tr\.username/);
  assert.match(ui, /for \(const f of listeners\) f\(state\); if \(lineWatch\) lineWatch\(\);/, "the card is painted again when the answer arrives");
  assert.match(hab, /const week = trophyOn\(\) \? trophyLine\(paintAquarium\) : null;/);
  assert.match(hab, /<span class="hud-aq-week" hidden><span class="hud-aq-week-k">Biggest catch this week<\/span>/);
  assert.match(hab, /<bdi class="hud-aq-who" translate="no"><\/bdi>/, "a name is never translated, and keeps its own direction");
  assert.match(hab, /<bdi class="hud-aq-long" dir="ltr" translate="no"><\/bdi>/, "a length reads left to right in every language (148 cm, never cm 148)");
  assert.match(hab, /<span class="hud-aq-none" hidden>No catch this week yet<\/span>/);
  // the line is filled in before the tank's "nothing changed" early return, and a late answer finds no card
  const paint = hab.slice(hab.indexOf("  function paintAquarium() {"), hab.indexOf('$("#g-aquarium").onclick'));
  assert.ok(paint.indexOf("trophyLine(paintAquarium)") < paint.indexOf("if (key === tankShown) return;"));
  assert.match(paint, /if \(!box\) return;/);
  assert.match(read("web/css/app.css"), /\.hud-aq-week\[hidden\], \.hud-aq-none\[hidden\] \{ display: none; \}/);
});
