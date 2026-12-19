// The picture a card gets by itself (Temkeen Main Chat, 2026-12-18, the owner: "a lot of the automatic suggestion images
// have no relation at all to the word"): before, the first result was used however badly it fitted. Now a picture must
// surely show the word, and most words get none (web/js/cardpicture.js autoPictures, picturebatch.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
localStorage.setItem("tamkeenPrototype", "1");

const pic = await import("../../web/js/cardpicture.js");
const batch = await import("../../web/js/picturebatch.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const item = (id, label, description, text = label) => ({ id, label, description, match: { type: "label", language: "en", text } });
const file = (id, title, cats = "") => ({ pageid: id, title: `File:${title}.jpg`, index: id, imageinfo: [{
  mime: "image/jpeg", width: 1200, height: 800, thumburl: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/${id}.jpg/500px-${id}.jpg`,
  thumbwidth: 500, thumbheight: 333, descriptionurl: `https://commons.wikimedia.org/wiki/File:${id}.jpg`, url: `https://upload.wikimedia.org/wikipedia/commons/a/a1/${id}.jpg`,
  extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, License: { value: "cc-by-sa-4.0" }, LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
                 Artist: { value: `Photographer ${id}` }, ObjectName: { value: title }, Categories: { value: cats } } }] });

/** Wikidata's lists ("en:river": [...]) and the files Commons has; every request noted. */
function sites(lists, files = []) {
  const asked = [];
  const fetcher = async (url) => {
    const u = new URL(url);
    asked.push(u);
    const body = u.host === "www.wikidata.org" ? { search: lists[`${u.searchParams.get("language")}:${u.searchParams.get("search")}`] || [] }
      : { query: { pages: files } };
    return { ok: true, status: 200, json: async () => body };
  };
  return { fetcher, asked };
}
const RIVER = item("Q4022", "river", "natural flowing watercourse");
const RIO = item("Q4022", "river", "natural flowing watercourse", "río");
const RIVERS = [file(1, "Hérault River, Agde"), file(2, "River Thames at dawn"), file(3, "River in Norway")];
const card = (text, meaning, language = "es") => ({ uid: text, text, meaning, language });
const auto = (c, s) => pic.autoPictures(pic.searchQuery(c.meaning), { card: c, pageSize: 5, useCommons: true, fetcher: s.fetcher });

test("a thing both words name, with photos of it: it gets one, from Commons, and Openverse is never asked", async () => {
  const s = sites({ "en:river": [RIVER], "es:río": [RIO] }, RIVERS);
  const found = await auto(card("río", "river"), s);
  assert.equal(found.results.length, 3);
  assert.equal(found.from, "commons");
  assert.deepEqual(s.asked.map((u) => u.host), ["www.wikidata.org", "www.wikidata.org", "commons.wikimedia.org"]);
  assert.match(s.asked[2].searchParams.get("gsrsearch"), /haswbstatement:P180=Q4022/);
});

test("grammar words, verbs, numbers, qualities and unkind words: nothing is even asked", async () => {
  for (const m of ["which", "to run", "to be able to", "more", "three", "good", "thief", "under", "because", "everyone"]) {
    assert.equal(pic.picturable(m), false, m);
    const s = sites({}, RIVERS);
    assert.deepEqual((await auto(card("x", m), s)).results, [], m);
    assert.equal(s.asked.length, 0, m);
  }
  for (const m of ["dog", "river", "ship, spaceship; (industrial)", "living room"]) assert.equal(pic.picturable(m), true, m);
});

test("no picture when the meaning isn't sure: the card's own word names something else, or Wikidata knows no such thing", async () => {
  const other = sites({ "en:contract": [item("Q93288", "contract", "agreement between parties")], "es:contrato": [item("Q5", "x", "something else", "contrato")] }, RIVERS);
  assert.deepEqual((await auto(card("contrato", "contract"), other)).results, []);
  assert.ok(other.asked.every((u) => u.host === "www.wikidata.org"), "Commons not asked");
  assert.deepEqual((await auto(card("nada", "zzqx"), sites({}, RIVERS))).results, [], "no plain search either");
});

test("no picture for an idea, however many files there are", async () => {
  const love = { id: "Q316", label: "freedom", description: "philosophical concept of being free" };
  const s = sites({ "en:freedom": [{ ...love, match: { text: "freedom" } }], "es:libertad": [{ ...love, match: { text: "libertad" } }] }, RIVERS);
  assert.deepEqual((await auto(card("libertad", "freedom"), s)).results, []);
});

test("only a file named for the word, not a scan, an animal or a work of art, and only when there are several", async () => {
  const mother = (text) => item("Q7560", "mother", "female parent", text);
  const lists = { "en:mother": [mother("mother")], "es:madre": [mother("madre")] };
  const c = card("madre", "mother");
  const found = await auto(c, sites(lists, [file(1, "White rhinoceros mother and calf"), file(2, "Old book about a mother"), file(3, "Hérault, Agde"), file(4, "Mother and child at the market"), file(5, "Mother by Jacinto Rodrigues"), file(6, "Mother with a pram")]));
  assert.deepEqual(found.results.map((r) => r.id).sort(), ["4", "6"]);
  assert.deepEqual((await auto(c, sites(lists, [file(1, "Mother and child at the market"), file(2, "Statue of a mother"), file(3, "Mother, scanned page")]))).results, [], "only one left after that: not trusted");
  assert.deepEqual((await auto(c, sites(lists, [file(1, "Mother and child at the market"), file(2, "Mother with a pram")]))).results, [], "two files: too few to trust");
  const dog = (text) => item("Q144", "dog", "domestic animal", text);
  const dogs = await auto(card("perro", "dog"), sites({ "en:dog": [dog("dog")], "es:perro": [dog("perro")] }, [file(1, "Dog on a beach"), file(2, "Dog asleep"), file(3, "Brown dog")]));
  assert.equal(dogs.results.length, 3, "an animal's own card keeps its pictures");
});

test("a Spanish word spelled as in English is asked about too, without changing which meaning comes first", async () => {
  const en = [item("Q39631", "physician", "professional who practices medicine", "doctor"), item("Q4618975", "doctor", "honorific title")];
  const s = sites({ "en:doctor": en, "es:doctor": en }, []);
  const sense = await pic.cardSense("doctor", { word: "doctor", lang: "es", strict: true, fetcher: s.fetcher });
  assert.equal(sense.id, "Q39631");
  assert.equal(sense.own, true);
});

test("an English card has one word to go by: it must name one thing only", async () => {
  const one = sites({ "en:river": [RIVER] }, RIVERS);
  assert.equal((await auto(card("river", "river", "en"), one)).results.length, 3);
  const two = sites({ "en:bank": [item("Q1", "bank", "financial institution"), item("Q2", "bank", "land beside a river")] }, RIVERS);
  assert.deepEqual((await auto(card("bank", "bank", "en"), two)).results, []);
});

test("a busy answer (200 with an error in it) is 'down', so the card waits instead of being given up on", async () => {
  const busy = (host) => async (url) => {
    const u = new URL(url);
    const body = u.host === host ? { error: { code: "ratelimited" } } : { search: [u.searchParams.get("language") === "es" ? RIO : RIVER] };
    return { ok: true, status: 200, json: async () => body };
  };
  for (const host of ["www.wikidata.org", "commons.wikimedia.org"]) {
    await assert.rejects(auto(card("río", "river"), { fetcher: busy(host) }), (e) => e.down === true, host);
  }
});

test("a search on the content filter's list is still never sent", async () => {
  const s = sites({}, RIVERS);
  const found = await pic.autoPictures("naked", { card: card("desnudo", "naked"), useCommons: true, fetcher: s.fetcher });
  assert.equal(found.blocked, true);
  assert.equal(s.asked.length, 0);
});

test("Add pictures uses the careful pick, and passes over a word no photo shows without a wait or a search; the picker still searches for anything", async () => {
  assert.match(read("web/js/picturebatch.js"), /search = autoPictures/);
  assert.match(read("web/js/components/cardpic.js"), /findPictures\(query, \{ page,/);
  batch._reset();
  let searched = [], waits = 0, counted = 0;
  batch._useDeps({ search: async (q) => { searched.push(q); return { results: [] }; }, use: async (v) => v, wait: async () => { waits++; },
                   room: () => true, count: () => { counted++; } });
  await batch.addPictures([card("cual", "which"), card("río", "river"), card("correr", "to run"), card("mar", "sea")]);
  await batch.run();
  assert.deepEqual(searched, ["river", "sea"]);
  assert.equal(counted, 2);
  assert.equal(waits, 1);
});
