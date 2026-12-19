// Settings → Reset Tamkeen on the phones and in the web app (mobile/src/js/reset.js, store.js; the card and question
// are web/js/components/resetapp.js). It used to do nothing: the page that made the reset still held the old settings
// in memory, opened the welcome page, and saved them, which counted as "finished the first screens", so everything
// came back at once (2026-12-19). Run with a small stand-in for the browser's storage that commits a whole step or
// none of it, as IndexedDB does. Each "page" below is a fresh copy of the app's modules, as after a reload.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { KEYS, SECRETS, TIMES, keysFromSettings, takeKeys, withoutSecrets } from "../../web/js/aikeys.js";

// The phone's files and the shared ones sit in one folder in the built app; here the shared ones are found in web/js.
// A page's "?page=3" is carried on to everything it loads, so each page has modules of its own.
register(`data:text/javascript,${encodeURIComponent(`
import { existsSync } from "node:fs";
export async function resolve(spec, ctx, next) {
  const page = /\\?page=\\d+$/.exec(ctx.parentURL || "");
  if (!page || !spec.startsWith(".")) return next(spec, ctx);
  let url = new URL(spec, ctx.parentURL);
  if (!existsSync(url)) url = new URL(url.href.replace("/mobile/src/js/", "/web/js/"));
  return next(url.href + page[0], ctx);
}`)}`);

// ---------- the browser's storage ----------
let disk = new Map(); // "store/key" → value, what is really saved
const copy = (v) => (v === undefined ? undefined : structuredClone(v));
let queue = Promise.resolve();
function transaction(_, mode) {
  const tx = { error: null };
  const work = [];
  let aborted = false;
  const draft = { at: null };
  const ask = (fn) => {
    const req = {};
    work.push(() => { req.result = fn(); if (req.onsuccess) req.onsuccess(); });
    return req;
  };
  tx.objectStore = (name) => ({
    get: (k) => ask(() => copy(draft.at.get(`${name}/${k}`))),
    put: (v, k) => { if (failOn(k)) return ask(() => { throw new Error("disk full"); }); const kept = copy(v); return ask(() => { draft.at.set(`${name}/${k}`, kept); }); },
    delete: (k) => ask(() => { draft.at.delete(`${name}/${k}`); }),
  });
  queue = queue.then(async () => {
    draft.at = new Map(disk);
    await null;
    try { while (work.length) work.shift()(); } catch (e) { aborted = true; tx.error = e; }
    if (aborted) { if (tx.onabort) tx.onabort(); return; }
    if (mode === "readwrite") disk = draft.at;
    if (tx.oncomplete) tx.oncomplete();
  });
  return tx;
}
let failOn = () => false;
globalThis.indexedDB = { open() { const req = { result: { transaction } }; queueMicrotask(() => req.onsuccess()); return req; } };
const kept = (key) => disk.get(`kv/${key}`);

// ---------- a page of the app ----------
let reloads = 0;
globalThis.location = { reload() { reloads += 1; } };
let pages = 0;
async function openPage() {
  const n = `?page=${++pages}`;
  const store = await import(`../../mobile/src/js/store.js${n}`);
  const reset = await import(`../../mobile/src/js/reset.js${n}`);
  await reset.loadParked();
  await store.loadSettings();
  await store.loadLibrary();
  // (app.js saveSettings: what a save does besides writing)
  const save = async (values) => {
    if (store.hasStartedOver()) return store.settings;
    const s = await store.saveSettingsPatch(values);
    if (reset.parked() && await reset.maybeRestore(s)) location.reload();
    return s;
  };
  return { store, reset, save };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// A made-up key for each place one can be pasted, and the two other things saved beside them.
const DUMMIES = Object.fromEntries(SECRETS.map((name) => [name, `DUMMY-${name}`]));
/** Every place in the browser's storage that still holds a made-up key. */
const placesWithKeys = () => [...disk].filter(([, value]) => /DUMMY-/.test(JSON.stringify(value) || "")).map(([place]) => place);

async function usedApp() {
  disk = new Map();
  reloads = 0;
  failOn = () => false;
  const page = await openPage();
  Object.assign(page.store.lib, { vocab: [{ uid: "w1", word: "uno" }, { uid: "w2", word: "dos" }], episodes: [{ uid: "e1", title: "Episode" }] });
  await page.store.kv.set("library", page.store.lib);
  await page.save({ welcome_seen: true, onboarded: true, study_language: "es", ui_language: "en", signed_in: true,
    google_email: "someone@example.com", ...DUMMIES, tts_region_azure: "eastus", theme: "dark",
    [TIMES]: Object.fromEntries([...SECRETS, "tts_region_azure"].map((name) => [name, 1000])),
    game_state: { xp: 900, roster: [{ id: "c1", seed: 7, xp: 900 }], updated_at: 5 } });
  return page;
}

async function assertNew(why) {
  const { store } = await openPage();
  const s = store.settings;
  assert.equal(store.lib.vocab.length + store.lib.episodes.length, 0, `${why}: words and library gone`);
  assert.ok(!s.signed_in && !s.google_email, `${why}: signed out`);
  assert.deepEqual(Object.keys(s).filter((k) => /_key_/.test(k) && s[k]), [], `${why}: no keys`);
  assert.ok(!s.welcome_seen && !s.onboarded && !s.study_language, `${why}: the first screens come`);
  assert.ok(!s.game_state, `${why}: no creature yet`);
}

test("a reset starts as new, and stays so after the page opens again", async () => {
  const page = await usedApp();
  await page.reset.parkAll();
  await assertNew("at once");
  await assertNew("opened again");
  assert.equal(kept("parked:library").vocab.length, 2, "nothing is deleted: it is set aside");
});

test("what the old page still saves after the reset never brings anything back", async () => {
  const page = await usedApp();
  page.store.lib.vocab.push({ uid: "w3", word: "tres" });
  page.store.saveLibrary(); // a save still waiting when Reset is pressed: it goes into what is set aside
  await page.reset.parkAll();
  assert.equal(kept("parked:library").vocab.length, 3);
  // The welcome page opening with the old settings, the game, a sync and the library, all a moment later:
  await page.save({ welcome_seen: true });
  await page.save({ game_state: { xp: 901 } });
  await page.store.saveSettingsPatch({ signed_in: true });
  await page.store.kv.set("drive_files", { a: 1 });
  page.store.saveLibrary();
  await wait(300);
  await assertNew("after late saves");
  assert.ok(kept("parked"), "still set aside");
});

test("another tab that was open during the reset saves nothing, and opens again", async () => {
  const page = await usedApp();
  const other = await openPage();
  await page.reset.parkAll();
  await other.save({ haptics: false });
  await other.store.kv.set("library", other.store.lib);
  assert.ok(reloads >= 1, "the other tab opens again");
  await assertNew("after the other tab's save");
});

test("if it can't be set aside, nothing is changed", async () => {
  const page = await usedApp();
  failOn = (k) => k === "parked:drive_files";
  await assert.rejects(page.reset.parkAll(), /nothing was reset/);
  failOn = () => false;
  assert.equal(page.reset.parked(), false);
  const again = await openPage();
  assert.equal(again.store.lib.vocab.length, 2);
  assert.ok(again.store.settings.signed_in);
  for (const name of SECRETS) assert.equal(again.store.settings[name], DUMMIES[name], `${name} is still there`);
  await page.save({ theme: "light" });
  assert.equal(kept("settings").theme, "light", "and the page goes on saving");
});

test("finishing the first screens brings everything back, with what was chosen, saved and earned meanwhile", async () => {
  await (await usedApp()).reset.parkAll();
  const page = await openPage();
  await page.save({ welcome_seen: true, study_language: "fr", game_state: { xp: 10, roster: [{ id: "n1", seed: 9, xp: 10 }], updated_at: 9 } });
  assert.ok(page.reset.parked(), "not yet: the questions aren't answered");
  page.store.lib.vocab.push({ uid: "new", word: "un" });
  page.store.saveLibrary();
  await page.save({ onboarded: true });
  assert.equal(reloads, 1);
  const { store, reset } = await openPage();
  assert.equal(reset.parked(), false);
  assert.deepEqual(store.lib.vocab.map((w) => w.uid).sort(), ["new", "w1", "w2"]);
  assert.equal(store.lib.episodes.length, 1);
  assert.equal(store.settings.study_language, "fr");
  assert.equal(store.settings.theme, "dark");
  assert.equal(store.settings.tts_region_azure, "eastus");
  assert.ok(store.settings.game_state.xp >= 900 && store.settings.game_state.roster.some((c) => c.id === "c1"), "the old game is never replaced by the new egg");
  assert.ok(!store.settings.signed_in && !store.settings.google_email, "nobody is signed in again without asking");
  assert.ok(kept("reset-backup:library"), "a copy is kept");
});

test("the pasted keys are deleted everywhere: after the reset, after the first screens, and opened again", async () => {
  const page = await usedApp();
  assert.deepEqual(placesWithKeys(), ["kv/settings"], "the keys were saved to begin with");
  await page.reset.parkAll();
  assert.deepEqual(placesWithKeys(), [], "after the reset");
  const fresh = await openPage();
  assert.deepEqual(placesWithKeys(), [], "opened again");
  await fresh.save({ welcome_seen: true, onboarded: true, study_language: "es" });
  assert.deepEqual(placesWithKeys(), [], "after the first screens");
  const back = await openPage();
  assert.deepEqual(placesWithKeys(), [], "and opened once more");
  for (const name of SECRETS) assert.ok(!back.store.settings[name], `${name} is empty`);
  assert.ok(kept("reset-backup:settings"), "(the safety copy is there, without them)");
  assert.deepEqual(back.store.lib.vocab.map((w) => w.word).sort(), ["dos", "uno"], "the words came back");
  assert.equal(back.store.settings.theme, "dark", "and the settings");
});

test("a key pasted after the reset is kept when the library comes back", async () => {
  await (await usedApp()).reset.parkAll();
  const page = await openPage();
  await page.save({ llm_key_gemini: "pasted-again" });
  await page.save({ welcome_seen: true, onboarded: true, study_language: "es" });
  const { store } = await openPage();
  assert.equal(store.settings.llm_key_gemini, "pasted-again");
  assert.ok(!store.settings.llm_key_claude);
  assert.deepEqual(placesWithKeys(), []);
});

test("the deleted keys are never deleted from Google Drive or other devices", async () => {
  await (await usedApp()).reset.parkAll();
  await (await openPage()).save({ signed_in: true });
  const { store } = await openPage();
  const mine = keysFromSettings(store.settings);
  for (const name of SECRETS) assert.ok(!(name in mine), `${name}: this device says nothing about it`);
  assert.ok(mine.tts_region_azure.at > 0, "what isn't a key still says when it changed");
  const drive = Object.fromEntries(SECRETS.map((name) => [name, { value: "from-drive", at: 1000 }]));
  const taken = takeKeys(store.settings, drive);
  for (const name of SECRETS) assert.equal(taken[name], "from-drive", `${name}: Drive's copy wins`);
});

test("what an older version set aside comes back as it was, keys too", async () => {
  await (await usedApp()).reset.parkAll();
  disk.set("kv/parked:settings", { ...kept("parked:settings"), ...DUMMIES });
  await (await openPage()).save({ welcome_seen: true, onboarded: true, study_language: "es" });
  const { store } = await openPage();
  assert.equal(store.settings.llm_key_claude, DUMMIES.llm_key_claude);
  assert.equal(store.lib.vocab.length, 2);
});

test("every setting that holds a pasted key is one the reset deletes, on the computer too", () => {
  const named = (text) => [...new Set(text.match(/\b[a-z]+_key_[a-z]+\b/g))].sort();
  const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  const listed = [...SECRETS].sort();
  assert.deepEqual(KEYS.filter((k) => /_key_/.test(k)).sort(), listed);
  assert.deepEqual(named(/export const DEFAULTS = \{[\s\S]*?\n\};/.exec(read("mobile/src/js/store.js"))[0]), listed);
  assert.deepEqual(named(/^SECRETS = \([\s\S]*?\)/m.exec(read("app/aikeys.py"))[0]), listed);
  assert.equal(withoutSecrets(undefined), undefined);
});

test("signing in brings everything back, and a second reset works", async () => {
  await (await usedApp()).reset.parkAll();
  const page = await openPage();
  await page.save({ signed_in: true, google_email: "someone@example.com" });
  const back = await openPage();
  assert.equal(back.store.lib.vocab.length, 2);
  assert.ok(back.store.settings.signed_in);
  await back.reset.parkAll();
  await assertNew("the second reset");
});

test("for somebody who never reset, saving works as ever", async () => {
  const page = await usedApp();
  const other = await openPage();
  page.store.lib.vocab.push({ uid: "w3" });
  page.store.saveLibrary();
  await wait(300);
  assert.equal(kept("library").vocab.length, 3);
  await other.save({ theme: "light" });
  assert.equal(kept("settings").theme, "light");
  assert.equal(reloads, 0);
});

test("the reset never opens the welcome page in the old page", () => {
  const src = readFileSync(new URL("../../web/js/components/resetapp.js", import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(src, /location\.hash\s*=/);
  assert.match(src, /history\.replaceState\([^;]*#\/welcome[^;]*;\s*location\.reload\(\)/);
});
