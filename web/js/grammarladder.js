// The grammar ladder (prototype "grammar_ladder", the owner, 2026-12-16): for each language, the speaking and grammar
// points a learner has to practise out loud, from the first greetings to conversational fluency, grouped by the
// Conversation levels (conversedata.js LEVELS "0" to "4") and topped by the fluent speaking skills every language
// shares (storytelling, opinions, holding the floor ...). Content → Conversation → "Practise a grammar point" turns one
// point into a 5 to 10 minute drill in the learner's AI voice app (convprompt.js), and in any conversation the learner
// can tick up to three points to focus on that time. Pure data and text, no page: tests/js/grammarladder.test.mjs.
//
// Each point: [level, slug, title, drill]. `title` is what the learner sees (English, with a short example in the
// language); `drill` is for the AI: what to make the learner say, with examples. Ids are "<ladder>.<slug>" and never
// change once released: the ticks the learner keeps are stored under them. Written by hand, checked by hand
// (es, MSA and Levantine first, as the owner asked); a language not here yet gets the shared speaking skills only.

import { LEVELS, levelInfo } from "./conversedata.js";

/** The fluent speaking skills, the top of every ladder. Their drills name no language: the prompt has said which. */
const SKILLS = [
  ["describe", "Describe and compare", "Make me describe people, places and things in detail (looks, character, what something is like) and compare two of them, with comparatives and the words for similar and different."],
  ["story", "Tell a story", "Make me tell a story from my own life in the past: set the scene, say what happened in order with time words (first, then, suddenly, in the end), and say how it ended and how I felt. Ask for more detail where a story would need it."],
  ["opinion", "Give and defend an opinion", "Ask for my opinion on something real, then push back with one good counter-argument at a time; make me give reasons, an example, and answer your argument, using words like I think, in my view, on the other hand, that's true but."],
  ["circumlocution", "Say it another way", "Make me explain things without the exact word: ask me about objects, jobs and ideas I probably don't know the word for, and expect me to describe them (it's a thing you use to..., it's like... but...). Never give me the word until I have explained it."],
  ["hold-floor", "Hold the floor", "Make me keep talking for a minute or more at a time: ask big open questions, and expect fillers and linking words (well, let me think, I mean, what's more, anyway) instead of silence. Don't interrupt me unless I stop for a long time."],
  ["hypothesise", "Imagine and suppose", "Ask me what would happen or what I would do in imagined situations (if you were..., if that hadn't happened...), and make me answer with full hypothetical sentences and their consequences."],
  ["disagree", "Interrupt and disagree politely", "Talk at some length yourself and give me openings to interrupt, disagree or ask for clarification politely (sorry, may I..., I see it differently, what do you mean by...). Expect me to do it, and correct the ways that would sound rude."],
  ["register", "Formal and informal", "Play two people in turn: someone formal (an official, a boss, an older stranger) and a close friend. Make me say the same things to each, changing the forms of address, the words and the politeness."],
  ["negotiate", "Persuade and negotiate", "Set up a deal or a disagreement where we want different things (a price, a plan, a favour). Make me persuade you, offer a compromise and settle on something, with polite pressure and conditions."],
  ["summarise", "Sum up and report", "Tell me something with a few details (a short story, the news, a plan), then make me sum it up in my own words and report what you said, with he said that, she asked whether, they think that."],
];

// ----- Spanish -----
const ES = [
  ["0", "greetings", "Greetings and introductions (me llamo, soy de)", "Make me greet you, introduce myself and ask your name, where you're from and how you are: hola, buenos días, me llamo, soy de, mucho gusto, ¿y tú?, ¿cómo estás?"],
  ["0", "ser", "Ser: who and what (soy, es, son)", "Make me say who people are, where they're from, their job and what they're like with ser: soy estudiante, mi madre es de Lima, son simpáticos."],
  ["0", "agreement", "Gender and plural (el libro, las casas rojas)", "Make me name and describe things so that the article and adjective agree: el coche rojo, la casa blanca, los libros nuevos, las calles largas."],
  ["0", "present-regular", "Present tense, regular verbs (hablo, comes, viven)", "Ask about my daily life so that I answer with regular -ar, -er and -ir verbs in every person: hablo, trabajas, comemos, viven."],
  ["0", "tener", "Tener: have, age, have to (tengo, tengo que)", "Make me use tener for what I have, my age and what I have to do: tengo dos hermanos, tengo treinta años, tengo que trabajar."],
  ["0", "questions", "Asking questions (qué, dónde, cuándo, cuánto)", "Make me ask you questions: switch roles so that I interview you with qué, quién, dónde, cuándo, cómo, cuánto, por qué and yes/no questions."],
  ["0", "hay-estar", "There is and where things are (hay, está)", "Ask what there is in my town or room and where things are: hay un parque, el banco está al lado del mercado."],
  ["0", "numbers-time", "Numbers, time and dates (son las tres)", "Make me say prices, times, dates and phone numbers: cuesta veinte euros, son las tres y media, el cinco de mayo."],
  ["0", "gustar", "Gustar: likes (me gusta, me gustan)", "Ask about my likes so that I use gustar with singular and plural things and for other people: me gusta el café, me gustan los perros, a mi hermano le gusta correr."],
  ["1", "ser-estar", "Ser or estar (es aburrido, está aburrido)", "Make me choose between ser and estar: identity and character versus states, feelings and location: es alto, está cansado, la fiesta es en mi casa, el libro está en la mesa."],
  ["1", "stem-change", "Stem-changing verbs (quiero, puedo, pido)", "Ask questions that need e→ie, o→ue and e→i verbs: quiero, prefieres, puedo, duermes, vuelvo, pido, sirven."],
  ["1", "irregular-yo", "Irregular 'I' forms (hago, salgo, conozco)", "Make me talk about myself with verbs irregular in yo: hago, salgo, pongo, traigo, conozco, sé, digo, vengo."],
  ["1", "reflexive", "Daily routine with reflexive verbs (me levanto)", "Ask about my routine so that I use reflexive verbs: me despierto, me ducho, me visto, nos acostamos tarde."],
  ["1", "ir-a", "Plans with ir a (voy a viajar)", "Ask about my plans for the weekend, the holidays and the future: voy a visitar, vamos a comer, ¿qué vas a hacer?"],
  ["1", "progressive", "Right now (estoy comiendo)", "Make me say what people are doing at this moment: estoy trabajando, mi hijo está durmiendo, ¿qué estás haciendo?"],
  ["1", "object-pronouns", "It and them (lo veo, la compro)", "Ask questions that I answer without repeating the noun, with lo, la, los, las: ¿compraste el pan? Sí, lo compré."],
  ["1", "preterite", "Past: what happened (fui, hice, comí)", "Ask what I did yesterday and last weekend so that I use the preterite, with regular verbs and the common irregulars: fui, hice, tuve, estuve, pude, dije."],
  ["1", "comparisons", "Comparing (más alto que, tan bueno como)", "Make me compare places, people and things: más grande que, menos caro que, tan bueno como, el mejor, el peor."],
  ["2", "pret-imperfect", "Preterite or imperfect (era, fue)", "Make me tell stories and describe my childhood so that I choose correctly: the imperfect for background, habits and descriptions (era, había, siempre íbamos), the preterite for events (un día llegó, de repente vi)."],
  ["2", "double-pronouns", "Me lo, se lo (se lo di)", "Ask questions about giving, lending and telling, which I answer with two pronouns: ¿le diste el regalo a tu madre? Sí, se lo di."],
  ["2", "por-para", "Por or para", "Make me use por and para in their main meanings: cause, through, exchange and duration versus purpose, destination and deadline: gracias por, pasé por, para aprender, para el lunes."],
  ["2", "perfect", "Have done (he comido, ¿has estado?)", "Ask about my experiences and today so that I use the present perfect: ¿has estado en México?, nunca he comido, hoy he trabajado mucho."],
  ["2", "future", "Future tense (iré, será, tendremos)", "Ask about predictions and the future of my city, my work and the world: será, habrá, tendremos, podré, iré, and for guesses about now: estará en casa."],
  ["2", "conditional", "Would (me gustaría, podría, haría)", "Make me be polite and talk about what I would do: me gustaría, ¿podría...?, yo en tu lugar haría, sería mejor."],
  ["2", "commands", "Telling people what to do (ven, no vayas)", "Make me give advice, directions and instructions with tú and usted commands, positive and negative: ven, dime, no te preocupes, siga recto, no lo toque."],
  ["2", "subj-wishes", "Subjunctive: wishes and requests (quiero que vengas)", "Make me say what I want, ask or advise others to do with que and the present subjunctive: quiero que vengas, te pido que me ayudes, es mejor que estudies."],
  ["2", "subj-feelings", "Subjunctive: feelings and doubt (me alegra que, no creo que)", "Ask my reactions and doubts so that I use the subjunctive after feelings, doubt and denial: me alegra que estés aquí, no creo que llueva, dudo que sea verdad."],
  ["2", "relatives", "Que, donde, lo que", "Make me link sentences with que, donde, quien and lo que: la mujer que vive allí, el pueblo donde nací, lo que más me gusta es..."],
  ["3", "si-clauses", "If I had..., I would... (si tuviera, iría)", "Ask hypothetical questions so that I answer with si + imperfect subjunctive and the conditional: si tuviera dinero, viajaría; si fuera presidente, cambiaría..."],
  ["3", "past-hypothetical", "If I had known... (si hubiera sabido)", "Ask about regrets and past alternatives so that I use the pluperfect subjunctive and the conditional perfect: si hubiera estudiado, habría aprobado."],
  ["3", "subj-adverbial", "Cuando llegues, para que, antes de que", "Make me talk about future plans and purposes so that I use the subjunctive after cuando, en cuanto, para que, antes de que, sin que, aunque."],
  ["3", "impersonal-se", "Se: passive and impersonal (se habla, se vendieron)", "Make me describe how things are done in my country and what was done, with se: aquí se come tarde, se construyó en 1900, se dice que..."],
  ["3", "reported", "Reported speech (dijo que vendría)", "Tell me things people said and make me report them with the tenses shifted: me dijo que vendría, preguntó si había comido, me pidió que lo llamara."],
  ["3", "connectors", "Linking an argument (sin embargo, por lo tanto)", "Make me build an argument with connectors: sin embargo, por lo tanto, además, en cambio, aunque, a pesar de que, es decir."],
  ["4", "mood-nuance", "Fine choices of mood (aunque sea, aunque es)", "Make me choose between indicative and subjunctive where both are possible and the meaning changes: aunque llueve versus aunque llueva, busco un piso que tiene versus que tenga."],
  ["4", "colloquial", "Natural colloquial speech", "Talk with me like a friend and make me use everyday colloquial expressions, softeners and interjections that fit my variety of Spanish, and tell me when something I said sounds like a textbook."],
];

// ----- Standard Arabic (MSA) -----
const AR = [
  ["0", "greetings", "Greetings and introductions (السلام عليكم، اسمي...)", "Make me greet you and introduce myself, and ask how you are: السلام عليكم، مرحبًا، كيف حالك؟، اسمي...، أنا من...، تشرفنا."],
  ["0", "nominal", "Sentences without 'is' (أنا طالب، البيت كبير)", "Make me say who and what people and things are with nominal sentences and the right pronoun: أنا طالب، هي مهندسة، البيت كبير، نحن من مصر."],
  ["0", "demonstratives", "This and that (هذا، هذه، ذلك)", "Make me point things out with هذا، هذه، ذلك، تلك and their agreement: هذا كتاب، هذه سيارتي، هذا الكتاب جديد."],
  ["0", "gender", "Masculine and feminine (طالب، طالبة)", "Make me describe men and women, and things of both genders, with the ة ending and agreement: طالب مجتهد، طالبة مجتهدة، مدينة جميلة."],
  ["0", "possessive", "My, your, his (كتابي، كتابك، كتابه)", "Ask about my family and my things so that I use the possessive endings in every person: بيتي، أختك، سيارته، مدينتنا."],
  ["0", "questions", "Asking questions (ما، ماذا، أين، كم، هل)", "Make me ask you questions with ما، ماذا، من، أين، متى، كيف، كم، لماذا and هل."],
  ["0", "numbers", "Numbers and time (الساعة الثالثة)", "Make me say numbers, prices and times: كم الساعة؟ الساعة الثالثة والنصف، بعشرة دنانير."],
  ["0", "idafa", "Of: the idafa (بيت الطالب، باب البيت)", "Make me name things that belong to someone or something with the idafa: بيت صديقي، باب الغرفة، مدير الشركة."],
  ["1", "present", "Present tense (أكتب، تكتبين، يدرسون)", "Ask about my daily life so that I use the present tense in every person, with its prefixes and endings: أدرس، تعملين، يسكنون، نشرب."],
  ["1", "past", "Past tense (كتبتُ، ذهبنا، قالت)", "Ask what I did yesterday so that I use the past tense with its endings, including hollow verbs: ذهبتُ، قرأنا، قالت، كانوا."],
  ["1", "negation", "Saying no (لا، ما، لم، لن، ليس)", "Make me negate the present with لا, the past with لم + jussive, the future with لن + subjunctive, and nominal sentences with ليس: لا أعرف، لم أذهب، لن أسافر، لستُ متعبًا."],
  ["1", "adjectives", "Adjective agreement and 'the' (البيت الكبير)", "Make me describe things with adjectives that agree in gender and definiteness: بيت كبير، البيت الكبير، البيت كبير، المدينة القديمة."],
  ["1", "preposition-pronouns", "Have and with (عندي، معه، لها)", "Make me use prepositions with pronoun endings: عندي سيارة، ليس عندها وقت، ذهبتُ معهم، هذا لك."],
  ["1", "future", "Future (سأسافر، سوف نرى)", "Ask about my plans so that I use سـ and سوف: سأزور أهلي، سوف نذهب، ماذا ستفعل غدًا؟"],
  ["1", "kana", "Was and used to (كان، كان يعمل)", "Make me talk about the past with كان, including كان + present for habits: كان الجو حارًا، كنتُ أسكن في...، كانوا يلعبون."],
  ["1", "broken-plurals", "Common plurals (كتب، بيوت، أصدقاء)", "Make me talk about several things so that I use common broken and sound plurals: كتب، بيوت، أصدقاء، مدن، معلمون، سيارات."],
  ["1", "nisba", "Nationality and origin (مصري، لبنانية)", "Make me say people's nationalities, origins and jobs with the nisba ending: أنا أمريكي، هي سورية، الطعام المغربي."],
  ["2", "verb-forms", "Verb patterns (درّس، تعلّم، استعمل)", "Make me use the common derived verb forms (II, III, V, VI, VIII, X) and their meanings: علّم وتعلّم، ساعد، تحدّث، اجتمع، استخدم، استطاع."],
  ["2", "masdar", "Verbal nouns (القراءة، السفر)", "Ask about my hobbies and duties so that I use verbal nouns: أحب القراءة، السفر ممتع، بعد الانتهاء من العمل."],
  ["2", "an-subjunctive", "Want to, must (أريد أن أذهب)", "Make me say what I want, need, can and must do with أن + subjunctive: أريد أن أذهب، يجب أن ندرس، أستطيع أن أساعدك."],
  ["2", "relatives", "Who and which (الذي، التي)", "Make me link sentences with الذي، التي، الذين، ما، من: الرجل الذي يعمل هنا، المدينة التي ولدتُ فيها."],
  ["2", "inna", "Inna and its sisters (إنّ، أنّ، لكنّ، لأنّ)", "Make me give reasons and claims with إنّ، أنّ، لكنّ، لأنّ، لعلّ and the accusative after them: أعتقد أنّ الطقس جميل، لأنّه مشغول."],
  ["2", "comparatives", "Bigger, the biggest (أكبر من، الأكبر)", "Make me compare with the elative: أكبر من، أجمل من، أفضل، أكثر صعوبة، أكبر مدينة في البلد."],
  ["2", "dual", "Two of a thing (كتابان، الطالبتان)", "Make me talk about pairs so that I use the dual in nouns, adjectives and verbs: عندي أخوان، الطالبتان تدرسان، في يدين."],
  ["2", "conditional", "If (إذا، إن)", "Ask what I do or will do in different situations so that I use إذا and إن with the right tenses: إذا وصلتُ مبكرًا اتصلتُ بك."],
  ["2", "participles", "Participles (كاتب، مكتوب)", "Make me use active and passive participles as adjectives and nouns: أنا ذاهب إلى...، الباب مفتوح، الكتاب المكتوب بالعربية."],
  ["2", "kana-sisters", "Became, still (صار، ما زال، أصبح)", "Make me describe change and continuity with كان's sisters: أصبح الجو باردًا، ما زلتُ أدرس، صار طبيبًا."],
  ["3", "law", "If only, had I... (لو كنتُ ... لـ)", "Ask hypothetical and unreal questions so that I answer with لو ... لـ: لو كان عندي وقت لسافرتُ، لو عرفتُ لأخبرتك."],
  ["3", "passive", "Passive (كُتب، يُقال)", "Make me describe events and facts in the passive: بُني المسجد سنة...، يُقال إنّ...، تُستخدم هذه الطريقة."],
  ["3", "hal", "How it was done (جاء مسرعًا، وهو يضحك)", "Make me describe how and in what state something happened with the ḥāl: دخل مبتسمًا، خرجتُ وأنا حزين."],
  ["3", "reported", "Reported speech (قال إنّ، سأل إذا)", "Tell me what people said and make me report it with قال إنّ، ذكر أنّ، سأل عمّا إذا كان."],
  ["3", "connectors", "Linking an argument (أمّا ... فـ، بالرغم من)", "Make me build an argument with connectors: أمّا ... فـ، بل، بالرغم من، علاوة على ذلك، لذلك، من ناحية أخرى."],
  ["3", "numbers-agreement", "Numbers with nouns (ثلاثة كتب، خمس سيارات)", "Make me count things so that I get the number's reversed gender and the noun's case and number right: ثلاثة كتب، خمس طالبات، أحد عشر يومًا، عشرون سنة."],
  ["4", "emphasis", "Emphasis and nuance (قد، إنّما، لقد)", "Make me add emphasis and nuance in formal speech: لقد، قد + past and present, إنّما، فإنّ، ألا."],
  ["4", "formal-register", "Formal speeches and news style", "Make me speak in a formal register, as in a speech, a news report or an official meeting, with its set phrases: من الجدير بالذكر، في هذا الإطار، أودّ أن أشير إلى."],
];

// ----- Levantine Arabic -----
const LEV = [
  ["0", "greetings", "Greetings (مرحبا، كيفك؟، أهلين)", "Make me greet you and answer greetings the Levantine way: مرحبا، أهلين، كيفك؟ (كيفِك؟)، منيح، الحمد لله، تشرّفنا، شو اسمك؟"],
  ["0", "pronouns", "Who's who without 'is' (أنا طالب، هي من الشام)", "Make me say who people are and where they're from with the pronouns and no verb: أنا طالب، إنت من وين؟، هي معلّمة، نحنا من بيروت."],
  ["0", "this", "This and these (هاد، هاي، هدول)", "Make me point things out with هاد (هيدا)، هاي (هيدي)، هدول: هاد بيتي، هاي سيارة أختي."],
  ["0", "questions", "Asking (شو، وين، إيمتى، أدّيش، ليش)", "Make me ask you questions with شو، مين، وين، إيمتى، كيف، أدّيش، ليش."],
  ["0", "possessive", "My, your, his (بيتي، بيتك، تبعي)", "Ask about my family and things so that I use the possessive endings and تبع: بيتي، أخوكِ، سيارتو (سيارته)، الكتاب تبعي."],
  ["0", "fi", "There is (في، ما في)", "Ask what there is in my town or house: في سوق قريب، ما في مدرسة، في عندك وقت؟"],
  ["0", "3ind", "Have (عندي، ما عندي)", "Make me say what I and others have and don't have with عند: عندي أخ وأخت، ما عندو سيارة، عندك ولاد؟"],
  ["0", "numbers-prices", "Numbers and prices (أدّيش حقّو؟)", "Make me ask and say prices, times and numbers: أدّيش حقّو؟، بعشرة، الساعة تلاتة ونص."],
  ["1", "b-present", "Present with b- (بحكي، بتشتغل)", "Ask about my daily life so that I use the present with b-: بشتغل، بتحكي عربي؟، منروح (بنروح)، بيحبّوا."],
  ["1", "biddi", "Want, can, must (بدّي، فيني، لازم)", "Make me say what I want, can and must do, with the verb after them without b-: بدّي روح، فيني ساعدك، لازم نحكي، بقدر إجي."],
  ["1", "negation", "Saying no (ما بعرف، مش هون)", "Make me negate verbs with ما and words and phrases with مش: ما بعرف، ما رحت، مش تعبان، مش هون."],
  ["1", "past", "Past tense (رحت، حكيت، شفناه)", "Ask what I did yesterday so that I use the past in every person: رحت، حكيت، أكلنا، شافوه، كانت."],
  ["1", "future", "Future with رح (رح سافر)", "Ask about my plans so that I use رح: رح زور أهلي، شو رح تعمل بكرا؟، رح نشوف."],
  ["1", "3am", "Doing it right now (عم بشتغل)", "Make me say what people are doing at this moment with عم: عم بطبخ، شو عم تعمل؟، عم يدرسوا."],
  ["1", "object-suffixes", "Him, her, them (شفتو، حبّيتها)", "Ask questions I answer with object endings on the verb, and with إلـ: شفتو مبارح، بعرفها، قلتلّو، جبتلك."],
  ["1", "imperatives", "Telling people what to do (تعا، روح، لا تحكي)", "Make me give directions and instructions, positive and negative: تعا، روح دغري، قول، لا تخاف، لا تنسي."],
  ["2", "kan-habit", "Used to and was doing (كنت روح، كنت عم)", "Make me talk about my childhood and the past with كان + present for habits and كان عم for what was going on: كنت إلعب كل يوم، كنت عم نام لمّا اتّصلت."],
  ["2", "iza", "If (إذا)", "Ask what I'd do in different situations so that I use إذا: إذا بتيجي، منروح سوا؛ إذا ما في وقت، بكرا."],
  ["2", "law", "If only (لو كنت بعرف...)", "Ask hypothetical questions so that I answer with لو: لو معي مصاري كنت سافرت، لو كنت مكانك."],
  ["2", "illi", "Who and which (اللي)", "Make me link sentences with اللي: الزلمة اللي ساكن حدّنا، المحل اللي اشترينا منو."],
  ["2", "comparatives", "Bigger, better (أكبر من، أحسن)", "Make me compare places, people and things: أكبر من، أحلى، أحسن شي، أغلى من هيك."],
  ["2", "participles", "Going, knowing, having eaten (رايح، عارف، ماكل)", "Make me use active participles where Levantine uses them: أنا رايح عالشغل، مش عارف، هو ساكن هون، أنا ماكل."],
  ["2", "reported", "He said that (قال إنّو)", "Tell me things people said and make me report them with إنّو: قال إنّو جاي، سألتني إذا بدّي إجي."],
  ["2", "connectors", "Linking ideas (بس، لأنّو، يعني، مشان)", "Make me give reasons and link ideas with بس، لأنّو، مشان، يعني، بعدين، هيك."],
  ["3", "past-hypothetical", "If I had known (لو كنت عرفت...)", "Ask about regrets and past alternatives so that I answer with لو + كان + past: لو كنت عرفت كنت جيت."],
  ["3", "softeners", "Softening and set phrases (معلش، إن شاء الله، يعطيك العافية)", "Set up everyday situations (a favour, a complaint, a visit, a goodbye) where I need the set phrases and softeners: معلش، يعطيك العافية، الله يسلّمك، تكرم، صحتين، على راسي."],
  ["3", "fusha-mix", "When to use Standard words", "Talk with me about serious topics (news, work, politics) and make me mix in Standard Arabic words where educated speakers do, while keeping Levantine grammar."],
  ["4", "colloquial", "Natural everyday speech", "Talk with me like a friend from the region and make me use everyday expressions, interjections and humour (يا زلمة، والله، شو هالحكي، ولو)، and tell me when something I said sounds like Standard Arabic or a textbook."],
];

// ----- French -----
const FR = [
  ["0", "greetings", "Greetings and introductions (je m'appelle)", "Make me greet you and introduce myself: bonjour, je m'appelle, je suis de, enchanté, comment ça va ?, et vous ?"],
  ["0", "etre-avoir", "Être and avoir (je suis, j'ai)", "Make me describe myself and others with être and avoir: je suis étudiant, elle a deux frères, nous sommes fatigués."],
  ["0", "agreement", "Gender and plural (le livre, les maisons blanches)", "Make me name and describe things with articles and adjectives that agree: un grand appartement, une petite maison, les rues longues."],
  ["0", "present", "Present tense (je parle, tu finis)", "Ask about my daily life so that I use -er, -ir and common irregular verbs: je travaille, tu manges, nous allons, ils font."],
  ["0", "questions", "Asking questions (où, quand, est-ce que)", "Make me ask you questions with est-ce que, où, quand, comment, combien, pourquoi, qu'est-ce que."],
  ["0", "negation", "Saying no (ne ... pas)", "Make me answer negatively with ne ... pas, ne ... jamais, ne ... plus, and pas de: je n'ai pas de voiture."],
  ["1", "passe-compose", "Past: passé composé (j'ai mangé, je suis allé)", "Ask what I did yesterday so that I use the passé composé with avoir and être and the agreement: j'ai vu, elle est partie, nous sommes rentrés."],
  ["1", "futur-proche", "Plans (je vais partir)", "Ask about my plans with aller + infinitive: je vais visiter, on va manger."],
  ["1", "pronominal", "Daily routine (je me lève)", "Ask about my routine so that I use pronominal verbs: je me réveille, on se couche tard."],
  ["1", "object-pronouns", "Le, la, lui, y, en", "Ask questions I answer with object pronouns: je le vois, je lui parle, j'y vais, j'en veux deux."],
  ["1", "comparisons", "Comparing (plus ... que, le meilleur)", "Make me compare things: plus grand que, aussi cher que, meilleur, le plus beau."],
  ["2", "imparfait", "Imparfait or passé composé", "Make me tell stories and describe my childhood, choosing the imparfait for background and habits and the passé composé for events."],
  ["2", "futur-conditionnel", "Future and conditional (je ferai, je voudrais)", "Ask about the future and polite wishes: je partirai, il fera beau, je voudrais, pourriez-vous, à ta place je ferais."],
  ["2", "subjonctif", "Subjunctive (il faut que je parte)", "Make me use the subjunctive after il faut que, je veux que, bien que, avant que: il faut que tu viennes."],
  ["2", "relatives", "Qui, que, où, dont", "Make me link sentences with qui, que, où and dont: la ville où je suis né, l'homme dont je parle."],
  ["3", "si-clauses", "If clauses (si j'avais, je ferais)", "Ask hypothetical questions so that I use si + imparfait + conditionnel and si + plus-que-parfait + conditionnel passé."],
  ["3", "reported", "Reported speech (il a dit qu'il viendrait)", "Make me report what people said with the tenses shifted."],
  ["3", "connectors", "Linking an argument (cependant, donc, bien que)", "Make me build an argument with cependant, pourtant, donc, en revanche, bien que, malgré."],
  ["4", "colloquial", "Natural spoken French", "Talk like a friend and make me use spoken French: dropping ne, on for nous, ça, quoi, bref, du coup, and tell me when I sound like a textbook."],
];

// ----- German -----
const DE = [
  ["0", "greetings", "Greetings and introductions (ich heiße)", "Make me greet you and introduce myself: hallo, guten Tag, ich heiße, ich komme aus, wie geht's?, und Ihnen?"],
  ["0", "sein-haben", "Sein and haben (ich bin, ich habe)", "Make me describe myself and others with sein and haben."],
  ["0", "present", "Present tense and word order (ich wohne, wohnst du?)", "Ask about my life so that I conjugate in the present and put the verb second: ich arbeite, heute gehe ich, wohnst du hier?"],
  ["0", "articles", "Der, die, das and plurals", "Make me name and describe things with the right article and plural: der Tisch, die Lampe, das Buch, die Bücher."],
  ["0", "questions", "Asking questions (wo, wann, wie viel)", "Make me ask you questions with wer, was, wo, woher, wann, wie, wie viel, warum."],
  ["0", "negation", "Nicht and kein", "Make me say no with nicht and kein: ich habe kein Auto, das ist nicht teuer."],
  ["1", "accusative", "Accusative (einen Hund, den Mann)", "Ask about what I have, buy and see so that I use the accusative: ich habe einen Bruder, ich sehe den Bus."],
  ["1", "dative", "Dative (mit dem Bus, meiner Mutter)", "Make me use the dative after mit, bei, von, zu, aus and with giving: ich fahre mit dem Zug, ich gebe meiner Schwester ein Buch."],
  ["1", "modals", "Can, want, must (ich kann, ich muss)", "Make me use modal verbs with the infinitive at the end: ich kann schwimmen, ich muss heute arbeiten."],
  ["1", "separable", "Separable verbs (ich stehe auf)", "Ask about my day so that I use separable verbs: ich stehe um sieben auf, ich rufe dich an."],
  ["1", "perfekt", "Past: Perfekt (ich habe gegessen, ich bin gefahren)", "Ask what I did yesterday so that I use the Perfekt with haben and sein."],
  ["2", "subordinate", "Weil, dass, wenn: verb last", "Make me give reasons and conditions with weil, dass, wenn, ob, sending the verb to the end."],
  ["2", "praeteritum", "Präteritum (war, hatte, ging)", "Make me tell a story using war, hatte, ging, kam, sagte."],
  ["2", "adjective-endings", "Adjective endings (ein großer Hund)", "Make me describe things with adjectives before nouns in different cases: ein schönes Haus, mit dem neuen Auto."],
  ["2", "konjunktiv-polite", "Would and could (ich würde, könnten Sie)", "Make me be polite and talk about wishes with würde, hätte, wäre, könnte."],
  ["3", "konjunktiv-ii", "If I were... (wenn ich ... wäre)", "Ask hypothetical questions so that I answer with Konjunktiv II, present and past: wenn ich Zeit hätte, würde ich; wenn ich das gewusst hätte."],
  ["3", "passive", "Passive (wird gebaut, wurde gesagt)", "Make me describe processes and events in the passive."],
  ["3", "relatives", "Relative clauses (der Mann, der ...)", "Make me link sentences with relative pronouns in all cases: die Frau, der ich geholfen habe."],
  ["4", "colloquial", "Natural spoken German", "Talk like a friend and make me use spoken German: Modalpartikeln (doch, mal, halt, eben), na ja, genau, and tell me when I sound like a textbook."],
];

// ----- Italian -----
const IT = [
  ["0", "greetings", "Greetings and introductions (mi chiamo)", "Make me greet you and introduce myself: ciao, buongiorno, mi chiamo, sono di, piacere, come stai?"],
  ["0", "essere-avere", "Essere and avere (sono, ho)", "Make me describe myself and others with essere and avere."],
  ["0", "agreement", "Gender and plural (il libro, le case)", "Make me name and describe things with agreeing articles and adjectives."],
  ["0", "present", "Present tense (parlo, prendi, finiscono)", "Ask about my daily life so that I use -are, -ere, -ire verbs and common irregulars."],
  ["0", "questions", "Asking questions (dove, quando, quanto)", "Make me ask you questions with che cosa, chi, dove, quando, come, quanto, perché."],
  ["0", "piacere", "Likes (mi piace, mi piacciono)", "Ask about my likes so that I use piacere in singular and plural."],
  ["1", "passato-prossimo", "Past: passato prossimo (ho mangiato, sono andato)", "Ask what I did so that I use the passato prossimo with avere and essere."],
  ["1", "reflexive", "Daily routine (mi alzo)", "Ask about my routine with reflexive verbs."],
  ["1", "object-pronouns", "Lo, la, gli, ne", "Ask questions I answer with object pronouns and ne."],
  ["1", "prepositions", "Articulated prepositions (al, nella, dal)", "Make me say where things are and where I go: al mercato, nella borsa, dal medico."],
  ["2", "imperfetto", "Imperfetto or passato prossimo", "Make me tell stories and describe my childhood, choosing between the imperfetto and the passato prossimo."],
  ["2", "futuro-condizionale", "Future and conditional (farò, vorrei)", "Ask about the future and polite wishes: andrò, sarà, vorrei, potrebbe."],
  ["2", "congiuntivo", "Subjunctive (penso che sia)", "Make me use the congiuntivo after penso che, voglio che, è importante che, benché."],
  ["3", "periodo-ipotetico", "If clauses (se avessi, farei)", "Ask hypothetical questions so that I use se + congiuntivo imperfetto + condizionale, and the past forms."],
  ["3", "connectors", "Linking an argument (tuttavia, quindi, nonostante)", "Make me build an argument with tuttavia, quindi, invece, nonostante, sebbene."],
  ["4", "colloquial", "Natural spoken Italian", "Talk like a friend and make me use spoken Italian: dai, magari, boh, insomma, allora, and tell me when I sound like a textbook."],
];

// ----- Portuguese -----
const PT = [
  ["0", "greetings", "Greetings and introductions (meu nome é)", "Make me greet you and introduce myself: olá, oi, bom dia, meu nome é, sou de, prazer, tudo bem?"],
  ["0", "ser-estar", "Ser and estar (sou, estou)", "Make me choose between ser and estar for identity and states."],
  ["0", "present", "Present tense (falo, comes, moram)", "Ask about my daily life with regular and common irregular verbs."],
  ["0", "questions", "Asking questions (onde, quando, quanto)", "Make me ask you questions with o que, quem, onde, quando, como, quanto, por que."],
  ["0", "gostar", "Likes (eu gosto de)", "Ask about my likes so that I use gostar de."],
  ["1", "preterito", "Past (fui, fiz, comi)", "Ask what I did so that I use the pretérito perfeito with the common irregulars."],
  ["1", "ir-infinitive", "Plans (vou viajar)", "Ask about my plans with ir + infinitive."],
  ["1", "progressive", "Right now (estou comendo / a comer)", "Make me say what people are doing at this moment."],
  ["2", "imperfeito", "Pretérito perfeito or imperfeito", "Make me tell stories and describe my childhood, choosing between the two pasts."],
  ["2", "subjuntivo", "Subjunctive (espero que venhas)", "Make me use the present subjunctive after wishes, doubt and feelings."],
  ["2", "futuro-subjuntivo", "Future subjunctive (quando eu tiver)", "Make me talk about plans with quando, se and assim que + the future subjunctive."],
  ["3", "hypothetical", "If I had... (se eu tivesse)", "Ask hypothetical questions so that I use se + imperfect subjunctive + conditional."],
  ["3", "personal-infinitive", "Personal infinitive (para nós irmos)", "Make me use the personal infinitive: é melhor eles saírem, para nós entendermos."],
  ["4", "colloquial", "Natural spoken Portuguese", "Talk like a friend and make me use everyday spoken Portuguese of my variety, and tell me when I sound like a textbook."],
];

// ----- Russian -----
const RU = [
  ["0", "greetings", "Greetings and introductions (меня зовут)", "Make me greet you and introduce myself: здравствуйте, привет, меня зовут, я из, очень приятно, как дела?"],
  ["0", "no-to-be", "Sentences without 'is' (я студент)", "Make me say who and what people are without a verb: я студент, она врач, это мой дом."],
  ["0", "gender", "Gender (мой брат, моя сестра, моё окно)", "Make me describe things with possessives and adjectives that agree in gender."],
  ["0", "present", "Present tense (я читаю, ты говоришь)", "Ask about my daily life so that I use first- and second-conjugation verbs."],
  ["0", "u-menya", "Have (у меня есть, у меня нет)", "Make me say what I have and don't have: у меня есть машина, у меня нет времени."],
  ["1", "accusative", "Accusative (я вижу маму)", "Ask what I see, buy and like so that I use the accusative."],
  ["1", "prepositional", "Where: prepositional (в Москве, на работе)", "Make me say where people and things are with в and на + the prepositional."],
  ["1", "past", "Past tense (я читал, она была)", "Ask what I did yesterday so that I use the past with gender endings."],
  ["1", "motion", "Going (идти, ехать, ходить)", "Make me talk about where I go and how, with идти/ехать and ходить/ездить."],
  ["2", "aspect", "Aspect (читал or прочитал)", "Make me tell what I did and finished versus what I was doing or did often, choosing imperfective or perfective."],
  ["2", "genitive-plural", "Counting and none (пять книг, много людей)", "Make me count things and say none and many: пять книг, много людей, нет денег."],
  ["2", "dative-instrumental", "Dative and instrumental (мне нравится, с другом)", "Make me use the dative (мне нравится, я звоню маме) and the instrumental (с другом, работать врачом)."],
  ["3", "conditional", "Would (если бы я знал)", "Ask hypothetical questions so that I use бы: если бы у меня было время, я бы поехал."],
  ["3", "participles", "Participles in speech (читающий, прочитанный)", "Make me describe people and things with participles and their colloquial alternatives with который."],
  ["4", "colloquial", "Natural spoken Russian", "Talk like a friend and make me use spoken Russian: ну, вот, короче, как бы, ладно, and tell me when I sound like a textbook."],
];

// ----- Chinese (Mandarin) -----
const ZH = [
  ["0", "greetings", "Greetings and introductions (我叫...)", "Make me greet you and introduce myself: 你好，我叫...，我是...人，很高兴认识你。"],
  ["0", "shi", "是 and adjectives with 很 (我是学生，他很高)", "Make me say who people are with 是 and describe them with 很 + adjective."],
  ["0", "questions", "Questions (吗，什么，哪儿，几)", "Make me ask you questions with 吗, 什么, 谁, 哪儿, 几, 多少, 为什么 and A不A."],
  ["0", "measure-words", "Measure words (一个人，两本书)", "Make me count things with the right measure words: 个，本，张，杯，只."],
  ["0", "you", "Have (有，没有)", "Make me say what I have and what there is with 有 and 没有."],
  ["1", "le", "Done: 了 (我吃了)", "Ask what I did so that I use 了 for completed actions and changes: 我买了，下雨了."],
  ["1", "guo", "Experience: 过 (我去过中国)", "Ask about my experiences so that I use 过."],
  ["1", "zai", "Right now: 在 (我在吃饭)", "Make me say what people are doing with 在 / 正在."],
  ["1", "time-place", "Word order: time and place before the verb", "Make me say when and where I do things in the right order: 我明天在家看书."],
  ["1", "comparison", "Comparing (比，没有...那么)", "Make me compare things with 比 and 没有...那么."],
  ["2", "complements", "Result and degree complements (听懂，说得很好)", "Make me use result complements (看完，听懂) and 得 complements (他说得很快)."],
  ["2", "ba", "把 sentences (把书放在桌子上)", "Give me tasks and instructions so that I answer with 把."],
  ["2", "bei", "Passive 被 (我的手机被偷了)", "Make me talk about things that happened to me with 被."],
  ["2", "connectors", "Because, although, if (因为...所以，虽然...但是，如果)", "Make me link ideas with 因为...所以, 虽然...但是, 如果...就, 不但...而且."],
  ["3", "shi-de", "是...的 (我是昨天来的)", "Ask when, where and how things happened so that I use 是...的."],
  ["3", "argument", "Building an argument (首先，其次，总之)", "Make me give a structured opinion with 首先, 其次, 另外, 总之, 一方面...另一方面."],
  ["4", "colloquial", "Natural spoken Mandarin", "Talk like a friend and make me use spoken Mandarin: 那个, 就是, 对啊, 挺...的, 还行, and tell me when I sound like a textbook."],
];

// ----- Japanese -----
const JA = [
  ["0", "greetings", "Greetings and introductions (はじめまして)", "Make me greet you and introduce myself: こんにちは、はじめまして、...です、よろしくお願いします。"],
  ["0", "desu", "X は Y です", "Make me say who and what people and things are with は and です, and ask with か."],
  ["0", "masu", "Polite verbs (ます、ません、ました)", "Ask about my daily life and yesterday so that I use ます forms, positive, negative and past."],
  ["0", "particles", "Particles (を、に、で、へ)", "Make me say what I do, where and with what with を, に, で, へ, と."],
  ["0", "aru-iru", "There is (あります、います)", "Make me say what there is and where with あります and います."],
  ["1", "te-form", "て-form: requests and linking (〜てください)", "Make me ask for things and link actions with the て-form: 見てください、起きて、食べて、出かけます."],
  ["1", "te-iru", "Doing now and states (〜ている)", "Make me say what people are doing and states with 〜ている."],
  ["1", "plain", "Plain forms (行く、行かない、行った)", "Talk casually with me so that I use plain forms."],
  ["1", "adjectives", "Adjectives, present and past (高かった、静かでした)", "Make me describe things now and in the past with い and な adjectives."],
  ["1", "tai", "Want to (〜たい)", "Ask what I want to do with 〜たい and 〜たくない."],
  ["2", "potential", "Can do (話せる、食べられる)", "Ask what I can and can't do with the potential form."],
  ["2", "conditionals", "If (〜たら、〜ば、〜と)", "Make me talk about conditions with たら, ば and と."],
  ["2", "giving", "Giving and receiving (あげる、くれる、もらう)", "Make me talk about gifts and favours with あげる, くれる, もらう and 〜てもらう."],
  ["2", "keigo-basic", "Polite requests (〜ていただけますか)", "Set up situations in a shop and an office where I must ask politely."],
  ["3", "keigo", "Honorific and humble speech (いらっしゃる、伺う)", "Play a customer or a boss so that I use 尊敬語 and 謙譲語."],
  ["3", "passive-causative", "Passive and causative (された、させる)", "Make me talk about what was done to me and what I made or let people do."],
  ["4", "colloquial", "Natural spoken Japanese", "Talk like a friend and make me use spoken Japanese: sentence endings (ね、よ、じゃん)、ちゃう、って, and tell me when I sound like a textbook."],
];

// ----- Korean -----
const KO = [
  ["0", "greetings", "Greetings and introductions (안녕하세요, 저는...)", "Make me greet you and introduce myself: 안녕하세요, 저는 ...이에요/예요, 만나서 반가워요."],
  ["0", "ieyo", "It is (이에요/예요, 아니에요)", "Make me say who and what people and things are, and aren't."],
  ["0", "present", "Polite present (가요, 먹어요)", "Ask about my daily life so that I use the 아요/어요 forms."],
  ["0", "particles", "Particles (은/는, 이/가, 을/를, 에, 에서)", "Make me say what I do, where and when with the main particles."],
  ["0", "itda", "Have and there is (있어요, 없어요)", "Make me say what I have and what there is."],
  ["1", "past", "Past tense (갔어요, 먹었어요)", "Ask what I did yesterday so that I use the past."],
  ["1", "future", "Plans (갈 거예요)", "Ask about my plans with -(으)ㄹ 거예요."],
  ["1", "want-can", "Want and can (가고 싶어요, 할 수 있어요)", "Ask what I want to do and can do."],
  ["1", "negation", "Saying no (안 가요, 못 해요)", "Make me say no with 안 and 못."],
  ["2", "connecting", "Linking (-고, -지만, -아서/어서, -(으)니까)", "Make me link actions and reasons with -고, -지만, -아서/어서, -(으)니까."],
  ["2", "modifiers", "Describing nouns (어제 본 영화)", "Make me describe things with noun modifiers: 먹는, 먹은, 먹을."],
  ["2", "honorifics", "Honorifics (-(으)세요, 드시다)", "Make me talk to and about older people with honorific forms."],
  ["3", "hypothetical", "If I had... (-았/었으면 -았/었을 거예요)", "Ask hypothetical questions about the present and the past."],
  ["3", "speech-levels", "Speech levels (반말 and 존댓말)", "Play a close friend and an older stranger so that I switch speech levels."],
  ["4", "colloquial", "Natural spoken Korean", "Talk like a friend and make me use spoken Korean: 그러니까, 진짜, 좀, -잖아, and tell me when I sound like a textbook."],
];

const LADDERS = { es: ES, ar: AR, "ar-lev": LEV, fr: FR, de: DE, it: IT, pt: PT, ru: RU, zh: ZH, ja: JA, ko: KO };

/** Which ladder a language and variety use: "es", "ar" (Standard Arabic), "ar-lev", ...; "" when it has none yet
 * (the shared skills are still there). The other Arabic dialects have none yet: Standard Arabic's would teach them
 * the wrong grammar. */
export function ladderKey(lang = "", variety = "") {
  if (lang === "ar") return !variety ? "ar" : variety === "lev" ? "ar-lev" : "";
  return LADDERS[lang] ? lang : "";
}

/** The steps the page shows: [{id, name, points: [{id, title, drill, level}]}] from Starter up to the speaking
 * skills (id "skills", named "Fluent speaking"). Ids are "<ladder or language>.<slug>". */
export function ladderOf(lang = "", variety = "") {
  const key = ladderKey(lang, variety);
  const tag = key || (lang === "ar" && variety ? `ar-${variety}` : lang) || "x";
  const rows = (LADDERS[key] || []).map(([level, slug, title, drill]) => ({ id: `${tag}.${slug}`, level, title, drill }));
  const out = LEVELS.map((l) => ({ id: l.id, name: l.name, points: rows.filter((p) => p.level === l.id) })).filter((s) => s.points.length);
  out.push({ id: "skills", name: "Fluent speaking", points: SKILLS.map(([slug, title, drill]) => ({ id: `${tag}.skill.${slug}`, level: "skills", title, drill })) });
  return out;
}

/** Every point and skill of a ladder, in order. */
export const pointsOf = (lang, variety) => ladderOf(lang, variety).flatMap((s) => s.points);

/** One point by id, or null. */
export function pointOf(lang, variety, id) {
  return pointsOf(lang, variety).find((p) => p.id === id) || null;
}

/** What the page offers first: the first point not yet ticked off at the learner's level, else below it, else any;
 * the level's first point when all are done. */
export function nextPoint(lang, variety, level = "2", done = {}) {
  const all = pointsOf(lang, variety);
  const id = levelInfo(level).id;
  const top = Number(id) || 0;
  const open = all.filter((p) => !done[p.id]);
  return open.find((p) => p.level === id) || open.find((p) => p.level !== "skills" && Number(p.level) <= top)
    || open[0] || all.find((p) => p.level === id) || all[0] || null;
}

/** How many a learner may tick to focus on in one conversation. */
export const MAX_FOCUS = 3;

/** The lines that turn a conversation prompt into a 5-10 minute drill of one point (convprompt.js, mode "grammar").
 *  `quiet`: a call whose screen marks the mistakes, so the AI never speaks of them (prototype call_script). */
export function drillLines(point, L, explain = "English", { quiet = false } = {}) {
  if (!point) return [];
  const skill = point.level === "skills";
  return [
    `THIS IS A SHORT SPEAKING DRILL, five to ten minutes, on one ${skill ? "speaking skill" : "grammar point"}: ${point.title}.`,
    `WHAT TO PRACTISE: ${point.drill}`,
    "HOW THE DRILL GOES:",
    skill ? `- First, in ${explain}, tell me in one or two spoken sentences what we will practise and one tip for it.`
      : `- First, step out for a moment and explain the point in ${explain}, in two or three spoken sentences at most, with one short example in ${L}. No grammar terms I wouldn't know.`,
    `- Then ask me short questions about my own life whose natural answer needs this ${skill ? "skill" : "point"}, one at a time, from easy to harder, at least eight of them. Make me do the work: never give me the answer to copy.`,
    "- Then, for the last two or three minutes, a short role-play or story where I need it again and again without being told.",
    quiet ? `- When I get this ${skill ? "skill" : "point"} wrong or avoid it, don't say so: just go on, with a question that needs it again.`
      : `- In this drill, correct every mistake in this ${skill ? "skill" : "point"} straight away (this comes before the rule about letting small slips go): say the right sentence in ${L}, ask me to say it again, then go on. Correct other mistakes only when they get in the way.`,
    quiet ? `- After about eight minutes, or when I say "finish", give me the summary.`
      : `- After about eight minutes, or when I say "finish", give me the summary, and tell me plainly whether I'm ready to tick this ${skill ? "skill" : "point"} off (I got it right almost every time without help) or should practise it again.`,
  ];
}

/** The lines that make any conversation lean on up to three points the learner ticked (free, OPI tasks, the interview). */
export function focusLines(points, { interview = false, quiet = false } = {}) {
  const list = (points || []).filter(Boolean).slice(0, MAX_FOCUS);
  if (!list.length) return [];
  const names = list.map((p) => `${p.title} (${p.drill.replace(/\.$/, "")})`).join("; ");
  return interview
    ? [`MY FOCUS THIS TIME, quietly: ${names}. Where the interview leaves you a choice of question, choose ones whose natural answer needs these; keep every test condition. In my result, add one sentence on how I did with each.`]
    : [`MY FOCUS THIS TIME: ${names}. Steer the conversation so that I need these naturally: ask questions and create moments whose natural answer uses them, without naming them or turning the talk into a lesson.${quiet ? "" : " Correct my mistakes in them first. In the summary at the end, say in one sentence each how I did with them."}`];
}
