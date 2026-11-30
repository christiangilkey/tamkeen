// Levantine Arabic on rails (Conversations v2, Tier 0; rails.js): as people speak in Damascus and Beirut, the way the
// AI conversations are told to speak it. Lines are [Arabic, meaning in English], as in rails/ar.js. Starter and Level 1
// carry Levantine vowel marks in the spellings of the Levantine words course (docs/course/ar-lev: بِدّي، شُو، هَلَّق،
// مْنيح، كْتير، قَدّيش، إيمْتى); Level 2 and up none.
//
// The learner's Standard Arabic is understood (the shared word list) and never corrected into Levantine, and their
// Levantine is never corrected into Standard Arabic: the rules below touch only what is wrong in both or in Levantine
// itself. The learner is spoken to as إِنْتَ.

import { AGREEMENT, WORDS } from "./ar.js";

/** Ordinary talk, understood in every scenario. */
const common = {
  greet: { needKeys: true, examples: [["مَرْحَبا.", "Hello."], ["السَّلامُ عَلَيْكُم.", "Peace be upon you (hello)."], ["صَباح الخَيْر.", "Good morning."], ["مَسا الخَيْر.", "Good evening."], ["أَهْلَيْن.", "Hi."]],
    keys: [["مرحب", "السلام عليكم", "صباح", "مسا", "اهلين", "اهلا", "هلا"]], reply: [["أَهْلَيْن! تْفَضَّل.", "Hi! Go ahead."]] },
  thanks: { needKeys: true, examples: [["شُكْرًا.", "Thanks."], ["يِسْلَمو.", "Thanks."], ["مَمْنونَك.", "Much obliged."], ["مِرْسي.", "Thanks."]],
    keys: [["شكرا", "يسلمو", "يسلم", "ممنون", "مرسي", "مشكور"]], reply: [["عَفْوًا.", "You're welcome."], ["تِكْرَم.", "My pleasure."]] },
  repeat: { needKeys: true, examples: [["فيك تْعيد، لَو سَمَحْت؟", "Can you repeat, please?"], ["شو قِلْت؟", "What did you say?"], ["عَلى مَهْلَك، لَو سَمَحْت.", "Slowly, please."],
    ["عَفْوًا، ما فْهِمْت.", "Sorry, I didn't understand."]],
    keys: [["تعيد", "عيد=", "مهلك", "ما فهمت", "مش فاهم", "شو قلت", "بشويش"]] },
  no: { examples: [["لا، يِسْلَمو.", "No, thanks."], ["بَسّ هَيْك.", "That's all."], ["ما بِدّي شي تاني.", "I don't want anything else."]],
    keys: [["بس هيك", "لا شكرا", "لا يسلمو", "ما بدي", "خلص", "ولا شي"]], reply: [["ماشي.", "OK."]] },
  bye: { needKeys: true, examples: [["مَعَ السَّلامة.", "Goodbye."], ["باي.", "Bye."], ["يَلّا، يِسْلَمو، باي.", "Right, thanks, bye."]],
    keys: [["مع السلامه", "باي", "بخاطرك", "الله معك", "منشوفك"]], reply: [["مَعَ السَّلامة!", "Goodbye!"]] },
};

const say = {
  not_understood: [["عَفْوًا، ما فْهِمْت مْنيح. فيك تْقولا بِطَريقة تانْيِة؟", "Sorry, I didn't quite understand. Can you say it another way?"],
    ["نَعَم؟ مِش مِتْأَكِّد إِنّي فْهِمْت.", "Sorry? I'm not sure I understood."]],
  other_language: [["فيك تْقولا بِالعَرَبي؟", "Can you say it in Arabic?"]],
  more: [["احْكيلي أَكْتَر شْوَيّ.", "Tell me a bit more."]],
};

// ------------------------------------------------------------------ the grammar rules
// Levantine's own sure ones, and Standard Arabic's agreement rules (which hold here too). A Standard Arabic form is
// never changed into Levantine: "أنا أريد" stays as it is.
const L = "\\p{L}";
const VERBS = "روح|حب|حبه|شتغل|عرف|قدر|شوف|حكي|اكل|شرب|سكن|درس|فهم|نام|طبخ|سافر|قرا|كتب|لعب|طلع|نزل|فيق|رجع";
const rules = [
  { re: new RegExp(`(?<!${L})([وف]?)(هاد|هيدا)(\\s+)((?:ال)?${L}{2,}ة)(?!${L})`, "gu"), to: (m, w, d, sp, n) => `${w}${d === "هاد" ? "هاي" : "هيدي"}${sp}${n}`,
    why: "Before a feminine word (ending in ة), \"this\" is هاي (or هيدي), not هاد: هاي السيارة." },
  { re: new RegExp(`(?<!${L})([وف]?(?:أنا|انا))(\\s+(?:عم\\s+)?)ب[يت](${VERBS})(?!${L})`, "gu"), to: (m, w, sp, v) => `${w}${sp}ب${v}`,
    why: "With أنا (I), the Levantine present is بـ alone: أنا بروح، أنا بحب (not بيروح، which is \"he goes\")." },
  { re: new RegExp(`(?<!${L})([وف]?هي)(\\s+(?:عم\\s+)?)بي(${VERBS})(?!${L})`, "gu"), to: (m, w, sp, v) => `${w}${sp}بت${v}`,
    why: "With هي (she), the Levantine present starts بتـ: هي بتروح، هي بتشتغل." },
  ...AGREEMENT,
];

/** More Levantine words that mean the same as others (added to the shared list). */
const MORE_WORDS = [
  ["هيك", "هكذا"], ["بعدين", "بعد ذلك", "ثم"], ["هون", "هنا"], ["هنيك", "هناك"], ["فيني", "بقدر", "استطيع", "اقدر"], ["رفقات", "اصحاب", "اصدقاء"],
  ["مرتي", "زوجتي"], ["بيي", "ابي", "بابا"], ["امي", "ماما"], ["بكرا", "غدا", "بكره"], ["عيله", "عائله"], ["لانو", "لان", "لانه"],
  ["مشان", "منشان", "من اجل"], ["اوضه", "غرفه"], ["تران", "قطار"], ["شوفير", "سائق"], ["كرسون", "نادل"],
];

// ------------------------------------------------------------------ Starter
const FAM = ["ام=", "امي", "اما=", "بي=", "بيي", "اب=", "ابي", "بابا", "ماما", "اخ=", "اخي", "خيي", "اخوي", "اخوات", "اخت", "ابن", "بنت", "ولد", "اولاد", "ولاد",
  "صبي", "زوج", "مرتي", "مرته", "جوز", "جد=", "جدي", "ستي", "جدت", "عم=", "عمي", "خال", "عيله", "عائل", "اهل", "متجوز", "مجوز"];

const hello = {
  person: "الجارة",
  facts: {
    name: [["سَلْمى", "Salma"], ["لَيْلى", "Layla"], ["هُدى", "Huda"]],
    from: [["مِن الشّام", "from Damascus"], ["مِن ضَيْعة زْغيرة بِالشِّمال", "from a small village in the north"], ["مِن مَدينة عَالبَحِر", "from a town by the sea"]],
    when: [["الجِمْعة الماضْيِة", "last week"], ["مِن يومَيْن", "two days ago"], ["أَوَّل الشَّهِر", "at the start of the month"]],
  },
  open: [["مَرْحَبا! أَنا الجارة الجْديدة بِالطّابِق التّالِت.", "Hello! I'm the new neighbour on the third floor."], ["صَباح الخَيْر! شَكْلُه نِحْنا جيران.", "Good morning! It looks like we're neighbours."]],
  intents: {
    me: { goal: "g1", examples: [["أَهْلا، أَنا سارة.", "Hi, I'm Sarah."], ["تْشَرَّفْنا، اسْمي دافيد.", "Pleased to meet you, my name is David."], ["صَباح النّور، أَنا آنّا.", "Good morning, I'm Anna."],
      ["أَهْلَيْن، اسْمي بيتَر.", "Hi, my name is Peter."], ["أَنا جارِك بِالطّابِق التّاني، اسْمي مارك.", "I'm your neighbour on the second floor; my name is Mark."]],
    keys: [["اسمي", "انا=", "تشرفنا"]], reply: [["تْشَرَّفْنا! أَنا {name}.", "Pleased to meet you! I'm {name}."]] },
    name: { goal: "g2", examples: [["شو اسْمِك؟", "What's your name?"], ["وإِنْتِ، شو اسْمِك؟", "And you, what's your name?"], ["مين حَضْرْتِك؟", "And who are you? (polite)"], ["وإِنْتِ؟", "And you?"],
      ["شو اسْم حَضْرْتِك؟", "What's your name? (polite)"]],
    keys: [["اسمك", "مين انت", "انتي", "انت=", "حضرتك"]], reply: [["اسْمي {name}.", "My name is {name}."]] },
    from: { goal: "g3", examples: [["مْنين إِنْتِ؟", "Where are you from?"], ["إِنْتِ مِن هَوْن؟", "Are you from here?"], ["مِن أَيّ بَلَد إِنْتِ؟", "Which country are you from?"],
      ["وَيْن كِنْتِ ساكْنِة قَبِل؟", "Where did you live before?"], ["مِن وَيْن إِنْتِ؟", "Where are you from?"]],
    keys: [["منين", "من وين", "من اين", "من هون", "من هنا", "انتي من", "انت من", "اي بلد", "ساكنه", "ساكني"]], reply: [["أَنا {from}. نَقَلْت لَهَوْن {when}.", "I'm {from}. I moved here {when}."]] },
    bye: { goal: "g4", examples: [["تْشَرَّفْت فيكي. يَلّا، باي!", "Nice to have met you. Right, bye!"], ["لازِم روح هَلَّق. مَعَ السَّلامة!", "I have to go now. Goodbye!"], ["بْشوفِك بَعْدين!", "See you later!"],
      ["فُرْصة سَعيدة. نْهارِك سَعيد!", "A pleasure. Have a nice day!"], ["يَلّا، مْنِتْشاوَف.", "Right, see you around."]],
    keys: [["مع السلامه", "باي", "بشوفك", "منتشاوف", "لازم روح", "فرصه سعيده", "نهارك سعيد", "تشرفت", "يلا="]], reply: [["مَعَ السَّلامة! مْنِتْشاوَف عَالدَّرَج.", "Bye! See you on the stairs."]] },
  },
  nudge: { g1: [["وإِنْتَ، شو اسْمَك؟", "And you, what's your name?"]] },
  close: [["أَهْلا وسَهْلا فيك بِالبِناية!", "Welcome to the building!"]],
  warmup: { point: "اسْمي… · مْنين إِنْتِ؟", meaning: "Introducing yourself and asking where someone is from. To a woman: إِنْتِ (inti), اسْمِك; to a man: إِنْتَ (inta), اسْمَك.",
    examples: [{ text: "مَرْحَبا، اسْمي سارة. وإِنْتِ؟", meaning: "Hello, my name is Sarah. And you?" }, { text: "مْنين إِنْتِ؟", meaning: "Where are you from?" }],
    practice: [{ prompt: "Hi, my name is Tom.", answer: "مَرْحَبا، اسْمي توم.", meaning: "Hi, my name is Tom." },
      { prompt: "What's your name? (to a woman)", answer: "شو اسْمِك؟", meaning: "What's your name?" },
      { prompt: "Where are you from? (to a woman)", answer: "مْنين إِنْتِ؟", meaning: "Where are you from?" }] },
  phrases: [["تْشَرَّفْنا.", "Pleased to meet you."], ["أَنا الجار الجْديد بِالطّابِق التّاني.", "I'm the new neighbour on the second floor."], ["مْنِتْشاوَف.", "See you around."]],
};

const cafe = {
  person: "الكَرْسون",
  facts: {
    food: [["سَنْدْويشات جِبْنة وكاتو شوكولا", "cheese sandwiches and chocolate cake"], ["شوربة اليوم وخِبِز طازة", "the soup of the day and fresh bread"], ["مَناقيش زَعْتَر وسَلَطة فَواكِه", "thyme manakish and fruit salad"]],
    price: [["سِتّ دَنانير", "six dinars"], ["سَبِع دَنانير", "seven dinars"], ["تْمِن دَنانير", "eight dinars"]],
  },
  open: [["مَسا الخَيْر! شو بْتِشْرَب؟", "Good evening! What will you drink?"], ["أَهْلا وسَهْلا! شو بِدَّك؟", "Welcome! What would you like?"]],
  intents: {
    drink: { goal: "g1", examples: [["قَهْوِة، لَو سَمَحْت.", "A coffee, please."], ["بِدّي فِنْجان قَهْوِة.", "I'd like a cup of coffee."], ["كاسِة شاي، مِن فَضْلَك.", "A glass of tea, please."],
      ["بِدّي عَصير بُرْتْقان.", "I'd like an orange juice."], ["مَيّ، لَو سَمَحْت.", "Water, please."], ["عْطيني نِسْكافيه بِحَليب.", "Give me a Nescafé with milk."]],
    keys: [["قهوه", "شاي", "عصير", "مي=", "ماء", "مياه", "حليب", "كابتشينو", "نسكافيه", "ليمون", "كولا", "اسبريسو", "مشروب", "زهورات"]],
    reply: [["حاضِر!", "Right away!"], ["تِكْرَم، دْقيقة.", "Certainly, one minute."]] },
    food: { goal: "g2", examples: [["شو في أَكِل؟", "What food is there?"], ["شو عِنْدْكُن لِلأَكِل؟", "What do you have to eat?"], ["في عِنْدْكُن أَكِل؟", "Do you have any food?"],
      ["شو بْتِنْصَحْني آكُل؟", "What do you recommend I eat?"], ["في سَنْدْويشات؟", "Are there sandwiches?"]],
    keys: [["اكل", "ناكل", "تاكل", "بتاكل", "طعام", "سندويش", "ساندويش", "تنصحني", "منيو", "مناقيش", "اطباق"]], reply: [["عِنّا لِلأَكِل {food}.", "To eat we have {food}."]] },
    price: { goal: "g3", examples: [["قَدّيش الحْساب؟", "How much is the bill?"], ["الحْساب، لَو سَمَحْت.", "The bill, please."], ["بْقَدّيش هاد؟", "How much is this?"],
      ["قَدّيش بْيِطْلَع الكِلّ؟", "How much does it all come to?"], ["بِدّي إِدْفَع.", "I'd like to pay."]],
    keys: [["قديش", "حساب", "بقديش", "سعر", "ادفع", "دفع", "كم=", "بكم", "فاتوره"]], reply: [["الحْساب {price}.", "The bill is {price}."]] },
    order_food: { after: ["g2"], examples: [["سَنْدْويشة جِبْنة، لَو سَمَحْت.", "A cheese sandwich, please."], ["بِدّي الشّوربة.", "I'd like the soup."], ["باخُد الكاتو.", "I'll take the cake."],
      ["مَنْقوشة زَعْتَر، مِن فَضْلَك.", "A thyme manakish, please."]],
    keys: [["سندويش", "شوربه", "كاتو", "منقوش", "مناقيش", "سلطه", "خبز", "باخد", "اخد"]], reply: [["اخْتِيار مُمْتاز!", "Excellent choice!"]] },
  },
  nudge: { g1: [["وشو بْتِشْرَب؟", "And what will you drink?"]], g2: [["بِدَّك شي تاكُل؟", "Would you like something to eat?"]], g3: [["بِدَّك شي تاني؟", "Anything else?"]] },
  close: [["تْفَضَّل. صَحْتَيْن!", "Here you are. Enjoy!"]],
  warmup: { point: "بِدّي… · لَو سَمَحْت", meaning: "Ordering in Levantine: بِدّي (I want) or عْطيني (give me), with لَو سَمَحْت or مِن فَضْلَك (please).",
    examples: [{ text: "بِدّي فِنْجان قَهْوِة، لَو سَمَحْت.", meaning: "I'd like a cup of coffee, please." }, { text: "عْطيني كاسِة شاي، مِن فَضْلَك.", meaning: "Give me a glass of tea, please." }],
    practice: [{ prompt: "A coffee, please.", answer: "قَهْوِة، لَو سَمَحْت.", meaning: "A coffee, please." },
      { prompt: "I'd like an orange juice.", answer: "بِدّي عَصير بُرْتْقان.", meaning: "I'd like an orange juice." },
      { prompt: "How much is the bill?", answer: "قَدّيش الحْساب؟", meaning: "How much is the bill?" }] },
  phrases: [["لَو سَمَحْت", "please"], ["الحْساب، لَو سَمَحْت.", "The bill, please."], ["صَحْتَيْن!", "Enjoy your meal!"]],
};

const market = {
  person: "بَيّاع الفَواكِه",
  facts: {
    fruit: [["تُفّاح وبُرْتْقان وعِنَب", "apples, oranges and grapes"], ["مَوْز ودُرّاق وتين", "bananas, peaches and figs"], ["بُرْتْقان وتَمِر ورُمّان", "oranges, dates and pomegranates"]],
    price: [["دينارَيْن", "two dinars"], ["دينارَيْن ونُصّ", "two and a half dinars"], ["تْلات دَنانير", "three dinars"]],
    close: [["السّاعة تِنْتَيْن", "at two"], ["السّاعة خَمْسة", "at five"], ["عَالمَغْرِب", "at sunset"]],
  },
  open: [["صَباح الخَيْر! شو بِدَّك؟", "Good morning! What would you like?"], ["أَهْلا! عِنْدي اليوم {fruit}، كِلّا طازة.", "Hello! Today I have {fruit}, all fresh."]],
  intents: {
    want: { goal: "g1", examples: [["كيلو بُرْتْقان، لَو سَمَحْت.", "A kilo of oranges, please."], ["بِدّي تُفّاح.", "I'd like apples."], ["نُصّ كيلو عِنَب، مِن فَضْلَك.", "Half a kilo of grapes, please."],
      ["عْطيني شْوَيّة مَوْز.", "Give me some bananas."], ["في عِنْدَك فْريز؟", "Do you have strawberries?"]],
    keys: [["كيلو", "تفاح", "برتقان", "برتقال", "عنب", "موز", "دراق", "خوخ", "تين", "تمر", "رمان", "فريز", "فراوله", "فواكه", "عطيني", "اعطني"]],
    reply: [["تْفَضَّل. عِنْدي كَمان {fruit}.", "Here you are. I also have {fruit}."]] },
    price: { goal: "g2", examples: [["بْقَدّيش الكيلو؟", "How much is a kilo?"], ["قَدّيش حَقُّن؟", "How much do they cost?"], ["قَدّيش سِعْرُه؟", "What's its price?"], ["بْقَدّيش هاد؟", "How much is this?"],
      ["قَدّيش بِدّي إِدْفَعْلَك؟", "How much do I pay you?"]],
    keys: [["قديش", "بقديش", "سعر", "حقن", "حقه", "ادفع", "بكم", "كم="]], reply: [["الكيلو بِـ{price}.", "A kilo is {price}."]] },
    hours: { goal: "g3", examples: [["إيمْتى بِتْسَكِّر؟", "When do you close?"], ["لَإيمْتى فاتِح؟", "Until when are you open?"], ["بِتْضَلّ لَبَعِد الضُّهِر؟", "Are you staying until the afternoon?"],
      ["أَيّ ساعة بِتْسَكّْروا؟", "What time do you close?"]],
    keys: [["تسكر", "بتسكر", "تسكروا", "بتسكروا", "فاتح", "ايمتى", "امتى", "متى", "اي ساعه", "الضهر", "الظهر", "تغلق"]], reply: [["مْنسَكِّر {close}.", "We close {close}."]] },
  },
  nudge: { g2: [["بِدَّك شي تاني؟", "Anything else?"]], g3: [["بِدَّك شي تاني؟", "Anything else?"]] },
  close: [["يِسْلَمو، مَعَ السَّلامة!", "Thanks, goodbye!"]],
  warmup: { point: "كيلو… · بْقَدّيش؟", meaning: "Buying by weight and asking the price in Levantine: كيلو and the fruit, and بْقَدّيش (for how much?).",
    examples: [{ text: "نُصّ كيلو عِنَب، لَو سَمَحْت.", meaning: "Half a kilo of grapes, please." }, { text: "بْقَدّيش الكيلو؟", meaning: "How much is a kilo?" }],
    practice: [{ prompt: "A kilo of apples, please.", answer: "كيلو تُفّاح، لَو سَمَحْت.", meaning: "A kilo of apples, please." },
      { prompt: "How much is this?", answer: "بْقَدّيش هاد؟", meaning: "How much is this?" },
      { prompt: "When do you close?", answer: "إيمْتى بِتْسَكِّر؟", meaning: "When do you close?" }] },
  phrases: [["عْطيني…", "Give me…"], ["بْقَدّيش الكيلو؟", "How much is a kilo?"], ["بَسّ هَيْك، يِسْلَمو.", "That's all, thanks."]],
};

const taxi = {
  person: "شوفير التّاكْسي",
  facts: {
    minutes: [["عَشِر دَقايِق", "ten minutes"], ["رُبْع ساعة", "a quarter of an hour"], ["نُصّ ساعة", "half an hour"]],
    price: [["عَشِر دَنانير", "ten dinars"], ["خَمِسْطَعْش دينار", "fifteen dinars"], ["عِشْرين دينار", "twenty dinars"]],
  },
  open: [["مَسا الخَيْر. لَوَيْن؟", "Good evening. Where to?"], ["أَهْلا! وَيْن بِدَّك تْروح؟", "Hi! Where do you want to go?"]],
  intents: {
    where: { goal: "g1", examples: [["عَلى فُنْدُق النَّخيل، لَو سَمَحْت.", "To the Palm Hotel, please."], ["عَالمَطار، مِن فَضْلَك.", "To the airport, please."],
      ["بِدّي روح عَلى وَسَط البَلَد.", "I want to go to the town centre."], ["وَدّيني عَالمَحَطّة.", "Take me to the station."], ["بْتِعْرِف هالعِنْوان؟", "Do you know this address?"]],
    keys: [["على=", "عال", "لعند", "فندق", "مطار", "وسط", "شارع", "محطه", "عنوان", "وديني", "خذني", "روح=", "متحف", "سوق", "جامعه", "مستشفى"]],
    reply: [["ماشي، يَلّا.", "OK, let's go."], ["تِكْرَم.", "Certainly."]] },
    time: { goal: "g2", examples: [["قَدّيش بِدّا الطَّريق؟", "How long does the journey take?"], ["كَم دْقيقة بِدّا؟", "How many minutes does it take?"], ["بْعيد المَحَلّ؟", "Is the place far?"],
      ["إيمْتى مْنوصَل؟", "When do we get there?"], ["رَح ياخُد وَقِت طَويل؟", "Will it take long?"]],
    keys: [["بدا=", "دقيق", "دقايق", "وقت", "بعيد", "منوصل", "نوصل", "ايمتى", "متى", "طويل", "ساعه"]],
    reply: [["بِدّا شي {minutes}، إِذا ما في عَجْقة.", "It takes about {minutes}, if there's no traffic."]] },
    price: { goal: "g3", examples: [["قَدّيش رَح تْكَلِّف؟", "How much will it cost?"], ["قَدّيش الأُجْرة؟", "How much is the fare?"], ["بْقَدّيش المِشْوار؟", "How much is the ride?"],
      ["فيني إِدْفَع بِالكَرْت؟", "Can I pay by card?"], ["قَدّيش بِدّي إِدْفَع؟", "How much do I have to pay?"]],
    keys: [["تكلف", "اجره", "سعر", "ادفع", "كرت", "بطاقه", "مشوار", "بقديش"]], reply: [["شي {price}، عَالعَدّاد.", "About {price}, on the meter."]] },
  },
  nudge: { g1: [["لَوَيْن؟", "Where to?"]] },
  close: [["ماشي، يَلّا فينا!", "Right, off we go!"]],
  warmup: { point: "عَلى… · قَدّيش؟", meaning: "Saying where to with عَلى or عَـ (to), and asking how long and how much with قَدّيش.",
    examples: [{ text: "عَالمَطار، لَو سَمَحْت.", meaning: "To the airport, please." }, { text: "قَدّيش بِدّا الطَّريق؟", meaning: "How long does the journey take?" }],
    practice: [{ prompt: "Take me to the station.", answer: "وَدّيني عَالمَحَطّة.", meaning: "Take me to the station." },
      { prompt: "How long does the journey take?", answer: "قَدّيش بِدّا الطَّريق؟", meaning: "How long does the journey take?" },
      { prompt: "How much is the fare?", answer: "قَدّيش الأُجْرة؟", meaning: "How much is the fare?" }] },
  phrases: [["وَقِّف هَوْن، لَو سَمَحْت.", "Stop here, please."], ["فيني إِدْفَع بِالكَرْت؟", "Can I pay by card?"], ["عَاليَمين / عَاليَسار", "on the right / on the left"]],
};

// ------------------------------------------------------------------ Level 1
const family = {
  person: "زْميلة بِالشِّغِل",
  facts: {
    theirs: [["أَنا عِنْدي خَيَّيْن أَكْبَر مِنّي، وبِنْت أَخ عُمْرا أَرْبَع سْنين.", "I have two brothers older than me, and a niece who's four."],
      ["أَنا عِنْدي أُخْت تَوْأَم؛ هِيِّ دَكْتورة حَيَوانات وساكْنِة بِمَدينة تانْيِة.", "I have a twin sister; she's a vet and lives in another city."],
      ["أَنا مِتْجَوِّزة وعِنْدي صَبي عُمْرُه سِتّ سْنين.", "I'm married and I have a boy who's six."]],
  },
  open: [["قِلّي، عِنْدَك عيلة هَوْن؟", "Tell me, do you have family here?"], ["وعيلْتَك؟ كيف هِيِّ؟", "And your family? What's it like?"]],
  intents: {
    people: { goal: "g1", examples: [["عِنْدي أُخْت وأَخ.", "I have a sister and a brother."], ["إِمّي اسْما سُعاد، وبَيّي اسْمُه أَحْمَد.", "My mum's name is Suad, and my dad's is Ahmad."],
      ["أَخي طَويل وكْتير لَطيف.", "My brother is tall and very nice."], ["أَنا مِتْجَوِّز وعِنْدي وَلَدَيْن.", "I'm married and I have two kids."], ["ساكِن مَع مَرْتي وبِنْتي الزْغيرة.", "I live with my wife and my little daughter."]],
    keys: [FAM], reply: [["ما شاء الله! بَيِّن عيلة كْتير حِلْوة.", "How lovely! It sounds like a really nice family."], ["حِلْو كْتير!", "Lovely!"]] },
    job: { goal: "g2", examples: [["أَخي دَكْتور.", "My brother is a doctor."], ["إِمّي بْتِشْتِغِل بِبَنْك.", "My mum works in a bank."], ["بَيّي مِتْقاعِد هَلَّق.", "My dad is retired now."],
      ["أُخْتي عَم تِدْرُس حُقوق بِالجامْعة.", "My sister is studying law at university."], ["مَرْتي آنِسة بِمَدْرَسة.", "My wife is a teacher at a school."], ["الكْبيرة مْمَرْضة.", "The eldest is a nurse."]],
    keys: [[...FAM, "الكبير", "الكبيره", "الزغير", "الصغير", "هو=", "هي=", "هيي", "هوي"], ["بيشتغل", "بتشتغل", "يشتغل", "تشتغل", "يعمل", "تعمل", "بيدرس", "بتدرس", "تدرس",
      "يدرس", "متقاعد", "دكتور", "طبيب", "مهندس", "استاذ", "انسه", "معلم", "ممرض", "محامي", "موظف", "طباخ", "شركه", "مكتب", "مستشفى", "مدرسه", "جامعه", "بنك", "معمل", "محل"]],
    reply: [["حِلْو!", "Nice!"], ["والله شي حِلْو!", "That's really nice!"]] },
    ask: { goal: "g3", examples: [["وإِنْتِ؟ عِنْدِك إِخْوة؟", "And you? Do you have brothers and sisters?"], ["وعيلْتِك، كيف هِيِّ؟", "And your family, what's it like?"], ["عِنْدِك وْلاد؟", "Do you have kids?"],
      ["ساكْنِة مَع أَهْلِك؟", "Do you live with your parents?"], ["احْكيلي عَن عيلْتِك.", "Tell me about your family."]],
    keys: [["انتي", "انت=", "عندك", "عيلتك", "اهلك", "ساكنه", "احكيلي", "خبريني"]], reply: [["{theirs}", "{theirs}"]] },
  },
  nudge: { g1: [["عِنْدَك إِخْوة؟", "Do you have brothers and sisters?"]], g2: [["وشو بْيِشْتِغْلوا؟", "And what do they do?"]],
    g3: [["أَنا كَمان عِنْدي عيلة هَوْن، بْتِعْرِف؟", "I've got family here too, you know."]] },
  close: [["حِلْو كْتير! لازِم تْعَرِّفْني عَلَيْهُن شي يوم.", "Lovely! You'll have to introduce me to them one day."]],
  warmup: { point: "عِنْدي… · اسْمُه… · بْيِشْتِغِل…", meaning: "Talking about your family in Levantine: عِنْدي (I have), اسْمُه / اسْما (his / her name is), بْيِشْتِغِل / بْتِشْتِغِل (he / she works).",
    examples: [{ text: "عِنْدي أَخ وأُخْتَيْن.", meaning: "I have a brother and two sisters." }, { text: "إِمّي آنِسة وبْتِشْتِغِل بِمَدْرَسة.", meaning: "My mum is a teacher and works at a school." }],
    practice: [{ prompt: "I have a brother and a sister.", answer: "عِنْدي أَخ وأُخْت.", meaning: "I have a brother and a sister." },
      { prompt: "My dad is a doctor.", answer: "بَيّي دَكْتور.", meaning: "My dad is a doctor." },
      { prompt: "And you? Do you have kids? (to a woman)", answer: "وإِنْتِ؟ عِنْدِك وْلاد؟", meaning: "And you? Do you have kids?" }] },
  phrases: [["نِحْنا أَرْبَعة بِالبَيْت.", "There are four of us at home."], ["مِنْحِبّ بَعِض كْتير.", "We love each other a lot."], ["هِيِّ الكْبيرة، وأَنا الزْغير.", "She's the eldest, and I'm the youngest."]],
};

const work = {
  person: "حَدا بِحَفْلة",
  facts: {
    mine: [["أَنا مْمَرْضة بِمُسْتَشْفى، بِشْتِغِل بِاللَّيْل تْلات أَيّام بِالجِمْعة.", "I'm a nurse in a hospital; I work nights, three days a week."],
      ["أَنا بِشْتِغِل بِمَكْتَبة بِوَسَط البَلَد. بْقَضّي نْهاري بَيْن الكُتُب!", "I work in a bookshop in the town centre. I spend my day among books!"],
      ["أَنا عَم إِدْرُس هَنْدَسة، وبِالويكِنْد بِشْتِغِل بِمَطْعَم.", "I'm studying engineering, and at weekends I work in a restaurant."]],
  },
  open: [["وإِنْتَ، شو بْتِشْتِغِل؟", "And you, what do you do?"], ["عَم تِشْتِغِل وَلّا عَم تِدْرُس؟", "Are you working or studying?"]],
  intents: {
    what: { goal: "g1", examples: [["أَنا أُسْتاذ بِمَدْرَسة.", "I'm a teacher at a school."], ["بِشْتِغِل بِشِرْكِة بَرْمَجة.", "I work at a software company."], ["عَم إِدْرُس طِبّ بِالجامْعة.", "I'm studying medicine at university."],
      ["أَنا مُهَنْدِس وبِشْتِغِل بِعَمّان.", "I'm an engineer and I work in Amman."], ["أَنا طالِب.", "I'm a student."]],
    keys: [["بشتغل", "اشتغل", "عم ادرس", "بدرس", "ادرس", "اعمل", "طالب", "موظف", "استاذ", "معلم", "مهندس", "دكتور", "ممرض", "محامي", "مبرمج", "مدير"]],
    reply: [["والله حِلْو!", "That's great!"], ["عَنْجَد؟ أَكيد عِنْدَك شِغِل كْتير.", "Really? You must have a lot of work."]] },
    day: { goal: "g2", examples: [["بْفيق السّاعة سَبْعة وبْبَلِّش شِغِل السّاعة تِسْعة.", "I wake up at seven and start work at nine."],
      ["الصُّبِح عِنْدي مُحاضَرات، وبَعِد الضُّهِر بِدْرُس بِالمَكْتَبة.", "In the morning I have lectures, and in the afternoon I study in the library."],
      ["بوصَل عَالمَكْتَب السّاعة تْمانْيِة وبِطْلَع السّاعة خَمْسة.", "I get to the office at eight and leave at five."], ["عادةً بْرُدّ عَالإيمَيْلات وعِنْدي اجْتِماعات كْتير.", "Usually I answer emails and have lots of meetings."],
      ["أَوَّل شي بْشوف المَرْضى، وبَعْدين بِكْتُب التَّقارير.", "First I see the patients, then I write the reports."]],
    keys: [["بفيق", "بصحى", "ببلش", "بخلص", "بوصل", "بطلع", "الساعه", "الصبح", "الضهر", "المسا", "عاده", "اول شي", "بعدين", "كل يوم", "اجتماع", "محاضر", "نهاري"]],
    reply: [["يا عَيْني، نْهار مْلْيان!", "Wow, a full day!"]] },
    like: { goal: "g3", examples: [["بْحِبُّه كْتير لِأَنّو عَم إِتْعَلَّم شَغْلات جْديدة.", "I love it because I'm learning new things."], ["أَكْتَر شي بْحِبُّه زْمَلائي.", "What I like most is my colleagues."],
      ["بْحِبّ الشِّغِل مَع الوْلاد.", "I love working with children."], ["عاجِبْني لِأَنُّه كْتير مُمْتِع.", "I like it because it's really interesting."], ["أَحْلى شي إِنّو الدَّوام مَرِن.", "The best thing is that the hours are flexible."]],
    keys: [["بحب", "عاجبني", "يعجبني", "احلى شي", "اكتر شي", "ممتع", "حلو", "مفيد", "مبسوط"]], reply: [["هاد المُهِمّ: تِعْمِل شي بِتْحِبُّه.", "That's what matters: doing something you love."]] },
    ask: { needKeys: true, examples: [["وإِنْتَ؟", "And you?"], ["وإِنْتَ، شو بْتِشْتِغِل؟", "And you, what do you do?"], ["عَم تِشْتِغِل وَلّا تِدْرُس؟", "Do you work or study?"], ["وحَضْرْتَك؟", "And you? (polite)"]],
    keys: [["انت=", "انتي", "حضرتك", "شو بتشتغل", "شو بتشتغلي"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["يَعْني، شو بْتِشْتِغِل؟", "So, what do you do?"]], g2: [["وكيف بْيِكون نْهارَك العادي؟", "And what's your normal day like?"]],
    g3: [["وشو أَكْتَر شي بْتْحِبُّه بِشِغْلَك؟", "And what do you like most about your work?"]] },
  close: [["تْشَرَّفْت بِالحَكي مَعَك. إِنْشالله مْنِتْشاوَف مَرّة تانْيِة!", "Lovely talking with you. Hopefully we'll see each other again!"]],
  warmup: { point: "بِشْتِغِل بِـ… · أَنا + the job · لِأَنّو…", meaning: "Saying what you do in Levantine: أَنا مُهَنْدِس (no word for \"a\"), بِشْتِغِل بِـ… (I work in…), and why you like it: لِأَنّو… (because…).",
    examples: [{ text: "أَنا آنِسة وبِشْتِغِل بِمَدْرَسة.", meaning: "I'm a teacher and I work at a school." }, { text: "بْحِبّ شِغْلي لِأَنّو عَم إِتْعَلَّم كْتير.", meaning: "I love my work because I'm learning a lot." }],
    practice: [{ prompt: "I'm an engineer.", answer: "أَنا مُهَنْدِس.", meaning: "I'm an engineer." },
      { prompt: "I work in a bank.", answer: "بِشْتِغِل بِبَنْك.", meaning: "I work in a bank." },
      { prompt: "I wake up at seven.", answer: "بْفيق السّاعة سَبْعة.", meaning: "I wake up at seven." }] },
  phrases: [["بِشْتِغِل عَحِسابي.", "I'm self-employed."], ["الدَّوام مَرِن.", "The hours are flexible."], ["شو بْتِشْتِغِل؟", "What do you do?"]],
};

const freetime = {
  person: "زْميل بِالصَّفّ",
  facts: {
    mine: [["أَنا بْحِبّ الجْبال: تَقْريبًا كِلّ جِمْعة بِمْشي مَع رْفْقاتي.", "I love the mountains: almost every Friday I go walking with my friends."],
      ["أَنا بْدُقّ عود، وبِتْمَرَّن شْوَيّ كِلّ لَيْلة.", "I play the oud, and I practise a bit every night."],
      ["أَنا بْحِبّ السّينَما: بْروح مَرّة بِالجِمْعة عَالأَقَلّ.", "I love the cinema: I go at least once a week."]],
  },
  open: [["شو بْتِعْمِل بِوَقْت فَراغَك؟", "What do you do in your free time?"], ["وشو بْتْحِبّ تِعْمِل لَمّا ما تْكون عَم تِشْتِغِل؟", "And what do you like doing when you're not working?"]],
  intents: {
    what: { goal: "g1", examples: [["بْحِبّ القْراية والموسيقى.", "I like reading and music."], ["بِلْعَب فوتْبول.", "I play football."], ["بْروح عَالنّادي.", "I go to the gym."],
      ["بْحِبّ الطَّبِخ كْتير.", "I love cooking."], ["بْحَضِّر مُسَلْسَلات وبِطْلَع مَع رْفْقاتي.", "I watch series and go out with my friends."]],
    keys: [["بحب", "بلعب", "العب", "بروح", "بقرا", "قرايه", "قراءه", "بحضر", "مسلسل", "افلام", "فيلم", "موسيقى", "رياضه", "فوتبول", "كره", "نادي", "طبخ", "بطبخ", "بمشي",
      "مشي", "سباحه", "بسبح", "برسم", "بكتب", "بدق", "عود", "العاب", "سفر", "بسافر", "بطلع"]],
    reply: [["حِلْو! هاد شي بْيِجَنِّن.", "Nice! That's great."], ["وأَنا كَمان بْحِبّ هالشي!", "I like that too!"]] },
    often: { goal: "g2", examples: [["بْروح مَرّتَيْن بِالجِمْعة مَع أَخي.", "I go twice a week with my brother."], ["بِلْعَب كِلّ يوم سَبِت مَع رْفْقاتي.", "I play every Saturday with my friends."],
      ["تَقْريبًا كِلّ يوم، لَحالي.", "Almost every day, on my own."], ["مَرّة بِالجِمْعة مَع مَرْتي.", "Once a week with my wife."], ["بِالويكِنْد، مَع رْفْقاتي.", "At the weekend, with my friends."]],
    keys: [["مره", "مرتين", "مرات", "كل=", "يوميا", "جمعه", "اسبوع", "ويكند", "عطله", "دايما", "دائما", "احيانا", "مع=", "لحالي", "وحدي"]],
    reply: [["عَظيم! هَيْك ما بْتِزْهَق أَبَدًا.", "Great! That way you never get bored."]] },
    ask: { goal: "g3", examples: [["وإِنْتَ، شو بْتْحِبّ تِعْمِل؟", "And you, what do you like doing?"], ["وإِنْتَ شو بْتِعْمِل بِوَقْت فَراغَك؟", "And what do you do in your free time?"],
      ["عِنْدَك هِوايِة؟", "Do you have a hobby?"], ["وإِنْتَ؟ بْتِلْعَب رِياضة؟", "And you? Do you do any sport?"], ["شو بْتِعْمِل بِالويكِنْد؟", "What do you do at the weekend?"]],
    keys: [["انت=", "هوايه", "هوايات", "بتحب", "تحب", "بتعمل", "تعمل", "بتلعب"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["وشو بْتْحِبّ تِعْمِل؟", "And what do you like doing?"]], g2: [["وكِلّ قَدّيش بْتِعْمِلا؟ مَع مين؟", "And how often do you do it? With whom?"]],
    g3: [["أَنا كَمان عِنْدي هِوايات، بْتِعْرِف؟", "I've got hobbies too, you know!"]] },
  close: [["فينا نِعْمِلا سَوا شي يوم!", "We could do it together one day!"]],
  warmup: { point: "بْحِبّ + the verbal noun · مَرّتَيْن بِالجِمْعة", meaning: "Saying what you like doing in Levantine (بْحِبّ القْراية, I like reading) and how often (مَرّة / مَرّتَيْن بِالجِمْعة, once / twice a week).",
    examples: [{ text: "بْحِبّ السِّباحة كْتير.", meaning: "I really like swimming." }, { text: "بْروح عَالنّادي مَرّتَيْن بِالجِمْعة.", meaning: "I go to the gym twice a week." }],
    practice: [{ prompt: "I like cooking.", answer: "بْحِبّ الطَّبِخ.", meaning: "I like cooking." },
      { prompt: "I play football every Saturday.", answer: "بِلْعَب فوتْبول كِلّ يوم سَبِت.", meaning: "I play football every Saturday." },
      { prompt: "And you, what do you like doing?", answer: "وإِنْتَ، شو بْتْحِبّ تِعْمِل؟", meaning: "And you, what do you like doing?" }] },
  phrases: [["بِوَقْت الفَراغ", "in your free time"], ["بِطْلَع مَع رْفْقاتي.", "I go out with my friends."], ["مْعَلَّق بْهالمُسَلْسَل.", "I'm hooked on this series."]],
};

const trip = {
  person: "رْفيقة",
  open: [["أَهْلَيْن! صارْلي زَمان ما شِفْتَك. سْمِعْت إِنّك سافَرْت. لَوَيْن رِحْت؟", "Hi! I haven't seen you for ages. I heard you travelled. Where did you go?"]],
  intents: {
    where: { goal: "g1", examples: [["رِحْت عَلى إيطاليا الصَّيْفيّة الماضْيِة.", "I went to Italy last summer."], ["كِنْت بِمَصِر بِشَهِر آذار.", "I was in Egypt in March."],
      ["سافَرْت عَالبَحِر مَع أَهْلي الشَّهِر الماضي.", "I went to the seaside with my family last month."], ["زُرْنا لَنْدَن مِن جِمْعْتَيْن.", "We visited London two weeks ago."],
      ["قَضَّيْت جِمْعة بِإِسْطَنْبول بِنيسان.", "I spent a week in Istanbul in April."]],
    keys: [["رحت", "سافرت", "كنت", "زرت", "زرنا", "سافرنا", "رحنا", "قضيت", "ذهبت"], ["الماضي", "الماضيه", "من=", "صيف", "شتي", "شتا", "ربيع", "خريف", "عطله", "فرصه",
      "شهر", "سنه", "كانون", "شباط", "اذار", "نيسان", "ايار", "حزيران", "تموز", "اب=", "ايلول", "تشرين", "عيد", "جمعتين"]],
    reply: [["يا سَلام! أَنا ما رِحْت لَهُنيك أَبَدًا.", "Wow! I've never been there."]] },
    did: { goal: "g2", examples: [["زُرْت مَتاحِف وأَكَلْت أَكِل طَيِّب.", "I visited museums and ate good food."], ["رِحْنا عَالبَحِر كِلّ يوم.", "We went to the beach every day."],
      ["تْمَشَّيْت كْتير بِالمَدينة وصَوَّرْت كْتير.", "I walked around the city a lot and took lots of photos."], ["عْمِلْنا رِحْلة عَالجْبال.", "We took a trip to the mountains."],
      ["جَرَّبْت الأَكِل المَحَلّي وتْعَرَّفْت عَلى ناس كْتير لُطَفا.", "I tried the local food and met lots of nice people."]],
    keys: [["زرت", "زرنا", "اكلت", "اكلنا", "رحنا عال", "رحت عال", "تمشيت", "تمشينا", "صورت", "صور", "عملنا", "رحله", "جربت", "تعرفت", "سبحنا", "سبحت", "شفت", "شفنا",
      "اشتريت", "اشترينا", "ارتحت", "متاحف", "متحف"]],
    reply: [["بَيِّن إِنّك انْبَسَطْت كْتير!", "Sounds like you had a great time!"]] },
    liked: { goal: "g3", examples: [["أَكْتَر شي عَجَبْني الأَكِل.", "What I liked most was the food."], ["حَبَّيْت البَحِر كْتير.", "I loved the sea."], ["أَحْلى شي كانوا النّاس.", "The best thing was the people."],
      ["عَجَبْني جَوّ المَدينة كْتير.", "I really liked the atmosphere of the city."], ["المَناظِر كانِت بْتِجَنِّن.", "The scenery was amazing."]],
    keys: [["عجبني", "عجبتني", "حبيت", "احلى", "اكتر شي", "بتجنن", "رائع", "حلو", "انبسطت", "استمتعت"]],
    reply: [["أَكيد مَحَلّ حِلْو! رَح حُطُّه بِرِحْلْتي الجايِة.", "It must be a lovely place! I'll put it on my next trip."]] },
  },
  nudge: { g1: [["يَلّا احْكيلي! لَوَيْن رِحْت؟", "Come on, tell me! Where did you go?"]], g2: [["وشو عْمِلْت هُنيك؟", "And what did you do there?"]], g3: [["وشو أَكْتَر شي عَجَبَك؟", "And what did you like most?"]] },
  close: [["رِحْلة حِلْوة! لازِم تْفَرْجيني الصُّوَر.", "A lovely trip! You must show me the photos."]],
  warmup: { point: "رِحْت · زُرْت · عَجَبْني", meaning: "Telling about a finished trip in the past: رِحْت (I went), زُرْت (I visited), عَجَبْني (I liked it; literally \"it pleased me\").",
    examples: [{ text: "رِحْت عَلى إيطاليا الصَّيْفيّة الماضْيِة.", meaning: "I went to Italy last summer." }, { text: "أَكْتَر شي عَجَبْني الأَكِل.", meaning: "What I liked most was the food." }],
    practice: [{ prompt: "I went to Jordan in April.", answer: "رِحْت عَالأُرْدُن بِنيسان.", meaning: "I went to Jordan in April." },
      { prompt: "We visited lots of museums.", answer: "زُرْنا مَتاحِف كْتير.", meaning: "We visited lots of museums." },
      { prompt: "What I liked most was the sea.", answer: "أَكْتَر شي عَجَبْني البَحِر.", meaning: "What I liked most was the sea." }] },
  phrases: [["انْبَسَطْت كْتير.", "I had a great time."], ["بْتِسْتاهِل الزِّيارة.", "It's worth a visit."], ["بَنْصَحَك فيها.", "I recommend it to you."]],
};

const learning = {
  person: "رْفيق جْديد",
  open: [["عَرَبِيَّك كْتير مْنيح! مِن إيمْتى عَم تِتْعَلَّمو؟", "Your Arabic is really good! Since when have you been learning it?"]],
  intents: {
    start: { goal: "g1", examples: [["بَلَّشْت مِن سَنْتَيْن لِأَنّو مَرْتي سورِيّة.", "I started two years ago because my wife is Syrian."],
      ["عَم إِتْعَلَّمو مِن السَّنة الماضْيِة مِشان شِغْلي.", "I've been learning it since last year for my job."], ["بَلَّشْت بِالجامْعة لِأَنّي بْحِبّ اللُّغات.", "I started at university because I love languages."],
      ["مِن سِتّ شْهور، لِأَنّي بِدّي سافِر عَلى لُبْنان.", "Six months ago, because I want to travel to Lebanon."], ["بَلَّشْت السَّنة الماضْيِة لِأَنّو عِنْدي رْفْقات عَرَب.", "I started last year because I have Arab friends."]],
    keys: [["بلشت", "بدات", "من=", "سنه", "سنتين", "سنين", "شهر", "شهور", "لانو", "لاني", "لان", "مشان", "منشان", "الجامعه", "المدرسه"]], reply: [["والله سَبَب حِلْو!", "What a nice reason!"]] },
    hard: { goal: "g2", examples: [["أَصْعَب شي عَلَيّ القَواعِد.", "The hardest thing for me is the grammar."], ["صَعْب إِفْهَم النّاس لَمّا بْيِحْكوا بِسُرْعة.", "It's hard to understand people when they speak fast."],
      ["اللَّفِظ صَعْب، خُصوصًا حَرْف العَيْن.", "Pronunciation is hard, especially the letter ʿayn."], ["في لَهْجات كْتير ومْخْتِلْفة.", "There are lots of different dialects."], ["الكِتابة صَعْبة عَلَيّ.", "Writing is hard for me."]],
    keys: [["صعب", "صعوبه", "اصعب", "قواعد", "لفظ", "نطق", "لهجات", "لهجه", "افهم", "بسرعه", "الكتابه", "حرف", "مشكله"]],
    reply: [["هاد طَبيعي، الكِلّ بْيِلاقيها صَعْبة بِالأَوَّل. بَسّ إِنْتَ ماشي كْتير مْنيح!", "That's normal; everyone finds it hard at first. But you're doing really well!"]] },
    want: { goal: "g3", examples: [["بِدّي عيش بِبَلَد عَرَبي شي يوم.", "I want to live in an Arab country one day."], ["حابِب إِشْتِغِل مَع شِرْكات عَرَبِيّة.", "I'd like to work with Arab companies."],
      ["بِدّي إِقْرا رِوايات بِالعَرَبي.", "I want to read novels in Arabic."], ["نِفْسي إِحْكي مَع أَهِل مَرْتي.", "I'd love to talk with my wife's family."], ["حِلْمي سافِر عَلى كِلّ البْلاد العَرَبِيّة.", "My dream is to travel to all the Arab countries."]],
    keys: [["بدي", "حابب", "نفسي", "حلمي", "شي يوم", "بالمستقبل", "اريد", "اتمنى", "رح="]], reply: [["أَكيد رَح تْوَصَل!", "I'm sure you'll get there!"]] },
  },
  nudge: { g1: [["وليش بَلَّشْت؟", "And why did you start?"]], g2: [["وشو أَصْعَب شي عَلَيْك؟", "And what's the hardest thing for you?"]], g3: [["وشو بِدَّك تِعْمِل بِالعَرَبي؟", "And what do you want to do with your Arabic?"]] },
  close: [["يَعْني بْتِعْرِف: إِذا بِدَّك تِتْمَرَّن، أَنا هَوْن!", "So you know: if you want to practise, I'm here!"]],
  warmup: { point: "بَلَّشْت مِن… · لِأَنّو… · بِدّي…", meaning: "Saying when you started (بَلَّشْت مِن سَنة, I started a year ago), why (لِأَنّو / لِأَنّي) and what you want (بِدّي and the verb, with no بـ: بِدّي سافِر).",
    examples: [{ text: "بَلَّشْت مِن سَنْتَيْن.", meaning: "I started two years ago." }, { text: "بِدّي عيش بِبَيْروت.", meaning: "I want to live in Beirut." }],
    practice: [{ prompt: "I started a year ago.", answer: "بَلَّشْت مِن سَنة.", meaning: "I started a year ago." },
      { prompt: "Grammar is hard for me.", answer: "القَواعِد صَعْبة عَلَيّ.", meaning: "Grammar is hard for me." },
      { prompt: "I want to travel to Lebanon.", answer: "بِدّي سافِر عَلى لُبْنان.", meaning: "I want to travel to Lebanon." }] },
  phrases: [["شْوَيّ شْوَيّ", "little by little"], ["لِسّا بْخَبِّص بَيْن…", "I still mix up…"], ["بِالنِّسْبة إِلي", "for me"]],
};

const hotel = {
  person: "مُوَظَّف الاسْتِقْبال",
  facts: {
    nights: [["لَيْلْتَيْن", "two nights"], ["تْلات لَيالي", "three nights"], ["أَرْبَع لَيالي", "four nights"]],
    breakfast: [["مِن سِتّة ونُصّ لَتِسْعة ونُصّ", "from half past six to half past nine"], ["مِن سَبْعة لَعَشْرة", "from seven to ten"], ["مِن سَبْعة ونُصّ لَعَشْرة ونُصّ", "from half past seven to half past ten"]],
    place: [["بِالمَطْعَم بِالطّابِق الأَرْضي", "in the restaurant on the ground floor"], ["بِالصّالة بِالطّابِق الأَوَّل", "in the hall on the first floor"]],
    wifi: [["اسْم الفُنْدُق وبَعْدُه ٢٠٢٤", "the hotel's name followed by 2024"], ["رَقِم أوضْتَك مَرّتَيْن", "your room number twice"], ["كِلْمِة «أَهْلا» وبَعْدا ١٢٣", "the word 'ahla' followed by 123"]],
    out: [["حْدَعْش", "eleven"], ["طْنَعْش", "twelve"], ["عَشْرة", "ten"]],
  },
  open: [["مَسا الخَيْر، أَهْلا وسَهْلا. كيف فيني ساعْدَك؟", "Good evening, welcome. How can I help you?"]],
  intents: {
    booking: { goal: "g1", examples: [["مَرْحَبا، عِنْدي حَجِز بِاسِم سْميث.", "Hello, I have a booking under the name Smith."], ["مَسا الخَيْر، حاجِز أوضة.", "Good evening, I've booked a room."],
      ["اسْمي آنّا لوبيز، وعِنْدي حَجِز.", "My name is Anna López, and I have a booking."], ["عِنْدي حَجِز لَهاللَّيْلة.", "I have a booking for tonight."], ["حَجَزْت عَالإِنْتَرْنِت.", "I booked online."]],
    keys: [["حجز", "حاجز", "حجزت", "باسم", "اسمي"]], reply: [["إي، هَيُّه: أوضة لَشَخِص واحَد لَمُدِّة {nights}. أَهْلا فيك.", "Yes, here it is: a single room for {nights}. Welcome."]] },
    breakfast: { goal: "g2", examples: [["إيمْتى التَّرْويقة؟", "When is breakfast?"], ["أَيّ ساعة الفْطور؟", "What time is breakfast?"], ["وَيْن مْنِتْرَوَّق؟", "Where do we have breakfast?"],
      ["الفْطور مَحْسوب مَع الأوضة؟", "Is breakfast included with the room?"], ["في فْطور؟", "Is there breakfast?"]],
    keys: [["فطور", "ترويقه", "منتروق", "افطار"]], reply: [["التَّرْويقة {breakfast}، {place}.", "Breakfast is {breakfast}, {place}."]] },
    wifi: { goal: "g3", examples: [["شو كِلْمِة سِرّ الوايْفاي؟", "What's the Wi-Fi password?"], ["في إِنْتَرْنِت؟", "Is there internet?"], ["كيف بِتْصِل بِالإِنْتَرْنِت؟", "How do I connect to the internet?"],
      ["شو الباسْوُرْد، لَو سَمَحْت؟", "What's the password, please?"]],
    keys: [["وايفاي", "واي فاي", "انترنت", "نت=", "كلمه السر", "كلمه سر", "باسورد", "الشبكه", "بتصل", "اتصل"]], reply: [["إي، كِلْمِة السِّرّ {wifi}.", "Yes, the password is {wifi}."]] },
    checkout: { goal: "g4", examples: [["إيمْتى لازِم فِلّ مِن الأوضة؟", "When do I have to leave the room?"], ["أَيّ ساعة التْشِك أَوْت؟", "What time is check-out?"],
      ["لَأَيّ ساعة فيني ضَلّ آخِر يوم؟", "Until what time can I stay on the last day?"], ["إيمْتى بْسَلِّم الأوضة؟", "When do I hand the room back?"]],
    keys: [["فل=", "بفل", "اطلع", "اغادر", "مغادره", "بسلم", "اسلم", "ضل=", "ابقى", "اخر يوم", "تشك اوت", "التشك اوت", "تشيك اوت", "التشيك اوت"]],
    reply: [["آخِر يوم لازِم تْفِلّ مِن الأوضة قَبِل السّاعة {out}.", "On the last day you have to leave the room before {out}."]] },
  },
  nudge: { g1: [["عِنْدَك حَجِز؟", "Do you have a booking?"]], g2: [["بِدَّك شي تاني؟", "Anything else?"]], g3: [["بِدَّك شي تاني؟", "Anything else?"]], g4: [["عِنْدَك سُؤال تاني؟", "Any other questions?"]] },
  close: [["تْفَضَّل المِفْتاح. إِقامة سَعيدة!", "Here's the key. Enjoy your stay!"]],
  warmup: { point: "إيمْتى…؟ · أَيّ ساعة…؟", meaning: "Asking when something happens in Levantine: إيمْتى (when?) and أَيّ ساعة (what time?).",
    examples: [{ text: "أَيّ ساعة التَّرْويقة؟", meaning: "What time is breakfast?" }, { text: "إيمْتى لازِم فِلّ مِن الأوضة؟", meaning: "When do I have to leave the room?" }],
    practice: [{ prompt: "I have a booking under the name Smith.", answer: "عِنْدي حَجِز بِاسِم سْميث.", meaning: "I have a booking under the name Smith." },
      { prompt: "When is breakfast?", answer: "إيمْتى التَّرْويقة؟", meaning: "When is breakfast?" },
      { prompt: "What's the Wi-Fi password?", answer: "شو كِلْمِة سِرّ الوايْفاي؟", meaning: "What's the Wi-Fi password?" }] },
  phrases: [["عِنْدي حَجِز بِاسِم…", "I have a booking under the name…"], ["الفْطور مَحْسوب؟", "Is breakfast included?"], ["فيك تْفَيِّقْني السّاعة سَبْعة؟", "Can you wake me at seven?"]],
};

const train = {
  person: "مُوَظَّفة شِبّاك التَّذاكِر",
  facts: {
    time: [["السّاعة تِنْتَيْن وتِلِت", "at twenty past two"], ["السّاعة تْلاتة وخَمْسة", "at five past three"], ["السّاعة أَرْبَعة ونُصّ", "at half past four"]],
    platform: [["الرَّصيف رَقِم تِنْتَيْن", "platform two"], ["الرَّصيف رَقِم خَمْسة", "platform five"], ["الرَّصيف رَقِم سَبْعة", "platform seven"]],
    price: [["أَرْبْعة وعِشْرين دينار", "twenty-four dinars"], ["واحَد وتْلاتين دينار", "thirty-one dinars"], ["تْمِنْطَعْش دينار", "eighteen dinars"]],
  },
  open: [["مَسا الخَيْر. لَوَيْن بِدَّك تْسافِر؟", "Good afternoon. Where do you want to travel to?"], ["أَهْلا، تْفَضَّل.", "Hello, go ahead."]],
  intents: {
    where: { goal: "g1", examples: [["بِدّي سافِر عَلى حَلَب.", "I want to travel to Aleppo."], ["تَذْكَرة لَحِمْص، لَو سَمَحْت.", "A ticket to Homs, please."],
      ["أَنا رايِح عَلى طَرابْلُس اليوم.", "I'm going to Tripoli today."], ["في تْرانات عَلى اللّاذْقِيّة؟", "Are there trains to Latakia?"], ["لازِم روح عَلى دَرْعا هالمَسا.", "I have to go to Daraa this evening."]],
    keys: [["سافر", "بسافر", "اسافر", "رايح", "روح=", "اروح", "تذكره ل", "تذكره على", "ترانات", "قطارات", "بدي روح", "لازم روح"]], reply: [["ماشي.", "OK."]] },
    when: { goal: "g2", examples: [["إيمْتى بْيِطْلَع التْران الجاي؟", "When does the next train leave?"], ["أَيّ ساعة بْيِطْلَع؟", "What time does it leave?"], ["في تْران قَريب؟", "Is there a train soon?"],
      ["إيمْتى التْران اللي بَعْدُه؟", "When is the train after that?"]],
    keys: [["ايمتى", "امتى", "متى", "اي ساعه", "الجاي", "قريب", "اللي بعده", "القادم"]], reply: [["التْران الجاي بْيِطْلَع {time}.", "The next train leaves {time}."]] },
    platform: { goal: "g3", examples: [["مِن أَيّ رَصيف بْيِطْلَع؟", "Which platform does it leave from?"], ["أَيّ رَصيف؟", "Which platform?"], ["مِن وَيْن بِرْكَب التْران؟", "Where do I get on the train?"],
      ["مِن وَيْن بْيِطْلَع التْران؟", "Where does the train leave from?"]],
    keys: [["رصيف", "بركب", "اركب", "من وين"]], reply: [["بْيِطْلَع مِن {platform}.", "It leaves from {platform}."]] },
    buy: { goal: "g4", examples: [["قَدّيش حَقّ التَّذْكَرة؟", "How much is the ticket?"], ["تَذْكَرة رَوْحة، لَو سَمَحْت. بْقَدّيش؟", "A single ticket, please. How much?"], ["باخُدا.", "I'll take it."],
      ["تَذْكَرة رَوْحة ورَجْعة، مِن فَضْلَك.", "A return ticket, please."], ["فيني إِدْفَع بِالكَرْت؟", "Can I pay by card?"]],
    keys: [["حق=", "قديش", "بقديش", "سعر", "روحه", "رجعه", "باخدها", "باخدا", "ادفع", "كرت", "بطاقه"]], reply: [["تَذْكَرة الرَّوْحة حَقّا {price}. تْفَضَّل.", "A single ticket costs {price}. Here you are."]] },
  },
  nudge: { g1: [["لَوَيْن مْسافِر؟", "Where are you travelling to?"]], g2: [["بِدَّك شي تاني؟", "Anything else?"]], g3: [["بِدَّك شي تاني؟", "Anything else?"]], g4: [["بْقَطْعِلَّك التَّذْكَرة؟", "Shall I issue you the ticket?"]] },
  close: [["رِحْلة سَعيدة!", "Have a good trip!"]],
  warmup: { point: "إيمْتى بْيِطْلَع…؟ · تَذْكَرة رَوْحة", meaning: "Asking when a train leaves (بْيِطْلَع, it leaves), and buying a single (رَوْحة) or return (رَوْحة ورَجْعة) ticket.",
    examples: [{ text: "إيمْتى بْيِطْلَع التْران الجاي عَلى حَلَب؟", meaning: "When does the next train to Aleppo leave?" }, { text: "تَذْكَرة رَوْحة ورَجْعة، لَو سَمَحْت.", meaning: "A return ticket, please." }],
    practice: [{ prompt: "A ticket to Homs, please.", answer: "تَذْكَرة لَحِمْص، لَو سَمَحْت.", meaning: "A ticket to Homs, please." },
      { prompt: "When does the next train leave?", answer: "إيمْتى بْيِطْلَع التْران الجاي؟", meaning: "When does the next train leave?" },
      { prompt: "Which platform does it leave from?", answer: "مِن أَيّ رَصيف بْيِطْلَع؟", meaning: "Which platform does it leave from?" }] },
  phrases: [["تَذْكَرة رَوْحة ورَجْعة", "a return ticket"], ["هُوِّ مُباشَرة؟", "Is it direct?"], ["في حَسْم لِلطُّلّاب؟", "Is there a student discount?"]],
};

const clinic = {
  person: "السِّكْرِتيرة",
  facts: {
    slot: [["بُكْرا السّاعة تِسْعة ورُبْع", "tomorrow at a quarter past nine"], ["بَعِد بُكْرا السّاعة أَرْبَعة ونُصّ العَصِر", "the day after tomorrow at half past four in the afternoon"],
      ["اليوم السّاعة سِتّة إِلّا رُبْع", "today at a quarter to six"]],
    bring: [["الهَوِيّة وكَرْت التَّأْمين", "your ID and your insurance card"], ["الهَوِيّة والأَدْوِية اللي بْتاخُدا", "your ID and the medicines you take"],
      ["كَرْت التَّأْمين، وتَعا قَبِل المَوْعِد بِعَشِر دَقايِق", "your insurance card, and come ten minutes early"]],
  },
  open: [["العِيادة، صَباح الخَيْر. كيف فيني ساعْدَك؟", "The clinic, good morning. How can I help you?"]],
  intents: {
    ill: { goal: "g1", examples: [["تَعْبان، وعِنْدي حَرارة.", "I'm unwell, and I have a temperature."], ["راسي عَم يوجَعْني كْتير.", "My head hurts a lot."], ["عِنْدي سْعال ووَجَع بِزَلْعومي.", "I have a cough and a sore throat."],
      ["أَنا مَريض مِن مْبارِح.", "I've been ill since yesterday."], ["بَطْني عَم يوجَعْني.", "My stomach hurts."], ["بِدّي شوف دَكْتور.", "I need to see a doctor."]],
    keys: [["تعبان", "مريض", "تعب", "حراره", "سخن", "صداع", "راسي", "سعال", "قحه", "وجع", "يوجعني", "بيوجعني", "الم=", "بطن", "زلعوم", "حلق", "رشح", "كريب", "دوخه", "دكتور", "طبيب"]],
    reply: [["سَلامْتَك.", "I hope you feel better soon."]] },
    when: { goal: "g2", examples: [["إيمْتى فيني شوف الدَّكْتور؟", "When can I see the doctor?"], ["في مَوْعِد اليوم؟", "Is there an appointment today?"], ["بِدّي إِحْجِز مَوْعِد.", "I'd like to book an appointment."],
      ["شو أَقْرَب مَوْعِد فاضي؟", "What's the earliest free appointment?"]],
    keys: [["موعد", "ايمتى", "امتى", "متى", "اليوم", "احجز", "فاضي", "اقرب"]], reply: [["أَقْرَب مَوْعِد فاضي {slot}.", "The earliest free appointment is {slot}."]] },
    bring: { goal: "g3", examples: [["شو لازِم جيب مَعي؟", "What do I need to bring with me?"], ["لازِم جيب شي؟", "Do I need to bring anything?"], ["لازِم جيب أَوْراق؟", "Do I need to bring papers?"]],
    keys: [["جيب", "احضر", "اوراق", "معي", "كرت", "بطاقه", "هويه"]], reply: [["جيب مَعَك {bring}.", "Bring {bring} with you."]] },
    confirm: { goal: "g4", after: ["g2"], examples: [["يَعْني بُكْرا السّاعة تِسْعة ورُبْع، مَظْبوط؟", "So tomorrow at a quarter past nine, right?"], ["ماشي، بَعِد بُكْرا السّاعة أَرْبَعة ونُصّ.", "OK, the day after tomorrow at half past four."],
      ["تَمام، اليوم السّاعة سِتّة إِلّا رُبْع.", "Fine, today at a quarter to six."], ["اتَّفَقْنا: بُكْرا الصُّبِح.", "Agreed: tomorrow morning."]],
    keys: [["بكرا", "بكره", "بعد بكرا", "اليوم", "اتفقنا", "يعني"], ["مظبوط", "ماشي", "تمام", "اتفقنا", "الساعه", "تسعه", "اربعه", "سته", "الصبح", "العصر"]],
    reply: [["تَمام. مْنِسْتَنّاك.", "Right. We'll see you then."]] },
  },
  nudge: { g1: [["شو بَك؟", "What's the matter?"]], g2: [["بِدَّك تِحْجِز مَوْعِد؟", "Do you want to book an appointment?"]], g4: [["مْناسِب؟", "Does that suit you?"]] },
  close: [["سَلامْتَك، مَعَ السَّلامة!", "Get well soon, goodbye!"]],
  warmup: { point: "عِنْدي… · … عَم يوجَعْني", meaning: "Saying what's wrong in Levantine: عِنْدي with a symptom (عِنْدي حَرارة), and a body part with عَم يوجَعْني (… is hurting me).",
    examples: [{ text: "عِنْدي حَرارة مِن مْبارِح.", meaning: "I've had a temperature since yesterday." }, { text: "راسي عَم يوجَعْني.", meaning: "My head is hurting." }],
    practice: [{ prompt: "My throat hurts.", answer: "زَلْعومي عَم يوجَعْني.", meaning: "My throat is hurting." },
      { prompt: "I'd like to book an appointment.", answer: "بِدّي إِحْجِز مَوْعِد.", meaning: "I'd like to book an appointment." },
      { prompt: "What do I need to bring?", answer: "شو لازِم جيب؟", meaning: "What do I need to bring?" }] },
  phrases: [["بِدّي إِحْجِز مَوْعِد.", "I'd like to book an appointment."], ["تَعْبان شْوَيّ.", "I'm a bit unwell."], ["سَلامْتَك.", "Get well soon."]],
};

/**
 * The understanding model on Levantine (measured 2026-11-30 on held-out replies, vowel marks left out): it reads Levantine
 * as Arabic but scores it a little lower than Standard Arabic (the right meaning 0.917 on average against 0.933; a wrong
 * one 0.871), so the same clear lead is asked for and the word lists (MORE_WORDS, WORDS) carry more of the weight.
 */
const thresholds = { accept: 0.95, near: 0.88, margin: 0.02 };

export default {
  lang: "ar", variety: "lev", common, say, rules, words: [...WORDS, ...MORE_WORDS], thresholds,
  scenarios: { hello, cafe, market, taxi, family, work, freetime, trip, learning, hotel, train, clinic },
};
