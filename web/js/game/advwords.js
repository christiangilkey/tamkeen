// Adventure's door words (prototype "adventure"; game/WORLD-BIBLE.md 12.5-12.6, ADVENTURE-PLAN 4.1). A woken Waystone
// remembers two of its roads, and each arch says its road's old name, which wakes as a word in the language being
// learned: the Ember springs road reads "fire" in Arabic for an Arabic learner, in Korean for a Korean learner. So a
// road's name is one everyday word a beginner can read, and choosing a road is a small piece of reading.
//
// Like the Muffle script, these are in the language being learned and are never translated into the app's language
// (tools/i18n/extract.mjs leaves this file out). Its meaning, shown when the arch is tapped, is the same road's word in
// the app's language (every app language is a study language here). Data and pure functions only.

/** The study languages, in muffle-script.js's order. */
const LANGS = ["en", "ar", "es", "fr", "it", "pt", "ca", "de", "ru", "tl", "ceb", "fa", "hi", "ko", "ja", "zh", "th", "la"];

/** Each road's name (advareas.js area ids, and the two hidden places), one word, in every study language. */
export const DOOR_WORDS = {
  shore:    ["sea", "بحر", "mar", "mer", "mare", "mar", "mar", "Meer", "море", "dagat", "dagat", "دریا", "समुद्र", "바다", "海", "海", "ทะเล", "mare"],
  willow:   ["flower", "زهرة", "flor", "fleur", "fiore", "flor", "flor", "Blume", "цветок", "bulaklak", "bulak", "گل", "फूल", "꽃", "花", "花", "ดอกไม้", "flos"],
  ember:    ["fire", "نار", "fuego", "feu", "fuoco", "fogo", "foc", "Feuer", "огонь", "apoy", "kalayo", "آتش", "आग", "불", "火", "火", "ไฟ", "ignis"],
  storm:    ["rain", "مطر", "lluvia", "pluie", "pioggia", "chuva", "pluja", "Regen", "дождь", "ulan", "ulan", "باران", "बारिश", "비", "雨", "雨", "ฝน", "pluvia"],
  grotto:   ["stone", "حجر", "piedra", "pierre", "pietra", "pedra", "pedra", "Stein", "камень", "bato", "bato", "سنگ", "पत्थर", "돌", "石", "石头", "หิน", "lapis"],
  mistmere: ["moon", "قمر", "luna", "lune", "luna", "lua", "lluna", "Mond", "луна", "buwan", "bulan", "ماه", "चाँद", "달", "月", "月亮", "พระจันทร์", "luna"],
  dungeon:  ["name", "اسم", "nombre", "nom", "nome", "nome", "nom", "Name", "имя", "pangalan", "ngalan", "نام", "नाम", "이름", "名前", "名字", "ชื่อ", "nomen"],
  fort:     ["wall", "جدار", "muro", "mur", "muro", "muro", "mur", "Mauer", "стена", "pader", "paril", "دیوار", "दीवार", "벽", "壁", "墙", "กำแพง", "murus"],
  mines:    ["voice", "صوت", "voz", "voix", "voce", "voz", "veu", "Stimme", "голос", "boses", "tingog", "صدا", "आवाज़", "목소리", "声", "声音", "เสียง", "vox"],
  archive:  ["word", "كلمة", "palabra", "mot", "parola", "palavra", "paraula", "Wort", "слово", "salita", "pulong", "کلمه", "शब्द", "말", "言葉", "词", "คำ", "verbum"],
  market:   ["song", "أغنية", "canción", "chanson", "canzone", "canção", "cançó", "Lied", "песня", "awit", "kanta", "آواز", "गाना", "노래", "歌", "歌", "เพลง", "carmen"],
  steps:    ["snow", "ثلج", "nieve", "neige", "neve", "neve", "neu", "Schnee", "снег", "niyebe", "niyebe", "برف", "बर्फ़", "눈", "雪", "雪", "หิมะ", "nix"],
};

/** A road's door: its name in the language being learned (`word`) and what it means in the app's language
 * (`meaning`, English when the app's language has none), or null for a road with no name yet. */
export function doorWord(area, lang, appLang = "en") {
  const row = DOOR_WORDS[area];
  if (!row) return null;
  const at = (code) => { const i = LANGS.indexOf(code); return i >= 0 ? row[i] : null; };
  const word = at(lang);
  if (!word) return null;
  return { word, meaning: at(appLang) || row[0] };
}

/** The sign by the village gate (Adventure is walked out through it), in every study language, like the doors: read
 * in the language being learned (through the Muffle reader, so unknown words show as glyphs). */
export const GATE_SIGN = ["Village gate. Past here: the fog. Come home safe.", "بوابة القرية. بعدها: الضباب. ارجع إلى البيت سالمًا.", "Puerta del pueblo. Más allá: la niebla. Vuelve a casa a salvo.", "Porte du village. Plus loin : le brouillard. Rentre bien à la maison.", "Porta del villaggio. Oltre: la nebbia. Torna a casa sano e salvo.", "Portão da vila. Depois daqui: a névoa. Volte para casa em segurança.", "Porta del poble. Més enllà: la boira. Torna a casa sa i estalvi.", "Dorftor. Dahinter: der Nebel. Komm sicher nach Hause.", "Ворота деревни. Дальше — туман. Возвращайся домой целым.", "Tarangkahan ng nayon. Lampas dito: ang ulap. Umuwi nang ligtas.", "Ganghaan sa baryo. Lapas dinhi: ang gabon. Pauli nga luwas.", "دروازهٔ روستا. بعد از این‌جا: مه. سالم به خانه برگرد.", "गाँव का फाटक। इसके आगे: कोहरा। सही-सलामत घर लौटना।", "마을 문. 이 밖은 안개. 집에 안전하게 돌아오세요.", "村の門。この先は霧。ぶじに家に帰ってね。", "村门。过了这里：雾。平安回家。", "ประตูหมู่บ้าน ข้างหน้าคือหมอก กลับบ้านให้ปลอดภัยนะ", "Porta vici. Ultra: nebula. Domum salvus redi."];
export const gateSign = (lang) => GATE_SIGN[LANGS.indexOf(lang)] || GATE_SIGN[0];

export const DOOR_LANGS = LANGS;
