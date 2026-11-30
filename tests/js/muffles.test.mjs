// The Muffles (prototype "habitat_room", web/js/game/muffles.js; art tools/game_art/muffles.py): the village's folk, and
// the owner's rule for what they say: "every word they say will only show as random symbols unless the user knows that
// word, once a user knows that word it will show in the speech bubble of the message".
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FOLK, GLYPH_COUNT, LINES, glyphsFor, knownKeys, lineFor, lineWords, readLine } from "../../web/js/game/muffles.js";
import { STATIONS } from "../../web/js/game/yard.js";
import { LANGUAGE_CODES } from "../../web/js/languages.js";

const art = (f) => new URL(`../../web/game-art/muffle/${f}`, import.meta.url);

test("every Muffle has its picture (one of the three hooded bodies, its job on top), and every station its keeper", () => {
  for (const f of FOLK) assert.ok(existsSync(art(`${f.id}.png`)), f.id);
  assert.ok(existsSync(art("glyphs.png")), "the forgotten script");
  const jobs = new Set(FOLK.map((f) => f.id));
  for (const st of STATIONS) assert.ok(jobs.has(st.job), `${st.id}'s ${st.job}`);
  assert.ok(FOLK.filter((f) => f.walk).length >= 2, "some just walk about");
});

test("lines for each place in every language Tamkeen teaches (6-8 a place); a language without any gets their own words only", () => {
  for (const lang of LANGUAGE_CODES) for (const place of ["market", "tavern", "hall", "pier", "square"]) {
    const ls = LINES[lang] && LINES[lang][place];
    assert.ok(ls && ls.length >= 6 && ls.length <= 8, `${lang} ${place}`);
    for (const l of ls) assert.ok(l.length > 3 && l.length <= 80, `${lang}: "${l}" is short`);
  }
  const grocer = FOLK.find((f) => f.id === "grocer");
  assert.equal(lineFor(grocer, "zz"), null);
  assert.notEqual(lineFor(grocer, "ar", 0), lineFor(grocer, "ar", 1), "it says something else next time");
});

test("a word shows when it is known; the rest are letters of the forgotten script, the same ones every time", () => {
  const ar = readLine("التفاح أحمر والموز أصفر.", new Set(["تفاح", "موز"]), "ar");
  assert.deepEqual(ar.words.map((w) => w.known), [true, false, true, false], "'the' and 'and' in front are seen through");
  assert.equal(ar.known, 2);
  assert.equal(ar.total, 4);
  const es = readLine("¡Hola! Hoy tengo fruta fresca.", new Set(["hola", "fruta"]), "es");
  assert.deepEqual(es.words.map((w) => w.known), [true, false, false, true, false]);
  assert.equal(es.words[0].text, "¡Hola!", "shown with its punctuation");
  const g = glyphsFor("أحمر");
  assert.deepEqual(g, glyphsFor("أحمر"));
  assert.ok(g.length >= 2 && g.length <= 6 && g.every((i) => i >= 0 && i < GLYPH_COUNT));
  assert.equal(es.words[1].glyphs.length, glyphsFor("Hoy").length);
});

test("words are found as the app finds them: Japanese, Chinese and Thai by the word breaker, Korean's particles and French l' seen through", () => {
  const ja = readLine("今日は海が静かです。", new Set(["海"]), "ja");
  assert.ok(ja.total >= 4, "split into words, not one long one");
  assert.equal(ja.known, 1);
  assert.equal(readLine("사과는 빨갛고 바나나는 노래요.", new Set(["사과", "바나나"]), "ko").known, 2);
  assert.equal(readLine("L'eau est froide mais belle.", new Set(["eau", "belle"]), "fr").known, 2);
  assert.equal(readLine("Der Apfel ist rot.", new Set(["apfel"]), "de").known, 1, "capitals don't matter");
});

test("known: saved words remembered in the flashcards or well known from battles, not just saved", () => {
  const vocab = [{ uid: "a", text: "تفاح" }, { uid: "b", text: "موز" }, { uid: "c", text: "خبز" }];
  const keys = knownKeys(vocab, new Set(["a"]), { b: [4, 0, 3, 0], c: [1, 0, 1, 0] }, "ar");
  assert.deepEqual([...keys].sort(), ["تفاح", "موز"].sort());
});

test("habitat.js: tap a Muffle (or E beside it) and it speaks, never as the creature walks by; its words stay 2.5 to 4 s and a tap or walking away puts them away; the bubble's glyphs are pictures", () => {
  const h = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.ok(h.includes("if (mf) { muffleSpeak(mf); return; }"));
  // (the owner, 2026-11-29: "they should only pop up when you tap on them, not by just walking by them")
  assert.ok(!h.includes("Math.hypot(f.x - pet.x, (f.y - pet.y) * 1.5) < 30"), "no word as the creature passes");
  assert.ok(h.includes("keyMuffle = by ? by.f.id : null;"), "E / Enter beside a Muffle taps it");
  // (and "the text boxes for muffles stay way too long")
  const at = h.indexOf("const sayMs = (words) => ");
  assert.ok(at > 0, "the bubble's time is sized to its line");
  const sayMs = new Function(`return ${h.slice(at + "const sayMs = ".length, h.indexOf(";", at))}`)();
  assert.equal(sayMs(1), 2500); assert.equal(sayMs(6), 3380); assert.equal(sayMs(20), 4000);
  assert.ok(h.includes("if (msayFor) hideSay("), "a tap anywhere puts the words away");
  assert.ok(h.includes("> msayFar + 24) { hideSay(); return; } // (walked away)"), "walking away puts them away");
  const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  assert.ok(css.includes('url("../game-art/muffle/glyphs.png")'));
});

test("a word SEEN in a text counts as known in a Muffle's line, not only a saved one; the first line waits for what's known", () => {
  const line = "Hola amigo, vendo pan";
  const words = lineWords(line, "es");
  assert.deepEqual(words, ["Hola", "amigo", "vendo", "pan"]);
  const none = readLine(line, new Set(), "es");
  assert.equal(none.known, 0);
  const seen = readLine(line, new Set(), "es", new Set([2, 3])); // (seen.seenOf: vendo and pan seen in the player or reader)
  assert.deepEqual(seen.words.map((w) => w.known), [false, false, true, true]);
  assert.equal(seen.words[2].glyphs, null, "a seen word shows as itself");
  const h = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(h, /seenOf\(lineWords\(line, lang\), lang\)/, "the habitat asks which words were seen");
  assert.match(h, /await Promise\.race\(\[Promise\.all\(\[loadLearned\(\), vocabReady\]\)/, "and waits for the words before the line (the first after launch too)");
  const s = readFileSync(new URL("../../web/js/lexicon/seen.js", import.meta.url), "utf8");
  assert.match(s, /export async function seenOf\(words, lang\)/);
  assert.match(s.slice(s.indexOf("export async function seenOf")), /lexemesFor\(words, lang, dicts\)/, "matched as the texts match words (other forms count)");
});

test("the Muffle script: one entry a line, each with an id, a place, who and when, short, in every language unless it says which", async () => {
  const { SCRIPT, SCRIPT_LANGS, fits } = await import("../../web/js/game/muffle-script.js");
  const { ARCS } = await import("../../web/js/game/quests.js");
  const arcs = new Set(ARCS.map((a) => a.id)); // ("after <arc>": a story arc of the Muffles' quests)
  const ids = new Set();
  const folk = new Set([...FOLK.map((f) => f.id), "elder"]);
  for (const e of SCRIPT) {
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*-\d+$/.test(e.id) && !ids.has(e.id), `${e.id}: a new id`);
    ids.add(e.id);
    assert.ok(["market", "tavern", "hall", "pier", "square", "story", "quest", "cove"].includes(e.place), `${e.id}: a place the village has`);
    assert.ok(e.who === "anyone" || folk.has(e.who), `${e.id}: said by anyone there, or a Muffle who lives here`);
    assert.ok(fits(e.when, { arcs }), `${e.id}: "${e.when}" is a when the script knows`);
    const langs = e.langs || SCRIPT_LANGS;
    const most = e.place === "story" ? 140 : 80; // (a story line may run longer: the elder tells it a line at a time, when tapped)
    for (const l of langs) assert.ok(typeof e[l] === "string" && e[l].length > 3 && e[l].length <= most, `${e.id} in ${l}`);
    assert.ok(typeof e.en === "string", `${e.id}: its English meaning`);
  }
  assert.ok(!fits("at teatime", {}), "a when it doesn't know is never said");
  assert.ok(fits("evening, winter", { hour: 19, season: "winter" }) && !fits("evening, winter", { hour: 9, season: "winter" }));
  assert.ok(fits("words 200", { known: 250 }) && !fits("words 200", { known: 20 }) && fits("festival", { festival: true }));
  assert.ok(fits("after pip-loaf", { arcs: new Set(["pip-loaf"]) }) && !fits("after pip-loaf", { arcs: new Set() }) && !fits("after pip-loaf", {}),
    "a story's lines only once it's told (and never when it isn't known)");
});

test("a Muffle's own lines and timed lines join its place's, only when they fit", async () => {
  const { SCRIPT } = await import("../../web/js/game/muffle-script.js");
  const { linesFor } = await import("../../web/js/game/muffles.js");
  const baker = FOLK.find((f) => f.id === "baker");
  const grocer = FOLK.find((f) => f.id === "grocer");
  const n = (folk, hour) => linesFor(folk, "es", { hour }).length;
  const [b8, b20, g8] = [n(baker, 8), n(baker, 20), n(grocer, 8)];
  SCRIPT.push({ id: "market-99", place: "market", who: "baker", when: "morning", en: "The bread is ready!", es: "¡El pan está listo!" });
  try {
    assert.equal(n(baker, 8), b8 + 1, "the baker's own, in the morning");
    assert.equal(n(baker, 20), b20, "not in the evening");
    assert.equal(n(grocer, 8), g8, "nor by the grocer");
    assert.ok(linesFor(baker, "es", { hour: 23 }).includes("¿Está apagado el horno? Creo que sí. Espero que sí."), "at night, Pip wonders about his oven");
    assert.ok(!linesFor(baker, "es", { hour: 9 }).includes("¿Está apagado el horno? Creo que sí. Espero que sí."), "not in the morning");
  } finally { SCRIPT.pop(); }
});

test("the owner's file game/muffle-lines.txt and the game's muffle-script.js say the same (run node tools/muffles/lines.mjs sync)", async () => {
  const { readFileSync } = await import("node:fs");
  const { SCRIPT, NAMES } = await import("../../web/js/game/muffle-script.js");
  const { TXT, parse, merge } = await import("../../tools/muffles/lines.mjs");
  const { rows, bad } = parse(readFileSync(TXT, "utf8"), NAMES);
  assert.deepEqual(bad, [], "every row can be read");
  const m = merge(SCRIPT, rows);
  assert.deepEqual(m.news.map((n) => `line ${n.row}: ${n.why}`), [], "rows waiting for their translations");
  assert.deepEqual(m.gone, [], "lines deleted from the file are still in the game: sync");
  assert.deepEqual(m.script, SCRIPT, "who, where, when and what they're doing as the file says, in its order: sync");
  for (const id of Object.keys(NAMES)) assert.ok(FOLK.some((f) => f.id === id), `${id}: a Muffle`);
  const day = SCRIPT.filter((e) => /\bday\b/.test(e.when));
  assert.ok(day.length > 0);
  const { fits } = await import("../../web/js/game/muffle-script.js");
  assert.ok(fits("day", { hour: 10 }) && !fits("day", { hour: 21 }), "day: 6 to 18");
});
