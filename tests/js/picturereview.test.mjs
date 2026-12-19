// "Check my pictures" (prototype "picture_review"; the owner's pick B, 2026-12-18): the web pictures already on cards
// that may not fit their word are listed, and only the ones the learner ticks are taken off (web/js/picturereview.js,
// the screen in web/js/components/picturereview.js).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
localStorage.setItem("tamkeenPrototype", "1");

const pic = await import("../../web/js/cardpicture.js");
const rev = await import("../../web/js/picturereview.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

let n = 0;
const meta = (title, more = {}) => JSON.stringify({ v: `a1b2c3d4e${n++ % 10}`, src: "openverse", id: "abc-1", title, by: "Ann", by_url: "", lic: "by", lic_v: "4.0", lic_url: "", url: "", ...more });
const card = (text, meaning, picture, language = "es") => ({ id: `${text}-${n}`, uid: `${text}-${n++}`, text, meaning, language, picture });
const own = () => JSON.stringify({ v: "a1b2c3d4e5", src: "own" });
const item = (id, label, description, text = label) => ({ id, label, description, match: { type: "label", language: "en", text } });
function wikidata(lists, status = 200) {
  const asked = [];
  return { asked, fetcher: async (url) => {
    const u = new URL(url);
    asked.push(u.host);
    return { ok: status === 200, status, headers: { get: () => null }, json: async () => ({ search: lists[`${u.searchParams.get("language")}:${u.searchParams.get("search")}`] || [] }) };
  } };
}
const RIVER = { "en:river": [item("Q4022", "river", "natural flowing watercourse")], "es:río": [item("Q4022", "river", "natural flowing watercourse", "río")] };
const quickly = { quick: () => true, wait: async () => {} };
beforeEach(() => { mem.delete("tk_pic_review"); rev._reset(); });

test("why a picture is doubted: an idea, a title about something else, a meaning that isn't sure; a fitting one isn't", async () => {
  const s = wikidata(RIVER);
  const doubt = (c) => pic.pictureDoubt(c, { fetcher: s.fetcher });
  assert.equal(await doubt(card("cuál", "which", meta("Which way sign"))), "idea");
  assert.equal(s.asked.length, 0, "nothing asked for a grammar word");
  assert.equal(await doubt(card("río", "river", meta("River Thames at dawn"))), "");
  assert.equal(await doubt(card("río", "river", meta("Wedding party 2009"))), "title");
  assert.equal(await doubt(card("río", "river", meta("Painting of a river"))), "title");
  assert.equal(await doubt(card("nada", "zzqx", meta("zzqx"))), "meaning");
  assert.equal(await doubt(card("cuál", "which", own())), "", "never their own picture");
  assert.ok(s.asked.every((h) => h === "www.wikidata.org"), "the picture sites aren't asked");
});

test("Wikidata not answering is an error, never a doubt", async () => {
  await assert.rejects(pic.pictureDoubt(card("gato", "cat", meta("Cat")), { fetcher: async () => { throw new TypeError("offline"); } }));
});

test("their own pictures, the ones they chose and cards without one are left out", () => {
  const auto = card("a", "dog", meta("x", { pick: "auto" })), old = card("b", "dog", meta("x"));
  const cards = [auto, old, card("c", "dog", own()), card("d", "dog", meta("x", { pick: "me" })), card("e", "dog", ""), { ...card("f", "dog", meta("x")), deleted: true }];
  assert.deepEqual(rev.checkable(cards), [auto, old]);
});

test("the check: doubtful ones listed the surest first, each card looked at once", async () => {
  const why = { one: "meaning", two: "", three: "idea", four: "title" };
  const cards = Object.keys(why).map((w) => card(w, w, meta(w)));
  let looked = 0;
  const doubt = async (v) => { looked++; return why[v.text]; };
  await rev.review(cards, { doubt, ...quickly });
  assert.deepEqual(rev.doubtful(cards).map((v) => v.text), ["three", "four", "one"]);
  assert.deepEqual({ ...rev.progress }, { running: false, done: 4, total: 4, stopped: "" });
  rev._reset();
  await rev.review(cards, { doubt, ...quickly });
  assert.equal(looked, 4, "kept on the device");
  cards[1].picture = meta("another");
  await rev.review(cards, { doubt, ...quickly });
  assert.equal(looked, 5, "a new picture is looked at");
  rev.keepPictures([cards[0]]);
  assert.deepEqual(rev.doubtful(cards).map((v) => v.text), ["three", "four"], "kept by the learner");
});

test("a site that isn't answering: three in a row stop the check, nothing is called doubtful, and it carries on later", async () => {
  const cards = ["a", "b", "c", "d", "e"].map((w) => card(w, w, meta(w)));
  let looked = 0;
  await rev.review(cards, { doubt: async () => { looked++; throw Object.assign(new Error(), { down: true }); }, ...quickly });
  assert.equal(looked, 3);
  assert.equal(rev.progress.stopped, "down");
  assert.equal(rev.doubtful(cards).length, 0);
  assert.equal(rev.unchecked(cards).length, 5);
  // one that fails among others that don't: said to be unchecked, the rest done
  await rev.review(cards, { doubt: async (v) => { if (v.text === "b") throw new Error(); return ""; }, ...quickly });
  assert.deepEqual(rev.unchecked(cards).map((v) => v.text), ["b"]);
  assert.equal(rev.progress.stopped, "down");
});

test("it can be stopped, and waits only between cards that ask Wikidata", async () => {
  const cards = ["a", "b", "c", "d"].map((w) => card(w, w, meta(w)));
  const waits = [];
  const off = rev.onReview((p, v) => { if (v && v.text === "c") rev.stopReview(); });
  await rev.review(cards, { doubt: async () => "title", quick: (v) => v.text === "b", wait: async (ms) => { waits.push(ms); } });
  off();
  assert.equal(rev.progress.stopped, "stopped");
  assert.deepEqual(rev.unchecked(cards).map((v) => v.text), ["d"]);
  assert.deepEqual(waits, [rev.GAP_MS, rev.GAP_MS], "before c and d, not before b");
});

test("taking pictures off and putting them back", async () => {
  const a = card("perro", "dog", meta("Sign")), b = card("gato", "cat", meta("Sign")), c = card("casa", "house", meta("Sign"));
  await rev.review([a, b, c], { doubt: async () => "title", ...quickly });
  const before = pic.pictureOf(a);
  const server = new Map();
  const deps = {
    pictureUrl: async (v) => v.text,
    read: async (url) => { if (url === "gato") throw new Error("not here"); return `blob of ${url}`; },
    removePicture: async (id) => { if (id === c.id) throw new Error("no"); server.set(id, ""); },
    savePicture: async (id, blob, m) => { server.set(id, blob); return { picture: JSON.stringify(m) }; },
  };
  const r = await rev.removePictures([a, b, c], deps);
  assert.equal(r.failed, 1);
  assert.deepEqual(r.removed.map((x) => x.card.text), ["perro", "gato"]);
  assert.equal(a.picture, "");
  assert.ok(c.picture, "the one that failed keeps its picture");
  assert.deepEqual(rev.doubtful([a, b, c]), [c]);
  for (const v of [a, b]) assert.ok([...mem.values()].some((x) => x.startsWith("[") && JSON.parse(x).includes(v.uid)), "noted: none is added by itself");
  assert.equal(await rev.putBack(r.removed, deps), 1, "the one that couldn't be read can't come back");
  assert.equal(server.get(a.id), "blob of perro");
  const after = pic.pictureOf(a);
  assert.notEqual(after.v, before.v);
  assert.deepEqual({ ...after, v: "" }, { ...before, v: "" });
  assert.deepEqual(rev.doubtful([a, b, c]).length, 2, "still doubted");
});

test("who chose a picture is kept with it, and older cards stay word for word as they are", () => {
  const result = { origin: "commons", id: "12", title: "A dog", creator: "Ann", license: "by", license_version: "4.0" };
  assert.equal(pic.cleanMeta(pic.pictureMeta(result, undefined, "me")).pick, "me");
  assert.equal(pic.cleanMeta(pic.pictureMeta(result, undefined, "auto")).pick, "auto");
  for (const p of [pic.pictureMeta(result), { ...pic.pictureMeta(result), pick: "someone" }, pic.pictureMeta(null)]) assert.equal("pick" in pic.cleanMeta(p), false);
  const old = meta("x");
  assert.equal(JSON.stringify(pic.cleanMeta(JSON.parse(old))), old);
  assert.match(read("web/js/components/cardpic.js"), /pick: "me"/);
  assert.match(read("web/js/picturebatch.js"), /pick: "auto"/);
});

test("a prototype, on every version, and nothing is ticked or removed by itself", () => {
  assert.match(read("web/js/prototype.js"), /\n {2}picture_review: \{ name: /);
  assert.match(read("web/js/picturereview.js"), /feature\("picture_review"\)/);
  assert.match(read("web/js/components/picturesettings.js"), /reviewOn\(\) \?/);
  const build = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/picturereview.js", "js/components/picturereview.js", "css/picturereview.css"]) assert.ok(build.includes(`"${f}"`), f);
  assert.match(read("web/index.html"), /href="\/css\/picturereview\.css"/);
  assert.match(read("mobile/src/index.html"), /href="css\/picturereview\.css"/);
  const screen = read("web/js/components/picturereview.js");
  assert.equal(screen.match(/removePictures\(/g).length, 1);
  assert.match(screen, /const ticked = new Set\(\);/);
  assert.match(screen, /if \(!\(await confirmBox\([\s\S]{0,300}danger: true \}\)\)\) return;[\s\S]{0,80}removePictures\(chosen\)/);
});
