// Modern Standard Arabic on rails (Conversations v2, Tier 0; rails.js). Written ahead of time and checked, so a
// conversation works offline, with no AI. Lines are [Arabic, meaning in English]; a list of them is picked from at
// random. {name} is a fact chosen for each run (`facts`). Intents as in rails/es.js: `goal`, `after`, `examples`,
// `keys` (groups of words, folded: no vowel marks, one alif, ه for ة; a key also matches with و، ف، ال، بـ، لـ in front
// and, for a word ending in ة, with an ending after it: قهوة, قهوتي), `reply`.
//
// The app writes Arabic with full vowel marks at Starter and Level 1 and without them from Level 2 (converse.js tells the
// AI the same). The learner may write with marks or without: they are left out when replies are compared. The learner
// is spoken to as أَنْتَ, the masculine that Arabic textbooks use for anyone; the other person's own gender is theirs.
// Dialect words a learner may use (بدي، شو، هلق…) are understood through `words` and never corrected here.

/** Words that mean the same, across Standard Arabic and the dialects (folded when used). Shared with the dialect packs. */
export const WORDS = [
  ["اريد", "اود", "بدي", "ابغى", "عايز", "بغيت"], ["ماذا", "شو", "ايش", "ايه"], ["الان", "هلق", "هلا", "هسه", "دلوقتي"],
  ["كثير", "كتير", "وايد", "برشا"], ["جيد", "منيح", "كويس", "زين", "مليح", "مزيان"], ["اين", "وين", "فين"],
  ["بكم", "بقديش", "باديش", "بكام", "قديش", "اديش"], ["لماذا", "ليش", "ليه", "علاش"], ["متى", "ايمتى", "امتى", "وقتاش"],
  ["كيف", "شلون", "ازاي", "كيفاش"], ["شيء", "شي", "حاجه"], ["ليس", "مش", "مو", "مب", "ماشي"], ["هذا", "هاد", "هيدا", "ده"],
  ["هذه", "هاي", "هيدي", "دي"], ["نعم", "اي=", "ايوه", "اه="], ["حسنا", "طيب", "ماشي", "تمام", "اوكي", "خلص"],
  ["شكرا", "مشكور", "يسلمو", "تسلم", "ممنون"], ["قليل", "شوي", "شويه", "شويا"], ["غرفه", "اوضه"], ["سياره", "عربيه", "طوموبيل"],
  ["نقود", "مصاري", "فلوس", "مال="], ["عمل", "شغل"], ["بيت", "منزل", "دار"], ["تذكره", "تكت", "تيكت", "بطاقه سفر"],
  ["طبيب", "دكتور", "حكيم"], ["مستشفى", "مشفى", "سبيطار"], ["فاتوره", "حساب"], ["الفطور", "الافطار", "الترويقه"],
  ["اذهب", "اروح", "رايح", "ماشي"], ["اعطني", "عطيني", "اعطيني", "هات"], ["يمكن", "ممكن", "بقدر", "اقدر", "استطيع"],
  ["تاكسي", "سياره اجره", "اجره"], ["قهوه", "بن="], ["اخ", "خيي"], ["بنت", "صبيه"], ["ولد", "صبي"],
];

/** Ordinary talk, understood in every scenario. */
const common = {
  greet: { needKeys: true, examples: [["مَرْحَبًا.", "Hello."], ["السَّلَامُ عَلَيْكُمْ.", "Peace be upon you (hello)."], ["صَبَاحُ الْخَيْرِ.", "Good morning."], ["مَسَاءُ الْخَيْرِ.", "Good evening."], ["أَهْلًا.", "Hi."]],
    keys: [["مرحب", "السلام عليكم", "صباح", "مساء", "اهلا", "هلا"]], reply: [["أَهْلًا وَسَهْلًا!", "Welcome!"]] },
  thanks: { needKeys: true, examples: [["شُكْرًا.", "Thanks."], ["شُكْرًا جَزِيلًا.", "Thank you very much."], ["أَشْكُرُكَ.", "Thank you."]],
    keys: [["شكر", "مشكور", "يسلم", "تسلم", "ممنون"]], reply: [["عَفْوًا.", "You're welcome."], ["لَا شُكْرَ عَلَى وَاجِبٍ.", "Don't mention it."]] },
  repeat: { needKeys: true, examples: [["هَلْ يُمْكِنُ أَنْ تُعِيدَ، مِنْ فَضْلِكَ؟", "Could you repeat, please?"], ["مَاذَا قُلْتَ؟", "What did you say?"], ["بِبُطْءٍ، مِنْ فَضْلِكَ.", "Slowly, please."],
    ["عَفْوًا، لَمْ أَفْهَمْ.", "Sorry, I didn't understand."]],
    keys: [["تعيد", "اعد=", "ببطء", "بطء", "لم افهم", "ما فهمت", "مش فاهم", "شو قلت", "ماذا قلت", "عيد="]] },
  no: { examples: [["لَا، شُكْرًا.", "No, thanks."], ["لَا شَيْءَ آخَرَ.", "Nothing else."], ["هَذَا كُلُّ شَيْءٍ، شُكْرًا.", "That's everything, thanks."]],
    keys: [["لا شكرا", "لا شيء", "كل شيء", "بس هيك", "خلص"]], reply: [["حَسَنًا.", "All right."]] },
  bye: { needKeys: true, examples: [["مَعَ السَّلَامَةِ.", "Goodbye."], ["إِلَى اللِّقَاءِ.", "See you."], ["شُكْرًا، مَعَ السَّلَامَةِ.", "Thanks, goodbye."]],
    keys: [["مع السلامه", "الى اللقاء", "باي", "الله معك"]], reply: [["مَعَ السَّلَامَةِ!", "Goodbye!"]] },
};

/** What the other person says when the reply wasn't understood, or wasn't in Arabic. */
const say = {
  not_understood: [["عَفْوًا، لَمْ أَفْهَمْ جَيِّدًا. هَلْ يُمْكِنُ أَنْ تَقُولَهَا بِطَرِيقَةٍ أُخْرَى؟", "Sorry, I didn't quite understand. Could you say it another way?"],
    ["عَفْوًا؟ لَسْتُ مُتَأَكِّدًا أَنِّي فَهِمْتُ.", "Sorry? I'm not sure I understood."]],
  other_language: [["هَلْ يُمْكِنُ أَنْ تَقُولَهَا بِالْعَرَبِيَّةِ؟", "Could you say it in Arabic?"]],
  more: [["هَلْ تُخْبِرُنِي بِالْمَزِيدِ؟", "Can you tell me more?"]],
};

// ------------------------------------------------------------------ the grammar rules
// Only mistakes a rule can be sure of, each with its explanation (English for now). Kept conservative: an adjective's
// agreement only with a noun written with ة and an adjective from the list; ال on a noun only for the listed nouns;
// the dual only after عندي / لدي / هناك…; the verb's first letter only after أنا or هي, never for names or impersonal
// verbs. Written for Standard Arabic: a dialect form (بدي، بحب، رح) is never touched.
const ADJ = {
  كبير: "كبيرة", صغير: "صغيرة", جديد: "جديدة", قديم: "قديمة", جميل: "جميلة", طويل: "طويلة", قصير: "قصيرة", سريع: "سريعة", رخيص: "رخيصة",
  غالي: "غالية", سعيد: "سعيدة", حزين: "حزينة", مريح: "مريحة", نظيف: "نظيفة", واسع: "واسعة", ضيق: "ضيقة", حار: "حارة", بارد: "باردة",
  لذيذ: "لذيذة", مشهور: "مشهورة", بعيد: "بعيدة", قريب: "قريبة", ممتاز: "ممتازة", مهم: "مهمة", صعب: "صعبة", سهل: "سهلة", مفتوح: "مفتوحة",
  مغلق: "مغلقة", مزدحم: "مزدحمة", جاهز: "جاهزة", فارغ: "فارغة", مشغول: "مشغولة", رائع: "رائعة", لطيف: "لطيفة", ممتع: "ممتعة", هادئ: "هادئة",
};
const MASC = Object.keys(ADJ).join("|");
const ALL_ADJ = [...Object.keys(ADJ), ...Object.values(ADJ)].join("|");
const NOUNS = ["بيت", "غرفة", "سيارة", "مدينة", "شارع", "مطعم", "فندق", "كتاب", "قطار", "مكتب", "مدرسة", "جامعة", "طعام", "شاي", "قهوة", "عمل",
  "ولد", "بنت", "رجل", "امرأة", "طبيب", "صديق", "محطة", "مطار", "سوق", "بحر", "جبل", "حديقة", "مكتبة", "مستشفى", "شقة", "حقيبة", "تذكرة"].join("|");
const DUAL = { كتاب: "كتابان", ولد: "ولدان", بيت: "بيتان", قلم: "قلمان", طفل: "طفلان", كلب: "كلبان", قط: "قطان", أخت: "أختان", بنت: "بنتان",
  سيارة: "سيارتان", غرفة: "غرفتان", تذكرة: "تذكرتان", حقيبة: "حقيبتان", ساعة: "ساعتان", ابن: "ابنان", صديق: "صديقان", طالب: "طالبان" };
const NAMES_Y = "يوسف|يحيى|يزن|ياسمين|يونس|ياسر|يارا|يعقوب|يمنى|يسرى|يامن|يوسرا|ياسمينة";
/** A present-tense verb's first letter after a pronoun, unless the word is a name, an impersonal verb or has an ending. */
const verbAfter = (letter) => (m, who, sp, rest) => {
  if (NAMES_Y.split("|").some((n) => n.slice(1) === rest) || /^(?:جب|مكن|وجد|عني|نبغي|بدو)/.test(rest) || /(?:ني|ها|هم|كم|نا|ه|ك|ي)$/.test(rest)) return m;
  return `${who}${sp}${letter}${rest}`;
};
const L = "\\p{L}";
const rules = [
  { re: new RegExp(`(?<!${L})([وف]?)(هذا|ذلك)(\\s+)((?:ال)?${L}{2,}ة)(?!${L})`, "gu"), to: (m, w, d, sp, n) => `${w}${d === "هذا" ? "هذه" : "تلك"}${sp}${n}`,
    why: "Before a feminine word (ending in ة), \"this\" is هذه and \"that\" is تلك: هذه السيارة." },
  { re: new RegExp(`(?<!${L})((?:ال)?${L}{2,}ة)(\\s+)(ال)?(${MASC})(?!${L})`, "gu"), to: (m, n, sp, al, a) => `${n}${sp}${al || ""}${ADJ[a]}`,
    why: "An adjective agrees with its noun: a feminine noun (ending in ة) takes the feminine adjective, سيارة جديدة." },
  { re: new RegExp(`(?<!${L})(${NOUNS})(\\s+)(ال(?:${ALL_ADJ}))(?!${L})`, "gu"), to: (m, n, sp, a) => `ال${n}${sp}${a}`,
    why: "When the adjective has ال, its noun has it too: البيت الكبير (the big house)." },
  { re: new RegExp(`(?<!${L})(عندي|لدي|عندنا|لدينا|عنده|عندها|هناك|يوجد)(\\s+)(?:اثنان|اثنين|اثنتان|اثنتين)\\s+(${Object.keys(DUAL).join("|")})(?!${L})`, "gu"),
    to: (m, w, sp, n) => `${w}${sp}${DUAL[n]}`, why: "For two of something, Arabic uses the dual ending alone: عندي كتابان (not اثنان and the singular)." },
  { re: new RegExp(`(?<!${L})([وف]?هي)(\\s+)(${MASC})(?!${L})`, "gu"), to: (m, w, sp, a) => `${w}${sp}${ADJ[a]}`,
    why: "An adjective about هي (she, or a feminine thing) is feminine: هي جميلة." },
  { re: new RegExp(`(?<!${L})([وف]?(?:أنا|انا))(\\s+)ي(${L}{2,})(?!${L})`, "gu"), to: verbAfter("أ"), why: "With أنا (I), the present tense starts with أ: أنا أريد، أنا أدرس." },
  { re: new RegExp(`(?<!${L})([وف]?هي)(\\s+)ي(${L}{2,})(?!${L})`, "gu"), to: verbAfter("ت"), why: "With هي (she), the present tense starts with ت: هي تذهب، هي تعمل." },
];

// ------------------------------------------------------------------ Starter
const FAMILY = ["ام=", "امي", "اب=", "ابي", "ابو", "والد", "اخ=", "اخي", "اخوان", "اخوه", "اخت", "اخوات", "ابن", "بنت", "ولد", "اولاد", "زوج", "جد=", "جدي",
  "جدت", "عم=", "عمي", "خال", "عائل", "اسره", "اسرت", "اهل", "متزوج"];

const hello = {
  person: "الجارة",
  facts: {
    name: [["سَلْمَى", "Salma"], ["لَيْلَى", "Layla"], ["هُدَى", "Huda"]],
    from: [["مِنْ عَمَّانَ", "from Amman"], ["مِنْ قَرْيَةٍ صَغِيرَةٍ فِي الشَّمَالِ", "from a small village in the north"], ["مِنْ مَدِينَةٍ عَلَى الْبَحْرِ", "from a town by the sea"]],
    when: [["الْأُسْبُوعَ الْمَاضِيَ", "last week"], ["قَبْلَ يَوْمَيْنِ", "two days ago"], ["فِي بِدَايَةِ الشَّهْرِ", "at the start of the month"]],
  },
  open: [["مَرْحَبًا! أَنَا الْجَارَةُ الْجَدِيدَةُ فِي الطَّابِقِ الثَّالِثِ.", "Hello! I'm the new neighbour on the third floor."], ["صَبَاحُ الْخَيْرِ! أَظُنُّ أَنَّنَا جِيرَانٌ.", "Good morning! I think we're neighbours."]],
  intents: {
    me: { goal: "g1", examples: [["مَرْحَبًا، أَنَا سَارَةُ.", "Hello, I'm Sarah."], ["تَشَرَّفْنَا، اسْمِي دَافِيدُ.", "Pleased to meet you, my name is David."], ["صَبَاحُ النُّورِ، أَنَا آنَّا.", "Good morning, I'm Anna."],
      ["أَهْلًا وَسَهْلًا، اسْمِي بِيتَرُ.", "Welcome, my name is Peter."], ["أَنَا جَارُكِ فِي الطَّابِقِ الثَّانِي، اسْمِي مَارْكُ.", "I'm your neighbour on the second floor; my name is Mark."]],
    keys: [["اسمي", "انا=", "تشرفنا"]], reply: [["تَشَرَّفْنَا! أَنَا {name}.", "Pleased to meet you! I'm {name}."]] },
    name: { goal: "g2", examples: [["مَا اسْمُكِ؟", "What's your name?"], ["وَأَنْتِ، مَا اسْمُكِ؟", "And you, what's your name?"], ["مَا اسْمُ حَضْرَتِكِ؟", "What is your name? (polite)"],
      ["وَمَنْ أَنْتِ؟", "And who are you?"], ["وَأَنْتِ؟", "And you?"]],
    keys: [["اسمك", "من انت", "انت=", "انتي", "حضرتك"]], reply: [["اسْمِي {name}.", "My name is {name}."]] },
    from: { goal: "g3", examples: [["مِنْ أَيْنَ أَنْتِ؟", "Where are you from?"], ["هَلْ أَنْتِ مِنْ هُنَا؟", "Are you from here?"], ["مِنْ أَيِّ بَلَدٍ أَنْتِ؟", "Which country are you from?"],
      ["أَيْنَ كُنْتِ تَسْكُنِينَ قَبْلَ ذَلِكَ؟", "Where did you live before?"], ["مِنْ أَيِّ مَدِينَةٍ أَنْتِ؟", "Which city are you from?"]],
    keys: [["من اين", "من هنا", "من هون", "انتي من", "انت من", "اي بلد", "اي مدينه", "تسكنين", "من وين", "منين"]], reply: [["أَنَا {from}. انْتَقَلْتُ إِلَى هُنَا {when}.", "I'm {from}. I moved here {when}."]] },
    bye: { goal: "g4", examples: [["تَشَرَّفْتُ بِمَعْرِفَتِكِ. مَعَ السَّلَامَةِ!", "Pleased to have met you. Goodbye!"], ["يَجِبُ أَنْ أَذْهَبَ الْآنَ. إِلَى اللِّقَاءِ!", "I have to go now. See you!"],
      ["أَرَاكِ لَاحِقًا!", "See you later!"], ["فُرْصَةٌ سَعِيدَةٌ. يَوْمًا سَعِيدًا!", "A pleasure. Have a nice day!"], ["إِلَى اللِّقَاءِ يَا جَارَتِي.", "See you, neighbour."]],
    keys: [["مع السلامه", "الى اللقاء", "اراك", "لاحقا", "يجب ان اذهب", "فرصه سعيده", "يوما سعيدا", "تشرفت"]],
    reply: [["إِلَى اللِّقَاءِ! سَنَرَى بَعْضَنَا عَلَى الدَّرَجِ.", "See you! We'll see each other on the stairs."]] },
  },
  nudge: { g1: [["وَأَنْتَ، مَا اسْمُكَ؟", "And you, what's your name?"]] },
  close: [["أَهْلًا بِكَ فِي الْعِمَارَةِ!", "Welcome to the building!"]],
  warmup: { point: "اسْمِي… · مِنْ أَيْنَ أَنْتِ؟", meaning: "Introducing yourself and asking where someone is from. To a woman: أَنْتِ (anti); to a man: أَنْتَ (anta).",
    examples: [{ text: "مَرْحَبًا، اسْمِي سَارَةُ. وَأَنْتِ؟", meaning: "Hello, my name is Sarah. And you?" }, { text: "مِنْ أَيْنَ أَنْتِ؟", meaning: "Where are you from?" }],
    practice: [{ prompt: "Hi, my name is Tom.", answer: "مَرْحَبًا، اسْمِي تُومُ.", meaning: "Hi, my name is Tom." },
      { prompt: "What's your name? (to a woman)", answer: "مَا اسْمُكِ؟", meaning: "What's your name?" },
      { prompt: "Where are you from? (to a woman)", answer: "مِنْ أَيْنَ أَنْتِ؟", meaning: "Where are you from?" }] },
  phrases: [["تَشَرَّفْنَا.", "Pleased to meet you."], ["أَنَا الْجَارُ الْجَدِيدُ فِي الطَّابِقِ الثَّانِي.", "I'm the new neighbour on the second floor."], ["فُرْصَةٌ سَعِيدَةٌ.", "A pleasure (to meet you)."]],
};

const cafe = {
  person: "النادل",
  facts: {
    food: [["سَنْدَوِيشَاتُ جُبْنٍ وَكَعْكَةُ شُوكُولَاتَةٍ", "cheese sandwiches and chocolate cake"], ["شُورْبَةُ الْيَوْمِ وَخُبْزٌ طَازَجٌ", "the soup of the day and fresh bread"],
      ["فَطَائِرُ بِالزَّعْتَرِ وَسَلَطَةُ فَوَاكِهَ", "thyme pastries and fruit salad"]],
    price: [["سِتَّةُ دَنَانِيرَ", "six dinars"], ["سَبْعَةُ دَنَانِيرَ", "seven dinars"], ["ثَمَانِيَةُ دَنَانِيرَ", "eight dinars"]],
  },
  open: [["مَسَاءُ الْخَيْرِ! مَاذَا تُحِبُّ أَنْ تَشْرَبَ؟", "Good evening! What would you like to drink?"], ["أَهْلًا وَسَهْلًا! مَاذَا تَطْلُبُ؟", "Welcome! What will you have?"]],
  intents: {
    drink: { goal: "g1", examples: [["قَهْوَةً، مِنْ فَضْلِكَ.", "A coffee, please."], ["أُرِيدُ فِنْجَانَ قَهْوَةٍ.", "I'd like a cup of coffee."], ["كُوبَ شَايٍ، لَوْ سَمَحْتَ.", "A cup of tea, please."],
      ["أُرِيدُ عَصِيرَ بُرْتُقَالٍ.", "I'd like an orange juice."], ["مَاءً، مِنْ فَضْلِكَ.", "Water, please."], ["أَوَدُّ قَهْوَةً بِالْحَلِيبِ.", "I'd like a coffee with milk."]],
    keys: [["قهوه", "شاي", "عصير", "ماء", "مياه", "حليب", "كابتشينو", "نسكافيه", "ليمون", "مشروب", "كولا", "اسبريسو"]],
    reply: [["حَاضِرٌ!", "Right away!"], ["حَسَنًا، دَقِيقَةً وَاحِدَةً.", "All right, just a minute."]] },
    food: { goal: "g2", examples: [["مَاذَا عِنْدَكُمْ لِلْأَكْلِ؟", "What do you have to eat?"], ["هَلْ عِنْدَكُمْ طَعَامٌ؟", "Do you have food?"], ["مَا الْأَطْبَاقُ الْيَوْمَ؟", "What are today's dishes?"],
      ["أُرِيدُ أَنْ آكُلَ شَيْئًا.", "I'd like to eat something."], ["بِمَاذَا تَنْصَحُنِي لِلْأَكْلِ؟", "What do you recommend to eat?"], ["هَلْ عِنْدَكُمْ سَنْدَوِيشَاتٌ؟", "Do you have sandwiches?"]],
    keys: [["اكل", "طعام", "اطباق", "طبق", "سندويش", "ساندويش", "تنصح", "قائمه", "منيو"]],
    reply: [["لِلْأَكْلِ عِنْدَنَا {food}.", "To eat we have {food}."]] },
    price: { goal: "g3", examples: [["كَمِ الْحِسَابُ؟", "How much is the bill?"], ["الْحِسَابُ، مِنْ فَضْلِكَ.", "The bill, please."], ["بِكَمْ هَذَا؟", "How much is this?"],
      ["كَمِ الْمَجْمُوعُ؟", "How much is the total?"], ["كَمِ الثَّمَنُ؟", "What's the price?"], ["أُرِيدُ أَنْ أَدْفَعَ.", "I'd like to pay."]],
    keys: [["كم=", "حساب", "ثمن", "سعر", "ادفع", "دفع", "مجموع", "فاتوره", "بكم"]],
    reply: [["الْمَجْمُوعُ {price}.", "The total is {price}."], ["الْحِسَابُ {price}.", "The bill is {price}."]] },
    order_food: { after: ["g2"], examples: [["سَنْدَوِيشَ جُبْنٍ، مِنْ فَضْلِكَ.", "A cheese sandwich, please."], ["أُرِيدُ الشُّورْبَةَ.", "I'd like the soup."], ["آخُذُ الْكَعْكَةَ.", "I'll take the cake."],
      ["فَطِيرَةً بِالزَّعْتَرِ، لَوْ سَمَحْتَ.", "A thyme pastry, please."]],
    keys: [["سندويش", "شوربه", "كعك", "فطير", "سلطه", "خبز", "اخذ"]], reply: [["اخْتِيَارٌ مُمْتَازٌ!", "Excellent choice!"]] },
  },
  nudge: { g1: [["وَمَاذَا تَشْرَبُ؟", "And what will you drink?"]], g2: [["هَلْ تُرِيدُ شَيْئًا لِلْأَكْلِ؟", "Would you like something to eat?"]], g3: [["هَلْ تُرِيدُ شَيْئًا آخَرَ؟", "Would you like anything else?"]] },
  close: [["تَفَضَّلْ. بِالْهَنَاءِ وَالشِّفَاءِ!", "Here you are. Enjoy!"]],
  warmup: { point: "أُرِيدُ… · مِنْ فَضْلِكَ", meaning: "Ordering politely: أُرِيدُ (I want) or أَوَدُّ (I'd like), with مِنْ فَضْلِكَ or لَوْ سَمَحْتَ (please).",
    examples: [{ text: "أُرِيدُ فِنْجَانَ قَهْوَةٍ، مِنْ فَضْلِكَ.", meaning: "I'd like a cup of coffee, please." }, { text: "أَوَدُّ كُوبَ شَايٍ، لَوْ سَمَحْتَ.", meaning: "I'd like a cup of tea, please." }],
    practice: [{ prompt: "A coffee, please.", answer: "قَهْوَةً، مِنْ فَضْلِكَ.", meaning: "A coffee, please." },
      { prompt: "I'd like an orange juice.", answer: "أُرِيدُ عَصِيرَ بُرْتُقَالٍ.", meaning: "I'd like an orange juice." },
      { prompt: "How much is the bill?", answer: "كَمِ الْحِسَابُ؟", meaning: "How much is the bill?" }] },
  phrases: [["مِنْ فَضْلِكَ", "please"], ["الْحِسَابُ، لَوْ سَمَحْتَ.", "The bill, please."], ["بِالْهَنَاءِ وَالشِّفَاءِ", "Enjoy your meal"]],
};

const market = {
  person: "بائع الفواكه",
  facts: {
    fruit: [["تُفَّاحٌ وَبُرْتُقَالٌ وَعِنَبٌ", "apples, oranges and grapes"], ["مَوْزٌ وَخَوْخٌ وَتِينٌ", "bananas, peaches and figs"], ["بُرْتُقَالٌ وَتَمْرٌ وَرُمَّانٌ", "oranges, dates and pomegranates"]],
    price: [["دِينَارَانِ", "two dinars"], ["دِينَارَانِ وَنِصْفٌ", "two and a half dinars"], ["ثَلَاثَةُ دَنَانِيرَ", "three dinars"]],
    close: [["فِي السَّاعَةِ الثَّانِيَةِ", "at two"], ["فِي السَّاعَةِ الْخَامِسَةِ", "at five"], ["عِنْدَ الْمَغْرِبِ", "at sunset"]],
  },
  open: [["صَبَاحُ الْخَيْرِ! مَاذَا تُرِيدُ؟", "Good morning! What would you like?"], ["أَهْلًا! عِنْدِي الْيَوْمَ {fruit}، كُلُّهَا طَازَجَةٌ.", "Hello! Today I have {fruit}, all fresh."]],
  intents: {
    want: { goal: "g1", examples: [["كِيلُو بُرْتُقَالٍ، مِنْ فَضْلِكَ.", "A kilo of oranges, please."], ["أُرِيدُ تُفَّاحًا.", "I'd like apples."], ["نِصْفَ كِيلُو عِنَبٍ، لَوْ سَمَحْتَ.", "Half a kilo of grapes, please."],
      ["أَعْطِنِي بَعْضَ الْمَوْزِ.", "Give me some bananas."], ["هَلْ عِنْدَكَ فَرَاوِلَةٌ؟", "Do you have strawberries?"], ["أُرِيدُ كِيلُو تَمْرٍ.", "I'd like a kilo of dates."]],
    keys: [["كيلو", "تفاح", "برتقال", "عنب", "موز", "خوخ", "تين", "تمر", "رمان", "فراوله", "فواكه", "فاكهه", "اعطني"]],
    reply: [["تَفَضَّلْ. عِنْدِي الْيَوْمَ {fruit} أَيْضًا.", "Here you are. Today I also have {fruit}."]] },
    price: { goal: "g2", examples: [["بِكَمِ الْكِيلُو؟", "How much is a kilo?"], ["كَمْ سِعْرُهُ؟", "What's its price?"], ["كَمِ الثَّمَنُ؟", "How much is it?"],
      ["بِكَمْ هَذَا؟", "How much is this?"], ["كَمْ أَدْفَعُ لَكَ؟", "How much do I pay you?"], ["مَا سِعْرُ الْبُرْتُقَالِ؟", "What's the price of the oranges?"]],
    keys: [["بكم", "سعر", "ثمن", "ادفع", "كم="]], reply: [["سِعْرُ الْكِيلُو {price}.", "A kilo is {price}."]] },
    hours: { goal: "g3", examples: [["مَتَى تُغْلِقُ؟", "When do you close?"], ["إِلَى أَيِّ سَاعَةٍ أَنْتَ هُنَا؟", "Until what time are you here?"], ["هَلْ أَنْتَ هُنَا بَعْدَ الظُّهْرِ؟", "Are you here in the afternoon?"],
      ["مَتَى يُغْلِقُ الْمَحَلُّ؟", "When does the stall close?"]],
    keys: [["تغلق", "يغلق", "تسكر", "مفتوح", "مغلق", "متى", "اي ساعه", "الظهر"]], reply: [["نُغْلِقُ {close}.", "We close {close}."]] },
  },
  nudge: { g2: [["شَيْءٌ آخَرُ؟", "Anything else?"]], g3: [["شَيْءٌ آخَرُ؟", "Anything else?"]] },
  close: [["شُكْرًا لَكَ، مَعَ السَّلَامَةِ!", "Thank you, goodbye!"]],
  warmup: { point: "كِيلُو… · بِكَمْ…؟", meaning: "Buying by weight and asking the price: كِيلُو and the fruit, and بِكَمْ (for how much?).",
    examples: [{ text: "نِصْفَ كِيلُو عِنَبٍ، مِنْ فَضْلِكَ.", meaning: "Half a kilo of grapes, please." }, { text: "بِكَمِ الْكِيلُو؟", meaning: "How much is a kilo?" }],
    practice: [{ prompt: "A kilo of apples, please.", answer: "كِيلُو تُفَّاحٍ، مِنْ فَضْلِكَ.", meaning: "A kilo of apples, please." },
      { prompt: "How much is this?", answer: "بِكَمْ هَذَا؟", meaning: "How much is this?" },
      { prompt: "When do you close?", answer: "مَتَى تُغْلِقُ؟", meaning: "When do you close?" }] },
  phrases: [["أَعْطِنِي…", "Give me…"], ["بِكَمِ الْكِيلُو؟", "How much is a kilo?"], ["هَذَا كُلُّ شَيْءٍ، شُكْرًا.", "That's everything, thanks."]],
};

const taxi = {
  person: "سائق التاكسي",
  facts: {
    minutes: [["عَشْرِ دَقَائِقَ", "ten minutes"], ["رُبْعِ سَاعَةٍ", "a quarter of an hour"], ["نِصْفِ سَاعَةٍ", "half an hour"]],
    price: [["عَشَرَةِ دَنَانِيرَ", "ten dinars"], ["خَمْسَةَ عَشَرَ دِينَارًا", "fifteen dinars"], ["عِشْرِينَ دِينَارًا", "twenty dinars"]],
  },
  open: [["مَسَاءُ الْخَيْرِ. إِلَى أَيْنَ؟", "Good evening. Where to?"], ["أَهْلًا! إِلَى أَيْنَ تُرِيدُ أَنْ تَذْهَبَ؟", "Hi! Where do you want to go?"]],
  intents: {
    where: { goal: "g1", examples: [["إِلَى فُنْدُقِ النَّخِيلِ، مِنْ فَضْلِكَ.", "To the Palm Hotel, please."], ["إِلَى الْمَطَارِ، لَوْ سَمَحْتَ.", "To the airport, please."],
      ["أُرِيدُ أَنْ أَذْهَبَ إِلَى وَسَطِ الْمَدِينَةِ.", "I want to go to the city centre."], ["إِلَى شَارِعِ الْجَامِعَةِ، مِنْ فَضْلِكَ.", "To University Street, please."],
      ["خُذْنِي إِلَى الْمَحَطَّةِ.", "Take me to the station."], ["هَلْ تَعْرِفُ هَذَا الْعُنْوَانَ؟", "Do you know this address?"]],
    keys: [["الى=", "فندق", "مطار", "وسط", "شارع", "محطه", "عنوان", "خذني", "اذهب", "متحف", "سوق", "جامعه", "مستشفى"]],
    reply: [["حَسَنًا، هَيَّا بِنَا.", "All right, let's go."], ["حَاضِرٌ.", "Certainly."]] },
    time: { goal: "g2", examples: [["كَمْ يَسْتَغْرِقُ الطَّرِيقُ؟", "How long does the journey take?"], ["كَمْ دَقِيقَةً نَحْتَاجُ؟", "How many minutes do we need?"], ["هَلِ الْمَكَانُ بَعِيدٌ؟", "Is the place far?"],
      ["مَتَى نَصِلُ؟", "When will we arrive?"], ["هَلْ سَيَأْخُذُ وَقْتًا طَوِيلًا؟", "Will it take a long time?"]],
    keys: [["يستغرق", "دقيق", "وقت", "بعيد", "نصل", "متى", "طويل", "ساعه"]],
    reply: [["يَسْتَغْرِقُ الطَّرِيقُ حَوَالَيْ {minutes}، إِذَا لَمْ تَكُنْ هُنَاكَ زَحْمَةٌ.", "The journey takes about {minutes}, if there's no traffic."]] },
    price: { goal: "g3", examples: [["كَمْ سَيُكَلِّفُ ذَلِكَ؟", "How much will that cost?"], ["كَمِ الْأُجْرَةُ؟", "How much is the fare?"], ["بِكَمِ الْمِشْوَارُ؟", "How much is the ride?"],
      ["هَلْ يُمْكِنُ أَنْ أَدْفَعَ بِالْبِطَاقَةِ؟", "Can I pay by card?"], ["كَمْ أَدْفَعُ؟", "How much do I pay?"]],
    keys: [["يكلف", "سيكلف", "تكلف", "تكلفه", "اجره", "سعر", "ثمن", "ادفع", "بطاقه", "مشوار", "بكم"]],
    reply: [["حَوَالَيْ {price}، حَسَبَ الْعَدَّادِ.", "About {price}, on the meter."]] },
  },
  nudge: { g1: [["إِلَى أَيْنَ؟", "Where to?"]] },
  close: [["حَسَنًا، هَيَّا بِنَا!", "Right, let's go!"]],
  warmup: { point: "إِلَى… · كَمْ…؟", meaning: "Saying where to with إِلَى (to), and asking how long and how much with كَمْ (how much / how many).",
    examples: [{ text: "إِلَى الْمَطَارِ، مِنْ فَضْلِكَ.", meaning: "To the airport, please." }, { text: "كَمْ يَسْتَغْرِقُ الطَّرِيقُ؟", meaning: "How long does the journey take?" }],
    practice: [{ prompt: "Take me to the station.", answer: "خُذْنِي إِلَى الْمَحَطَّةِ.", meaning: "Take me to the station." },
      { prompt: "How long does the journey take?", answer: "كَمْ يَسْتَغْرِقُ الطَّرِيقُ؟", meaning: "How long does the journey take?" },
      { prompt: "How much is the fare?", answer: "كَمِ الْأُجْرَةُ؟", meaning: "How much is the fare?" }] },
  phrases: [["قِفْ هُنَا، مِنْ فَضْلِكَ.", "Stop here, please."], ["هَلْ يُمْكِنُ أَنْ أَدْفَعَ بِالْبِطَاقَةِ؟", "Can I pay by card?"], ["عَلَى الْيَمِينِ / عَلَى الْيَسَارِ", "on the right / on the left"]],
};

// ------------------------------------------------------------------ Level 1
const family = {
  person: "زميلة العمل",
  facts: {
    theirs: [["أَنَا عِنْدِي أَخَوَانِ أَكْبَرُ مِنِّي، وَابْنَةُ أَخٍ عُمْرُهَا أَرْبَعُ سَنَوَاتٍ.", "I have two brothers older than me, and a niece who is four."],
      ["أَنَا عِنْدِي أُخْتٌ تَوْأَمٌ؛ هِيَ طَبِيبَةٌ بَيْطَرِيَّةٌ وَتَسْكُنُ فِي مَدِينَةٍ أُخْرَى.", "I have a twin sister; she's a vet and lives in another city."],
      ["أَنَا مُتَزَوِّجَةٌ، وَعِنْدِي ابْنٌ عُمْرُهُ سِتُّ سَنَوَاتٍ.", "I'm married, and I have a son who is six."]],
  },
  open: [["أَخْبِرْنِي، هَلْ عِنْدَكَ عَائِلَةٌ هُنَا؟", "Tell me, do you have family here?"], ["وَعَائِلَتُكَ؟ كَيْفَ هِيَ؟", "And your family? What's it like?"]],
  intents: {
    people: { goal: "g1", examples: [["عِنْدِي أُخْتٌ وَأَخٌ.", "I have a sister and a brother."], ["اسْمُ أُمِّي سُعَادُ، وَاسْمُ أَبِي أَحْمَدُ.", "My mother's name is Suad and my father's is Ahmad."],
      ["أَخِي طَوِيلٌ وَلَطِيفٌ جِدًّا.", "My brother is tall and very nice."], ["أَنَا مُتَزَوِّجٌ وَعِنْدِي وَلَدَانِ.", "I'm married and I have two children."],
      ["أُخْتِي عُمْرُهَا ثَلَاثُونَ سَنَةً، وَهِيَ مَرِحَةٌ جِدًّا.", "My sister is thirty, and she's great fun."], ["أَسْكُنُ مَعَ زَوْجَتِي وَابْنَتِي الصَّغِيرَةِ.", "I live with my wife and my little daughter."]],
    keys: [FAMILY], reply: [["مَا شَاءَ اللهُ! يَبْدُو أَنَّهَا عَائِلَةٌ مُتَرَابِطَةٌ.", "How lovely! It sounds like a close family."], ["جَمِيلٌ جِدًّا!", "How lovely!"]] },
    job: { goal: "g2", examples: [["أَخِي طَبِيبٌ.", "My brother is a doctor."], ["أُمِّي تَعْمَلُ فِي بَنْكٍ.", "My mother works in a bank."], ["أَبِي مُتَقَاعِدٌ الْآنَ.", "My father is retired now."],
      ["أُخْتِي تَدْرُسُ الْقَانُونَ فِي الْجَامِعَةِ.", "My sister studies law at university."], ["زَوْجَتِي مُعَلِّمَةٌ فِي مَدْرَسَةٍ.", "My wife is a teacher at a school."], ["الْكُبْرَى مُمَرِّضَةٌ.", "The eldest is a nurse."]],
    keys: [[...FAMILY, "الكبير", "الكبرى", "الصغير", "الصغرى", "هو=", "هي="], ["يعمل", "تعمل", "يدرس", "تدرس", "متقاعد", "طبيب", "مهندس", "معلم", "مدرس", "ممرض",
      "محام", "موظف", "طباخ", "شركه", "مكتب", "مستشفى", "مدرسه", "جامعه", "بنك", "مصنع", "محل", "يشتغل", "تشتغل"]],
    reply: [["مُمْتَازٌ!", "Excellent!"], ["هَذَا مُثِيرٌ لِلِاهْتِمَامِ!", "That's interesting!"]] },
    ask: { goal: "g3", examples: [["وَأَنْتِ؟ هَلْ عِنْدَكِ إِخْوَةٌ؟", "And you? Do you have brothers and sisters?"], ["وَعَائِلَتُكِ، كَيْفَ هِيَ؟", "And your family, what's it like?"],
      ["هَلْ عِنْدَكِ أَوْلَادٌ؟", "Do you have children?"], ["هَلْ تَسْكُنِينَ مَعَ عَائِلَتِكِ؟", "Do you live with your family?"], ["حَدِّثِينِي عَنْ عَائِلَتِكِ.", "Tell me about your family."]],
    keys: [["انت=", "انتي", "عندك", "عائلتك", "اسرتك", "تسكنين", "حدثيني", "اخبريني"]], reply: [["{theirs}", "{theirs}"]] },
  },
  nudge: { g1: [["هَلْ عِنْدَكَ إِخْوَةٌ؟", "Do you have brothers and sisters?"]], g2: [["وَمَاذَا يَعْمَلُونَ؟", "And what do they do?"]],
    g3: [["أَنَا أَيْضًا عِنْدِي عَائِلَةٌ هُنَا، تَعْرِفُ؟", "I've got family here too, you know."]] },
  close: [["رَائِعٌ! يَجِبُ أَنْ تُعَرِّفَنِي عَلَيْهِمْ يَوْمًا مَا.", "Wonderful! You must introduce me to them one day."]],
  warmup: { point: "عِنْدِي… · اسْمُهُ… · يَعْمَلُ…", meaning: "Talking about your family: عِنْدِي (I have), اسْمُهُ / اسْمُهَا (his / her name is), يَعْمَلُ / تَعْمَلُ (he / she works); a job takes no word for \"a\": هُوَ طَبِيبٌ.",
    examples: [{ text: "عِنْدِي أَخٌ وَأُخْتَانِ.", meaning: "I have a brother and two sisters." }, { text: "أُمِّي مُعَلِّمَةٌ وَتَعْمَلُ فِي مَدْرَسَةٍ.", meaning: "My mother is a teacher and works at a school." }],
    practice: [{ prompt: "I have a brother and a sister.", answer: "عِنْدِي أَخٌ وَأُخْتٌ.", meaning: "I have a brother and a sister." },
      { prompt: "My father is a doctor.", answer: "أَبِي طَبِيبٌ.", meaning: "My father is a doctor." },
      { prompt: "And you? Do you have children? (to a woman)", answer: "وَأَنْتِ؟ هَلْ عِنْدَكِ أَوْلَادٌ؟", meaning: "And you? Do you have children?" }] },
  phrases: [["نَحْنُ أَرْبَعَةٌ فِي الْبَيْتِ.", "There are four of us at home."], ["عَلَاقَتُنَا جَيِّدَةٌ جِدًّا.", "We get on very well."], ["هِيَ الْكُبْرَى، وَأَنَا الْأَصْغَرُ.", "She's the eldest, and I'm the youngest."]],
};

const work = {
  person: "شخص في حفلة",
  facts: {
    mine: [["أَنَا مُمَرِّضَةٌ فِي مُسْتَشْفًى، أَعْمَلُ فِي اللَّيْلِ ثَلَاثَةَ أَيَّامٍ فِي الْأُسْبُوعِ.", "I'm a nurse in a hospital; I work nights, three days a week."],
      ["أَنَا أَعْمَلُ فِي مَكْتَبَةٍ فِي وَسَطِ الْمَدِينَةِ. أَقْضِي يَوْمِي بَيْنَ الْكُتُبِ!", "I work in a bookshop in the centre. I spend my day among books!"],
      ["أَنَا أَدْرُسُ الْهَنْدَسَةَ، وَفِي نِهَايَةِ الْأُسْبُوعِ أَعْمَلُ فِي مَطْعَمٍ.", "I study engineering, and at weekends I work in a restaurant."]],
  },
  open: [["وَأَنْتَ، مَاذَا تَعْمَلُ؟", "And you, what do you do?"], ["هَلْ تَعْمَلُ أَمْ تَدْرُسُ؟", "Do you work or study?"]],
  intents: {
    what: { goal: "g1", examples: [["أَنَا مُعَلِّمٌ فِي مَدْرَسَةٍ.", "I'm a teacher at a school."], ["أَعْمَلُ فِي شَرِكَةِ بَرْمَجَةٍ.", "I work for a software company."],
      ["أَدْرُسُ الطِّبَّ فِي الْجَامِعَةِ.", "I study medicine at university."], ["أَعْمَلُ مُمَرِّضَةً فِي مُسْتَشْفًى.", "I work as a nurse in a hospital."],
      ["أَنَا مُهَنْدِسٌ وَأَعْمَلُ فِي الْعَاصِمَةِ.", "I'm an engineer and I work in the capital."], ["أَنَا طَالِبٌ.", "I'm a student."]],
    keys: [["اعمل", "ادرس", "اشتغل", "طالب", "موظف", "معلم", "مدرس", "مهندس", "طبيب", "ممرض", "محام", "مبرمج", "مدير"]],
    reply: [["هَذَا مُثِيرٌ لِلِاهْتِمَامِ!", "That's interesting!"], ["رَائِعٌ! لَا بُدَّ أَنَّ عِنْدَكَ عَمَلًا كَثِيرًا.", "Great! You must have a lot of work."]] },
    day: { goal: "g2", examples: [["أَسْتَيْقِظُ فِي السَّابِعَةِ وَأَبْدَأُ الْعَمَلَ فِي التَّاسِعَةِ.", "I get up at seven and start work at nine."],
      ["فِي الصَّبَاحِ عِنْدِي مُحَاضَرَاتٌ، وَفِي الْمَسَاءِ أَدْرُسُ فِي الْمَكْتَبَةِ.", "In the morning I have lectures, and in the evening I study in the library."],
      ["أَصِلُ إِلَى الْمَكْتَبِ فِي الثَّامِنَةِ وَأَخْرُجُ فِي الْخَامِسَةِ.", "I get to the office at eight and leave at five."],
      ["عَادَةً أَرُدُّ عَلَى الرَّسَائِلِ، وَعِنْدِي اجْتِمَاعَاتٌ كَثِيرَةٌ.", "Usually I answer messages, and I have lots of meetings."], ["أَوَّلًا أَرَى الْمَرْضَى، ثُمَّ أَكْتُبُ التَّقَارِيرَ.", "First I see the patients, then I write the reports."]],
    keys: [["استيقظ", "ابدا", "انتهي", "اصل", "اخرج", "الساعه", "صباح", "مساء", "عاده", "اولا", "ثم", "بعد ذلك", "كل يوم", "اجتماع", "محاضر", "يومي"]],
    reply: [["يَا سَلَامُ، يَوْمٌ مَلِيءٌ!", "Wow, a full day!"]] },
    like: { goal: "g3", examples: [["أُحِبُّهُ كَثِيرًا لِأَنِّي أَتَعَلَّمُ أَشْيَاءَ جَدِيدَةً.", "I like it a lot because I learn new things."], ["أَكْثَرُ شَيْءٍ أُحِبُّهُ هُوَ زُمَلَائِي.", "What I like most is my colleagues."],
      ["أُحِبُّ الْعَمَلَ مَعَ الْأَطْفَالِ.", "I love working with children."], ["يُعْجِبُنِي لِأَنَّهُ مُمْتِعٌ جِدًّا.", "I like it because it's very interesting."],
      ["أَفْضَلُ شَيْءٍ أَنَّ وَقْتِي مَرِنٌ.", "The best thing is that my hours are flexible."]],
    keys: [["احب", "يعجبني", "افضل", "اكثر شيء", "ممتع", "جميل", "مفيد", "استمتع"]],
    reply: [["هَذَا هُوَ الْمُهِمُّ: أَنْ تَعْمَلَ شَيْئًا تُحِبُّهُ.", "That's what matters: doing something you love."]] },
    ask: { needKeys: true, examples: [["وَأَنْتَ؟", "And you?"], ["وَأَنْتَ، مَاذَا تَعْمَلُ؟", "And you, what do you do?"], ["هَلْ تَعْمَلُ أَمْ تَدْرُسُ؟", "Do you work or study?"], ["وَحَضْرَتُكَ؟", "And you? (polite)"]],
    keys: [["انت=", "انتي", "حضرتك", "ماذا تعمل", "ماذا تعملين", "تعمل ام"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["إِذَنْ، مَاذَا تَعْمَلُ؟", "So, what do you do?"]], g2: [["وَكَيْفَ يَكُونُ يَوْمُكَ الْعَادِيُّ؟", "And what's your ordinary day like?"]],
    g3: [["وَمَاذَا تُحِبُّ أَكْثَرَ فِي عَمَلِكَ؟", "And what do you like most about your work?"]] },
  close: [["سَعِدْتُ بِالْحَدِيثِ مَعَكَ. أَرْجُو أَنْ نَلْتَقِيَ مَرَّةً أُخْرَى!", "I enjoyed talking with you. I hope we meet again!"]],
  warmup: { point: "أَنَا + the job · أَعْمَلُ فِي… · لِأَنَّ…", meaning: "Saying what you do (أَنَا مُهَنْدِسٌ, with no word for \"a\"), where (أَعْمَلُ فِي…) and why you like it (لِأَنَّ…).",
    examples: [{ text: "أَنَا مُعَلِّمَةٌ وَأَعْمَلُ فِي مَدْرَسَةٍ.", meaning: "I'm a teacher and I work at a school." }, { text: "أُحِبُّ عَمَلِي لِأَنِّي أَتَعَلَّمُ كَثِيرًا.", meaning: "I love my work because I learn a lot." }],
    practice: [{ prompt: "I'm an engineer.", answer: "أَنَا مُهَنْدِسٌ.", meaning: "I'm an engineer." },
      { prompt: "I work in a bank.", answer: "أَعْمَلُ فِي بَنْكٍ.", meaning: "I work in a bank." },
      { prompt: "I get up at seven.", answer: "أَسْتَيْقِظُ فِي السَّابِعَةِ.", meaning: "I get up at seven." }] },
  phrases: [["أَعْمَلُ لِحِسَابِي الْخَاصِّ.", "I'm self-employed."], ["وَقْتِي مَرِنٌ.", "My hours are flexible."], ["مَاذَا تَعْمَلُ؟", "What do you do?"]],
};

const freetime = {
  person: "زميل في الصف",
  facts: {
    mine: [["أَنَا أُحِبُّ الْجِبَالَ: كُلَّ يَوْمِ جُمُعَةٍ تَقْرِيبًا أَمْشِي مَعَ أَصْدِقَائِي.", "I love the mountains: almost every Friday I go walking with my friends."],
      ["أَنَا أَعْزِفُ عَلَى الْعُودِ، وَأَتَدَرَّبُ قَلِيلًا كُلَّ لَيْلَةٍ.", "I play the oud, and I practise a bit every night."],
      ["أَنَا أُحِبُّ السِّينِمَا: أَذْهَبُ مَرَّةً فِي الْأُسْبُوعِ عَلَى الْأَقَلِّ.", "I love the cinema: I go at least once a week."]],
  },
  open: [["مَاذَا تَفْعَلُ فِي وَقْتِ فَرَاغِكَ؟", "What do you do in your free time?"], ["وَمَاذَا تُحِبُّ أَنْ تَفْعَلَ عِنْدَمَا لَا تَعْمَلُ؟", "And what do you like doing when you're not working?"]],
  intents: {
    what: { goal: "g1", examples: [["أُحِبُّ الْقِرَاءَةَ وَالِاسْتِمَاعَ إِلَى الْمُوسِيقَى.", "I like reading and listening to music."], ["أَلْعَبُ كُرَةَ الْقَدَمِ.", "I play football."],
      ["أَذْهَبُ إِلَى النَّادِي الرِّيَاضِيِّ.", "I go to the gym."], ["أُحِبُّ الطَّبْخَ كَثِيرًا.", "I love cooking."], ["أُشَاهِدُ الْمُسَلْسَلَاتِ وَأَخْرُجُ مَعَ أَصْدِقَائِي.", "I watch series and go out with my friends."],
      ["أَمْشِي فِي الْحَدِيقَةِ وَأُمَارِسُ الْيُوغَا.", "I walk in the park and do yoga."]],
    keys: [["احب", "العب", "اذهب", "اقرا", "قراءه", "اشاهد", "مسلسل", "افلام", "فيلم", "موسيقى", "رياض", "كره", "نادي", "طبخ", "اطبخ", "امشي", "مشي", "سباحه",
      "اسبح", "ارسم", "اكتب", "اعزف", "العاب", "سفر", "اسافر", "اخرج", "يوغا", "حديقه"]],
    reply: [["جَمِيلٌ! هَذَا رَائِعٌ.", "Nice! That's great."], ["أُحِبُّ ذَلِكَ أَيْضًا!", "I like that too!"]] },
    often: { goal: "g2", examples: [["أَذْهَبُ مَرَّتَيْنِ فِي الْأُسْبُوعِ مَعَ أَخِي.", "I go twice a week with my brother."], ["أَلْعَبُ كُلَّ يَوْمِ سَبْتٍ مَعَ أَصْدِقَائِي.", "I play every Saturday with my friends."],
      ["كُلَّ يَوْمٍ تَقْرِيبًا، وَحْدِي.", "Almost every day, on my own."], ["مَرَّةً فِي الْأُسْبُوعِ مَعَ زَوْجَتِي.", "Once a week with my wife."],
      ["فِي نِهَايَةِ الْأُسْبُوعِ، مَعَ أَصْدِقَائِي.", "At the weekend, with my friends."], ["كُلَّ صَبَاحٍ، عَادَةً وَحْدِي.", "Every morning, usually on my own."]],
    keys: [["مره", "مرتين", "مرات", "كل=", "يوميا", "اسبوع", "نهايه الاسبوع", "عطله", "دائما", "احيانا", "غالبا", "مع=", "وحدي"]],
    reply: [["مُمْتَازٌ! هَكَذَا لَا تَشْعُرُ بِالْمَلَلِ أَبَدًا.", "Excellent! That way you're never bored."]] },
    ask: { goal: "g3", examples: [["وَأَنْتَ، مَاذَا تُحِبُّ أَنْ تَفْعَلَ؟", "And you, what do you like doing?"], ["وَمَاذَا تَفْعَلُ أَنْتَ فِي وَقْتِ فَرَاغِكَ؟", "And what do you do in your free time?"],
      ["هَلْ عِنْدَكَ هِوَايَةٌ؟", "Do you have a hobby?"], ["وَأَنْتَ؟ هَلْ تُمَارِسُ الرِّيَاضَةَ؟", "And you? Do you do any sport?"], ["مَاذَا تَفْعَلُ فِي نِهَايَةِ الْأُسْبُوعِ؟", "What do you do at the weekend?"]],
    keys: [["انت=", "هوايه", "هوايات", "تحب", "تفعل", "تمارس"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["وَمَاذَا تُحِبُّ أَنْ تَفْعَلَ؟", "And what do you like doing?"]], g2: [["وَكَمْ مَرَّةً تَفْعَلُ ذَلِكَ؟ وَمَعَ مَنْ؟", "And how often do you do that? With whom?"]],
    g3: [["أَنَا أَيْضًا عِنْدِي هِوَايَاتٌ، تَعْرِفُ؟", "I've got hobbies too, you know!"]] },
  close: [["يُمْكِنُنَا أَنْ نَفْعَلَ ذَلِكَ مَعًا يَوْمًا مَا!", "We could do that together one day!"]],
  warmup: { point: "أُحِبُّ + the verbal noun · مَرَّتَيْنِ فِي الْأُسْبُوعِ", meaning: "Saying what you like doing (أُحِبُّ الْقِرَاءَةَ, I like reading) and how often (مَرَّةً / مَرَّتَيْنِ فِي الْأُسْبُوعِ, once / twice a week).",
    examples: [{ text: "أُحِبُّ السِّبَاحَةَ كَثِيرًا.", meaning: "I really like swimming." }, { text: "أَذْهَبُ إِلَى النَّادِي مَرَّتَيْنِ فِي الْأُسْبُوعِ.", meaning: "I go to the gym twice a week." }],
    practice: [{ prompt: "I like cooking.", answer: "أُحِبُّ الطَّبْخَ.", meaning: "I like cooking." },
      { prompt: "I play football every Saturday.", answer: "أَلْعَبُ كُرَةَ الْقَدَمِ كُلَّ يَوْمِ سَبْتٍ.", meaning: "I play football every Saturday." },
      { prompt: "And you, what do you like doing?", answer: "وَأَنْتَ، مَاذَا تُحِبُّ أَنْ تَفْعَلَ؟", meaning: "And you, what do you like doing?" }] },
  phrases: [["فِي وَقْتِ الْفَرَاغِ", "in your free time"], ["أَخْرُجُ مَعَ أَصْدِقَائِي.", "I go out with my friends."], ["أَنَا مُدْمِنٌ عَلَى هَذَا الْمُسَلْسَلِ.", "I'm hooked on this series."]],
};

const trip = {
  person: "صديقة",
  open: [["أَهْلًا! لَمْ أَرَكَ مُنْذُ مُدَّةٍ طَوِيلَةٍ. سَمِعْتُ أَنَّكَ سَافَرْتَ. إِلَى أَيْنَ ذَهَبْتَ؟", "Hi! I haven't seen you for a long time. I heard you went away. Where did you go?"]],
  intents: {
    where: { goal: "g1", examples: [["ذَهَبْتُ إِلَى إِيطَالْيَا فِي الصَّيْفِ الْمَاضِي.", "I went to Italy last summer."], ["كُنْتُ فِي مِصْرَ فِي شَهْرِ مَارِسَ.", "I was in Egypt in March."],
      ["سَافَرْتُ إِلَى الْبَحْرِ مَعَ عَائِلَتِي الشَّهْرَ الْمَاضِيَ.", "I went to the seaside with my family last month."], ["زُرْنَا لُنْدُنَ قَبْلَ أُسْبُوعَيْنِ.", "We visited London two weeks ago."],
      ["قَضَيْتُ أُسْبُوعًا فِي إِسْطَنْبُولَ فِي أَبْرِيلَ.", "I spent a week in Istanbul in April."]],
    keys: [["ذهبت", "سافرت", "كنت", "زرت", "زرنا", "سافرنا", "ذهبنا", "قضيت", "رحت"], ["الماضي", "الماضيه", "قبل", "صيف", "شتاء", "ربيع", "خريف", "عطله", "اجازه", "شهر", "سنه",
      "يناير", "فبراير", "مارس", "ابريل", "مايو", "يونيو", "يوليو", "اغسطس", "سبتمبر", "اكتوبر", "نوفمبر", "ديسمبر", "عيد"]],
    reply: [["يَا سَلَامُ! لَمْ أَذْهَبْ إِلَى هُنَاكَ أَبَدًا.", "Wow! I've never been there."]] },
    did: { goal: "g2", examples: [["زُرْتُ الْمَتَاحِفَ وَأَكَلْتُ طَعَامًا لَذِيذًا.", "I visited museums and ate delicious food."], ["ذَهَبْنَا إِلَى الشَّاطِئِ كُلَّ يَوْمٍ.", "We went to the beach every day."],
      ["تَمَشَّيْتُ كَثِيرًا فِي الْمَدِينَةِ وَالْتَقَطْتُ صُوَرًا كَثِيرَةً.", "I walked a lot around the city and took lots of photos."], ["قُمْنَا بِرِحْلَةٍ إِلَى الْجِبَالِ.", "We went on a trip to the mountains."],
      ["جَرَّبْتُ الْأَكْلَ الْمَحَلِّيَّ وَتَعَرَّفْتُ عَلَى نَاسٍ لُطَفَاءَ.", "I tried the local food and met some nice people."]],
    keys: [["زرت", "زرنا", "اكلت", "اكلنا", "ذهبنا الى", "ذهبت الى", "تمشيت", "مشينا", "التقطت", "صور", "قمنا", "رحله", "جربت", "تعرفت", "سبحنا", "سبحت", "شاهدت",
      "شاهدنا", "اشتريت", "اشترينا", "استرحت", "متاحف", "متحف", "شاطئ"]],
    reply: [["يَبْدُو أَنَّكَ اسْتَمْتَعْتَ كَثِيرًا!", "It sounds like you had a great time!"]] },
    liked: { goal: "g3", examples: [["أَكْثَرُ شَيْءٍ أَعْجَبَنِي هُوَ الطَّعَامُ.", "What I liked most was the food."], ["أَحْبَبْتُ الشَّاطِئَ كَثِيرًا.", "I loved the beach."],
      ["أَفْضَلُ شَيْءٍ كَانَ النَّاسَ.", "The best thing was the people."], ["أَعْجَبَنِي جَوُّ الْمَدِينَةِ كَثِيرًا.", "I really liked the atmosphere of the city."], ["كَانَتِ الْمَنَاظِرُ رَائِعَةً.", "The scenery was wonderful."]],
    keys: [["اعجبني", "اعجبتني", "احببت", "افضل", "اكثر شيء", "رائع", "جميل", "اجمل", "استمتعت"]],
    reply: [["لَا بُدَّ أَنَّهُ مَكَانٌ جَمِيلٌ! سَأُضِيفُهُ إِلَى رِحْلَتِي الْقَادِمَةِ.", "It must be a beautiful place! I'll add it to my next trip."]] },
  },
  nudge: { g1: [["هَيَّا، أَخْبِرْنِي! إِلَى أَيْنَ ذَهَبْتَ؟", "Come on, tell me! Where did you go?"]], g2: [["وَمَاذَا فَعَلْتَ هُنَاكَ؟", "And what did you do there?"]],
    g3: [["وَمَا الَّذِي أَعْجَبَكَ أَكْثَرَ؟", "And what did you like most?"]] },
  close: [["رِحْلَةٌ جَمِيلَةٌ! يَجِبُ أَنْ تُرِيَنِي الصُّوَرَ.", "A lovely trip! You must show me the photos."]],
  warmup: { point: "ذَهَبْتُ · زُرْتُ · أَعْجَبَنِي", meaning: "Telling about a finished trip in the past: ذَهَبْتُ (I went), زُرْتُ (I visited), أَعْجَبَنِي (I liked it; literally \"it pleased me\").",
    examples: [{ text: "ذَهَبْتُ إِلَى إِيطَالْيَا فِي الصَّيْفِ الْمَاضِي.", meaning: "I went to Italy last summer." }, { text: "أَكْثَرُ شَيْءٍ أَعْجَبَنِي هُوَ الطَّعَامُ.", meaning: "What I liked most was the food." }],
    practice: [{ prompt: "I went to Jordan in April.", answer: "ذَهَبْتُ إِلَى الْأُرْدُنِّ فِي أَبْرِيلَ.", meaning: "I went to Jordan in April." },
      { prompt: "We visited lots of museums.", answer: "زُرْنَا مَتَاحِفَ كَثِيرَةً.", meaning: "We visited lots of museums." },
      { prompt: "What I liked most was the sea.", answer: "أَكْثَرُ شَيْءٍ أَعْجَبَنِي هُوَ الْبَحْرُ.", meaning: "What I liked most was the sea." }] },
  phrases: [["اسْتَمْتَعْتُ كَثِيرًا.", "I had a great time."], ["تَسْتَحِقُّ الزِّيَارَةَ.", "It's worth a visit."], ["أَنْصَحُكَ بِهَا.", "I recommend it to you."]],
};

const learning = {
  person: "صديق جديد",
  open: [["لُغَتُكَ الْعَرَبِيَّةُ جَيِّدَةٌ جِدًّا! مُنْذُ مَتَى تَدْرُسُهَا؟", "Your Arabic is very good! How long have you been studying it?"]],
  intents: {
    start: { goal: "g1", examples: [["بَدَأْتُ قَبْلَ سَنَتَيْنِ لِأَنَّ زَوْجَتِي عَرَبِيَّةٌ.", "I started two years ago because my wife is Arab."],
      ["أَدْرُسُهَا مُنْذُ السَّنَةِ الْمَاضِيَةِ مِنْ أَجْلِ عَمَلِي.", "I've been studying it since last year for my job."], ["بَدَأْتُ فِي الْجَامِعَةِ لِأَنِّي أُحِبُّ اللُّغَاتِ.", "I started at university because I love languages."],
      ["قَبْلَ سِتَّةِ أَشْهُرٍ، لِأَنِّي أُرِيدُ أَنْ أُسَافِرَ إِلَى الْمَغْرِبِ.", "Six months ago, because I want to travel to Morocco."],
      ["بَدَأْتُ السَّنَةَ الْمَاضِيَةَ لِأَنَّ عِنْدِي أَصْدِقَاءَ عَرَبًا.", "I started last year because I have Arab friends."]],
    keys: [["بدات", "منذ", "قبل", "سنه", "سنتين", "سنوات", "شهر", "اشهر", "لان", "من اجل", "لاني", "الجامعه", "المدرسه"]],
    reply: [["سَبَبٌ جَمِيلٌ!", "What a nice reason!"]] },
    hard: { goal: "g2", examples: [["أَصْعَبُ شَيْءٍ بِالنِّسْبَةِ لِي هُوَ الْقَوَاعِدُ.", "The hardest thing for me is the grammar."],
      ["مِنَ الصَّعْبِ أَنْ أَفْهَمَ النَّاسَ عِنْدَمَا يَتَكَلَّمُونَ بِسُرْعَةٍ.", "It's hard to understand people when they speak fast."], ["النُّطْقُ صَعْبٌ، خَاصَّةً حَرْفُ الْعَيْنِ.", "Pronunciation is hard, especially the letter ʿayn."],
      ["هُنَاكَ لَهَجَاتٌ كَثِيرَةٌ وَمُخْتَلِفَةٌ.", "There are many different dialects."], ["أَجِدُ صُعُوبَةً فِي الْكِتَابَةِ.", "I find writing difficult."]],
    keys: [["صعب", "صعوبه", "اصعب", "قواعد", "نطق", "لهجات", "لهجه", "افهم", "بسرعه", "الكتابه", "حرف", "مشكله"]],
    reply: [["هَذَا طَبِيعِيٌّ؛ الْجَمِيعُ يَجِدُ ذَلِكَ صَعْبًا فِي الْبِدَايَةِ. لَكِنَّكَ تَتَقَدَّمُ بِشَكْلٍ مُمْتَازٍ!", "That's normal; everyone finds it hard at first. But you're doing really well!"]] },
    want: { goal: "g3", examples: [["أُرِيدُ أَنْ أَعِيشَ فِي بَلَدٍ عَرَبِيٍّ يَوْمًا مَا.", "I want to live in an Arab country one day."], ["أَوَدُّ أَنْ أَعْمَلَ مَعَ شَرِكَاتٍ عَرَبِيَّةٍ.", "I'd like to work with Arab companies."],
      ["أُرِيدُ أَنْ أَقْرَأَ الْأَدَبَ الْعَرَبِيَّ.", "I want to read Arabic literature."], ["أَتَمَنَّى أَنْ أَتَكَلَّمَ مَعَ عَائِلَةِ زَوْجَتِي.", "I hope to talk with my wife's family."],
      ["حُلْمِي أَنْ أُسَافِرَ فِي كُلِّ الْبِلَادِ الْعَرَبِيَّةِ.", "My dream is to travel in all the Arab countries."]],
    keys: [["اريد", "اود", "اتمنى", "حلمي", "يوما ما", "في المستقبل", "اخطط", "ارغب", "سوف", "استخدم"]],
    reply: [["أَنَا مُتَأَكِّدٌ أَنَّكَ سَتَنْجَحُ!", "I'm sure you'll succeed!"]] },
  },
  nudge: { g1: [["وَلِمَاذَا بَدَأْتَ؟", "And why did you start?"]], g2: [["وَمَا أَصْعَبُ شَيْءٍ بِالنِّسْبَةِ لَكَ؟", "And what's the hardest thing for you?"]],
    g3: [["وَمَاذَا تُرِيدُ أَنْ تَفْعَلَ بِالْعَرَبِيَّةِ؟", "And what do you want to do with your Arabic?"]] },
  close: [["إِذَنْ تَعْرِفُ: إِذَا أَرَدْتَ أَنْ تَتَدَرَّبَ، أَنَا هُنَا!", "So you know: if you want to practise, I'm here!"]],
  warmup: { point: "بَدَأْتُ قَبْلَ… · لِأَنَّ… · أُرِيدُ أَنْ…", meaning: "Saying when you started (بَدَأْتُ قَبْلَ سَنَةٍ), why (لِأَنَّ or لِأَنِّي, because I…) and what you want (أُرِيدُ أَنْ and the verb).",
    examples: [{ text: "بَدَأْتُ قَبْلَ سَنَتَيْنِ.", meaning: "I started two years ago." }, { text: "أُرِيدُ أَنْ أَعِيشَ فِي الْقَاهِرَةِ.", meaning: "I want to live in Cairo." }],
    practice: [{ prompt: "I started a year ago.", answer: "بَدَأْتُ قَبْلَ سَنَةٍ.", meaning: "I started a year ago." },
      { prompt: "Grammar is hard for me.", answer: "الْقَوَاعِدُ صَعْبَةٌ بِالنِّسْبَةِ لِي.", meaning: "Grammar is hard for me." },
      { prompt: "I want to travel to Morocco.", answer: "أُرِيدُ أَنْ أُسَافِرَ إِلَى الْمَغْرِبِ.", meaning: "I want to travel to Morocco." }] },
  phrases: [["شَيْئًا فَشَيْئًا", "little by little"], ["مَا زِلْتُ أَخْلِطُ بَيْنَ…", "I still mix up…"], ["بِالنِّسْبَةِ لِي", "for me"]],
};

const hotel = {
  person: "موظف الاستقبال",
  facts: {
    nights: [["لَيْلَتَيْنِ", "two nights"], ["ثَلَاثِ لَيَالٍ", "three nights"], ["أَرْبَعِ لَيَالٍ", "four nights"]],
    breakfast: [["مِنَ السَّادِسَةِ وَالنِّصْفِ حَتَّى التَّاسِعَةِ وَالنِّصْفِ", "from half past six to half past nine"], ["مِنَ السَّابِعَةِ حَتَّى الْعَاشِرَةِ", "from seven to ten"],
      ["مِنَ السَّابِعَةِ وَالنِّصْفِ حَتَّى الْعَاشِرَةِ وَالنِّصْفِ", "from half past seven to half past ten"]],
    place: [["فِي الْمَطْعَمِ فِي الطَّابِقِ الْأَرْضِيِّ", "in the restaurant on the ground floor"], ["فِي الْقَاعَةِ فِي الطَّابِقِ الْأَوَّلِ", "in the hall on the first floor"]],
    wifi: [["اسْمُ الْفُنْدُقِ ثُمَّ ٢٠٢٤", "the hotel's name followed by 2024"], ["رَقْمُ غُرْفَتِكَ مَرَّتَيْنِ", "your room number twice"], ["كَلِمَةُ «أَهْلًا» ثُمَّ ١٢٣", "the word 'ahlan' followed by 123"]],
    out: [["الْحَادِيَةَ عَشْرَةَ", "eleven"], ["الثَّانِيَةَ عَشْرَةَ", "noon"], ["الْعَاشِرَةِ", "ten"]],
  },
  open: [["مَسَاءُ الْخَيْرِ، أَهْلًا وَسَهْلًا. كَيْفَ أُسَاعِدُكَ؟", "Good evening, welcome. How can I help you?"]],
  intents: {
    booking: { goal: "g1", examples: [["مَرْحَبًا، عِنْدِي حَجْزٌ بِاسْمِ سْمِيثَ.", "Hello, I have a booking under the name Smith."], ["مَسَاءُ الْخَيْرِ، حَجَزْتُ غُرْفَةً.", "Good evening, I booked a room."],
      ["اسْمِي آنَّا لُوبِيزُ، وَعِنْدِي حَجْزٌ.", "My name is Anna López, and I have a booking."], ["عِنْدِي حَجْزٌ لِهَذِهِ اللَّيْلَةِ.", "I have a booking for tonight."], ["حَجَزْتُ عَلَى الْإِنْتَرْنِتِ.", "I booked online."]],
    keys: [["حجز", "حجزت", "باسم", "اسمي"]], reply: [["نَعَمْ، هَا هُوَ: غُرْفَةٌ لِشَخْصٍ وَاحِدٍ لِمُدَّةِ {nights}. أَهْلًا بِكَ.", "Yes, here it is: a single room for {nights}. Welcome."]] },
    breakfast: { goal: "g2", examples: [["مَتَى الْفُطُورُ؟", "When is breakfast?"], ["فِي أَيِّ سَاعَةٍ الْفُطُورُ؟", "At what time is breakfast?"], ["أَيْنَ نَتَنَاوَلُ الْفُطُورَ؟", "Where do we have breakfast?"],
      ["هَلِ الْفُطُورُ مَشْمُولٌ؟", "Is breakfast included?"], ["هَلْ يُوجَدُ فُطُورٌ؟", "Is there breakfast?"]],
    keys: [["فطور", "افطار", "ترويقه"]], reply: [["الْفُطُورُ {breakfast}، {place}.", "Breakfast is {breakfast}, {place}."]] },
    wifi: { goal: "g3", examples: [["مَا كَلِمَةُ سِرِّ الْوَاي فَاي؟", "What's the Wi-Fi password?"], ["هَلْ يُوجَدُ إِنْتَرْنِتٌ؟", "Is there internet?"], ["كَيْفَ أَتَّصِلُ بِالْإِنْتَرْنِتِ؟", "How do I connect to the internet?"],
      ["مِنْ فَضْلِكَ، مَا كَلِمَةُ السِّرِّ؟", "Please, what's the password?"]],
    keys: [["واي فاي", "وايفاي", "انترنت", "نت=", "كلمه السر", "كلمه المرور", "باسورد", "الشبكه", "اتصل"]], reply: [["نَعَمْ، كَلِمَةُ السِّرِّ هِيَ {wifi}.", "Yes, the password is {wifi}."]] },
    checkout: { goal: "g4", examples: [["مَتَى يَجِبُ أَنْ أُغَادِرَ الْغُرْفَةَ؟", "When do I have to leave the room?"], ["مَا مَوْعِدُ الْمُغَادَرَةِ؟", "What time is check-out?"],
      ["فِي أَيِّ سَاعَةٍ أُسَلِّمُ الْغُرْفَةَ فِي الْيَوْمِ الْأَخِيرِ؟", "At what time do I hand the room back on the last day?"], ["إِلَى مَتَى يُمْكِنُنِي أَنْ أَبْقَى فِي الْيَوْمِ الْأَخِيرِ؟", "Until when can I stay on the last day?"]],
    keys: [["اغادر", "مغادره", "اسلم", "ابقى", "اليوم الاخير", "الخروج", "تشيك اوت"]],
    reply: [["فِي الْيَوْمِ الْأَخِيرِ يَجِبُ أَنْ تُغَادِرَ الْغُرْفَةَ قَبْلَ السَّاعَةِ {out}.", "On the last day you must leave the room before {out}."]] },
  },
  nudge: { g1: [["هَلْ عِنْدَكَ حَجْزٌ؟", "Do you have a booking?"]], g2: [["هَلْ تَحْتَاجُ شَيْئًا آخَرَ؟", "Do you need anything else?"]], g3: [["شَيْءٌ آخَرُ؟", "Anything else?"]],
    g4: [["هَلْ عِنْدَكَ سُؤَالٌ آخَرُ؟", "Any other questions?"]] },
  close: [["تَفَضَّلْ مِفْتَاحَكَ. إِقَامَةً سَعِيدَةً!", "Here's your key. Enjoy your stay!"]],
  warmup: { point: "مَتَى…؟ · فِي أَيِّ سَاعَةٍ…؟", meaning: "Asking when something happens: مَتَى (when?) and فِي أَيِّ سَاعَةٍ (at what time?).",
    examples: [{ text: "فِي أَيِّ سَاعَةٍ الْفُطُورُ؟", meaning: "At what time is breakfast?" }, { text: "مَتَى يَجِبُ أَنْ أُغَادِرَ الْغُرْفَةَ؟", meaning: "When do I have to leave the room?" }],
    practice: [{ prompt: "I have a booking under the name Smith.", answer: "عِنْدِي حَجْزٌ بِاسْمِ سْمِيثَ.", meaning: "I have a booking under the name Smith." },
      { prompt: "When is breakfast?", answer: "مَتَى الْفُطُورُ؟", meaning: "When is breakfast?" },
      { prompt: "What's the Wi-Fi password?", answer: "مَا كَلِمَةُ سِرِّ الْوَاي فَاي؟", meaning: "What's the Wi-Fi password?" }] },
  phrases: [["عِنْدِي حَجْزٌ بِاسْمِ…", "I have a booking under the name…"], ["هَلِ الْفُطُورُ مَشْمُولٌ؟", "Is breakfast included?"], ["هَلْ يُمْكِنُ أَنْ تُوقِظَنِي فِي السَّابِعَةِ؟", "Can you wake me at seven?"]],
};

const train = {
  person: "موظفة شباك التذاكر",
  facts: {
    time: [["فِي الثَّانِيَةِ وَالثُّلُثِ", "at twenty past two"], ["فِي الثَّالِثَةِ وَخَمْسِ دَقَائِقَ", "at five past three"], ["فِي الرَّابِعَةِ وَالنِّصْفِ", "at half past four"]],
    platform: [["الرَّصِيفِ الثَّانِي", "platform two"], ["الرَّصِيفِ الْخَامِسِ", "platform five"], ["الرَّصِيفِ السَّابِعِ", "platform seven"]],
    price: [["أَرْبَعَةٌ وَعِشْرُونَ دِينَارًا", "twenty-four dinars"], ["وَاحِدٌ وَثَلَاثُونَ دِينَارًا", "thirty-one dinars"], ["ثَمَانِيَةَ عَشَرَ دِينَارًا", "eighteen dinars"]],
  },
  open: [["مَسَاءُ الْخَيْرِ. إِلَى أَيْنَ تُرِيدُ أَنْ تُسَافِرَ؟", "Good afternoon. Where would you like to travel to?"], ["أَهْلًا، تَفَضَّلْ.", "Hello, go ahead."]],
  intents: {
    where: { goal: "g1", examples: [["أُرِيدُ أَنْ أُسَافِرَ إِلَى الْإِسْكَنْدَرِيَّةِ.", "I want to travel to Alexandria."], ["تَذْكِرَةٌ إِلَى حَلَبَ، مِنْ فَضْلِكَ.", "A ticket to Aleppo, please."],
      ["أَنَا ذَاهِبٌ إِلَى إِرْبِدَ الْيَوْمَ.", "I'm going to Irbid today."], ["هَلْ هُنَاكَ قِطَارَاتٌ إِلَى الْقَاهِرَةِ؟", "Are there trains to Cairo?"],
      ["أَحْتَاجُ أَنْ أَذْهَبَ إِلَى طَنْجَةَ هَذَا الْمَسَاءَ.", "I need to go to Tangier this evening."]],
    keys: [["اسافر", "اذهب", "ذاهب", "تذكره الى", "قطارات الى", "قطار الى", "رايح", "اريد الذهاب", "روح=", "اروح", "بدي روح"]], reply: [["حَسَنًا.", "All right."]] },
    when: { goal: "g2", examples: [["مَتَى يَنْطَلِقُ الْقِطَارُ الْقَادِمُ؟", "When does the next train leave?"], ["فِي أَيِّ سَاعَةٍ يُغَادِرُ؟", "At what time does it leave?"],
      ["هَلْ هُنَاكَ قِطَارٌ قَرِيبًا؟", "Is there a train soon?"], ["مَتَى الْقِطَارُ التَّالِي؟", "When is the next train?"]],
    keys: [["متى", "اي ساعه", "القادم", "التالي", "قريبا"]], reply: [["الْقِطَارُ الْقَادِمُ يَنْطَلِقُ {time}.", "The next train leaves {time}."]] },
    platform: { goal: "g3", examples: [["مِنْ أَيِّ رَصِيفٍ يَنْطَلِقُ؟", "Which platform does it leave from?"], ["أَيُّ رَصِيفٍ؟", "Which platform?"], ["أَيْنَ أَرْكَبُ الْقِطَارَ؟", "Where do I get on the train?"],
      ["مِنْ أَيْنَ يُغَادِرُ الْقِطَارُ؟", "Where does the train leave from?"]],
    keys: [["رصيف", "اركب", "من اين يغادر", "من اين ينطلق", "منصه"]], reply: [["يَنْطَلِقُ مِنَ {platform}.", "It leaves from {platform}."]] },
    buy: { goal: "g4", examples: [["كَمْ ثَمَنُ التَّذْكِرَةِ؟", "How much is the ticket?"], ["تَذْكِرَةُ ذَهَابٍ، مِنْ فَضْلِكَ. بِكَمْ؟", "A single ticket, please. How much?"], ["سَآخُذُهَا.", "I'll take it."],
      ["تَذْكِرَةُ ذَهَابٍ وَإِيَابٍ، لَوْ سَمَحْتَ.", "A return ticket, please."], ["هَلْ يُمْكِنُ أَنْ أَدْفَعَ بِالْبِطَاقَةِ؟", "Can I pay by card?"]],
    keys: [["ثمن", "بكم", "كم=", "سعر", "ذهاب", "اياب", "ساخذ", "ادفع", "بطاقه"]], reply: [["تَذْكِرَةُ الذَّهَابِ ثَمَنُهَا {price}. تَفَضَّلْ.", "A single ticket costs {price}. Here you are."]] },
  },
  nudge: { g1: [["إِلَى أَيْنَ تُسَافِرُ؟", "Where are you travelling to?"]], g2: [["شَيْءٌ آخَرُ؟", "Anything else?"]], g3: [["شَيْءٌ آخَرُ؟", "Anything else?"]],
    g4: [["هَلْ أَقْطَعُ لَكَ التَّذْكِرَةَ؟", "Shall I issue you the ticket?"]] },
  close: [["رِحْلَةً سَعِيدَةً!", "Have a good trip!"]],
  warmup: { point: "مَتَى يَنْطَلِقُ…؟ · تَذْكِرَةُ ذَهَابٍ", meaning: "Asking when a train leaves, and buying a single (ذَهَابٌ) or return (ذَهَابٌ وَإِيَابٌ) ticket.",
    examples: [{ text: "مَتَى يَنْطَلِقُ الْقِطَارُ الْقَادِمُ إِلَى حَلَبَ؟", meaning: "When does the next train to Aleppo leave?" }, { text: "تَذْكِرَةُ ذَهَابٍ وَإِيَابٍ، مِنْ فَضْلِكَ.", meaning: "A return ticket, please." }],
    practice: [{ prompt: "A ticket to Cairo, please.", answer: "تَذْكِرَةٌ إِلَى الْقَاهِرَةِ، مِنْ فَضْلِكَ.", meaning: "A ticket to Cairo, please." },
      { prompt: "When does the next train leave?", answer: "مَتَى يَنْطَلِقُ الْقِطَارُ الْقَادِمُ؟", meaning: "When does the next train leave?" },
      { prompt: "Which platform does it leave from?", answer: "مِنْ أَيِّ رَصِيفٍ يَنْطَلِقُ؟", meaning: "Which platform does it leave from?" }] },
  phrases: [["تَذْكِرَةُ ذَهَابٍ وَإِيَابٍ", "a return ticket"], ["هَلْ هُوَ مُبَاشِرٌ؟", "Is it direct?"], ["هَلْ هُنَاكَ خَصْمٌ لِلطُّلَّابِ؟", "Is there a student discount?"]],
};

const clinic = {
  person: "موظفة الاستقبال",
  facts: {
    slot: [["غَدًا فِي التَّاسِعَةِ وَالرُّبْعِ", "tomorrow at a quarter past nine"], ["بَعْدَ غَدٍ فِي الرَّابِعَةِ وَالنِّصْفِ مَسَاءً", "the day after tomorrow at half past four in the afternoon"],
      ["الْيَوْمَ فِي السَّادِسَةِ إِلَّا رُبْعًا", "today at a quarter to six"]],
    bring: [["بِطَاقَةَ الْهُوِيَّةِ وَبِطَاقَةَ التَّأْمِينِ", "your ID card and your insurance card"], ["بِطَاقَةَ الْهُوِيَّةِ وَالْأَدْوِيَةَ الَّتِي تَأْخُذُهَا", "your ID card and the medicines you take"],
      ["بِطَاقَةَ التَّأْمِينِ، وَتَعَالَ قَبْلَ الْمَوْعِدِ بِعَشْرِ دَقَائِقَ", "your insurance card, and come ten minutes early"]],
  },
  open: [["الْمَرْكَزُ الطِّبِّيُّ، صَبَاحُ الْخَيْرِ. كَيْفَ أُسَاعِدُكَ؟", "Medical centre, good morning. How can I help you?"]],
  intents: {
    ill: { goal: "g1", examples: [["أَشْعُرُ بِتَعَبٍ، وَعِنْدِي حَرَارَةٌ.", "I feel unwell, and I have a temperature."], ["عِنْدِي صُدَاعٌ شَدِيدٌ.", "I have a bad headache."],
      ["عِنْدِي سُعَالٌ وَأَلَمٌ فِي الْحَلْقِ.", "I have a cough and a sore throat."], ["أَنَا مَرِيضٌ مُنْذُ أَمْسِ.", "I've been ill since yesterday."], ["بَطْنِي يُؤْلِمُنِي.", "My stomach hurts."],
      ["أَحْتَاجُ أَنْ أَرَى طَبِيبًا.", "I need to see a doctor."]],
    keys: [["مريض", "تعب", "تعبان", "حراره", "صداع", "سعال", "الم=", "يؤلم", "توجع", "يوجع", "بطن", "حلق", "زكام", "انفلونزا", "دوخه", "طبيب", "دكتور"]],
    reply: [["سَلَامَتُكَ.", "I hope you feel better soon."]] },
    when: { goal: "g2", examples: [["مَتَى يُمْكِنُ أَنْ يَرَانِي الطَّبِيبُ؟", "When can the doctor see me?"], ["هَلْ هُنَاكَ مَوْعِدٌ الْيَوْمَ؟", "Is there an appointment today?"],
      ["أُرِيدُ أَنْ أَحْجِزَ مَوْعِدًا.", "I'd like to make an appointment."], ["مَا أَوَّلُ مَوْعِدٍ مُتَاحٍ؟", "What's the first free appointment?"]],
    keys: [["موعد", "متى", "اليوم", "احجز", "متاح", "يراني"]], reply: [["أَوَّلُ مَوْعِدٍ مُتَاحٍ {slot}.", "The first free appointment is {slot}."]] },
    bring: { goal: "g3", examples: [["مَاذَا يَجِبُ أَنْ أُحْضِرَ مَعِي؟", "What do I need to bring with me?"], ["هَلْ أَحْتَاجُ أَنْ أُحْضِرَ شَيْئًا؟", "Do I need to bring anything?"],
      ["هَلْ يَجِبُ أَنْ أُحْضِرَ أَوْرَاقًا؟", "Do I have to bring any papers?"]],
    keys: [["احضر", "اجيب", "اوراق", "وثائق", "معي", "بطاقه"]], reply: [["أَحْضِرْ {bring}.", "Bring {bring}."]] },
    confirm: { goal: "g4", after: ["g2"], examples: [["إِذَنْ، غَدًا فِي التَّاسِعَةِ وَالرُّبْعِ، صَحِيحٌ؟", "So, tomorrow at a quarter past nine, right?"],
      ["حَسَنًا، بَعْدَ غَدٍ فِي الرَّابِعَةِ وَالنِّصْفِ.", "OK, the day after tomorrow at half past four."], ["مُمْتَازٌ، الْيَوْمَ فِي السَّادِسَةِ إِلَّا رُبْعًا.", "Excellent, today at a quarter to six."],
      ["اتَّفَقْنَا: غَدًا صَبَاحًا.", "Agreed: tomorrow morning."]],
    keys: [["غدا", "بكره", "بعد غد", "اليوم", "اتفقنا", "اذن"], ["صحيح", "حسنا", "ممتاز", "تمام", "اتفقنا", "الساعه", "التاسعه", "الرابعه", "السادسه", "صباحا", "مساء"]],
    reply: [["تَمَامًا. نَنْتَظِرُكَ.", "Exactly. We'll see you then."]] },
  },
  nudge: { g1: [["مَاذَا بِكَ؟", "What's the matter?"]], g2: [["هَلْ تُرِيدُ أَنْ تَحْجِزَ مَوْعِدًا؟", "Would you like to book an appointment?"]], g4: [["هَلْ يُنَاسِبُكَ؟", "Does that suit you?"]] },
  close: [["سَلَامَتُكَ، مَعَ السَّلَامَةِ!", "Get well soon, goodbye!"]],
  warmup: { point: "عِنْدِي… · … يُؤْلِمُنِي", meaning: "Saying what's wrong: عِنْدِي with a symptom (عِنْدِي صُدَاعٌ, I have a headache), and a body part with يُؤْلِمُنِي (… hurts me).",
    examples: [{ text: "عِنْدِي حَرَارَةٌ مُنْذُ أَمْسِ.", meaning: "I've had a temperature since yesterday." }, { text: "رَأْسِي يُؤْلِمُنِي.", meaning: "My head hurts." }],
    practice: [{ prompt: "I have a sore throat.", answer: "عِنْدِي أَلَمٌ فِي الْحَلْقِ.", meaning: "I have a sore throat." },
      { prompt: "I'd like to make an appointment.", answer: "أُرِيدُ أَنْ أَحْجِزَ مَوْعِدًا.", meaning: "I'd like to make an appointment." },
      { prompt: "What do I need to bring?", answer: "مَاذَا يَجِبُ أَنْ أُحْضِرَ؟", meaning: "What do I need to bring?" }] },
  phrases: [["أُرِيدُ أَنْ أَحْجِزَ مَوْعِدًا.", "I'd like to make an appointment."], ["أَشْعُرُ بِتَعَبٍ.", "I feel unwell."], ["سَلَامَتُكَ.", "Get well soon."]],
};

/**
 * The understanding model on Standard Arabic (measured 2026-11-30 on held-out replies, vowel marks left out): the right
 * meaning scores about 0.93 but a wrong one often 0.87 or more, higher than in Spanish, so a meaning needs a clearer
 * lead here; when the model isn't sure, the keywords decide (they understood every held-out reply).
 */
const thresholds = { accept: 0.95, near: 0.88, margin: 0.02 };

export default {
  lang: "ar", common, say, rules, words: WORDS, thresholds,
  scenarios: { hello, cafe, market, taxi, family, work, freetime, trip, learning, hotel, train, clinic },
};
