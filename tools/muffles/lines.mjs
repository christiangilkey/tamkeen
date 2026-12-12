// The Muffles' lines as one plain text file the owner reads and edits (the owner, 2026-11-28: "every line in a plain
// text file he can audit quickly, deleting the ones he doesn't like ... so lines he deletes really disappear from the
// game"): game/muffle-lines.txt, one line a row, what it is about on the same row:
//
//   [Pip | market, bread stall | morning | taking bread out of the oven] "The bread is hot! Is it too hot? Sorry!"  #market-19
//
// The game reads web/js/game/muffle-script.js (every line in all 18 study languages); this tool keeps the two in step.
//   node tools/muffles/lines.mjs sync     the text file -> muffle-script.js: rows deleted there leave the game, a row's
//                                         who / where / when / doing changed there changes in the game, and the rows are
//                                         kept in the file's order. A row with no #id, or whose English was changed,
//                                         needs its 17 translations first: they are listed and nothing is written.
//   node tools/muffles/lines.mjs export   muffle-script.js -> the text file (after lines were added in code)
//   node tools/muffles/lines.mjs check    exit 1 if the two differ (tests/js/muffles.test.mjs runs the same check)

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const TXT = join(root, "game", "muffle-lines.txt");
const JS = join(root, "web", "js", "game", "muffle-script.js");

const PLACE_WORD = { market: "market", tavern: "tavern", hall: "hall", pier: "pier", square: "square", story: "story circle", quest: "quest card", cove: "cove",
  camp: "camp", caravan: "caravan", gate: "gate" }; // (camp, caravan: Adventure's camp and the Quiet Market, advlore.js; gate: the
  // village gate Adventure is walked out through, Bix's three lines, picked by id)
const WORD_PLACE = Object.fromEntries(Object.entries(PLACE_WORD).map(([k, v]) => [v, k]));
WORD_PLACE["village square"] = "square";

const HEAD = `# Every line the Muffles say: one line a row, what it's about on the same row.
#
#   [who | where | when | what they're doing] "the line in English"  #its id
#
#   who      a Muffle's name (Pip, Hazel, Nell...), or "any market Muffle" (every Muffle there says it, in turn)
#   where    the place (market, tavern, hall, pier, square, story circle, quest card, cove; in Adventure: camp, caravan, gate),
#            then the spot if it has one
#   when     any, day (6 to 18), morning, afternoon, evening, night, a season (spring...), festival (Sundays),
#            "words 200" (knows 200 words), "under 1000" (knows fewer), "after pip-loaf" (that quest story is done);
#            "voices" (only while the new Muffle voices are being tried: then each Muffle says only its own lines),
#            "no voices" (only without them); "adventure" (Adventure is on), "adv seen-willow" (once the player has
#            been to Willow falls in Adventure; the list: web/js/game/advlore.js FLAGS), "before adv seen-willow"
#            (until then); with commas, all must hold
#   doing    what they're doing then (for you to read; the game doesn't check it)
#
# To take a line out of the game: delete its row, save, and tell a Tamkeen chat "sync the Muffle lines".
# To change when a line is said, or who says it: change it in the brackets, the same way.
# To add a line: add a row with no #id at the end (or change a line's English); the chat writes it in the other 17
# languages, gives it an id and puts it in the game. Rows starting with # are notes, never said.
# The game's own copy, in every language: web/js/game/muffle-script.js (tools/muffles/lines.mjs keeps them in step).
`;

const load = async () => import(`file:///${JS.replace(/\\/g, "/")}?t=${Date.now()}`);

/** One entry as its text row. */
export function rowOf(e, NAMES) {
  const who = e.who === "anyone" ? `any ${PLACE_WORD[e.place] || e.place} Muffle` : NAMES[e.who] || e.who;
  const where = [PLACE_WORD[e.place] || e.place, e.spot].filter(Boolean).join(", ");
  const when = e.when ? e.when.split(",").map((w) => w.trim()).join(", ") : "any";
  return `[${who} | ${where} | ${when} | ${e.doing || ""}] ${JSON.stringify(e.en)}  #${e.id}`;
}

/** The text file read: [{row, who, place, spot, when, doing, en, id}] and the section headings ({section}). */
export function parse(text, NAMES) {
  const byName = Object.fromEntries(Object.entries(NAMES).map(([id, n]) => [n.toLowerCase(), id]));
  const out = [];
  const bad = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const s = line.trim();
    if (!s) return;
    if (s.startsWith("## ")) { out.push({ section: s.slice(3).trim() }); return; }
    if (s.startsWith("#")) return;
    const m = /^\[([^\]]*)\]\s*"((?:[^"\\]|\\.)*)"\s*(?:#\s*([a-z0-9]+(?:-[a-z0-9]+)*))?\s*$/.exec(s);
    if (!m) { bad.push(`line ${i + 1}: ${s}`); return; }
    const [whoW, whereW = "", whenW = "", doing = ""] = m[1].split("|").map((x) => x.trim());
    const [placeW, ...spotW] = whereW.split(",").map((x) => x.trim());
    const place = WORD_PLACE[placeW.toLowerCase()];
    const lw = whoW.toLowerCase();
    const who = /^any\b/.test(lw) ? "anyone" : byName[lw] || null;
    if (!place || !who) { bad.push(`line ${i + 1}: ${!place ? `where "${placeW}"` : `who "${whoW}"`} isn't known`); return; }
    const when = whenW.toLowerCase() === "any" || !whenW ? "" : whenW.split(",").map((x) => x.trim().toLowerCase()).join(",");
    out.push({ row: i + 1, who, place, spot: spotW.join(", "), when, doing, en: JSON.parse(`"${m[2]}"`), id: m[3] || null });
  });
  return { rows: out, bad };
}

/** The script with the text file's rows: {script, news: rows needing translating, gone: ids left out}. */
export function merge(SCRIPT, rows) {
  const byId = new Map(SCRIPT.map((e) => [e.id, e]));
  const script = [], news = [], sections = [];
  let section = "";
  for (const r of rows) {
    if (r.section !== undefined) { section = r.section; continue; }
    const e = r.id && byId.get(r.id);
    if (!e) { news.push({ ...r, why: r.id ? "an id the game doesn't have" : "a new line" }); continue; }
    if (e.en !== r.en) { news.push({ ...r, why: "its English changed" }); continue; }
    const next = { ...e, who: r.who, place: r.place, when: r.when };
    if (r.spot) next.spot = r.spot; else delete next.spot;
    if (r.doing) next.doing = r.doing; else delete next.doing;
    script.push(next);
    sections.push(section);
  }
  const kept = new Set(script.map((e) => e.id));
  return { script, sections, news, gone: SCRIPT.filter((e) => !kept.has(e.id)).map((e) => e.id) };
}

const FIELDS = ["id", "place", "who", "when", "spot", "doing"];
/** The SCRIPT array's source, sections as comments. */
export function source(script, sections, LANGS) {
  const out = [];
  let at = null;
  script.forEach((e, i) => {
    if (sections[i] !== at) { at = sections[i]; if (at) out.push(`\n  // ----- ${at} -----`); }
    const head = FIELDS.filter((k) => k in e && (k === "when" || e[k] !== "")).map((k) => `${k}: ${JSON.stringify(e[k])}`).join(", ");
    const langs = e.langs ? `, langs: ${JSON.stringify(e.langs)}` : "";
    const body = LANGS.filter((l) => typeof e[l] === "string").map((l) => `    ${l}: ${JSON.stringify(e[l])}`).join(",\n");
    out.push(`  { ${head}${langs},\n${body} },`);
  });
  return out.join("\n");
}

async function main(cmd) {
  const mod = await load();
  const { SCRIPT, SCRIPT_LANGS, NAMES } = mod;
  if (cmd === "export") {
    // grouped by place, then who: the place's shared lines first, then each Muffle's own (the Cast's order)
    const places = Object.keys(PLACE_WORD), who = ["anyone", ...Object.keys(NAMES)];
    const key = (e) => [places.indexOf(e.place), who.indexOf(e.who)];
    const sorted = SCRIPT.map((e, i) => ({ e, i })).sort((p, q) => {
      const [a1, a2] = key(p.e), [b1, b2] = key(q.e);
      return a1 - b1 || a2 - b2 || p.i - q.i;
    }).map((x) => x.e);
    const body = [];
    let at = null;
    for (const e of sorted) {
      const word = PLACE_WORD[e.place] || e.place;
      const group = `${word[0].toUpperCase()}${word.slice(1)}: ${e.who === "anyone" ? "any Muffle there" : NAMES[e.who] || e.who}`;
      if (group !== at) { body.push(`${at ? "\n" : ""}## ${group}`); at = group; }
      body.push(rowOf(e, NAMES));
    }
    writeFileSync(TXT, `${HEAD}\n${body.join("\n")}\n`);
    console.log(`${SCRIPT.length} lines -> ${TXT}`);
    return 0;
  }
  const { rows, bad } = parse(readFileSync(TXT, "utf8"), NAMES);
  if (bad.length) { console.error(`Rows the game can't read:\n  ${bad.join("\n  ")}`); return 1; }
  const m = merge(SCRIPT, rows);
  if (cmd === "check") {
    const same = !m.news.length && !m.gone.length && JSON.stringify(m.script) === JSON.stringify(SCRIPT.map((e) => e));
    if (!same) console.error(`game/muffle-lines.txt and muffle-script.js differ: run node tools/muffles/lines.mjs sync`);
    return same ? 0 : 1;
  }
  if (cmd === "sync") {
    if (m.news.length) {
      console.error(`These rows need their 17 translations (add each to muffle-script.js with an id, put the id on its row, then sync again):`);
      for (const n of m.news) console.error(`  line ${n.row} (${n.why}): ${JSON.stringify(n.en)}`);
      return 1;
    }
    const js = readFileSync(JS, "utf8");
    const a = js.indexOf("export const SCRIPT = [");
    const b = js.indexOf("\n];\n", a);
    writeFileSync(JS, `${js.slice(0, a)}export const SCRIPT = [\n${source(m.script, m.sections, SCRIPT_LANGS)}${js.slice(b)}`);
    console.log(`${m.script.length} lines in the game${m.gone.length ? `; taken out: ${m.gone.join(", ")}` : ""}`);
    return 0;
  }
  console.error("node tools/muffles/lines.mjs sync | export | check");
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv[2]);
