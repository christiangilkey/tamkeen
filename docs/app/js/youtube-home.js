// Where YouTube opens: "Popular now", a page full of what is popular right now in the language
// being studied, or one of the TOPICS further down (the menu in the Library's add sheet). Pure (no
// page, no imports from the app), so it is unit-tested and serves every version.
//
// YouTube closed its own Trending page in 2025, and a signed-out YouTube home page is empty
// ("Try searching to get started"). So the start page is a YouTube search set up to behave like
// a trending list: videos uploaded this week, most watched first, matching one very common
// word of the language (so nearly everything in that language qualifies), with YouTube told
// which country to favour and to show titles in that language rather than translated.
//
// To tune a language, edit START below: [search word, country, YouTube's language code, length].
// "length" is YouTube's length filter (1 short, 2 long, 3 medium) or 0 for any length; Japanese
// uses medium because its weekly top is otherwise crowded with 15-second adverts.
// The country in START is only the one used until the user picks another from COUNTRIES (the
// "Popular in" list under the topics); the choice is remembered on this device and used by every topic.
//
// What a country changes. A most-watched list is decided by the language, not the country:
// measured on 2026-10-12, telling YouTube "Egypt" or "Morocco" instead of "Saudi Arabia" left 19
// of the 20 videos the same. So where a country has a word of its own that the others don't use
// (Arabic dialects: Egyptian "عشان", Moroccan "ديال", Levantine "هيك"), that word replaces the
// general one and the list really is that country's. Countries without such a word only tell
// YouTube where the viewer is, which shapes its later searches and suggestions more than this
// first page. (Country NAMES were tried as the word and rejected: YouTube also matches the name
// in other languages, so "Québec" or "新加坡" bring English videos.)

export const START = {
  ar: ["في", "SA", "ar", 0],
  es: ["el", "MX", "es", 0],
  fr: ["avec", "FR", "fr", 0],
  ja: ["の", "JP", "ja", 3],
  zh: ["的", "TW", "zh-CN", 0],
  ru: ["это", "RU", "ru", 0],
  it: ["che", "IT", "it", 0],
  tl: ["ang", "PH", "fil", 0],
  pt: ["não", "BR", "pt-BR", 0],
  ca: ["amb", "ES", "ca", 0],
  ceb: ["kaayo", "PH", "fil", 0],  // (YouTube has no Bisaya interface: Filipino is the nearest)
  th: ["ที่", "TH", "th", 0],
  hi: ["है", "IN", "hi", 0], // ("is": every one of the top 20 titles in Devanagari, checked 2026-10-21)
  ko: ["이", "KR", "ko", 0],  // ("this", and a very common particle: checked 2026-10-21, 20 of 20 in Korean)
  en: ["the", "US", "en", 0],
  de: ["und", "DE", "de", 0],
  fa: ["است", "IR", "fa", 0],
  // Latin: no one word works (Latine, "in Latin" bring Spanish latina/latino music and Latin America); "spoken Latin" in
  // quotation marks finds the videos in Latin, which are few and titled in English, so it looks back a year
  // (START_WITHIN). YouTube has no Latin interface: with hl=en, Latin titles are shown as written (checked 2026-11-02).
  la: ['"spoken Latin"', "US", "en", 0],
};

/** Countries offered for each language: [YouTube's country code, name, a search word of its own
 * if it has one], the usual country first. */
export const COUNTRIES = {
  ar: [["SA", "Saudi Arabia"], ["EG", "Egypt", "عشان"], ["MA", "Morocco", "ديال"], ["LB", "Lebanon", "هيك"],
       ["JO", "Jordan", "هيك"], ["AE", "United Arab Emirates"], ["DZ", "Algeria"], ["IQ", "Iraq"], ["KW", "Kuwait"],
       ["LY", "Libya"], ["OM", "Oman"], ["QA", "Qatar"], ["TN", "Tunisia"], ["BH", "Bahrain"], ["YE", "Yemen"]],
  es: [["MX", "Mexico"], ["ES", "Spain"], ["AR", "Argentina"], ["CO", "Colombia"], ["CL", "Chile"], ["PE", "Peru"],
       ["US", "United States"], ["VE", "Venezuela"], ["EC", "Ecuador"], ["GT", "Guatemala"], ["DO", "Dominican Republic"],
       ["BO", "Bolivia"], ["CR", "Costa Rica"], ["UY", "Uruguay"], ["PY", "Paraguay"], ["PA", "Panama"],
       ["HN", "Honduras"], ["SV", "El Salvador"], ["NI", "Nicaragua"], ["PR", "Puerto Rico"]],
  fr: [["FR", "France"], ["BE", "Belgium"], ["CA", "Canada"], ["CH", "Switzerland"], ["SN", "Senegal"],
       ["MA", "Morocco"], ["DZ", "Algeria"], ["TN", "Tunisia"]],
  ja: [["JP", "Japan"]],
  zh: [["TW", "Taiwan"], ["HK", "Hong Kong"], ["SG", "Singapore"], ["MY", "Malaysia"]],
  ru: [["RU", "Russia"], ["KZ", "Kazakhstan"], ["BY", "Belarus"], ["UA", "Ukraine"]],
  it: [["IT", "Italy"], ["CH", "Switzerland"]],
  tl: [["PH", "Philippines"]],
  pt: [["BR", "Brazil"], ["PT", "Portugal"], ["AO", "Angola"], ["MZ", "Mozambique"]],
  ca: [["ES", "Spain"], ["AD", "Andorra"], ["FR", "France"]],
  ceb: [["PH", "Philippines"]],
  th: [["TH", "Thailand"]],
  hi: [["IN", "India"]],
  ko: [["KR", "South Korea"]],
  en: [["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"], ["IE", "Ireland"],
       ["NZ", "New Zealand"], ["IN", "India"], ["NG", "Nigeria"], ["ZA", "South Africa"], ["PH", "Philippines"]],
  de: [["DE", "Germany"], ["AT", "Austria"], ["CH", "Switzerland"]],
  fa: [["IR", "Iran"], ["AF", "Afghanistan"]],
  la: [["US", "United States"], ["GB", "United Kingdom"], ["IT", "Italy"], ["DE", "Germany"]],
};

/** The country to use: the chosen one if it is on the language's list, else the usual one. */
export function countryFor(lang, chosen) {
  const start = START[lang];
  if (!start) return "";
  const code = String(chosen || "").toUpperCase();
  return (COUNTRIES[lang] || []).some(([c]) => c === code) ? code : start[1];
}

const storeKey = (lang) => `ytCountry:${lang}`;
/** The country the user picked for this language on this device (the usual one if they never picked). */
export function chosenCountry(lang) {
  try { return countryFor(lang, localStorage.getItem(storeKey(lang))); } catch { return countryFor(lang, ""); }
}
/** The country the user picked for this language on this device, or "" if they never picked one
 * (the review card's Mnemonic maker then says nothing about a dialect). */
export function pickedCountry(lang) {
  let raw = "";
  try { raw = localStorage.getItem(storeKey(lang)) || ""; } catch { /* storage unavailable */ }
  return raw ? countryFor(lang, raw) : "";
}
export function chooseCountry(lang, code) {
  try { localStorage.setItem(storeKey(lang), countryFor(lang, code)); } catch { /* storage unavailable */ }
}

// "Only videos with handmade subtitles": YouTube's own Subtitles/CC search filter, which keeps the
// videos whose captions a person wrote and uploaded, and leaves out those with only YouTube's automatic
// ones (often wrong, and with no punctuation). Off unless chosen; remembered on this device.
const HANDMADE_KEY = "ytHandmadeCaptions";
export function handmadeOnly() {
  try { return localStorage.getItem(HANDMADE_KEY) === "1"; } catch { return false; }
}
export function setHandmadeOnly(on) {
  try { localStorage.setItem(HANDMADE_KEY, on ? "1" : "0"); } catch { /* storage unavailable */ }
}

const SORT_BY_VIEWS = 3;
// YouTube's "Upload date" filter: 3 this week, 4 this month, 5 this year.
export const THIS_WEEK = 3;
export const THIS_MONTH = 4;
export const THIS_YEAR = 5;
/** How far back a language's start search looks when a week has too few videos in it (otherwise this week). */
export const START_WITHIN = { la: THIS_YEAR };
const VIDEOS_ONLY = 1;
const SUBTITLES = 0x28; // the filters' field 5, "Subtitles/CC"

/** YouTube's search-filter code (its "sp" value): most viewed, uploaded this week (or `within`
 * THIS_MONTH / THIS_YEAR), videos only, optionally a length, and optionally only videos with
 * handmade subtitles. It is a few numbered fields packed together and written in base64.
 * `relevance`: YouTube's own order and any upload date instead (lessons: most viewed this year
 * brought news and politics to the top of "Learn Spanish"). `byRelevance`: YouTube's own order, but
 * still only as far back as `within` (most topics). */
export function filterCode(length = 0, { handmade = false, within = THIS_WEEK, relevance = false, byRelevance = relevance } = {}) {
  const filters = [...(relevance ? [] : [0x08, within]), 0x10, VIDEOS_ONLY, ...(length ? [0x18, length] : []), ...(handmade ? [SUBTITLES, 1] : [])];
  const bytes = [...(byRelevance ? [] : [0x08, SORT_BY_VIEWS]), 0x12, filters.length, ...filters];
  return btoa(String.fromCharCode(...bytes));
}

/** The filter code for an ordinary search (most relevant first): only handmade subtitles, or none. */
export const searchFilterCode = (handmade) => (handmade ? btoa(String.fromCharCode(0x12, 2, SUBTITLES, 1)) : "");

/**
 * The address "Open YouTube" should open for a study language.
 * @param {string} lang one of the app's language codes
 * @param {{mobile?: boolean, country?: string, handmade?: boolean}} [opts] the phone uses YouTube's
 *   phone site; `country` is the user's choice from COUNTRIES (anything else falls back to the usual
 *   one); `handmade`: only videos whose subtitles a person made (handmadeOnly())
 */
export function youtubeHome(lang, { mobile = false, country = "", handmade = false } = {}) {
  const site = mobile ? "https://m.youtube.com" : "https://www.youtube.com";
  const start = START[lang];
  if (!start) return `${site}/`;
  const [word, , language, length] = start;
  const gl = countryFor(lang, country);
  const own = (COUNTRIES[lang] || []).find(([c]) => c === gl);
  const q = new URLSearchParams({
    search_query: (own && own[2]) || word, sp: filterCode(length, { handmade, within: START_WITHIN[lang] || THIS_WEEK }),
    gl, hl: language, persist_gl: "1", persist_hl: "1", // remembered, so going back or reloading keeps them
  });
  return `${site}/results?${q}`;
}

// ---------------------------------------------------------------------------------------------
// Topics: the menu YouTube opens from in the Library's add sheet (components/addsheet.js) and on
// the web app's YouTube page. "Popular now" is the start search above. Every other topic is a search
// for the topic's words written IN the language being studied (TOPIC_WORDS), uploaded this month,
// with the same country and language hints.
//
// Why phrases, and YouTube's own order (measured on live YouTube, 2026-12-19, by each video's original
// title and channel). Until then a topic was one word, most watched first. YouTube also matches the titles it
// has translated automatically, so the biggest English channels won: "أخبار" (news) gave 1 Arabic video in
// the first 12, the rest Fox, ABC and NBC. A whole phrase a speaker would type, most relevant first, gave 12 of 12,
// and nearly every topic in the other languages improved in the same way. The Subtitles/CC filter
// doesn't help: it means captions in ANY language. Where the old way measured better it stays:
// TOPIC_BY_VIEWS below.
//
// None of this promises captions in the language: the caption tag on each video (ytcaptiontag.js) says
// what it has. To tune a topic, change its words in TOPIC_WORDS and look at the CHANNELS that come back (the
// titles are translated); a language may leave a topic out (it then isn't offered). `label` is interface
// text (translated like the rest of the app); "Learn {0}" gets the language's name.

export const TOPICS = [
  { key: "popular", label: "Popular now", icon: "trending" },
  // (lessons second: the first thing a beginner needs, the owner's onboarding review)
  { key: "learn", label: "Learn {0}", icon: "learn", relevance: true },
  { key: "news", label: "News", icon: "news" },
  { key: "music", label: "Music", icon: "music" },
  { key: "comedy", label: "Comedy", icon: "smile" },
  { key: "food", label: "Food & cooking", icon: "food" },
  { key: "travel", label: "Travel", icon: "travel" },
  { key: "sport", label: "Sport", icon: "sport" },
  { key: "science", label: "Science & tech", icon: "science" },
  { key: "gaming", label: "Gaming", icon: "game" },
  { key: "kids", label: "Kids & cartoons", icon: "kids" },
  { key: "vlog", label: "Vlogs & daily life", icon: "vlog" },
  { key: "podcast", label: "Podcasts & interviews", icon: "podcast" },
];

/** Each topic's search words in each study language (search data for YouTube, not interface text). */
export const TOPIC_WORDS = {
  ar: { news: "نشرة الأخبار", music: "أغاني عربية جديدة", comedy: "مواقف مضحكة مسلسل كوميدي",
        food: "طريقة عمل أكلات سهلة", travel: "رحلتي إلى", sport: "ملخص مباراة اليوم", science: "معلومات علمية مذهلة",
        gaming: "تختيم لعبة الحلقة", kids: "قصص أطفال قبل النوم", vlog: "يومياتي فلوق", podcast: "حلقة بودكاست عربي",
        learn: "تعلم العربية لغير الناطقين بها" },
  es: { news: "noticias de hoy", music: "canciones en español nuevas", comedy: "comedia en español monólogo",
        food: "receta fácil paso a paso", travel: "mi viaje a", sport: "resumen del partido de hoy",
        science: "documental de ciencia en español", gaming: "gameplay en español", kids: "cuentos infantiles en español",
        vlog: "un día en mi vida vlog en español", podcast: "entrevista podcast en español",
        learn: "español para extranjeros" },
  fr: { news: "le journal télévisé", music: "chanson française nouveauté", comedy: "sketch humour français",
        food: "recette facile et rapide", travel: "mon voyage en", sport: "débat foot Ligue 1",
        science: "vulgarisation scientifique", gaming: "gameplay fr découverte du jeu",
        kids: "histoire pour enfants en français", vlog: "vlog en français ma journée",
        podcast: "podcast français entretien", learn: "français langue étrangère" },
  ja: { news: "今日のニュース", music: "邦楽 新曲", comedy: "お笑い 漫才", food: "簡単レシピの作り方", travel: "一人旅 旅行", sport: "試合 ハイライト 解説",
        science: "科学をわかりやすく解説", gaming: "ゲーム実況", kids: "子供向け アニメ 日本語", vlog: "日常 vlog 暮らし", podcast: "雑談 ポッドキャスト",
        learn: "やさしい日本語" },
  zh: { news: "今日新闻", music: "华语歌曲", comedy: "搞笑 脱口秀", food: "家常菜的做法", travel: "旅游 攻略", sport: "比赛集锦 中文解说",
        science: "科技 评测", gaming: "游戏解说", kids: "儿童故事 中文", vlog: "日常生活 vlog", podcast: "中文播客", learn: "慢速中文" },
  ru: { news: "новости сегодня", music: "русские песни новинки", comedy: "стендап на русском",
        food: "как приготовить рецепт", travel: "наше путешествие", sport: "обзор матча",
        science: "научно-популярная лекция", gaming: "прохождение на русском", kids: "мультики для детей на русском",
        vlog: "влог мой день", podcast: "подкаст на русском", learn: "русский язык для иностранцев" },
  it: { news: "telegiornale di oggi", music: "canzoni italiane nuove", comedy: "sketch comico italiano",
        food: "ricetta facile e veloce", travel: "il mio viaggio in", sport: "calcio analisi Serie A",
        science: "divulgazione scientifica", gaming: "gameplay ita", kids: "storie per bambini in italiano",
        vlog: "vlog la mia giornata", podcast: "podcast in italiano intervista", learn: "italiano per stranieri" },
  tl: { news: "balita ngayon", music: "OPM kanta", comedy: "nakakatawa", food: "lutong bahay", travel: "pasyalan",
        sport: "balitang sports PBA", science: "agham at teknolohiya", gaming: "gameplay tagalog",
        kids: "kwentong pambata tagalog", vlog: "buhay probinsya vlog", podcast: "podcast tagalog",
        learn: "aralin sa Filipino" },
  pt: { news: "jornal notícias de hoje", music: "música brasileira lançamento", comedy: "humor brasileiro",
        food: "como fazer receita fácil", travel: "minha viagem para", sport: "futebol brasileiro debate",
        science: "divulgação científica", gaming: "gameplay em português", kids: "histórias infantis em português",
        vlog: "vlog minha rotina", podcast: "podcast brasileiro entrevista", learn: "português para estrangeiros" },
  ca: { news: "notícies d'avui", music: "música en català", comedy: "humor en català", food: "receptes de cuina",
        travel: "viatge", sport: "futbol en català", science: "ciència i tecnologia", gaming: "videojocs",
        kids: "contes infantils en català", vlog: "vlog en català", podcast: "podcast en català",
        learn: "curs de català" },
  // Bisaya has little on YouTube: searched over a year (TOPIC_WITHIN), and travel, sport, gaming and
  // science are left out, as their searches came back in Tagalog or English (checked 2026-10-21).
  ceb: { news: "balita karon", music: "kantang bisaya", comedy: "kataw-anan bisaya", food: "lutong bisaya",
         kids: "kanta pambata bisaya", vlog: "bisaya vlog", podcast: "podcast bisaya", learn: "learn bisaya" },
  th: { news: "ข่าววันนี้", music: "เพลงไทยใหม่", comedy: "ตลก ขำๆ", food: "สอนทำอาหาร สูตร", travel: "พาเที่ยว",
        sport: "ไฮไลท์ฟุตบอล พากย์ไทย", science: "สาระความรู้ วิทยาศาสตร์", gaming: "แคสเกม", kids: "นิทานก่อนนอน",
        vlog: "vlog ชีวิตประจำวัน", podcast: "พอดแคสต์ ไทย", learn: "ภาษาไทย สำหรับชาวต่างชาติ" },
  // Hindi (checked against YouTube's results on 2026-10-21, by the channels as well as the titles: with the hl
  // hint YouTube translates other videos' titles into Hindi, so "व्लॉग" alone brought PewDiePie and Kylie Jenner,
  // "खेल समाचार" NBC's Premier League, "हास्य" Marathi and Maithili shows; Hindi songs, comedy and games are often
  // titled in Latin letters, so few Devanagari titles there doesn't mean the wrong language; the lessons are mostly for Indian children)
  hi: { news: "आज की ताजा खबर", music: "नया हिंदी गाना", comedy: "कॉमेडी वीडियो हिंदी में", food: "रेसिपी बनाने का तरीका",
        travel: "यात्रा व्लॉग हिंदी में", sport: "क्रिकेट की ताजा खबर", science: "विज्ञान की जानकारी हिंदी में",
        gaming: "गेमप्ले हिंदी में", kids: "बच्चों की कहानियां हिंदी में", vlog: "मेरी दिनचर्या व्लॉग",
        podcast: "हिंदी पॉडकास्ट", learn: "हिंदी सीखें" },
  ko: { news: "오늘 뉴스", music: "신곡 노래 발매", comedy: "개그 코미디", food: "집밥 레시피 만들기", travel: "국내 여행 브이로그",
        sport: "경기 하이라이트 해설", science: "과학 이야기", gaming: "게임 실황 플레이", kids: "어린이 동화", vlog: "일상 브이로그", podcast: "팟캐스트 대화",
        learn: "한국어 배우기" },
  en: { news: "news", music: "music", comedy: "comedy", food: "cooking", travel: "travel", sport: "sports",
        science: "science and technology", gaming: "gaming", kids: "cartoons for kids", vlog: "vlog", podcast: "podcast",
        learn: "English listening practice" },
  // (plain "Nachrichten" brought Indian and American news with titles translated into German; match highlights
  // brought the NBA and NFL the same way, in Italian, Portuguese and French too, so sport is talk about the league)
  de: { news: "Nachrichten von heute", music: "neue deutsche Musik", comedy: "Comedy auf Deutsch",
        food: "einfaches Rezept selber kochen", travel: "unsere Reise durch", sport: "Bundesliga Analyse",
        science: "Wissenschaft einfach erklärt", gaming: "Let's Play Deutsch", kids: "Geschichten für Kinder auf Deutsch",
        vlog: "Vlog mein Alltag", podcast: "Podcast auf Deutsch", learn: "Deutsch als Fremdsprache" },
  // Persian: words Arabic doesn't use, as Arabic shares the script (checked 2026-10-21: "اخبار" alone and "سفر" alone
  // came back in Arabic).
  fa: { news: "اخبار امروز ایران", music: "آهنگ جدید ایرانی", comedy: "کلیپ طنز ایرانی", food: "طرز تهیه غذا",
        travel: "سفر به ایران ولاگ", sport: "خلاصه بازی فوتبال گزارش فارسی", science: "علم و دانش به زبان فارسی",
        gaming: "گیم پلی فارسی", kids: "قصه کودکانه فارسی", vlog: "ولاگ روزمره زندگی", podcast: "پادکست فارسی",
        learn: "آموزش فارسی به غیر فارسی زبانان" },
  // Latin (checked 2026-11-02, over a year): Novum Classicum's daily Latin news, Gregorian chant, the spoken-Latin podcasts
  // filmed (Satura Lanx, ScorpioMartianus), Latin readers read aloud, Lingua Latina per se illustrata. Comedy, food, travel,
  // sport, science, gaming and vlogs found next to nothing in Latin (Minecraft in Latin is years old), so they are left out.
  la: { news: "nuntii Latini", music: "Gregorian chant Latin", podcast: "Spoken Latin Podcast", kids: "fabulae pueris Latine",
        learn: "Lingua Latina per se illustrata" },
};

/** How far back a language's topics look when it has few videos (otherwise this month). */
export const TOPIC_WITHIN = { ceb: THIS_YEAR, la: THIS_YEAR };

/** Where most watched first measured better than YouTube's own order (2026-12-19): every topic (true), or
 * these. English has no translated titles to beat. Bisaya, Latin, Filipino and Catalan have few videos:
 * these were already mostly in the language, and by relevance no better or (Latin) full of unrelated ones. */
const TOPIC_BY_VIEWS = {
  en: true, ceb: true, la: true,
  tl: ["music", "comedy", "food", "travel", "science", "gaming", "podcast"],
  ca: ["music", "comedy", "food", "travel", "sport", "science", "gaming"],
};
/** Whether a topic lists the most watched first (otherwise YouTube's own order). */
export function mostWatchedFirst(lang, key) {
  const by = TOPIC_BY_VIEWS[lang];
  return key === "popular" || (key !== "learn" && (by === true || !!by?.includes(key)));
}

/** The topics offered for a language: Popular now, then each topic it has words for. */
export function topicsFor(lang) {
  if (!START[lang]) return [];
  const words = TOPIC_WORDS[lang] || {};
  return TOPICS.filter((t) => t.key === "popular" || words[t.key]);
}

/**
 * The address a topic opens on, for a study language (same options as youtubeHome). "popular",
 * or a topic the language has no words for, is youtubeHome itself.
 */
export function topicAddress(lang, key, { mobile = false, country = "", handmade = false } = {}) {
  const topic = TOPICS.find((t) => t.key === key);
  const words = (TOPIC_WORDS[lang] || {})[key];
  const start = START[lang];
  if (!topic || key === "popular" || !words || !start) return youtubeHome(lang, { mobile, country, handmade });
  const [, , language, length] = start;
  const q = new URLSearchParams({
    search_query: words,
    sp: filterCode(length, { handmade, within: topic.within || TOPIC_WITHIN[lang] || THIS_MONTH,
                             relevance: !!topic.relevance, byRelevance: !mostWatchedFirst(lang, key) }),
    gl: countryFor(lang, country), hl: language, persist_gl: "1", persist_hl: "1",
  });
  return `${mobile ? "https://m.youtube.com" : "https://www.youtube.com"}/results?${q}`;
}

/** YouTube's own search for what the user typed (most relevant first), with the same hints; with
 * nothing typed, YouTube's front page. */
export function searchAddress(lang, words, { mobile = false, country = "", handmade = false } = {}) {
  const site = mobile ? "https://m.youtube.com" : "https://www.youtube.com";
  const text = String(words || "").trim();
  if (!text) return `${site}/`;
  const q = new URLSearchParams({ search_query: text });
  const sp = searchFilterCode(handmade);
  if (sp) q.set("sp", sp);
  const start = START[lang];
  if (start) { q.set("gl", countryFor(lang, country)); q.set("hl", start[2]); }
  return `${site}/results?${q}`;
}
