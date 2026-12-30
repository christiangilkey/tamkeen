// The Muffles (prototype "habitat_room", web/js/game/muffles.js; art tools/game_art/muffles.py): the village's folk, and
// the owner's rule for what they say: "every word they say will only show as random symbols unless the user knows that
// word, once a user knows that word it will show in the speech bubble of the message".
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ADV_FOLK, FOLK, GLYPH_COUNT, LINES, glyphsFor, knownKeys, lineFor, lineWords, readLine } from "../../web/js/game/muffles.js";
// (the livelier cove's new Muffles, prototype cove_life: their lines are written before muffles.js places them)
const COVE_LIFE = ["shorefisher", "basket", "child1", "child2"];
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
  // an opening mark stays with the word it opens (the owner's picture, 2026-12-18: a "¡" left at the end of a line)
  const said = (line, lang) => readLine(line, new Set(), lang).words.map((w) => w.text);
  assert.deepEqual(said("¿Qué es esto? ¡Enséñame algo!", "es"), ["¿Qué", "es", "esto?", "¡Enséñame", "algo!"]);
  assert.deepEqual(said("Il dit « bonjour » ici.", "fr"), ["Il", "dit", "« bonjour »", "ici."]);
  assert.deepEqual(said("Das „Brot“ ist gut.", "de"), ["Das", "„Brot“", "ist", "gut."]);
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
  const folk = new Set([...FOLK.map((f) => f.id), ...ADV_FOLK.map((f) => f.id), "elder", ...COVE_LIFE]);
  for (const e of SCRIPT) {
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*-\d+$/.test(e.id) && !ids.has(e.id), `${e.id}: a new id`);
    ids.add(e.id);
    assert.ok(["market", "tavern", "hall", "pier", "square", "story", "quest", "cove", "camp", "caravan", "gate"].includes(e.place), `${e.id}: a place the village has`);
    assert.ok(e.who === "anyone" || folk.has(e.who), `${e.id}: said by anyone there, or a Muffle who lives here`);
    const { FLAGS } = await import("../../web/js/game/advlore.js");
    const all = new Set(FLAGS);
    assert.ok(fits(e.when, { arcs, voices: true, adv: all }) || fits(e.when, { arcs, voices: false, adv: new Set() }) || fits(e.when, { arcs }),
      `${e.id}: "${e.when}" is a when the script knows`);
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
  for (const id of Object.keys(NAMES)) assert.ok(FOLK.some((f) => f.id === id) || ADV_FOLK.some((f) => f.id === id) || COVE_LIFE.includes(id), `${id}: a Muffle`);
  const day = SCRIPT.filter((e) => /\bday\b/.test(e.when));
  assert.ok(day.length > 0);
  const { fits } = await import("../../web/js/game/muffle-script.js");
  assert.ok(fits("day", { hour: 10 }) && !fits("day", { hour: 21 }), "day: 6 to 18");
});

// Every Muffle its own voice (prototype muffle_voices; the owner, 2026-12-11: "each muffle should be different and follow
// their own personality, background, story and motives"; WORLD-BIBLE 7.5) and the lines that wait for Adventure runs.
test("fits: voices, no voices, adventure, adv <flag> and before adv <flag>", async () => {
  const { fits } = await import("../../web/js/game/muffle-script.js");
  assert.ok(fits("voices", { voices: true }) && !fits("voices", {}) && !fits("voices", { voices: false }));
  assert.ok(fits("no voices", {}) && !fits("no voices", { voices: true }));
  const adv = new Set(["seen-willow"]);
  assert.ok(fits("adv seen-willow", { adv }) && !fits("adv seen-shore", { adv }) && !fits("adv seen-willow", {}), "adv: only once the flag is set");
  assert.ok(fits("before adv seen-shore", { adv }) && !fits("before adv seen-willow", { adv }) && fits("before adv seen-shore", {}), "before adv: until then");
  assert.ok(fits("adventure", { adv: new Set() }) && !fits("adventure", {}), "adventure: Adventure is on");
  assert.ok(!fits("adventure, before adv seen-shore", {}), "a rumour needs Adventure on");
  assert.ok(fits("voices, evening", { voices: true, hour: 19 }) && !fits("voices, evening", { voices: true, hour: 9 }));
});

test("with Muffle voices on, each Muffle says only its own lines, about ten of them, in every language; off, the village speaks as before", async () => {
  const { SCRIPT, SCRIPT_LANGS, NAMES } = await import("../../web/js/game/muffle-script.js");
  const { linesFor } = await import("../../web/js/game/muffles.js");
  const own = (id) => SCRIPT.filter((e) => e.who === id && !["quest", "story", "camp", "caravan", "gate"].includes(e.place) && !/\badv\b|adventure|\bafter\b|no voices/.test(e.when));
  for (const id of FOLK.map((f) => f.id)) {
    const least = ["shorefisher", "basket", "child1", "child2"].includes(id) ? 5 : 9; // (the livelier cove's new folk, prototype cove_life)
    assert.ok(own(id).length >= least && own(id).length <= 14, `${NAMES[id]} has about ten lines of its own (${own(id).length})`);
  }
  const voiceIds = new Set(SCRIPT.filter((e) => /\bvoices\b/.test(e.when) && !/no voices/.test(e.when)).map((e) => e.en));
  for (const f of FOLK) for (const lang of SCRIPT_LANGS) for (const hour of [3, 8, 14, 19, 23]) {
    const ctx = { hour, season: "spring", festival: false, known: 1500 };
    const on = linesFor(f, lang, { ...ctx, voices: true });
    assert.ok(on.length >= 2, `${f.id} has something to say at ${hour}h in ${lang} (${on.length})`);
    const anyone = new Set(SCRIPT.filter((e) => e.who === "anyone").map((e) => e[lang]));
    assert.ok(!on.some((l) => anyone.has(l) && !SCRIPT.some((e) => e.who === f.id && e[lang] === l)), `${f.id}: no shared lines with voices on`);
    if (lang === "en") {
      const off = linesFor(f, lang, ctx);
      assert.ok(!off.some((l) => voiceIds.has(l)), `${f.id}: no new voice lines while it is off`);
    }
  }
  const bix = FOLK.find((f) => f.id === "diner1");
  assert.ok(linesFor(bix, "en", { hour: 23 }).includes("Night already? Good. Sleep time."), "off: Bix naps at night, as before");
  assert.ok(!linesFor(bix, "en", { hour: 23, voices: true }).includes("Night already? Good. Sleep time."), "on: Bix, the old night watchman, stays awake");
});

test("Adventure's flags: kept in the save, known ones only, and every adv line waits for a real one", async () => {
  const { FLAGS, flagsOf, setFlag } = await import("../../web/js/game/advlore.js");
  const { SCRIPT } = await import("../../web/js/game/muffle-script.js");
  const game = {};
  assert.equal(setFlag(game, "seen-willow"), true);
  assert.equal(setFlag(game, "seen-willow"), false, "once");
  assert.equal(setFlag(game, "seen-narnia"), false, "an unknown flag is refused");
  assert.deepEqual([...flagsOf(game)], ["seen-willow"]);
  assert.deepEqual([...flagsOf({ advFlags: ["seen-shore", "<b>", 5] })], ["seen-shore"], "anything else in the save is ignored");
  for (const e of SCRIPT) for (const m of String(e.when).matchAll(/adv\s+([a-z0-9_-]+)/g)) assert.ok(FLAGS.includes(m[1]), `${e.id}: ${m[1]} is a flag a run sets`);
  const src = readFileSync(new URL("../../web/js/game/merge.js", import.meta.url), "utf8");
  assert.match(src, /"trophySeen", "advFlags"\]\) out\[k\] = union/, "two devices' flags are joined");
  const py = readFileSync(new URL("../../app/sync/gamemerge.py", import.meta.url), "utf8");
  assert.match(py, /"scenes", "advFlags"\)/, "and on the desktop");
});

test("Adventure's camp and Quiet Market: Bix, Kip and the Wayfarers speak there (and only there), in every language", async () => {
  const { SCRIPT, SCRIPT_LANGS } = await import("../../web/js/game/muffle-script.js");
  const { linesFor } = await import("../../web/js/game/muffles.js");
  for (const f of ADV_FOLK) for (const lang of SCRIPT_LANGS) assert.ok(linesFor(f, lang, { hour: 20, adv: new Set() }).length >= 2, `${f.id} at the ${f.place} in ${lang}`);
  const bix = FOLK.find((f) => f.id === "diner1");
  const camp = new Set(SCRIPT.filter((e) => e.place === "camp").map((e) => e.en));
  assert.ok(!linesFor(bix, "en", { hour: 20 }).some((l) => camp.has(l)), "the camp's lines stay at the camp");
});

test("Adventure's village gate: Bix's three lines, in every language, said only at the gate", async () => {
  const { SCRIPT, SCRIPT_LANGS } = await import("../../web/js/game/muffle-script.js");
  const { linesFor } = await import("../../web/js/game/muffles.js");
  for (const id of ["gate-1", "gate-2", "gate-3"]) {
    const e = SCRIPT.find((x) => x.id === id);
    assert.ok(e && e.place === "gate" && e.who === "diner1", id);
    for (const l of SCRIPT_LANGS) assert.ok(e[l] && e[l].length <= 80, `${id} ${l}`);
  }
  const bix = FOLK.find((f) => f.id === "diner1");
  const gate = new Set(SCRIPT.filter((e) => e.place === "gate").map((e) => e.en));
  for (const hour of [3, 12, 20]) assert.ok(!linesFor(bix, "en", { hour, voices: true }).some((l) => gate.has(l)), "the gate's lines stay at the gate");
});

test("the livelier cove's new Muffles (Gus, Hettie, Moss, Pebble): named, 5 or more lines each, in every language, any hour", async () => {
  const { SCRIPT, SCRIPT_LANGS, NAMES, fits } = await import("../../web/js/game/muffle-script.js");
  for (const [id, name] of [["shorefisher", "Gus"], ["basket", "Hettie"], ["child1", "Moss"], ["child2", "Pebble"]]) {
    assert.equal(NAMES[id], name);
    const mine = SCRIPT.filter((e) => e.who === id);
    assert.ok(mine.length >= 5 && mine.every((e) => e.place === "cove"), id);
    for (const e of mine) for (const l of SCRIPT_LANGS) assert.ok(e[l] && e[l].length <= 80, `${e.id} ${l}`);
    for (const hour of [3, 8, 14, 19, 23]) assert.ok(mine.filter((e) => fits(e.when, { hour, known: 1500 })).length >= 2, `${name} at ${hour}h`);
  }
});
