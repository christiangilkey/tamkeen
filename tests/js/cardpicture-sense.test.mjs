// Card pictures for the card's meaning (Temkeen Main Chat, 2026-12-10, the owner: "fix the doctor search too"): "doctor"
// for "médico" found Doctor Who costumes, a mask and a list of titles. Now Wikidata says which thing the card means (the
// English meaning and the card's own word both name it: physician), Openverse is asked without "Doctor Who", Commons for
// files depicting it, and the two sites' answers are put in order by how well they fit (web/js/cardpicture.js cardSense,
// findBoth, rankPictures). The picker and "Add pictures" both pass the card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
localStorage.setItem("tamkeenPrototype", "1");

const pic = await import("../../web/js/cardpicture.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const item = (id, label, description, text = label) => ({ id, label, description, match: { type: "label", language: "en", text } });
const ok = (search) => ({ ok: true, status: 200, json: async () => ({ search }) });

// What Wikidata says for "doctor" in English and "médico" in Spanish (shortened from its real answers).
const DOCTOR_EN = [item("Q913404", "doctor", "academic title or honorific for holders of a doctoral degree"),
                   item("Q39631", "physician", "professional who practices medicine", "doctor"),
                   item("Q34316", "Doctor Who", "British science fiction television series"),
                   item("Q1", "DOCTOR", "acronym for something", "DOCTOR"),
                   item("Q2", "doctor", "")];
const MEDICO_ES = [item("Q39631", "physician", "professional who practices medicine", "médico"),
                   item("Q3", "Médico", "family name", "Médico")];

function wikidata(lists) {
  const asked = [];
  const fetcher = async (url, opts) => {
    const u = new URL(url);
    asked.push({ u, opts });
    return ok(lists[`${u.searchParams.get("language")}:${u.searchParams.get("search")}`] || []);
  };
  return { fetcher, asked };
}

test("the card's meaning: the item both the English meaning and the card's own word name (doctor + médico: physician)", async () => {
  const { fetcher, asked } = wikidata({ "en:doctor": DOCTOR_EN, "es:médico": MEDICO_ES });
  const sense = await pic.cardSense("doctor", { word: "médico", lang: "es", fetcher });
  assert.equal(sense.id, "Q39631", "physician, never the doctoral degree (first in English) or Doctor Who");
  assert.deepEqual(sense.not, ["doctor who"], "the TV series kept out of the Openverse search");
  assert.ok(sense.words.includes("medic"), "words that go with the meaning");
  assert.ok(sense.avoid.includes("degre"), "the other meaning's words pushed down");
  assert.equal(asked.length, 2, "two requests, one after the other");
  for (const a of asked) {
    assert.equal(a.opts.headers["Api-User-Agent"], "Tamkeen/1.0 (https://learntamkeen.com)");
    assert.equal(a.opts.credentials, "omit");
    assert.equal(a.u.searchParams.get("uselang"), "en");
  }
  // (an English card, or a card whose word is the meaning: one request)
  const one = wikidata({ "en:doctor": DOCTOR_EN });
  assert.equal((await pic.cardSense("doctor", { word: "doctor", lang: "en", fetcher: one.fetcher })).id, "Q913404", "Wikidata's own first");
  assert.equal(one.asked.length, 1);
});

test("the card's meaning: brackets in the meaning choose (spring (season)); acronyms and items with no description never", async () => {
  const { fetcher } = wikidata({ "en:spring": [item("Q4", "spring", "elastic object that stores mechanical energy"),
                                               item("Q1312", "spring", "one of the four temperate seasons"),
                                               item("Q5", "Spring Framework", "application framework for Java", "spring")] });
  assert.deepEqual(pic.meaningHints("spring (season)"), ["seaso"]);
  assert.deepEqual(pic.meaningHints("doctor; (adj.) medical"), [], "grammar notes and later senses aren't hints");
  assert.deepEqual(pic.meaningHints("teacher (profesora: female teacher)"), [], "another form isn't a hint");
  const sense = await pic.cardSense("spring", { hints: pic.meaningHints("spring (season)"), fetcher });
  assert.equal(sense.id, "Q1312", "the season, not the coil");
  const bat = wikidata({ "en:bat": [item("Q6", "BAT", "British American Tobacco company", "BAT"), item("Q7", "bat", ""),
                                    item("Q28425", "Chiroptera", "order of flying mammals", "bat")] });
  assert.equal((await pic.cardSense("bat", { fetcher: bat.fetcher })).id, "Q28425");
  // (a train is "a series of connected vehicles": "series" alone doesn't make it a TV series)
  const train = wikidata({ "en:train": [item("Q870", "train", "a series of connected vehicles that run along a railway track")] });
  assert.equal((await pic.cardSense("train", { fetcher: train.fetcher })).id, "Q870");
  const song = wikidata({ "en:freedom": [item("Q8", "Freedom", "2016 song by Beyoncé")] });
  assert.equal(await pic.cardSense("freedom", { fetcher: song.fetcher }), null, "only a song of that name: no meaning");
});

test("Wikidata not answering or asking to wait: no meaning, nothing kept, and not asked again until the wait is over", async () => {
  let calls = 0;
  const down = async () => { calls++; throw new Error("offline"); };
  assert.equal(await pic.cardSense("apple", { fetcher: down }), null);
  assert.equal(localStorage.getItem("tk_pic_senses2"), null, "a failure is never kept");
  const busy = async () => { calls++; return { ok: false, status: 429, headers: { get: (h) => (h === "retry-after" ? "30" : null) } }; };
  assert.equal(await pic.cardSense("apple", { fetcher: busy }), null);
  const before = calls;
  const fine = wikidata({ "en:apple": [item("Q89", "apple", "edible fruit")] });
  assert.equal(await pic.cardSense("apple", { fetcher: fine.fetcher }), null, "within the wait: Wikidata isn't asked");
  assert.equal(fine.asked.length, 0);
  assert.equal(calls, before);
});

test("Openverse without the films and series named with the word; the plain words if the filter would block them", () => {
  assert.equal(pic.openverseWords("doctor", { not: ["doctor who"] }), 'doctor -"doctor who"');
  assert.equal(pic.openverseWords("apple", { not: ["apple inc", "apple records", "apple music", "apple tv"] }),
               'apple -"apple inc" -"apple records" -"apple music"', "three at most");
  assert.equal(pic.openverseWords("apple", { not: ['apple"; drop'] }), "apple", "only plain names");
  assert.equal(pic.openverseWords("mouse", null), "mouse");
});

const ov = (title, tags = [], extra = {}) => ({ title, tags, creator: extra.creator || title, source: extra.source || "", ...extra });

test("ranking: the meaning's words and Commons files depicting it first; fiction, posters and the other meanings after", () => {
  const sense = { id: "Q39631", words: ["physi", "medic"], avoid: ["degre"], not: [] };
  const out = pic.rankPictures([
    { r: ov("Doctor Who Experience", ["doctorwho", "museum"]), i: 0, o: 0 },
    { r: ov("Doctor's degree ceremony", ["degree", "graduation"]), i: 1, o: 0 },
    { r: ov("Doctor"), i: 2, o: 0 },
    { r: ov("A doctor at work", ["medicine", "hospital"]), i: 3, o: 0 },
    { r: { ...ov("Female doctor with a stethoscope", ["Physicians", "Medicine in Kenya"]), id: "9" }, i: 0, o: 1, depicts: true },
  ], "doctor", sense).map((r) => r.title);
  assert.deepEqual(out, ["Female doctor with a stethoscope", "A doctor at work", "Doctor", "Doctor's degree ceremony", "Doctor Who Experience"]);
});

test("ranking: one picture on both sites shown once; two at most from one photographer's series before the rest", () => {
  const out = pic.rankPictures([
    { r: ov("Apple on a table", [], { source: "https://commons.wikimedia.org/w/index.php?curid=77" }), i: 0, o: 0 },
    { r: { ...ov("Apple on a table"), id: "77" }, i: 0, o: 1 },
    { r: ov("Teacher in a classroom 01", [], { creator: "Ann" }), i: 1, o: 0 },
    { r: ov("Teacher in a classroom 02", [], { creator: "Ann" }), i: 2, o: 0 },
    { r: ov("Teacher in a classroom 03", [], { creator: "Ann" }), i: 3, o: 0 },
    { r: ov("Fire", [], { creator: "Bo" }), i: 4, o: 0 },
    { r: ov("Fire", [], { creator: "Cy" }), i: 5, o: 0 },
    { r: ov("Fire", [], { creator: "Di" }), i: 6, o: 0 },
  ], "zzz", null).map((r) => `${r.title}/${r.creator}`);
  assert.equal(out.filter((t) => t.startsWith("Apple")).length, 1, "the same picture once");
  assert.equal(out.at(-1), "Teacher in a classroom 03/Ann", "the third of one series after the others");
  assert.equal(out.filter((t) => t.startsWith("Fire/")).length, 3, "different people's photos all called Fire are all kept");
  assert.ok(out.indexOf("Fire/Di") < out.indexOf("Teacher in a classroom 03/Ann"));
});

test("ranking: slides, screenshots and the like after; Commons paintings and maps after; featured pictures not ahead", () => {
  const out = pic.rankPictures([
    { r: ov("teacher.001", ["teacher"]), i: 0, o: 0 },
    { r: ov("Teacher screenshot"), i: 1, o: 0 },
    { r: { ...ov("Teacher, oil painting"), id: "1", score: -3 }, i: 0, o: 1, depicts: true },
    { r: { ...ov("Rocket test flame"), id: "2", score: 1 }, i: 1, o: 1, depicts: true },
    { r: ov("Teacher with her class"), i: 2, o: 0 },
  ], "teacher", null).map((r) => r.title);
  assert.equal(out[0], "Teacher with her class");
  assert.ok(out.indexOf("Rocket test flame") > out.indexOf("Teacher with her class"), "a featured picture doesn't jump ahead");
  assert.ok(out.indexOf("teacher.001") > out.indexOf("Teacher with her class"));
  assert.ok(out.indexOf("Teacher screenshot") > out.indexOf("Teacher with her class"));
  assert.equal(out.at(-1), "Teacher, oil painting");
});

test("words Commons' pictures of the meaning share: what they show, not how they were filed; a series counts once", () => {
  const cm = (title, tags, creator = title) => ({ title, tags, creator });
  const words = pic.sharedWords([
    cm("House mouse in the snow", ["Mus musculus", "Rodents", "Self-published work", "Photographs taken with Nikon"]),
    cm("Wood mouse", ["Rodents of Europe", "Featured pictures of mammals", "Mus musculus"]),
    cm("Mouse 01", ["Laboratory"], "Ann"), cm("Mouse 01", ["Laboratory"], "Ann"),
  ], "mouse");
  assert.ok(words.includes("roden") && words.includes("muscu"));
  assert.ok(!words.includes("self") && !words.includes("photo") && !words.includes("featu") && !words.includes("nikon"));
  assert.ok(!words.includes("labor"), "one photographer's series once");
  assert.ok(!words.includes("mouse"), "not the word itself");
});

test("findPictures with a card: both sites asked together, Openverse without Doctor Who, Commons for files depicting it", async () => {
  const asked = [];
  const openverse = async (q, o) => { asked.push(["openverse", q, o.pageSize]); return { results: [ov("Doctor Who costume", ["museum"]), ov("Doctor", ["hospital"])], pages: 3 }; };
  const commons = async (q, o) => { asked.push(["commons", q, o.item]); return { results: [{ ...ov("A physician at a clinic", ["Physicians"]), id: "5" }], pages: 2, depicts: o.item }; };
  const sense = { id: "Q39631", words: ["physi", "medic"], avoid: [], not: ["doctor who"] };
  const card = { text: "médico", language: "es", meaning: "doctor; (adj.) medical" };
  const found = await pic.findPictures("doctor", { card, sense, openverse, commons, useCommons: true });
  assert.equal(found.from, "both");
  assert.equal(found.sense, "Q39631");
  assert.equal(found.pages, 3);
  assert.deepEqual(asked, [["openverse", 'doctor -"doctor who"', 20], ["commons", "doctor", "Q39631"]]);
  assert.equal(found.results[0].title, "A physician at a clinic");
  assert.equal(found.results.length, 3);
  // ("More pictures" from both asks both again)
  assert.equal((await pic.findPictures("doctor", { card, sense, from: "both", page: 2, openverse, commons, useCommons: true })).from, "both");
  // (one site down: the other's pictures)
  const down = async () => { throw Object.assign(new Error("down"), { down: true }); };
  assert.equal((await pic.findPictures("doctor", { card, sense, openverse: down, commons, useCommons: true })).results.length, 1);
  await assert.rejects(pic.findPictures("doctor", { card, sense, openverse: down, commons: down, useCommons: true }), (e) => e.message === pic.BOTH_DOWN && e.down);
  // (no meaning found, no card, or Commons off: as before, Openverse first)
  for (const o of [{ card, sense: null }, {}, { card, sense, useCommons: false }]) {
    const f = await pic.findPictures("doctor", { useCommons: true, openverse, commons, ...o });
    assert.equal(f.from, "openverse");
  }
  // (a search on the filter's list is still never sent: picturesafe.js)
  assert.equal(pic.blockedQuery("doctor"), false);
});

test("the picker and Add pictures pass the card, so both search for its meaning", () => {
  assert.match(read("web/js/components/cardpic.js"), /findPictures\(query, \{ page, from: next \? from : "", card: v \}\)/);
  assert.match(read("web/js/picturebatch.js"), /search\(searchQuery\(v\.meaning\), \{ pageSize: 5, card: v \}\)/);
});
