// Nobody loses a creature when a new version comes (Chris, 2026-12-30: "we need to make sure that the people playing
// won't lose their creatures when we switch over"). Saves made by the published v0.99.11 and by older versions
// (tests/fixtures/live_saves.json) go through the newest code; what they hold must come out the same. Also: a device
// still on an older version, taking turns with a new one; and the copy laid beside the save before the first write.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { normalize } from "../../web/js/game/rules.js";
import { resolve, stamp } from "../../web/js/game/merge.js";
import { beastOf, newGenome } from "../../web/js/game/genome.js";
import { ITEMS, TYPE_IDS, canWear } from "../../web/js/game/data.js";
import { cleanRun } from "../../web/js/game/adventure.js";

const { saves } = JSON.parse(readFileSync(new URL("../fixtures/live_saves.json", import.meta.url), "utf8"));
const clone = (v) => JSON.parse(JSON.stringify(v));
const live = Object.entries(saves).filter(([k]) => k.startsWith("v0.99.11"));
const old = Object.entries(saves).filter(([k]) => !k.startsWith("v0.99.11"));

for (const [name, save] of live) {
  test(`read and saved again, nothing in it changes: ${name}`, () => {
    assert.deepEqual(clone(normalize(clone(save))), save);
    const run = save.advRun;
    if (run && !run.over) for (const [k, v] of Object.entries(run)) assert.deepEqual(cleanRun(run)[k], v, `the run's ${k}`);
  });
}

for (const [name, save] of old) {
  test(`an old save keeps its creatures, XP, coins and things: ${name}`, () => {
    const now = normalize(clone(save));
    const was = save.roster || [save.creature];
    assert.equal(now.roster.length, was.length);
    was.forEach((c, i) => {
      for (const k of ["seed", "type", "name"]) assert.equal(now.roster[i][k], c[k], k);
      assert.equal(now.roster[i].growth, c.growth);
      assert.deepEqual(now.roster[i].equipped, c.equipped || {});
    });
    for (const k of ["xp", "coins", "streak"]) assert.equal(now[k], save[k], k);
    for (const id of save.owned || []) assert.ok(now.owned.includes(id), id);
  });
}

test("what each kind wears stays saved, also where its new look can't show it (the Firefly has grown wings)", () => {
  const back = ITEMS.find((i) => i.slot === "back"), shirt = ITEMS.find((i) => i.slot === "shirt"), seen = new Map();
  for (let s = 1; seen.size < 18; s++) for (const t of TYPE_IDS) { const g = newGenome(s, t); if (!seen.has(beastOf(g).id)) seen.set(beastOf(g).id, g); }
  const WINGED = ["chick", "dragon_whelp", "griffin", "winged_fox"]; // (these wore nothing on their backs in v0.99.11)
  for (const [kind, g] of seen) {
    Object.assign(g, { growth: 0.6, equipped: { shirt: shirt.id, ...(WINGED.includes(kind) ? {} : { back: back.id }) } });
    const want = clone(g.equipped);
    assert.deepEqual(normalize({ ...clone(live[0][1]), roster: [g] }).roster[0].equipped, want, kind);
  }
  assert.equal(canWear("firefly", back), false, "it just doesn't show");
  const chick = { ...clone(seen.get("chick")), equipped: { back: back.id } };
  assert.deepEqual(normalize({ ...clone(live[0][1]), roster: [chick] }).roster[0].equipped, {}, "wings of its own from the start: back in the bag, as ever");
});

/** What v0.99.11 leaves out when it combines two copies or writes the Item book. */
const asOldDevice = (g) => {
  const out = clone(g);
  for (const c of out.roster) { delete c.cw; delete c.halo; }
  delete out.cardBack;
  if (out.adventure) { delete out.adventure.chains; delete out.adventure.items.jamshids_cup; }
  return stamp(Object.assign(out, { updated_at: out.updated_at + 50, coins: out.coins + 5 }), "old-phone");
};
test("a device on the old version saved last: what it doesn't know is put back, the rest is its own", () => {
  const mine = clone(saves[Object.keys(saves).find((k) => /collection/.test(k))]);
  Object.assign(mine.roster[3], { cw: 1798680000, halo: "ar" });
  mine.cardBack = { id: "x", at: 5 };
  mine.adventure.items.jamshids_cup = 2; mine.adventure.chains = { fire: 1 };
  stamp(mine, "new-phone");
  const theirs = asOldDevice(mine);
  for (const [a, b] of [[mine, theirs], [theirs, mine]]) {
    const { keep, state } = resolve(clone(a), clone(b));
    assert.equal(keep, "merged");
    assert.equal(state.roster[3].cw, 1798680000); assert.equal(state.roster[3].halo, "ar");
    assert.deepEqual(state.cardBack, mine.cardBack);
    assert.equal(state.adventure.items.jamshids_cup, 2); assert.deepEqual(state.adventure.chains, { fire: 1 });
    assert.equal(state.coins, mine.coins + 5, "the old device's coins, once");
    assert.equal(state.roster.length, mine.roster.length);
    assert.equal(resolve(clone(state), clone(theirs)).keep, "mine", "then they agree");
    assert.equal(resolve(clone(mine), clone(state)).keep, "theirs");
  }
  const off = clone(mine); off.roster[3].halo = ""; stamp(off, "new-phone");
  assert.equal(resolve(mine, off).keep, "theirs", "letters taken off stay off");
  assert.equal(resolve(mine, off).state.roster[3].halo, "");
});
test("an Item book is kept from both of two copies played apart", () => {
  const base = clone(live[1][1]); stamp(base, "a");
  const x = clone(base), y = clone(base);
  x.xp += 100; x.adventure = { ...x.adventure, items: { thorn_vest: 1 } }; stamp(x, "a");
  y.adventure = { ...y.adventure, items: { glass_lantern: 3 }, runs: 7 }; stamp(y, "b");
  const { keep, state } = resolve(x, y);
  assert.equal(keep, "merged");
  assert.deepEqual(state.adventure.items, { thorn_vest: 1, glass_lantern: 3 });
  assert.equal(state.adventure.runs, 7);
});

// ---------- the copy laid beside the save (mobile/src/js/store.js) ----------
register(`data:text/javascript,${encodeURIComponent(`
import { existsSync } from "node:fs";
export async function resolve(spec, ctx, next) {
  const page = /\\?page=\\d+$/.exec(ctx.parentURL || "");
  if (!page || !spec.startsWith(".")) return next(spec, ctx);
  let url = new URL(spec, ctx.parentURL);
  if (!existsSync(url)) url = new URL(url.href.replace("/mobile/src/js/", "/web/js/"));
  return next(url.href + page[0], ctx);
}`)}`);
let disk = new Map(), fullFor = "";
globalThis.indexedDB = { open() {
  const transaction = () => { const tx = {}, work = [];
    const ask = (fn) => { const req = {}; work.push(() => { req.result = fn(); req.onsuccess?.(); }); return req; };
    tx.objectStore = () => ({ get: (k) => ask(() => structuredClone(disk.get(k))), put: (v, k) => ask(() => { if (k === fullFor) throw new Error("disk full"); disk.set(k, structuredClone(v)); }) });
    setTimeout(() => { const before = new Map(disk); try { while (work.length) work.shift()(); tx.oncomplete(); } catch (e) { disk = before; tx.error = e; tx.onabort(); } });
    return tx; };
  const req = { result: { transaction } }; queueMicrotask(() => req.onsuccess()); return req;
} };
let pages = 0;
const open = async () => { const s = await import(`../../mobile/src/js/store.js?page=${++pages}`); await s.loadSettings(); return s; };

test("before the new version writes anything, the game is laid beside itself, once", async () => {
  const save = live[1][1];
  disk = new Map([["settings", { welcome_seen: true, study_language: "ar", game_state: save }]]);
  const s = await open();
  assert.deepEqual(disk.get(s.GAME_BEFORE).game, save);
  await s.saveSettingsPatch({ game_state: { ...save, coins: 1 } });
  await open();
  assert.deepEqual(disk.get(s.GAME_BEFORE).game, save, "a later start never replaces it");
  assert.equal(disk.get("settings").game_state.coins, 1);
});
test("no room for the copy: the app opens and the game is as it was", async () => {
  disk = new Map([["settings", { welcome_seen: true, study_language: "ar", game_state: live[1][1] }]]);
  fullFor = "game_before_v1";
  const warn = console.warn; console.warn = () => {};
  const s = await open();
  console.warn = warn; fullFor = "";
  assert.deepEqual(s.settings.game_state, live[1][1]);
  assert.deepEqual(disk.get("settings").game_state, live[1][1]);
});
test("a game that can't be read is kept as it is", async () => {
  disk = new Map([["settings", { welcome_seen: true, study_language: "ar", game_state: { xp: 900 } }]]);
  const s = await open();
  assert.deepEqual(disk.get(s.GAME_UNREAD).game, { xp: 900 });
  assert.equal(disk.get(s.GAME_BEFORE), undefined);
});
