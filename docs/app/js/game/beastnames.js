// The creatures' names from real folklore (prototype "creature_names_new"; the owner, 2026-12-23: names "from mythology
// of our different languages", "steeped in real culture"; this list approved the same day: "the names look great").
//
// Only what is SHOWN changes. A creature kind keeps its id (beasts.js, saves, sync and what friends receive hold ids,
// never names), and beasts.js keeps its old name, which is what shows with the prototype off and in older versions of
// the app. A name a player gave their own creature is theirs and is never touched: the callers show it first.
//
// Each kind: `name` (Latin letters, shown as written in the interface languages that use them), `was` (its name in
// beasts.js, checked by tests/js/beastnames.test.mjs), `say` (how to say it, for an English reader), `from` (the
// language the name is from), `script` (the name in that language's own letters, when they aren't Latin), `story` (a
// few sentences for the creature's page, our own words), and `local`: the name in the letters of the interface
// languages that don't use Latin ones. `seen` lists the `local` spellings found as that name in a source (that
// language's Wikipedia, Wikidata, Wiktionary, a Korean encyclopedia, or the app's own translations before); the others
// were spelled by sound and wait for a native speaker's look (unchecked() lists them).
// Names are never machine-translated: they are not passed through t(). The stories and the language names are.
import { t, uiLanguage } from "../i18n.js";
import { feature } from "../prototype.js";
import { beastById } from "./data.js";
import { beastOf, formOf } from "./genome.js";

/** A creature's name, or what it is when it has none; an egg is only ever "Egg": what will hatch from it stays a surprise. */
export const kindOrName = (g) => g.name || (formOf(g).id === "egg" ? "Egg" : kindName(beastOf(g).id));

/** Show `local` spellings in the interface languages that have them (false: the Latin name everywhere). */
export const LOCAL_SPELLINGS = true;

export const KIND_NAMES = {
  chick: { name: "Huma", was: "Phoenix chick", say: "HOO-ma", from: "Persian", script: "هما",
    local: { ar: "هوما", fa: "هما", hi: "हुमा", ja: "フマ", ko: "호마", ru: "Хумай", th: "ฮูมา", zh: "呼玛" }, seen: ["ar", "fa", "ja", "ko", "ru", "zh"],
    story: "The luckiest bird in Persia, flying so high that nobody ever sees it land. People said that if its shadow fell on you, you would wear a crown one day." },
  fluffball: { name: "Minairó", was: "Fluffball", say: "mee-nye-ROH", from: "Catalan",
    local: { ar: "مينايرو", fa: "مینایرو", hi: "मिनाइरो", ja: "ミナイロー", ko: "미나이로", ru: "Минайро", th: "มินายโร", zh: "米奈罗" }, seen: [],
    story: "In the Pyrenees, minairons were tiny helpers kept in a needle case. Open it and they all cry at once: what shall we do, what shall we say? Give them work quickly, because they cannot bear to be idle." },
  dragon_whelp: { name: "Cuélebre", was: "Dragon whelp", say: "KWEH-leh-breh", from: "Asturian (Spain)",
    local: { ar: "كويلبر", fa: "کوئلبره", hi: "कुएलेब्रे", ja: "クエレブレ", ko: "쿠엘레브레", ru: "Куэлебре", th: "กูเอเลเบร", zh: "库埃莱布雷" }, seen: ["ar", "ja", "ru"],
    story: "A dragon of the caves of Asturias, in the north of Spain, curled round a hidden treasure. Its bat wings grow as it ages, and when it is very old it flies away over the sea." },
  axolotl: { name: "Axolotl", was: "Axolotl", say: "ah-SHOH-lohtl", sayNote: "English readers often say AK-suh-lot-ul", from: "Nahuatl, Mexico", script: "āxōlōtl", scriptNote: "Nahuatl, scholars' spelling",
    local: { ar: "أكسولوتل", fa: "آکسولوتل", hi: "एक्सोलोटल", ja: "アホロートル", ko: "아홀로틀", ru: "Аксолотль", th: "แอ็กโซลอเติล", zh: "美西螈" }, seen: ["ar", "fa", "hi", "ja", "ko", "ru", "th", "zh"],
    story: "It comes from the old lakes of the Valley of Mexico, and its name is still the one people gave it there in Nahuatl. It never quite grows up: it keeps its feathery gills and stays in the water all its life." },
  seal: { name: "Selkie", was: "Selkie", say: "SEL-kee", from: "Scots (Orkney and Shetland)",
    local: { ar: "سيلكي", fa: "سلکی", hi: "सेल्की", ja: "セルキー", ko: "셀키", ru: "Шелки", th: "เซลกี", zh: "海豹精" }, seen: ["ar", "fa", "hi", "ja", "ko", "ru", "th", "zh"],
    story: "On the islands north of Scotland they tell of seals who slip off their skins and dance on the shore as people. Hide the skin and the selkie cannot go home; give it back and it is gone by morning." },
  jellyfish: { name: "Amabie", was: "Jellyfish", say: "ah-mah-BEE-eh", from: "Japanese", script: "アマビエ",
    local: { ar: "أمابي", fa: "آمابیه", hi: "अमाबिए", ja: "アマビエ", ko: "아마비에", ru: "Амабиэ", th: "อามาบิเอะ", zh: "阿玛比埃" }, seen: ["ar", "fa", "ja", "ko", "ru", "th", "zh"],
    story: "In 1846 something shone in the sea off southern Japan, night after night. When an official went to look, it told him what was coming, and asked him to draw its picture and show it to everyone." },
  fawn: { name: "Kasturi", was: "Leaf fawn", say: "kas-TOO-ree", from: "Hindi", script: "कस्तूरी",
    local: { ar: "كاستوري", fa: "کستوری", hi: "कस्तूरी", ja: "カストゥーリー", ko: "카스투리", ru: "Кастури", th: "กัสตูรี", zh: "卡斯图里" }, seen: ["hi"],
    story: "Kasturi is musk, the sweet scent a musk deer carries. An old Hindi verse says the deer runs through the whole forest looking for that scent, not knowing it was its own all along." },
  bunny: { name: "Yutu", was: "Clover hare", say: "YOO-too", from: "Chinese", script: "玉兔",
    local: { ar: "يوتو", fa: "یوتو", hi: "यूतू", ja: "玉兎", ko: "옥토끼", ru: "Юйту", th: "ยู่ทู่", zh: "玉兔" }, seen: ["ko", "zh"],
    story: "Look at the full moon and you can find a hare in it. In China it is the Jade Rabbit, busy pounding the medicine of long life." },
  forest_deer: { name: "Shadavar", was: "Forest stag", say: "shah-da-VAR", from: "Arabic", script: "شادهوار",
    local: { ar: "شادهوار", fa: "شادهوار", hi: "शादावार", ja: "シャダヴァール", ko: "샤다바르", ru: "Шадавар", th: "ชาดาวาร์", zh: "沙达瓦尔" }, seen: ["ar", "fa"],
    story: "A medieval Arabic book of wonders tells of a beast with a hollow, branching horn. When the wind blows through it, it plays music so lovely that the other animals gather to listen." },
  firefly: { name: "Alitaptap", was: "Firefly beetle", say: "ah-lee-tap-TAP", from: "Tagalog", script: "ᜀᜎᜒᜆᜉ᜔ᜆᜉ᜔", scriptNote: "Old Baybayin letters",
    local: { ar: "أليتابتاب", fa: "آلیتاپتاپ", hi: "अलितपतप", ja: "アリタプタプ", ko: "알리탑탑", ru: "Алитаптап", th: "อาลิตัปตัป", zh: "阿利塔普塔普" }, seen: [],
    story: "Alitaptap is the Tagalog word for firefly. One story says she was a girl with a star on her forehead: when it broke, the pieces flew off and have been glowing in the dark ever since." },
  cat_ferret: { name: "Matagot", was: "Cat-ferret", say: "mah-tah-GOH", from: "French (the south)",
    local: { ar: "ماتاغو", fa: "ماتاگو", hi: "मातागो", ja: "マタゴ", ko: "마타고", ru: "Матаго", th: "มาตาโก", zh: "马塔戈" }, seen: [],
    story: "In the south of France, a matagot is a cat that brings gold home at dawn. All it asks is the first bite of every meal." },
  griffin: { name: "Kraisorn", was: "Thunder griffin", say: "kry-SAWN", from: "Thai", script: "ไกรสร", scriptNote: "The whole name of the beast: ไกรสรปักษา",
    local: { ar: "كرايسون", fa: "کرایسون", hi: "क्राइसॉन", ja: "クライソーン", ko: "끄라이손", ru: "Крайсон", th: "ไกรสร", zh: "盖颂" }, seen: ["th"],
    story: "Kraisorn is an old Thai word for a lion. Thai painters filled a far-off forest with wonderful mixed beasts, and one of them has a lion's body with the head and wings of a bird." },
  pebble: { name: "Tarasque", was: "Moss boulder", say: "ta-RASK", from: "French (Provence)",
    local: { ar: "تاراسك", fa: "تاراسک", hi: "तारास्क", ja: "タラスク", ko: "타라스크", ru: "Тараск", th: "ตารัสก์", zh: "塔拉斯克" }, seen: ["ar", "fa", "ja", "ko", "ru", "zh"],
    story: "A great shelled beast that lived in the river Rhône, in the south of France. The town it troubled is named Tarascon, and it still parades a huge Tarasque through the streets." },
  rock_golem: { name: "Laurin", was: "Crystal golem", say: "LOW-reen", sayNote: "LOW as in cow", from: "German",
    local: { ar: "لاورين", fa: "لاورین", hi: "लाउरीन", ja: "ラウリン", ko: "라우린", ru: "Лаурин", th: "เลารีน", zh: "劳林" }, seen: ["ja"],
    story: "Laurin is the dwarf king of an old German poem. His palace of shining quartz lies inside a mountain, and he has a cloak that hides him from everyone." },
  treasure_golem: { name: "Bulgasari", was: "Treasure golem", say: "bool-gah-SAH-ree", from: "Korean", script: "불가사리",
    local: { ar: "بولغاساري", fa: "بولگاساری", hi: "बुलगासारी", ja: "プルガサリ", ko: "불가사리", ru: "Пульгасари", th: "พุลกาซารี", zh: "不可杀" }, seen: ["ko", "ru", "zh"],
    story: "A little figure made of rice grains that began by eating needles. Then it ate locks, ploughs and swords, and the more iron it ate, the bigger it grew, until nobody could stop it." },
  winged_fox: { name: "Renart", was: "Winged fox", say: "ruh-NAR", from: "French",
    local: { ar: "رينار", fa: "رنار", hi: "रेनार", ja: "ルナール", ko: "르나르", ru: "Ренар", th: "เรอนาร์", zh: "列那" }, seen: ["ru", "zh"],
    story: "The fox of France's favourite old stories, who talks his way out of everything. He became so famous that French threw out its old word for fox, goupil, and has called every fox renard since." },
  cat: { name: "Bayun", was: "Rune cat", say: "bah-YOON", from: "Russian", script: "Баюн",
    local: { ar: "بايون", fa: "بایون", hi: "बायून", ja: "バユン", ko: "바윤", ru: "Баюн", th: "บายุน", zh: "巴云" }, seen: ["ru"],
    story: "The storyteller cat of the Russian tales; his name comes from an old word for telling. Travellers who listen fall fast asleep, but whoever stays awake and catches him has his stories for medicine." },
  moon_wolf: { name: "Cadejo", was: "Moon wolf", say: "ka-DEH-hoh", from: "Spanish (Central America)",
    local: { ar: "كاديخو", fa: "کادخو", hi: "कादेखो", ja: "カデホ", ko: "카데호", ru: "Кадехо", th: "กาเดโฮ", zh: "卡德霍" }, seen: ["ko"],
    story: "On the night roads of Central America, a big dog with shining eyes sometimes walks beside you. The white cadejo sees travellers safely home." },
};

/** Whether the new names show. */
export const namesNew = () => feature("creature_names_new");

const entryOf = (id) => (Object.prototype.hasOwnProperty.call(KIND_NAMES, id) ? KIND_NAMES[id] : null);

/** A kind's new name as interface language `lang` writes it. */
export function newName(id, lang = uiLanguage()) {
  const e = entryOf(id);
  if (!e) return beastById(id).name;
  return (LOCAL_SPELLINGS && Object.prototype.hasOwnProperty.call(e.local, lang) && e.local[lang]) || e.name;
}

/**
 * The name of a creature kind to put on screen, where the page's own translator will see it: with the prototype off
 * its old English name, exactly as before (the translator turns it into the learner's language); with it on, its
 * new name.
 */
export const kindName = (id) => (namesNew() ? newName(id) : beastById(id).name);

/** The same for a place that translates the name itself (it called t() on it): off, t(old name), as before. */
export const kindNameSaid = (id) => (namesNew() ? newName(id) : t(beastById(id).name));

/**
 * The name inside a sentence ("Tide selkie"): off, the old name translated and in small letters, as before (`lang`:
 * the language whose small letters); on, the new name as it is, for it is a proper name.
 */
export const kindNameInLine = (id, lang) => (namesNew() ? newName(id) : t(beastById(id).name).toLocaleLowerCase(lang));

/**
 * What a creature's own page says about its kind's name, or null (the prototype is off, or an unknown kind):
 * {name, say, sayNote, from, script, scriptNote, story}. `name` is as shown; `script` is left out when it is what is
 * shown already. `from`, the notes and `story` are English, for t().
 */
export function nameStory(id, lang = uiLanguage()) {
  const e = namesNew() ? entryOf(id) : null;
  if (!e) return null;
  const name = newName(id, lang);
  return { name, say: e.say, sayNote: e.sayNote || "", from: e.from, script: e.script && e.script !== name ? e.script : "", scriptNote: e.scriptNote || "", story: e.story };
}

/** The spellings no source was found for, for a native speaker to check: [{id, name, lang, spelling}]. */
export function unchecked() {
  const out = [];
  for (const [id, e] of Object.entries(KIND_NAMES)) for (const [lang, spelling] of Object.entries(e.local)) if (!e.seen.includes(lang)) out.push({ id, name: e.name, lang, spelling });
  return out;
}
