// The one table of Grammar notes: for each language and kind of word, which facts a card shows, in which order, and where
// each comes from. The app, the Wiktionary reader and the AI prompt all read this file, so they can't drift apart; the
// tables in docs/GRAMMAR-NOTES.md are written from it (python tools/grammar_notes.py). Strict JSON after "export default",
// so Python reads it too.
//
// A row: [field, "must" | "more", source, why a learner needs it]. "must" shows at once, "more" behind More. A row's place
// is its place on the card. Sources: "pack:<label>" the installed Wiktionary file's form row(s) with that label ("a|b":
// either); "word" the dictionary form itself; "form:<text>" the file's list of word forms, the one whose line starts so; "words:<w>|<w>" its grammar words;
// "root", "reading"; "rule" worked out from those by a rule of the language; "page" on Wiktionary's page but not in the
// file yet; "ai" the AI or the person. What nobody knows is left out, never guessed.
export default {
  "version": 1,
  "labels": {
    "type": "Type", "irregular": "What's irregular", "present": "Present", "past": "Past", "subjunctive": "Subjunctive",
    "participle": "Past participle", "gerund": "-ing form", "future": "Future", "command": "Command", "imperfect": "Imperfect",
    "past_subjunctive": "Past subjunctive", "future_subjunctive": "Future subjunctive", "auxiliary": "Helper verb",
    "preposition": "Goes with", "reflexive": "With -self", "gender": "Gender", "article": "Article", "plural": "Plural", "exception": "Watch out",
    "partner": "Male / female", "feminine": "Feminine", "plurals": "Plurals", "short": "Before a noun",
    "ser_estar": "Ser or estar", "compare": "Compared", "position": "Place", "mood": "What follows", "contracts": "Joins up as",
    "usage": "How it's used", "masdar": "Verbal noun", "form": "Verb form", "root": "Root", "agent": "Doer / done",
    "genitive": "Genitive", "separable": "Splits up", "case": "Takes", "aspect": "Aspect", "aspect_partner": "Aspect partner",
    "stress": "Stress", "group": "Verb group", "te": "Te-form", "negative": "Negative", "polite": "Polite form",
    "transitive": "Needs an object", "pair": "Partner verb", "counter": "Counted with", "adverb": "As an adverb",
    "linking": "Joined to a noun", "before_noun": "Before a noun", "measure": "Measure word", "splits": "Splits up",
    "complement": "Common endings", "double": "Doubled", "degree": "With 很", "stem": "Stem", "past_stem": "Past stem",
    "present_stem": "Present stem", "oblique": "Before a small word", "ne": "Past with ने", "agrees": "Changes with the noun",
    "focus": "Focus", "affix": "Prefix or ending", "done": "Done", "doing": "Doing", "will": "Not yet begun",
    "other_focus": "Other focus forms", "countable": "Countable", "third_person": "He / she", "register": "Politeness",
    "noun_from": "As a noun", "parts": "Main parts", "declension": "Declension", "conjugation": "Conjugation",
    "neuter": "Neuter", "animate": "Living or not", "hanja": "Chinese characters", "particle": "Marked with"
  },
  "kinds": { "verb": "Verb", "noun": "Noun", "adj": "Adjective", "other": "Other words" },
  "languages": {
    "es": {
      "verb": [
        ["type", "must", "rule", "Regular or not, first. Irregular says how: stem change, yo form in -go, own past stem. A change of spelling only (busqué) is still regular"],
        ["present", "must", "pack:first-person singular present", "yo; also he/she when the stem changes. Shows -go, -zco and the stem change"],
        ["past", "must", "pack:first-person singular preterite", "yo and he/she: the strong pasts (tuve) and e to i (pidió) show only here"],
        ["subjunctive", "must", "pack:present subjunctive (yo)", "Used in wishes, doubts and polite commands; the other persons follow from it"],
        ["participle", "must", "pack:past participle", "Needed for he hablado; the irregular ones (hecho, puesto) must be learned"],
        ["gerund", "must", "form:gerund of", "Needed for estoy hablando; some change (diciendo, durmiendo)"],
        ["preposition", "must", "ai", "Rarely the same as in English: pensar en, depender de. Left out when there is none"],
        ["future", "more", "form:first-person singular future", "Only when irregular (tendré); the conditional has the same stem"],
        ["imperfect", "more", "form:first/third-person singular imperfect indicative", "Only ser, ir and ver are irregular, so only shown there"],
        ["command", "more", "form:second-person singular imperative of", "Eight common short ones: di, haz, pon, sal, ten, ven, ve, sé"],
        ["past_subjunctive", "more", "pack:imperfect subjunctive (yo)", "quisiera, tuviera: polite wishes and if-sentences"],
        ["reflexive", "more", "ai", "When -se changes the meaning: ir / irse, dormir / dormirse"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine", "Shown with its article (el, la): the article is what gets learned"],
        ["plural", "must", "pack:plural", "With its article. Regular ones by rule; luz, luces and la crisis, las crisis need showing"],
        ["exception", "must", "rule", "el agua but las aguas; el problema, la mano: where the ending or the article misleads"],
        ["partner", "more", "pack:feminine|masculine", "el actor, la actriz; el / la estudiante"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "Changes or stays (feliz): it must match its noun"],
        ["plurals", "must", "pack:masculine feminine plural", "Both, with spelling changes (feliz, felices)"],
        ["short", "must", "pack:masculine singular", "buen, gran, primer: only the few that have one"],
        ["ser_estar", "must", "ai", "When the meaning changes: es listo is clever, está listo is ready"],
        ["compare", "more", "pack:comparative", "Only when irregular: mejor, peor, mayor, menor"],
        ["position", "more", "ai", "When the place changes the meaning: un gran hombre, un hombre grande"]
      ],
      "other": [
        ["mood", "must", "ai", "Joining words that take the subjunctive: para que, antes de que, aunque"],
        ["contracts", "must", "rule", "al, del, conmigo"],
        ["usage", "more", "ai", "One line on the mix-up learners make: por or para, muy or mucho"]
      ]
    },
    "ar": {
      "verb": [
        ["past", "must", "word", "The dictionary form, with its vowels"],
        ["present", "must", "pack:non-past", "The middle vowel can't be guessed in form I. A dialect card gives the dialect's own present"],
        ["masdar", "must", "pack:verbal noun", "Can't be guessed in form I; used all the time. Often missing or rare in dialects: then left out"],
        ["form", "must", "words:form I|form II|form III|form IV|form V|form VI|form VII|form VIII|form IX|form X", "The form number tells the pattern and often the meaning"],
        ["root", "must", "root", "Links the word to its family"],
        ["type", "must", "rule", "Weak, hollow or doubled roots change their letters: said only when so"],
        ["preposition", "must", "ai", "بحث عن, رغب في: changes the meaning, must be learned with the verb"],
        ["agent", "more", "page", "كاتب, مكتوب: common words of their own"],
        ["command", "more", "rule", "For everyday speech, dialects above all"]
      ],
      "noun": [
        ["plural", "must", "pack:plural", "Broken plurals can't be guessed. Learned with the singular from the start"],
        ["gender", "must", "words:masculine|feminine", "Said clearly when the ending misleads: شمس is feminine, خليفة masculine"],
        ["root", "must", "root", "Links the word to its family"],
        ["exception", "more", "rule", "Plurals of things count as feminine singular; words without tanwin"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "Must match its noun; أحمر, حمراء is not by rule"],
        ["plural", "must", "pack:masculine plural|common plural", "For people: كبار; for things the feminine singular"],
        ["compare", "must", "pack:elative", "أكبر: bigger, biggest"],
        ["root", "more", "root", "Links the word to its family"]
      ],
      "other": [
        ["usage", "must", "ai", "What follows it: أنّ and a noun, أنْ and a verb"],
        ["register", "more", "ai", "Standard or which dialect, and the other's word"]
      ]
    },
    "de": {
      "verb": [
        ["type", "must", "words:weak|irregular|class 1 strong|class 2 strong|class 3 strong|class 4 strong|class 5 strong|class 6 strong|class 7 strong", "Regular or irregular, in those words"],
        ["third_person", "must", "pack:third-person singular present", "er fährt: the vowel change shows here"],
        ["past", "must", "pack:past", "fuhr"],
        ["participle", "must", "pack:past participle", "Shown as people say it: ist gefahren, hat gegeben"],
        ["auxiliary", "must", "pack:auxiliary", "haben or sein: joined to the participle on the card"],
        ["separable", "must", "rule", "fängt … an: only when it splits"],
        ["preposition", "must", "ai", "With its case: warten auf + accusative, helfen + dative"],
        ["reflexive", "more", "ai", "sich freuen"],
        ["past_subjunctive", "more", "pack:past subjunctive", "wäre, käme, könnte"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine|neuter", "As der, die or das"],
        ["plural", "must", "pack:plural", "Can't be guessed: Häuser, Hunde, Frauen"],
        ["genitive", "more", "pack:genitive", "des Hauses"],
        ["exception", "must", "words:weak", "der Herr, den Herrn: only the nouns that add -n"]
      ],
      "adj": [
        ["compare", "must", "pack:comparative", "With the superlative: besser, am besten; älter"],
        ["preposition", "must", "ai", "stolz auf, zufrieden mit"],
        ["exception", "more", "rule", "dunkel, dunkle; hoch, hohe"]
      ],
      "other": [
        ["case", "must", "page", "mit + dative, für + accusative, in + both"],
        ["mood", "must", "rule", "Sends the verb to the end: weil, dass, wenn"]
      ]
    },
    "fr": {
      "verb": [
        ["type", "must", "rule", "Regular -er, -ir, -re, or irregular and how"],
        ["present", "must", "form:first-person singular present indicative", "je and nous (nous when the stem changes)"],
        ["participle", "must", "form:past participle of", "With its helper: j'ai pris, je suis allé"],
        ["auxiliary", "must", "page", "avoir or être"],
        ["subjunctive", "must", "pack:present subjunctive (je)", "que je fasse"],
        ["future", "more", "form:first-person singular future", "Only when irregular: j'irai"],
        ["preposition", "must", "ai", "penser à, parler de"],
        ["reflexive", "more", "ai", "se souvenir de"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine", "With un or une, since l' hides it"],
        ["plural", "must", "pack:plural", "Only when not just -s: chevaux, yeux"],
        ["partner", "more", "pack:feminine|masculine", "acteur, actrice"],
        ["exception", "more", "rule", "le héros but l'heure"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "heureux, heureuse"],
        ["short", "must", "pack:masculine singular before a vowel", "bel, nouvel, vieil"],
        ["plurals", "more", "pack:masculine plural", "Only when not just -s"],
        ["position", "must", "ai", "Short common ones go before the noun"],
        ["compare", "more", "pack:comparative", "meilleur, pire"]
      ],
      "other": [["mood", "must", "ai", "pour que, bien que + subjunctive"], ["contracts", "must", "rule", "au, du, aux, des"]]
    },
    "it": {
      "verb": [
        ["type", "must", "rule", "Regular, -isc- (capisco), or irregular and how"],
        ["present", "must", "pack:first-person singular present", "io"],
        ["participle", "must", "pack:past participle", "With its helper: ho preso, sono andato"],
        ["auxiliary", "must", "pack:auxiliary", "avere or essere"],
        ["subjunctive", "must", "pack:present subjunctive (io)", "che io faccia"],
        ["past", "more", "pack:first-person singular past historic", "Read in books, spoken in the south"],
        ["future", "more", "form:first-person singular future", "Only when irregular: andrò"],
        ["preposition", "must", "ai", "pensare a, cominciare a"],
        ["reflexive", "more", "ai", "alzarsi"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine", "With its article, lo and l' included"],
        ["plural", "must", "pack:plural", "gli amici, le amiche; l'uovo, le uova"],
        ["partner", "more", "pack:feminine|masculine", "attore, attrice"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "Four endings or two (grande)"],
        ["plurals", "must", "pack:masculine plural|plural", "bianchi, bianche"],
        ["short", "must", "rule", "bel, quel, buon"],
        ["compare", "more", "pack:comparative", "migliore, peggiore"]
      ],
      "other": [["contracts", "must", "rule", "nel, della, sul"], ["mood", "must", "ai", "benché, prima che + subjunctive"]]
    },
    "pt": {
      "verb": [
        ["type", "must", "rule", "Regular or irregular and how"],
        ["present", "must", "pack:first-person singular present", "eu"],
        ["past", "must", "pack:first-person singular preterite", "eu and ele/você"],
        ["subjunctive", "must", "pack:present subjunctive (eu)", "que eu faça"],
        ["participle", "must", "pack:past participle", "Both when there are two: pago, pagado"],
        ["gerund", "must", "form:gerund of", "estou falando"],
        ["future_subjunctive", "more", "form:first/third-person singular future subjunctive", "Everyday in Brazil: quando eu for"],
        ["preposition", "must", "ai", "gostar de, precisar de"],
        ["reflexive", "more", "ai", "lembrar-se de"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine", "With o or a"],
        ["plural", "must", "pack:plural", "-ão goes three ways: pães, mãos, corações; animal, animais"],
        ["partner", "more", "pack:feminine|masculine", "ator, atriz"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "bom, boa"],
        ["plurals", "must", "pack:plural", "fácil, fáceis"],
        ["ser_estar", "must", "ai", "ser or estar when the meaning changes"],
        ["compare", "more", "pack:comparative", "Only when irregular: melhor"]
      ],
      "other": [["contracts", "must", "rule", "no, da, pelo"], ["mood", "must", "ai", "para que, embora + subjunctive"]]
    },
    "ca": {
      "verb": [
        ["type", "must", "rule", "Regular, -eix- (serveixo), or irregular and how"],
        ["present", "must", "pack:first-person singular present", "jo"],
        ["participle", "must", "pack:past participle", "he fet"],
        ["subjunctive", "must", "pack:present subjunctive (jo)", "que jo faci"],
        ["gerund", "must", "form:gerund of", "estic fent"],
        ["past", "more", "pack:first-person singular preterite", "Written only: speech says vaig fer, the same for every verb"],
        ["preposition", "must", "ai", "pensar en"],
        ["reflexive", "more", "ai", "anar-se'n"]
      ],
      "noun": [
        ["article", "must", "words:masculine|feminine", "With its article, since l' hides it"],
        ["plural", "must", "pack:plural", "-a to -es, and germà, germans"],
        ["partner", "more", "pack:feminine|masculine", "actor, actriu"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "blau, blava"],
        ["plurals", "must", "pack:masculine plural|masculine feminine plural|feminine plural", "blaus, blaves"],
        ["short", "more", "ai", "bon, before a noun"]
      ],
      "other": [["contracts", "must", "rule", "al, del, pel"], ["usage", "more", "ai", "per or per a"]]
    },
    "en": {
      "verb": [
        ["type", "must", "rule", "Regular or irregular"],
        ["past", "must", "pack:past", "went"],
        ["participle", "must", "pack:past participle", "gone"],
        ["transitive", "must", "page", "Whether it needs an object"],
        ["preposition", "must", "ai", "What follows: enjoy doing, want to do, listen to"],
        ["third_person", "more", "form:third-person singular", "Only when the spelling changes: goes, tries"]
      ],
      "noun": [
        ["countable", "must", "page", "Decides a, many and much. The learner's dictionaries mark every noun"],
        ["plural", "must", "pack:plural", "Only when irregular: children"],
        ["preposition", "more", "ai", "a reason for"]
      ],
      "adj": [
        ["compare", "must", "pack:comparative", "better, best; happier; or with more"],
        ["preposition", "must", "ai", "good at, afraid of"],
        ["position", "more", "ai", "asleep, alone: never before the noun"]
      ],
      "other": [["usage", "must", "ai", "The mix-up learners make: since or for"]]
    },
    "ru": {
      "verb": [
        ["aspect", "must", "words:imperfective|perfective", "In plain words: going on or repeated; done once"],
        ["aspect_partner", "must", "pack:perfective|imperfective", "Verbs are learned in pairs"],
        ["present", "must", "form:first-person singular", "я and ты with stress: from these two all forms and the stress pattern follow. For a perfective they mean the future"],
        ["past", "must", "form:masculine singular past", "Only when irregular or the stress moves: шёл, шла"],
        ["case", "must", "ai", "помогать + dative, ждать + genitive"],
        ["command", "more", "form:second-person singular imperative", "пиши, дай"]
      ],
      "noun": [
        ["gender", "must", "words:masculine|feminine|neuter|masculine inanimate|masculine animate|feminine inanimate|neuter inanimate|feminine animate", "Said clearly for words in -ь"],
        ["genitive", "must", "pack:genitive", "Shows the pattern, the stress and a dropped vowel: день, дня"],
        ["plural", "must", "pack:nominative plural", "With stress: города"],
        ["animate", "more", "words:animate|inanimate|masculine animate|masculine inanimate", "Changes the accusative"],
        ["plurals", "more", "pack:genitive plural", "After many and five: лет, книг"]
      ],
      "adj": [
        ["feminine", "must", "form:feminine", "With the neuter and plural when they are irregular"],
        ["compare", "must", "pack:comparative", "лучше, дороже"],
        ["short", "more", "form:short", "готов, готова"]
      ],
      "other": [["case", "must", "page", "без + genitive; в + two cases with two meanings"]]
    },
    "ja": {
      "verb": [
        ["group", "must", "words:transitive godan|intransitive godan|transitive ichidan|intransitive ichidan|ichidan|godan", "Group 1 (u), 2 (ru) or irregular: every ending depends on it. 帰る looks like group 2 but isn't"],
        ["te", "must", "rule", "Most-used form; follows from the group"],
        ["polite", "must", "rule", "The -masu form"],
        ["negative", "must", "rule", "-nai"],
        ["transitive", "must", "words:transitive godan|intransitive godan|transitive ichidan|intransitive ichidan", "With を or が"],
        ["pair", "more", "page", "開ける / 開く"]
      ],
      "noun": [
        ["counter", "must", "pack:counter", "本 with 冊: most nouns only when it isn't つ"],
        ["usage", "more", "ai", "Whether it makes a verb with する, or a polite お / ご form"]
      ],
      "adj": [
        ["type", "must", "rule", "い-adjective or な-adjective: きれい is な"],
        ["linking", "must", "pack:adnominal", "静かな before a noun"],
        ["past", "must", "rule", "With the negative: 高かった, 高くない; いい, よかった"],
        ["adverb", "more", "pack:adverbial", "早く"]
      ],
      "other": [["usage", "must", "ai", "What it is joined to and what it marks"]]
    },
    "zh": {
      "verb": [
        ["splits", "must", "ai", "见面, 睡觉: other words go inside, and no object after"],
        ["transitive", "must", "ai", "Needs an object or not"],
        ["complement", "more", "ai", "看见, 听懂, 做完"],
        ["double", "more", "ai", "看看"]
      ],
      "noun": [
        ["measure", "must", "pack:classifier", "Can't count without it: 一本书. 个 is said too"],
        ["usage", "more", "ai", "The verb it goes with"]
      ],
      "adj": [
        ["degree", "must", "rule", "Used with 很, no 是: 他很高"],
        ["double", "more", "ai", "高高, 干干净净"]
      ],
      "other": [["position", "must", "ai", "Where it stands: 也, 都 and 就 before the verb"]]
    },
    "ko": {
      "verb": [
        ["type", "must", "words:irregular", "Regular or irregular and how: ㅂ to 우, ㄷ to ㄹ, 르"],
        ["polite", "must", "rule", "들어요: the everyday form"],
        ["past", "must", "rule", "들었어요"],
        ["before_noun", "must", "rule", "듣는"],
        ["particle", "must", "ai", "을/를, 이/가 or 에: 이 되다"],
        ["linking", "more", "pack:sequential", "들으니"]
      ],
      "noun": [
        ["counter", "must", "pack:counter", "권, 마리, 명"],
        ["hanja", "more", "reading", "Links word families"],
        ["usage", "more", "ai", "Whether it makes a verb with 하다"]
      ],
      "adj": [
        ["type", "must", "words:irregular", "It conjugates like a verb; irregular and how"],
        ["polite", "must", "rule", "추워요"],
        ["before_noun", "must", "rule", "추운"]
      ],
      "other": [["usage", "must", "ai", "What it attaches to"]]
    },
    "fa": {
      "verb": [
        ["present_stem", "must", "pack:present stem", "Often nothing like the infinitive: کردن, کن"],
        ["past_stem", "must", "rule", "The infinitive without ـن"],
        ["present", "must", "rule", "می‌کنم"],
        ["parts", "must", "ai", "For two-word verbs: which part changes"],
        ["preposition", "must", "ai", "از, به, با"],
        ["subjunctive", "more", "rule", "بکنم"]
      ],
      "noun": [
        ["plural", "must", "pack:plural", "ها works for all; ان and Arabic plurals: کتب"],
        ["usage", "more", "ai", "The spoken form when it differs: خانه, خونه"]
      ],
      "adj": [
        ["compare", "must", "pack:comparative", "بهتر, بهترین"],
        ["linking", "more", "rule", "After its noun, joined by -e"]
      ],
      "other": [["usage", "must", "ai", "What follows, and the spoken form"]]
    },
    "hi": {
      "verb": [
        ["ne", "must", "ai", "Whether the doer takes ने in the finished past"],
        ["past", "must", "form:perfective", "Irregular only in a few: किया, दिया, लिया, पिया, गया"],
        ["present", "must", "rule", "करता / करती"],
        ["preposition", "must", "ai", "से मिलना, को पसंद होना"],
        ["pair", "more", "ai", "The making-someone-do partner: देखना, दिखाना"]
      ],
      "noun": [
        ["gender", "must", "words:masculine|feminine", "Adjectives and verbs match it; can't be guessed"],
        ["plural", "must", "form:direct plural|plural", "लड़के, किताबें, or unchanged"],
        ["oblique", "must", "form:oblique", "Before में, को, से: लड़के, लड़कों"]
      ],
      "adj": [
        ["agrees", "must", "rule", "-ा changes (बड़ा, बड़े, बड़ी); others never"],
        ["compare", "more", "rule", "से बड़ा"]
      ],
      "other": [["oblique", "must", "rule", "Postpositions change the noun before them"]]
    },
    "tl": {
      "verb": [
        ["root", "must", "root", "kain in kumain"],
        ["focus", "must", "words:actor focus|object focus|locative focus|benefactive focus|directional focus|instrument focus", "Which part of the sentence gets ang: the doer, the thing"],
        ["affix", "must", "words:affix -um-|affix mag-|affix ma-|affix -in|affix -an|affix man-|affix i-|affix um-|affix -hin", "Tells the pattern"],
        ["done", "must", "pack:complete", "kumain"],
        ["doing", "must", "pack:progressive", "kumakain"],
        ["will", "must", "pack:contemplative", "kakain"],
        ["other_focus", "more", "pack:object focus|actor focus|locative focus|benefactive focus|directional focus", "kainin"]
      ],
      "noun": [
        ["root", "more", "root", "For words made with affixes"],
        ["partner", "more", "pack:feminine|masculine", "Loans such as Pilipino, Pilipina"]
      ],
      "adj": [
        ["linking", "must", "rule", "na or -ng between it and the noun"],
        ["plural", "must", "pack:plural", "magaganda"],
        ["compare", "more", "rule", "mas, pinaka-, napaka-"]
      ],
      "other": [["usage", "must", "ai", "ang, ng, sa forms"]]
    },
    "ceb": {
      "verb": [
        ["root", "must", "rule", "kaon in mokaon"],
        ["focus", "must", "rule", "Which part of the sentence gets ang"],
        ["will", "must", "pack:actor focus", "mokaon, the doer's form; its past beside it"],
        ["other_focus", "must", "pack:object focus|local focus|instrument focus", "kan-on, gikaon"],
        ["type", "more", "words:stative|mutual action", "A state, or something done to each other"]
      ],
      "noun": [["usage", "more", "ai", "Plural with mga; the verb made from it"]],
      "adj": [
        ["compare", "must", "rule", "mas, kaayo, pinaka-"],
        ["linking", "must", "rule", "nga or -ng between it and the noun"]
      ],
      "other": [["usage", "must", "ai", "ang, sa, og forms"]]
    },
    "th": {
      "verb": [
        ["transitive", "must", "ai", "Needs an object or not"],
        ["complement", "must", "ai", "The result word: นอนหลับ, มองเห็น"],
        ["noun_from", "more", "pack:abstract-noun", "การ + verb"],
        ["register", "must", "ai", "กิน everyday, ทาน polite, รับประทาน formal"]
      ],
      "noun": [
        ["measure", "must", "pack:classifier", "Needed to count: หมาสองตัว"],
        ["register", "more", "ai", "Everyday or formal"]
      ],
      "adj": [
        ["degree", "must", "rule", "Works as a verb by itself, no เป็น; after its noun"],
        ["noun_from", "more", "pack:abstract-noun", "ความ + adjective"]
      ],
      "other": [["usage", "must", "ai", "Where it stands in the sentence"]]
    },
    "la": {
      "verb": [
        ["parts", "must", "pack:present infinitive|perfect active|supine", "amō, amāre, amāvī, amātum: every form is built on these"],
        ["conjugation", "must", "words:first conjugation|second conjugation|third conjugation|fourth conjugation|irregular conjugation", "Tells the endings"],
        ["type", "must", "words:deponent|semi-deponent|impersonal", "Passive in form, active in meaning: only when so"],
        ["case", "must", "ai", "parēre + dative, ūtī + ablative"]
      ],
      "noun": [
        ["genitive", "must", "pack:genitive", "rēx, rēgis: gives the stem"],
        ["gender", "must", "words:masculine|feminine|neuter", "m., f. or n."],
        ["declension", "must", "words:first declension|second declension|third declension|fourth declension|fifth declension", "Tells the endings"]
      ],
      "adj": [
        ["feminine", "must", "pack:feminine", "bonus, bona, bonum"],
        ["neuter", "must", "pack:neuter", "bonum"],
        ["compare", "more", "pack:comparative", "melior, optimus"]
      ],
      "other": [["case", "must", "page", "ad + accusative, cum + ablative"]]
    }
  }
};
