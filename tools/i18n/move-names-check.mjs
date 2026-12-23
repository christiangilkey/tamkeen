// Do any of the game's move names, in English or as translated, equal an official Pokémon move name?
//
//   node tools/i18n/move-names-check.mjs            (reads the public list from the internet, keeps nothing)
//   node tools/i18n/move-names-check.mjs --file move_names.csv   (a copy of that list already on disk)
//   node tools/i18n/move-names-check.mjs --json     (the findings as JSON, for another tool)
//
// The owner's rule: our own names, never another game's. The English names are checked by hand when they are
// written; the translations are made by machine at each release, and a plain word for "dig" or "ember" can come
// out as the very name that game uses in that language. Run this at a release, after the translations are made
// (in the clean copy, never on main), and change the names it lists.
//
// The list it checks against is PokeAPI's table of move names (938 moves) in Japanese, Korean, Chinese (both
// scripts), French, German, Spanish (Spain and Latin America), Italian and English:
//   https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/move_names.csv
// It has NO Portuguese names (that game's moves were not put into Portuguese when the table was made), so
// Portuguese cannot be checked here: read those by eye. The other eight of our languages (ar, ca, ceb, fa, hi,
// ru, th, tl) are not in the table either.
//
// What counts as the same: the two names equal once case, spaces, hyphens and punctuation are taken out. A name
// that is merely close ("Vine Snap" beside "Vine Whip") is not found: that takes a reader.
//
// OURS below gives, for each name found, a replacement built from the move's plain meaning. THEY ARE MACHINE-MADE
// AND NO NATIVE SPEAKER HAS READ THEM. Each is checked against the same list; have someone who speaks the
// language read them before they ship.
import { readFileSync, existsSync } from "node:fs";
import { MOVES } from "../../web/js/game/data.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";

const LIST = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/move_names.csv";
// (the table's language numbers: data/v2/csv/languages.csv)
const TABLE = { ja: [1, 11], ko: [3], zh: [4, 12], fr: [5], de: [6], es: [7, 14], it: [8], en: [9] };
export const CHECKED = ["ja", "ko", "zh", "fr", "de", "es", "it"];
export const UNCHECKED = ["pt"]; // (asked for, and not in the table)

/** A name with case, spaces, hyphens and punctuation taken out. */
export const plain = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s\-‐-―・･·'’`´.,!?！？。、:：]/g, "");

/**
 * Replacements for the names found, by language then move id: built from the move's plain meaning.
 * MACHINE-MADE, UNREAD BY NATIVE SPEAKERS. Keyed by id, so they outlive an English rename.
 */
export const OURS = {
  // (Where the English name is itself about to change (the rename list of 2026-12-23: Tackle -> Ram, Vine Whip -> Vine
  // Snap, Splash -> Spray, Thunderclap -> Lightning, Rockslide -> Falling Rocks, Charge -> Stampede, Tailwind ->
  // Updraft, Pounce -> Dart, Body Slam -> Cannonball or Barge, Shockwave -> Ripple, Energy Orb -> Heavy Orb,
  // Overgrowth -> Thicket), the replacement follows the NEW meaning. If the owner picks other names, redo those.)
  ja: {
    tackle: "ぶつかる", cinder: "もえがら", vine: "つるはじき", rockslide: "らくせき", thunderclap: "いなびかり", riptide: "ひきなみ",
    charge: "ぼうそう", tailwind: "じょうしょうきりゅう", insight: "どうさつ", hoard: "ためこむ", pounce: "とびこみ", war_cry: "ときのこえ",
    burrow: "もぐる", energy_orb: "おもいたま",
  },
  ko: { tackle: "부딪치기", guard: "막기", vine: "덩굴 튕기기", charge: "폭주", tailwind: "상승기류", body_slam: "대포알" },
  zh: {
    tackle: "冲撞", vine: "藤条弹击", rockslide: "乱石坠落", zap: "电花", charge: "狂奔", tailwind: "上升气流", war_cry: "呐喊", startle: "吓一跳",
    body_slam: "炮弹", energy_orb: "重光球",
  },
  fr: {
    tackle: "Coup de bélier", overgrowth: "Fourré", rockslide: "Chute de pierres", bounce_back: "Reprise", tailwind: "Courant ascendant",
    second_wind: "Regain de souffle", pounce: "Élan", haste: "Accélération", body_slam: "Boulet de canon", shockwave: "Ondulation", leap: "Grand saut",
  },
  de: { vine: "Rankenschnalzer", thunderclap: "Blitzeinschlag", splash: "Wasserspritzer", tailwind: "Aufwind", sky_dive: "Himmelssturz", shockwave: "Wellenring" },
  es: {
    tackle: "Embestida", vine: "Chasquido de liana", rockslide: "Caída de rocas", zap: "Calambrazo", thunderclap: "Relámpago", splash: "Rociada",
    bounce_back: "Reponerse", charge: "Estampida", mend: "Sanar", scorch: "Chamuscar", burrow: "Túnel", flare: "Bengala",
  },
  it: {
    wildfire: "Incendio boschivo", rockslide: "Pioggia di sassi", thunderclap: "Lampo", bounce_back: "Riscossa", focus: "Mente ferma", pounce: "Scatto",
    seeker: "Inseguitore", scorch: "Terra bruciata", body_slam: "Palla di cannone", leap: "Gran salto", flare: "Fiammata",
  },
};

/** The official names by language: Map(plain name -> English name of that move). */
export function officialNames(csv) {
  const rows = csv.split(/\r?\n/).slice(1).map((line) => { const a = line.indexOf(","), b = line.indexOf(",", a + 1); return [line.slice(0, a), Number(line.slice(a + 1, b)), line.slice(b + 1).replace(/^"|"$/g, "")]; }).filter((r) => r[2]);
  const english = new Map(rows.filter((r) => r[1] === 9).map((r) => [r[0], r[2]]));
  const out = {};
  for (const [lang, ids] of Object.entries(TABLE)) {
    out[lang] = new Map();
    for (const [move, id, name] of rows) if (ids.includes(id)) out[lang].set(plain(name), english.get(move) || `move ${move}`);
  }
  return out;
}

/** Every move name the game shows: [{id, name}] (the creatures' moves and the raid bosses' own). */
export const ourMoves = () => [...MOVES, ...BOSS_MOVES].map((m) => ({ id: m.id, name: m.name }));

/** The findings: {english: [...], languages: {ja: {found: [...], untranslated: n}}, replacements: [...]}. `translations(lang)` gives that language's table. */
export function check(official, translations) {
  const moves = ourMoves();
  const english = moves.filter((m) => official.en.has(plain(m.name))).map((m) => ({ id: m.id, name: m.name, same: official.en.get(plain(m.name)) }));
  const languages = {}, bad = [];
  for (const lang of CHECKED) {
    const table = translations(lang) || {};
    const found = [];
    let untranslated = 0;
    for (const m of moves) {
      const ours = table[m.name];
      if (!ours || ours === m.name) { untranslated++; continue; }
      const same = official[lang].get(plain(ours));
      if (!same) continue;
      const fix = (OURS[lang] || {})[m.id] || null;
      found.push({ id: m.id, name: m.name, ours, same, fix });
    }
    languages[lang] = { found, untranslated };
    for (const [id, fix] of Object.entries(OURS[lang] || {})) { // a replacement must not be one of their names either
      const same = official[lang].get(plain(fix));
      if (same) bad.push({ lang, id, fix, same });
      if (!moves.some((m) => m.id === id)) bad.push({ lang, id, fix, same: "(no such move)" });
    }
  }
  return { english, languages, bad };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());
if (isMain) {
  const at = process.argv.indexOf("--file");
  const csv = at > 0 ? readFileSync(process.argv[at + 1], "utf8") : await (await fetch(LIST)).text();
  const official = officialNames(csv);
  const root = new URL("../../web/i18n/", import.meta.url);
  const r = check(official, (lang) => (existsSync(new URL(`${lang}.json`, root)) ? JSON.parse(readFileSync(new URL(`${lang}.json`, root), "utf8")) : null));
  if (process.argv.includes("--json")) { console.log(JSON.stringify(r, null, 1)); process.exit(0); }
  const moves = ourMoves();
  console.log(`${moves.length} move names checked against ${official.en.size} official ones.`);
  console.log(`\nEnglish: ${r.english.length} the same` + (r.english.length ? ":" : "."));
  for (const f of r.english) console.log(`  ${f.id.padEnd(16)} ${f.name}`);
  for (const lang of CHECKED) {
    const { found, untranslated } = r.languages[lang];
    console.log(`\n${lang}: ${found.length} the same` + (untranslated ? ` (${untranslated} names have no translation yet)` : "") + (found.length ? ":" : "."));
    for (const f of found) console.log(`  ${f.id.padEnd(16)} ${f.name.padEnd(16)} ours: ${f.ours}  =  their "${f.same}"` + (f.fix ? `  ->  ${f.fix}  (machine-made, unread)` : "  ->  NO REPLACEMENT WRITTEN"));
  }
  for (const lang of UNCHECKED) console.log(`\n${lang}: NOT CHECKED. The list has no ${lang} names: read these by eye.`);
  if (r.bad.length) { console.log("\nReplacements that are themselves official names, or belong to no move:"); for (const b of r.bad) console.log(`  ${b.lang} ${b.id}: ${b.fix} = "${b.same}"`); }
  console.log("\nEvery replacement above was made by machine from the move's plain meaning. No native speaker has read them.");
  process.exitCode = r.english.length || r.bad.length || CHECKED.some((l) => r.languages[l].found.some((f) => !f.fix)) ? 1 : 0;
}
