// Adventure's words in the world (prototypes "adv_big_areas", "adv_secrets_new"): the few everyday words a signpost or a
// Muffle by the road says in the language being learned. Like the door words (advwords.js) they are never translated
// into the app's language by the translation run (tools/i18n/extract.mjs leaves this file out); what a word means is
// the same row in the app's language. Data and pure functions only.
import { DOOR_LANGS, DOOR_WORDS } from "./advwords.js";

/** Each word in every study language, in DOOR_LANGS' order: en ar es fr it pt ca de ru tl ceb fa hi ko ja zh th la. */
export const WORLD_WORDS = {
  north: ["north", "شمال", "norte", "nord", "nord", "norte", "nord", "Norden", "север", "hilaga", "amihanan", "شمال", "उत्तर", "북쪽", "北", "北", "เหนือ", "septentrio"],
  south: ["south", "جنوب", "sur", "sud", "sud", "sul", "sud", "Süden", "юг", "timog", "habagatan", "جنوب", "दक्षिण", "남쪽", "南", "南", "ใต้", "meridies"],
  east: ["east", "شرق", "este", "est", "est", "leste", "est", "Osten", "восток", "silangan", "silangan", "شرق", "पूर्व", "동쪽", "東", "东", "ตะวันออก", "oriens"],
  west: ["west", "غرب", "oeste", "ouest", "ovest", "oeste", "oest", "Westen", "запад", "kanluran", "kasadpan", "غرب", "पश्चिम", "서쪽", "西", "西", "ตะวันตก", "occidens"],
  // (what a signpost names: "dig by the ...")
  tree: ["tree", "شجرة", "árbol", "arbre", "albero", "árvore", "arbre", "Baum", "дерево", "puno", "kahoy", "درخت", "पेड़", "나무", "木", "树", "ต้นไม้", "arbor"],
  boat: ["boat", "قارب", "barco", "bateau", "barca", "barco", "barca", "Boot", "лодка", "bangka", "sakayan", "قایق", "नाव", "배", "船", "船", "เรือ", "navis"],
  water: ["water", "ماء", "agua", "eau", "acqua", "água", "aigua", "Wasser", "вода", "tubig", "tubig", "آب", "पानी", "물", "水", "水", "น้ำ", "aqua"],
  // (the worn pictures on the way to a boss, prototype boss_hints)
  sand: ["sand", "رمل", "arena", "sable", "sabbia", "areia", "sorra", "Sand", "песок", "buhangin", "balas", "شن", "रेत", "모래", "砂", "沙子", "ทราย", "harena"],
  light: ["light", "ضوء", "luz", "lumière", "luce", "luz", "llum", "Licht", "свет", "liwanag", "kahayag", "نور", "रोशनी", "빛", "光", "光", "แสง", "lux"],
  stone: DOOR_WORDS.grotto,
  flower: DOOR_WORDS.willow,
  fire: DOOR_WORDS.ember, rain: DOOR_WORDS.storm, moon: DOOR_WORDS.mistmere, name: DOOR_WORDS.dungeon, wall: DOOR_WORDS.fort, word: DOOR_WORDS.archive,
};

/** Word `id` in the language being learned, and what it means in the app's language (English when that has none); a
 * language with no row reads the English word. `same`: the two are one word (the app is in the language learned). */
export function worldWord(id, lang, appLang = "en") {
  const row = WORLD_WORDS[id];
  if (!row) return null;
  const at = (code) => { const i = DOOR_LANGS.indexOf(code); return i >= 0 ? row[i] : null; };
  const word = at(lang) || row[0], meaning = at(appLang) || row[0];
  return { word, meaning, same: word === meaning };
}
/** The way from `p` to `q` as one of the four words. */
export function wayWord(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y;
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "west" : "east") : dy < 0 ? "north" : "south";
}
