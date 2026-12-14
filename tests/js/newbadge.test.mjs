// The "New" badge on a Games-tab tile (web/js/newbadge.js; first on Battle, prototype "battle_new_badge"; the owner,
// 2026-12-14: "I want a 'new' icon on battles option in games tab").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BADGE_KEY, badgeWord, isNew, markNewSeen, newBadgeHtml } from "../../web/js/newbadge.js";
import { setDictionary, UI_LANGUAGE_CODES } from "../../web/js/i18n.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test("shows until opened once, then never again on that device", () => {
  const s = store();
  assert.equal(isNew("battle-2026-12", s), true);
  assert.match(newBadgeHtml("battle-2026-12", s), /class="new-badge"[^>]*data-new="battle-2026-12"[^>]*translate="no">New</);
  markNewSeen("battle-2026-12", null, s);
  assert.equal(isNew("battle-2026-12", s), false);
  assert.equal(newBadgeHtml("battle-2026-12", s), "");
});

test("a later \"new\" takes a new id and shows again; other badges are left alone", () => {
  const s = store();
  markNewSeen("battle-2026-12", null, s);
  assert.equal(isNew("battle-2027-03", s), true);
  assert.equal(isNew("fishing-2026-12", s), true);
});

test("opening it takes the badge out of the tile at once", () => {
  const removed = [];
  const badge = { remove: () => removed.push("battle-2026-12") };
  const tile = { querySelectorAll: (q) => { assert.equal(q, '.new-badge[data-new="battle-2026-12"]'); return [badge]; } };
  markNewSeen("battle-2026-12", tile, store());
  assert.deepEqual(removed, ["battle-2026-12"]);
});

test("storage that throws (private mode) doesn't break the tile", () => {
  const bad = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  assert.equal(isNew("x", bad), true);
  assert.doesNotThrow(() => markNewSeen("x", null, bad));
});

test("the word comes from its own key, not the plain \"New\" (that is \"new words\" in several languages)", () => {
  setDictionary({ New: "Nuevas", [BADGE_KEY]: "Nuevo" });
  assert.equal(badgeWord(), "Nuevo");
  setDictionary(null);
  assert.equal(badgeWord(), "New");
});

test("every app language has the badge's word", () => {
  for (const code of UI_LANGUAGE_CODES.filter((c) => c !== "en")) {
    const d = JSON.parse(read(`web/i18n/${code}.json`));
    assert.ok(d[BADGE_KEY], `${code} has no translation for the badge`);
  }
});

test("the Battle tile shows it (released by the owner, 2026-12-14), and marks it seen when tapped", () => {
  assert.equal(PROTOTYPES.battle_new_badge?.released, true);
  const src = read("web/js/game/habitat.js");
  assert.match(src, /tile\("battle", "battle", "Battle", feature\("battle_new_badge"\) \? newBadgeHtml\(BATTLE_NEW\) : ""\)/);
  // (its own listener, so the tile's onclick stays as sections.test reads it)
  assert.match(src, /if \(feature\("battle_new_badge"\)\) \$\("#g-battle"\)\.addEventListener\("click", \(\) => markNewSeen\(BATTLE_NEW, /);
});

test("the phone and web app bundles carry the helper (habitat.js imports it)", () => {
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/newbadge\.js"/);
});
