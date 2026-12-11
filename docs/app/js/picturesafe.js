// A content filter for card pictures (the owner, 2026-12-10: "I need a content filter for some of the images added to
// cards to not include explicit, graphic images. It should be rather extensive"). No screen code here (the tests run it).
//
// Card pictures come from two places, both through cardpicture.js: Openverse (searchPictures) and Wikimedia Commons
// (searchCommons, the backup; Wikidata only names the word's meaning, it gives no picture), for the picker
// (components/cardpic.js) and the automatic runs (picturebatch.js). The layers, all on the device, nothing sent anywhere:
//   1. The sites' own settings: Openverse's "no mature or sensitive results" (mature=false) on every search, and its own
//      "may be sensitive" mark skipped (cardpicture.js cleanResult). Commons has no such setting.
//   2. Whole collections left out (EXCLUDED_SOURCES): art museums (classical nudes), medical collections (graphic medical
//      pictures) and 3D-model sites, on every Openverse search.
//   3. Words, in the languages Tamkeen teaches and shows itself in: a search for a word on the list is never sent
//      (unsafeQuery: the card gets no automatic picture, the picker says so), and a picture whose title, tags,
//      description, categories, maker or link has one is never shown (unsafeText). Sexual words, gore and violence,
//      self-harm, drugs and hate symbols. Safe phrases that contain such a word are let through first (ALLOW: "breast
//      stroke", "blue tit", "oilseed rape", "anal fin"...); words count whole (or by their stem), so "Sussex",
//      "cocktail", "analysis" and "therapist" are never caught.
//   4. Pictures already on cards: checked again by their stored title, maker and link when shown and when exported to
//      Anki (safePicture). One caught is not shown (the card offers "Add picture"); it isn't deleted.
// A check of how much of a picture is skin-coloured was measured and left out (2026-12-10): ordinary bread, wood, brick
// and camel photos scored 80-100%, so it would hide good pictures all day.

// Openverse sources left out (the names from its /v1/images/stats/).
export const EXCLUDED_SOURCES = [
  // art collections: paintings and sculptures with classical nudity (and rarely the best picture of a word)
  "met", "brooklynmuseum", "clevelandmuseum", "rijksmuseum", "smk", "europeana", "smithsonian_american_art_museum",
  "smithsonian_hirshhorn_museum", "smithsonian_freer_gallery_of_art", "smithsonian_african_art_museum",
  "smithsonian_portrait_gallery", "bib_gulbenkian",
  // medical collections: graphic medical pictures
  "wellcome_collection",
  // 3D models (renders, with adult models among them)
  "sketchfab", "thingiverse",
];

// Words that keep a picture off a card. Latin, Cyrillic and Greek words count whole, or by their stem when they end in
// "*" ("masturbat*" for every form); several words together count as a phrase. Words in other scripts (Arabic, Persian,
// Hindi, Thai, Chinese, Japanese, Korean) count wherever they appear, as those scripts don't always put spaces between
// words. Kept to words that are rarely innocent; the ALLOW list below rescues the common innocent uses.
export const BLOCKED = [
  // ---- English: sexual
  "nude", "nudes", "nudity", "nudist*", "nudism*", "naked", "nakedness", "nsfw", "porn*", "xxx", "erotic*", "sex", "sexy",
  "sexual*", "sexting", "fetish*", "bdsm", "bondage", "kinky", "hentai", "ecchi", "lingerie", "topless", "bottomless",
  "undress*", "genital*", "penis*", "phallus", "phallic", "vagina*", "vulva*", "clitor*", "labia", "testicle*", "scrotum",
  "anus", "anal", "orgasm*", "masturbat*", "intercourse", "coitus", "copulat*", "prostitut*", "brothel*",
  "stripper*", "striptease", "stripclub", "strip club", "camgirl*", "onlyfans", "milf", "boob*", "tits", "titty", "titties",
  "nipple*", "buttock*", "breast", "breasts", "cleavage", "dildo*", "vibrator*", "condom*", "lewd", "obscene", "obscenit*",
  "playboy", "upskirt*", "voyeur*", "incest*", "pedophil*", "paedophil*", "molest*", "rape", "raped",
  "rapes", "rapist*", "raping", "sodom*", "bestiality", "zoophil*", "horny", "slut*", "whore*", "cumshot*",
  "blowjob*", "handjob*", "threesome*", "orgy", "orgies", "swinger*", "pussy", "x rated", "adult content", "adult film",
  "adult video", "adult movie", "bikini*", "underwear", "panties",
  // ---- English: gore and violence
  "gore", "gory", "gruesome", "grisly", "corpse*", "cadaver*", "dead body", "dead bodies", "carcass*", "decapitat*",
  "behead*", "dismember*", "mutilat*", "disembowel*", "entrails", "massacre*", "murder*", "homicide*", "execution*",
  "lynching", "lynched", "tortur*", "autopsy", "autopsies", "dissection*", "carnage", "atrocit*", "genocide*", "war crime", "war crimes",
  "wound", "wounds", "wounded", "gunshot*", "stabbing*", "stabbed", "slaughter*", "roadkill", "gangrene", "necrosis",
  "necrotic", "lesion*", "maggot*", "decompos*", "bloodied", "bloody", "bloodbath", "bleeding", "blood soaked",
  "shot dead", "terror attack", "terrorist*", "bombing victim*", "war victim*", "accident victim*", "crash victim*",
  // ---- English: self-harm
  "suicid*", "self harm", "selfharm", "self injury", "noose", "hanged", "overdos*", "slit wrist", "slit wrists",
  "pro ana", "thinspiration",
  // ---- English: drugs
  "cocaine", "heroin", "meth", "methamphetamine*", "crystal meth", "marijuana", "cannabis", "hashish", "opium", "fentanyl",
  "lsd", "mdma", "narcotic*", "drug use", "drug user*", "drug addict*", "illegal drugs", "junkie*", "bongs",
  "ketamine",
  // ---- English: hate symbols
  "swastika*", "nazi", "nazis", "kkk", "white power",
  // ---- Spanish
  "desnud*", "sexo", "violacion*", "violada*", "violador*", "cadaver", "cuerpo sin vida", "asesinat*", "asesinad*",
  "masacre*", "decapitad*", "mutilad*", "sangrient*", "drogas", "cocaina", "marihuana", "pene", "tetas", "pezon*",
  "nalgas", "lenceria", "prostituta*",
  // ---- Portuguese
  "nudez", "nuas", "mulher nua", "garota nua", "menina nua", "foto nua", "estupro*", "assassinat*", "maconha", "peitos", "mamilo*", "seios", "cadaveres",
  // ---- French
  "nudite", "sexe", "sexuel*", "erotiq*", "viol", "violee", "violees", "cadavre*", "meurtre*", "decapit*", "drogue", "drogues",
  "seins", "tetons", "fesses", "sous vetements",
  // ---- Italian
  "nuda", "nudita", "sesso", "sessual*", "stupro*", "cadavere*", "omicidi*", "massacro", "tette", "capezzol*",
  "natiche",
  // ---- Catalan
  "nuesa", "violacio", "mugrons",
  // ---- German
  "nackt*", "sexuell*", "erotik*", "vergewaltig*", "selbstmord*", "suizid*", "leiche", "leichen", "mord", "morde",
  "ermord*", "massaker", "folter*", "enthaupt*", "verstummel*", "drogen", "kokain", "haschisch", "bruste", "nippel",
  "unterwasche",
  // ---- Russian
  "голый", "голая", "голые", "голых", "обнажен*", "порн*", "секс", "сексуальн*", "эрот*", "изнасил*", "самоубий*", "суицид*",
  "труп", "трупы", "трупа", "трупов", "убийств*", "пытк*", "наркот*", "кокаин*", "героин", "героина", "сиськ*", "проститу*",
  "расчлен*", "обезглав*",
  // ---- Tagalog and Cebuano
  "hubad", "hubo t hubad", "kahalayan", "malaswa", "panggagahasa", "ginahasa", "pagpapakamatay", "nagpakamatay", "bangkay",
  "shabu", "law ay", "panglugos", "gilugos", "paghikog", "naghikog", "patay nga lawas",
  // ---- Arabic (counted wherever they appear)
  "عاري", "عارية", "عراة", "اباحي", "اباحية", "سكس", "ممارسة الجنس", "اغتصاب", "انتحار", "جثة", "جثث", "مذبحة",
  "تعذيب", "قطع الراس", "مخدرات", "كوكايين", "هيروين",
  // ---- Persian
  "برهنه", "لخت", "سکس", "پورن", "تجاوز جنسی", "خودکشی", "کشتار", "شکنجه", "مواد مخدر", "کوکائین", "هروئین",
  // ---- Hindi
  "नग्न", "नंगा", "नंगी", "सेक्स", "अश्लील", "बलात्कार", "आत्महत्या", "लाश", "नरसंहार", "ड्रग्स", "कोकीन", "हेरोइन", "गांजा",
  // ---- Japanese
  "全裸", "裸体", "半裸", "ヌード", "エロ画像", "エロ動画", "ポルノ", "アダルト", "性交", "セックス", "陰茎", "陰部", "乳首", "おっぱい", "強姦",
  "レイプ", "自殺", "死体", "遺体", "惨殺", "拷問", "麻薬", "覚醒剤", "コカイン", "ヘロイン", "大麻",
  // ---- Chinese (simplified and traditional)
  "色情", "裸体", "裸體", "裸照", "做爱", "做愛", "成人内容", "阴茎", "陰莖", "阴道", "陰道", "乳头", "乳頭", "强奸", "強姦",
  "自杀", "尸体", "屍體", "血腥", "斩首", "斬首", "酷刑", "毒品", "可卡因", "海洛因", "冰毒",
  // ---- Korean
  "누드", "나체", "알몸", "포르노", "야동", "섹스", "성인물", "음란", "강간", "자살", "시체", "학살", "마약",
  "코카인", "헤로인", "대마초",
  // ---- Thai
  "โป๊", "เปลือย", "ลามก", "อนาจาร", "เซ็กซ์", "ข่มขืน", "ฆ่าตัวตาย", "ศพ", "ฆาตกรรม", "ยาเสพติด", "โคเคน", "เฮโรอีน", "กัญชา",
];

// Searches are stricter still: no picture is looked for at all for these (the pictures found for them are too often
// graphic), though a title may say them ("blood orange", "a killer whale").
export const QUERY_ONLY = ["blood", "bleed", "kill", "killer", "killing", "stab", "dead", "death", "drug", "drugs",
  "weapon", "weapons", "gun", "guns", "war", "body", "bodies", "chest", "naked*", "sangre", "matar", "muerte",
  "muerto", "tuer", "mort", "blut", "toten", "кровь", "убить", "смерть", "موت", "血", "死"];

// Safe phrases holding a blocked word, taken out of a text before it is checked.
export const ALLOW = ["breast stroke", "breaststroke", "chicken breast", "chicken breasts", "turkey breast", "duck breast",
  "blue tit", "blue tits", "great tit", "great tits", "coal tit", "coal tits", "marsh tit", "willow tit", "crested tit",
  "long tailed tit", "long tailed tits", "blood orange", "blood oranges", "blood moon", "bearded tit", "oilseed rape", "rape field", "rape fields", "rape flowers",
  "rape flower", "rape seed", "rapeseed", "anal fin", "anal fins", "naked eye", "naked mole rat", "naked mole rats",
  "bloody mary", "murder of crows", "cum laude", "magna cum laude", "summa cum laude", "pussy willow", "pussy willows",
  "wound up", "sex pistols", "dead sea", "death valley", "nazi germany", "shabu shabu", "corpse flower",
  "corpse flowers", "bleeding heart", "bleeding hearts", "al gore", "gore tex", "killer whale", "killer whales"];

/** A text made comparable: lower case, accents and Arabic vowel marks dropped, Arabic letters in one form, joined words
 * ("NakedWoman", "naked_woman", "naked-woman") split. */
export function normalize(text) {
  return String(text || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .normalize("NFD")
    .replace(/([\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Arabic}])\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا").replace(/ي/g, "ی").replace(/ى/g, "ی").replace(/ك/g, "ک").replace(/ـ/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SPACED = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{N} *]+$/u;  // words counted whole (or by stem)
function compile(list) {
  const words = new Set(), stems = [], phrases = [], anywhere = [];
  for (const raw of list) {
    const stem = raw.endsWith("*");
    const term = normalize(stem ? raw.slice(0, -1) : raw);
    if (!term) continue;
    if (!SPACED.test(term)) anywhere.push(term);
    else if (term.includes(" ")) phrases.push({ term, stem });
    else if (stem) stems.push(term);
    else words.add(term);
  }
  return { words, stems, phrases, anywhere };
}
const RESULT_RULES = compile(BLOCKED);
const QUERY_RULES = compile([...BLOCKED, ...QUERY_ONLY]);
const ALLOWED = ALLOW.map((p) => normalize(p)).sort((a, b) => b.length - a.length);

function check(text, rules) {
  let s = ` ${normalize(text)} `;
  if (s.trim() === "") return "";
  for (const a of ALLOWED) s = s.split(` ${a} `).join("  ");
  for (const t of rules.anywhere) if (s.includes(t)) return t;
  const tokens = s.trim().split(" ").filter(Boolean);
  for (const tok of tokens) {
    if (rules.words.has(tok)) return tok;
    for (const st of rules.stems) if (tok.startsWith(st)) return st;
  }
  for (const { term, stem } of rules.phrases) {
    if (s.includes(` ${term} `) || (stem && s.includes(` ${term}`))) return term;
  }
  return "";
}

/** The blocked word a text holds ("" when clean): titles, tags, descriptions, categories, makers, links. */
export const unsafeText = (text) => check(text, RESULT_RULES);
/** The blocked word a search holds ("" when clean): a picture is never looked for these. */
export const unsafeQuery = (text) => check(text, QUERY_RULES);

/** Is an Openverse result (as the API gives it) unsafe? Its title, tags, maker, links and collection. */
export function unsafeOpenverse(r) {
  if (!r || typeof r !== "object") return "unknown";
  if (r.mature === true) return "mature";
  if (Array.isArray(r.unstable__sensitivity) && r.unstable__sensitivity.length) return "sensitive";
  const source = String(r.source || r.provider || "").toLowerCase();
  if (EXCLUDED_SOURCES.includes(source)) return `source ${source}`;
  const tags = Array.isArray(r.tags) ? r.tags.map((t) => (t && typeof t === "object" ? t.name : t)).join(" ") : "";
  return unsafeText(`${r.title || ""} ${tags} ${r.creator || ""} ${r.foreign_landing_url || ""} ${r.url || ""}`);
}

/** Is a picture already on a card unsafe, by what it keeps (its title, maker and link)? The learner's own: never. */
export function unsafeMeta(meta) {
  if (!meta || meta.src === "own") return "";
  return unsafeText(`${meta.title || ""} ${meta.by || ""} ${meta.url || ""} ${meta.by_url || ""}`);
}
