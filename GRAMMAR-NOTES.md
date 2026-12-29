# Grammar notes on the vocab cards

Design, not built yet (step 4 waits for the owner's yes). Branch `grammar-notes`. The table the app, the Wiktionary reader
and the AI prompt all use is `web/js/grammarfields.js`; the tables below are written from it by
`python tools/grammar_notes.py`. Change the table, never the text between the markers.

## Today: why it has no rhyme or reason

The installed dictionary file already knows most of the facts. The word popup shows them. **Saving the word throws them
away.** `vocabFromDefinition` (web/js/languages.js) puts only these in the card's `notes`, joined with " · ": the reading,
the dictionary form when the saved word is another form, which form it is, the root, the fuller meaning, the part of speech,
a dialect note. The popup's `grammar` and `forms` (yo form, past, participle, subjunctive, gender, plural) are never copied.

So the notes depend on which form happened to be tapped, not on the word. Real output of that code (9803cdaac):

| Saved word | Grammar notes it gets | What the popup knew and dropped |
|---|---|---|
| hecho | Dictionary form: hacer · past participle of hacer · verb | hago, hice, haga, hiciera |
| tuvo | Dictionary form: tener · third-person singular preterite indicative of tener · verb | tengo, tuve, tenido, tenga, tuviera |
| tener | verb | the same five |
| agua | noun | feminine |

"Past participle" shows on hecho only because hecho **is** one. Nothing says irregular anywhere.

Each way in also differs: **Add words** writes only which form it is, when it is one, and the fuller meaning; **Ask by voice** the
reading and part of speech; an **AI** lookup has no forms at all; a word typed in **Conversation** has empty notes; **DLI and class
words** carry the teacher's text; an **Anki** import carries the card's own grammar line.

**Stored:** `vocab.notes`, one plain text for auto text and the person's own words together, so today nobody can tell them
apart. `memo` is Memorization notes. **Sync:** both go in library.json, the newer record wins whole; a field an older app doesn't
send is kept (COALESCE in app/sync/engine.py, `??` in mobile/src/js/sync.js). **Export:** the Anki card's grammar line and
first "Note:" are cut out of `notes` (app/exporters.py, mobile/src/js/shared-logic.js), and read back by the two-way sync
(app/anki_sync.py, mobile/src/js/anki-sync.js). **Versions:** everything in web/js is shared by the computer app, Android, iPhone and
web app; storing, syncing and exporting exist twice (Python and mobile/src/js) and must change together.

## The design

1. **One order, always.** First what this form is, in plain words, only when the card holds another form: "he, she or you
   (usted) wanted", "past of querer". Then a heading: "Irregular verb", "Feminine noun", "Verb, form I". Then the "at once"
   rows. The rest under More. Type, form and gender are read in the heading, not repeated as rows.
2. **Irregular says how**, with the changed letters bold: "Irregular: ends in -go with I, past changes: tuv-". A change of spelling
   only (busqué, saqué) is called regular with a spelling change, as grammars do.
3. **Unknown rows aren't shown.** Editing shows them empty, to fill in.
4. **Kept apart.** Facts go in a field of their own (`grammar`, small JSON: the word, the kind, each fact with who said it: wiki, AI
   or you). `notes` stays the person's. Old auto text is replaced only if it is, letter for letter, what the old code
   writes for that word; anything else stays.
5. **Older apps** don't know the field, leave it out, and the newer ones keep theirs, as was done for card pictures.
6. **Wiki first.** From the installed file, with no request at all. The AI gets only what is missing, with the card's
   sentence and meaning. The AI's facts say "AI", small. What a person typed is never changed by either.
7. **Credit:** "Wiktionary, CC BY-SA" under the facts.

**How irregular is found (Spanish).** The file lists every form of a verb. The regular forms are built from the infinitive and
compared; what differs names the pattern (e to ie, o to ue, e to i, -go, -zco, a changed past (tuv-), future stem, participle). No list
to keep by hand and no guess: a verb whose forms aren't in the file says nothing.

## The facts, by language

"Comes from: file" is the Wiktionary file the app downloads already. "By rule" is worked out from the file's facts.

<!-- tables: start (tools/grammar_notes.py) -->

### Spanish

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular or not, first. Irregular says how: e changes to ie, ends in -go with I, past changes to tuv-. A change of spelling only (busqué) is still regular | by rule |
|  | 2 | Present | at once | yo; also he/she when the stem changes. Shows -go, -zco and the stem change | file |
|  | 3 | Past | at once | yo and he/she: the strong pasts (tuve) and e to i (pidió) show only here | file |
|  | 4 | Subjunctive | at once | Used in wishes, doubts and polite commands; the other persons follow from it | file |
|  | 5 | Past participle | at once | Needed for he hablado; the irregular ones (hecho, puesto) must be learned | file |
|  | 6 | -ing form | at once | Needed for estoy hablando; some change (diciendo, durmiendo) | file, form list |
|  | 7 | Goes with | at once | Rarely the same as in English: pensar en, depender de. Left out when there is none | AI or by hand |
|  | 8 | Future | under More | Only when irregular (tendré); the conditional has the same stem | file, form list |
|  | 9 | Imperfect | under More | Only ser, ir and ver are irregular, so only shown there | file, form list |
|  | 10 | Command | under More | Eight common short ones: di, haz, pon, sal, ten, ven, ve, sé | file, form list |
|  | 11 | Past subjunctive | under More | quisiera, tuviera: polite wishes and if-sentences | file |
|  | 12 | With -self | under More | When -se changes the meaning: ir / irse, dormir / dormirse | AI or by hand |
| Noun | 1 | Article | at once | Shown with its article (el, la): the article is what gets learned | file |
|  | 2 | Plural | at once | With its article. Regular ones by rule; luz, luces and la crisis, las crisis need showing | file |
|  | 3 | Watch out | at once | el agua but las aguas; el problema, la mano: where the ending or the article misleads | by rule |
|  | 4 | Male / female | under More | el actor, la actriz; el / la estudiante | file |
| Adjective | 1 | Feminine | at once | Changes or stays (feliz): it must match its noun | file |
|  | 2 | Plurals | at once | Both, with spelling changes (feliz, felices) | file |
|  | 3 | Before a noun | at once | buen, gran, primer: only the few that have one | file |
|  | 4 | Ser or estar | at once | When the meaning changes: es listo is clever, está listo is ready | AI or by hand |
|  | 5 | More, most | under More | Only when irregular: mejor, peor, mayor, menor | file |
|  | 6 | Place | under More | When the place changes the meaning: un gran hombre, un hombre grande | AI or by hand |
| Other words | 1 | What follows | at once | Joining words that take the subjunctive: para que, antes de que, aunque | AI or by hand |
|  | 2 | Made of | at once | al, del, conmigo | by rule |
|  | 3 | How it's used | under More | One line on the mix-up learners make: por or para, muy or mucho | AI or by hand |

### Arabic and its dialects

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Past | at once | The dictionary form, with its vowels | the word itself |
|  | 2 | Present | at once | The middle vowel can't be guessed in form I. A dialect card gives the dialect's own present | file |
|  | 3 | Verbal noun | at once | Can't be guessed in form I; used all the time. Often missing or rare in dialects: then left out | file |
|  | 4 | Verb form | at once | The form number tells the pattern and often the meaning | file |
|  | 5 | Root | at once | Links the word to its family | file |
|  | 6 | Type | at once | Weak, hollow or doubled roots change their letters: said only when so | by rule |
|  | 7 | Goes with | at once | بحث عن, رغب في: changes the meaning, must be learned with the verb | AI or by hand |
|  | 8 | The doer, the done | under More | كاتب, مكتوب: common words of their own | Wiktionary page, not in the file yet |
|  | 9 | Command | under More | For everyday speech, dialects above all | by rule |
| Noun | 1 | Plural | at once | Broken plurals can't be guessed. Learned with the singular from the start | file |
|  | 2 | Gender | at once | Said clearly when the ending misleads: شمس is feminine, خليفة masculine | file |
|  | 3 | Root | at once | Links the word to its family | file |
|  | 4 | Watch out | under More | Plurals of things count as feminine singular; words without tanwin | by rule |
| Adjective | 1 | Feminine | at once | Must match its noun; أحمر, حمراء is not by rule | file |
|  | 2 | Plural | at once | For people: كبار; for things the feminine singular | file |
|  | 3 | More, most | at once | أكبر: bigger, biggest | file |
|  | 4 | Root | under More | Links the word to its family | file |
| Other words | 1 | How it's used | at once | What follows it: أنّ and a noun, أنْ and a verb | AI or by hand |
|  | 2 | How formal | under More | Standard or which dialect, and the other's word | AI or by hand |

### German

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular or irregular, in those words | file |
|  | 2 | He / she | at once | er fährt: the vowel change shows here | file |
|  | 3 | Past | at once | fuhr | file |
|  | 4 | Past participle | at once | Shown as people say it: ist gefahren, hat gegeben | file |
|  | 5 | Helped by | at once | haben or sein: joined to the participle on the card | file |
|  | 6 | Splits up | at once | fängt … an: only when it splits | by rule |
|  | 7 | Goes with | at once | With its case: warten auf + accusative, helfen + dative | AI or by hand |
|  | 8 | With -self | under More | sich freuen | AI or by hand |
|  | 9 | Past subjunctive | under More | wäre, käme, könnte | file |
| Noun | 1 | Article | at once | As der, die or das | file |
|  | 2 | Plural | at once | Can't be guessed: Häuser, Hunde, Frauen | file |
|  | 3 | Genitive | under More | des Hauses | file |
|  | 4 | Watch out | at once | der Herr, den Herrn: only the nouns that add -n | file |
| Adjective | 1 | More, most | at once | With the superlative: besser, am besten; älter | file |
|  | 2 | Goes with | at once | stolz auf, zufrieden mit | AI or by hand |
|  | 3 | Watch out | under More | dunkel, dunkle; hoch, hohe | by rule |
| Other words | 1 | Takes | at once | mit + dative, für + accusative, in + both | Wiktionary page, not in the file yet |
|  | 2 | What follows | at once | Sends the verb to the end: weil, dass, wenn | by rule |

### French

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular -er, -ir, -re, or irregular and how | by rule |
|  | 2 | Present | at once | je and nous (nous when the stem changes) | file, form list |
|  | 3 | Past participle | at once | With its helper: j'ai pris, je suis allé | file, form list |
|  | 4 | Helped by | at once | avoir or être | Wiktionary page, not in the file yet |
|  | 5 | Subjunctive | at once | que je fasse | file |
|  | 6 | Future | under More | Only when irregular: j'irai | file, form list |
|  | 7 | Goes with | at once | penser à, parler de | AI or by hand |
|  | 8 | With -self | under More | se souvenir de | AI or by hand |
| Noun | 1 | Article | at once | With un or une, since l' hides it | file |
|  | 2 | Plural | at once | Only when not just -s: chevaux, yeux | file |
|  | 3 | Male / female | under More | acteur, actrice | file |
|  | 4 | Watch out | under More | le héros but l'heure | by rule |
| Adjective | 1 | Feminine | at once | heureux, heureuse | file |
|  | 2 | Before a noun | at once | bel, nouvel, vieil | file |
|  | 3 | Plurals | under More | Only when not just -s | file |
|  | 4 | Place | at once | Short common ones go before the noun | AI or by hand |
|  | 5 | More, most | under More | meilleur, pire | file |
| Other words | 1 | What follows | at once | pour que, bien que + subjunctive | AI or by hand |
|  | 2 | Made of | at once | au, du, aux, des | by rule |

### Italian

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular, -isc- (capisco), or irregular and how | by rule |
|  | 2 | Present | at once | io | file |
|  | 3 | Past participle | at once | With its helper: ho preso, sono andato | file |
|  | 4 | Helped by | at once | avere or essere | file |
|  | 5 | Subjunctive | at once | che io faccia | file |
|  | 6 | Past | under More | Read in books, spoken in the south | file |
|  | 7 | Future | under More | Only when irregular: andrò | file, form list |
|  | 8 | Goes with | at once | pensare a, cominciare a | AI or by hand |
|  | 9 | With -self | under More | alzarsi | AI or by hand |
| Noun | 1 | Article | at once | With its article, lo and l' included | file |
|  | 2 | Plural | at once | gli amici, le amiche; l'uovo, le uova | file |
|  | 3 | Male / female | under More | attore, attrice | file |
| Adjective | 1 | Feminine | at once | Four endings or two (grande) | file |
|  | 2 | Plurals | at once | bianchi, bianche | file |
|  | 3 | Before a noun | at once | bel, quel, buon | by rule |
|  | 4 | More, most | under More | migliore, peggiore | file |
| Other words | 1 | Made of | at once | nel, della, sul | by rule |
|  | 2 | What follows | at once | benché, prima che + subjunctive | AI or by hand |

### Brazilian Portuguese

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular or irregular and how | by rule |
|  | 2 | Present | at once | eu | file |
|  | 3 | Past | at once | eu and ele/você | file |
|  | 4 | Subjunctive | at once | que eu faça | file |
|  | 5 | Past participle | at once | Both when there are two: pago, pagado | file |
|  | 6 | -ing form | at once | estou falando | file, form list |
|  | 7 | Future subjunctive | under More | Everyday in Brazil: quando eu for | file, form list |
|  | 8 | Goes with | at once | gostar de, precisar de | AI or by hand |
|  | 9 | With -self | under More | lembrar-se de | AI or by hand |
| Noun | 1 | Article | at once | With o or a | file |
|  | 2 | Plural | at once | -ão goes three ways: pães, mãos, corações; animal, animais | file |
|  | 3 | Male / female | under More | ator, atriz | file |
| Adjective | 1 | Feminine | at once | bom, boa | file |
|  | 2 | Plurals | at once | fácil, fáceis | file |
|  | 3 | Ser or estar | at once | ser or estar when the meaning changes | AI or by hand |
|  | 4 | More, most | under More | Only when irregular: melhor | file |
| Other words | 1 | Made of | at once | no, da, pelo | by rule |
|  | 2 | What follows | at once | para que, embora + subjunctive | AI or by hand |

### Catalan

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular, -eix- (serveixo), or irregular and how | by rule |
|  | 2 | Present | at once | jo | file |
|  | 3 | Past participle | at once | he fet | file |
|  | 4 | Subjunctive | at once | que jo faci | file |
|  | 5 | -ing form | at once | estic fent | file, form list |
|  | 6 | Past | under More | Written only: speech says vaig fer, the same for every verb | file |
|  | 7 | Goes with | at once | pensar en | AI or by hand |
|  | 8 | With -self | under More | anar-se'n | AI or by hand |
| Noun | 1 | Article | at once | With its article, since l' hides it | file |
|  | 2 | Plural | at once | -a to -es, and germà, germans | file |
|  | 3 | Male / female | under More | actor, actriu | file |
| Adjective | 1 | Feminine | at once | blau, blava | file |
|  | 2 | Plurals | at once | blaus, blaves | file |
|  | 3 | Before a noun | under More | bon, before a noun | AI or by hand |
| Other words | 1 | Made of | at once | al, del, pel | by rule |
|  | 2 | How it's used | under More | per or per a | AI or by hand |

### English

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular or irregular | by rule |
|  | 2 | Past | at once | went | file |
|  | 3 | Past participle | at once | gone | file |
|  | 4 | Needs an object | at once | Whether it needs an object | Wiktionary page, not in the file yet |
|  | 5 | Goes with | at once | What follows: enjoy doing, want to do, listen to | AI or by hand |
|  | 6 | He / she | under More | Only when the spelling changes: goes, tries | file, form list |
| Noun | 1 | Countable | at once | Decides a, many and much. The learner's dictionaries mark every noun | Wiktionary page, not in the file yet |
|  | 2 | Plural | at once | Only when irregular: children | file |
|  | 3 | Goes with | under More | a reason for | AI or by hand |
| Adjective | 1 | More, most | at once | better, best; happier; or with more | file |
|  | 2 | Goes with | at once | good at, afraid of | AI or by hand |
|  | 3 | Place | under More | asleep, alone: never before the noun | AI or by hand |
| Other words | 1 | How it's used | at once | The mix-up learners make: since or for | AI or by hand |

### Russian

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Going on or done | at once | In plain words: going on or repeated; done once | file |
|  | 2 | Its partner | at once | Verbs are learned in pairs | file |
|  | 3 | Present | at once | я and ты with stress: from these two all forms and the stress pattern follow. For a perfective they mean the future | file, form list |
|  | 4 | Past | at once | Only when irregular or the stress moves: шёл, шла | file, form list |
|  | 5 | Takes | at once | помогать + dative, ждать + genitive | AI or by hand |
|  | 6 | Command | under More | пиши, дай | file, form list |
| Noun | 1 | Gender | at once | Said clearly for words in -ь | file |
|  | 2 | Genitive | at once | Shows the pattern, the stress and a dropped vowel: день, дня | file |
|  | 3 | Plural | at once | With stress: города | file |
|  | 4 | Living or not | under More | Changes the accusative | file |
|  | 5 | Genitive plural | under More | After many and five: лет, книг | file |
| Adjective | 1 | Feminine | at once | With the neuter and plural when they are irregular | file, form list |
|  | 2 | More, most | at once | лучше, дороже | file |
|  | 3 | Short form | under More | готов, готова | file, form list |
| Other words | 1 | Takes | at once | без + genitive; в + two cases with two meanings | Wiktionary page, not in the file yet |

### Japanese

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Verb group | at once | Group 1 (u), 2 (ru) or irregular: every ending depends on it. 帰る looks like group 2 but isn't | file |
|  | 2 | Te-form | at once | Most-used form; follows from the group | by rule |
|  | 3 | Polite form | at once | The -masu form | by rule |
|  | 4 | Negative | at once | -nai | by rule |
|  | 5 | Needs an object | at once | With を or が | file |
|  | 6 | Partner verb | under More | 開ける / 開く | Wiktionary page, not in the file yet |
| Noun | 1 | Counted with | at once | 本 with 冊: most nouns only when it isn't つ | file |
|  | 2 | How it's used | under More | Whether it makes a verb with する, or a polite お / ご form | AI or by hand |
| Adjective | 1 | Type | at once | い-adjective or な-adjective: きれい is な | by rule |
|  | 2 | Joined to a noun | at once | 静かな before a noun | file |
|  | 3 | Past | at once | 高かった; いい, よかった | by rule |
|  | 4 | Negative | at once | 高くない | by rule |
|  | 5 | How it's done | under More | 早く | file |
| Other words | 1 | How it's used | at once | What it is joined to and what it marks | AI or by hand |

### Chinese

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Splits up | at once | 见面, 睡觉: other words go inside, and no object after | AI or by hand |
|  | 2 | Needs an object | at once | Needs an object or not | AI or by hand |
|  | 3 | Common endings | under More | 看见, 听懂, 做完 | AI or by hand |
|  | 4 | Doubled | under More | 看看 | AI or by hand |
| Noun | 1 | Measure word | at once | Can't count without it: 一本书. 个 is said too | file |
|  | 2 | How it's used | under More | The verb it goes with | AI or by hand |
| Adjective | 1 | With 很 | at once | Used with 很, no 是: 他很高 | by rule |
|  | 2 | Doubled | under More | 高高, 干干净净 | AI or by hand |
| Other words | 1 | Place | at once | Where it stands: 也, 都 and 就 before the verb | AI or by hand |

### Korean

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Type | at once | Regular or irregular and how: ㅂ to 우, ㄷ to ㄹ, 르 | file |
|  | 2 | Polite form | at once | 들어요: the everyday form | by rule |
|  | 3 | Past | at once | 들었어요 | by rule |
|  | 4 | Before a noun | at once | 듣는 | by rule |
|  | 5 | Marked with | at once | 을/를, 이/가 or 에: 이 되다 | AI or by hand |
|  | 6 | Joined to a noun | under More | 들으니 | file |
| Noun | 1 | Counted with | at once | 권, 마리, 명 | file |
|  | 2 | Chinese characters | under More | Links word families | file |
|  | 3 | How it's used | under More | Whether it makes a verb with 하다 | AI or by hand |
| Adjective | 1 | Type | at once | It conjugates like a verb; irregular and how | file |
|  | 2 | Polite form | at once | 추워요 | by rule |
|  | 3 | Before a noun | at once | 추운 | by rule |
| Other words | 1 | How it's used | at once | What it attaches to | AI or by hand |

### Persian

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Present stem | at once | Often nothing like the infinitive: کردن, کن | file |
|  | 2 | Past stem | at once | The infinitive without ـن | by rule |
|  | 3 | Present | at once | می‌کنم | by rule |
|  | 4 | Main parts | at once | For two-word verbs: which part changes | AI or by hand |
|  | 5 | Goes with | at once | از, به, با | AI or by hand |
|  | 6 | Subjunctive | under More | بکنم | by rule |
| Noun | 1 | Plural | at once | ها works for all; ان and Arabic plurals: کتب | file |
|  | 2 | How it's used | under More | The spoken form when it differs: خانه, خونه | AI or by hand |
| Adjective | 1 | More, most | at once | بهتر, بهترین | file |
|  | 2 | Joined to a noun | under More | After its noun, joined by -e | by rule |
| Other words | 1 | How it's used | at once | What follows, and the spoken form | AI or by hand |

### Hindi

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Past with ने | at once | Whether the doer takes ने in the finished past | AI or by hand |
|  | 2 | Past | at once | Irregular only in a few: किया, दिया, लिया, पिया, गया | file, form list |
|  | 3 | Present | at once | करता / करती | by rule |
|  | 4 | Goes with | at once | से मिलना, को पसंद होना | AI or by hand |
|  | 5 | Partner verb | under More | The making-someone-do partner: देखना, दिखाना | AI or by hand |
| Noun | 1 | Gender | at once | Adjectives and verbs match it; can't be guessed | file |
|  | 2 | Plural | at once | लड़के, किताबें, or unchanged | file, form list |
|  | 3 | Before a small word | at once | Before में, को, से: लड़के, लड़कों | file, form list |
| Adjective | 1 | Changes with the noun | at once | -ा changes (बड़ा, बड़े, बड़ी); others never | by rule |
|  | 2 | More, most | under More | से बड़ा | by rule |
| Other words | 1 | Before a small word | at once | Postpositions change the noun before them | by rule |

### Tagalog

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Root | at once | kain in kumain | file |
|  | 2 | ang goes with | at once | Which part of the sentence gets ang: the doer, the thing | file |
|  | 3 | Prefix or ending | at once | Tells the pattern | file |
|  | 4 | Done | at once | kumain | file |
|  | 5 | Doing | at once | kumakain | file |
|  | 6 | Not yet begun | at once | kakain | file |
|  | 7 | With another ang | under More | kainin | file |
| Noun | 1 | Root | under More | For words made with affixes | file |
|  | 2 | Male / female | under More | Loans such as Pilipino, Pilipina | file |
| Adjective | 1 | Joined to a noun | at once | na or -ng between it and the noun | by rule |
|  | 2 | Plural | at once | magaganda | file |
|  | 3 | More, most | under More | mas, pinaka-, napaka- | by rule |
| Other words | 1 | How it's used | at once | ang, ng, sa forms | AI or by hand |

### Bisaya

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Root | at once | kaon in mokaon | by rule |
|  | 2 | ang goes with | at once | Which part of the sentence gets ang | by rule |
|  | 3 | Not yet begun | at once | mokaon, the doer's form; its past beside it | file |
|  | 4 | Done | at once | mikaon: the doer's past form | file |
|  | 5 | With another ang | at once | kan-on, gikaon | file |
|  | 6 | Type | under More | A state, or something done to each other | file |
| Noun | 1 | How it's used | under More | Plural with mga; the verb made from it | AI or by hand |
| Adjective | 1 | More, most | at once | mas, kaayo, pinaka- | by rule |
|  | 2 | Joined to a noun | at once | nga or -ng between it and the noun | by rule |
| Other words | 1 | How it's used | at once | ang, sa, og forms | AI or by hand |

### Thai

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Needs an object | at once | Needs an object or not | AI or by hand |
|  | 2 | Common endings | at once | The result word: นอนหลับ, มองเห็น | AI or by hand |
|  | 3 | As a noun | under More | การ + verb | file |
|  | 4 | How formal | at once | กิน everyday, ทาน polite, รับประทาน formal | AI or by hand |
| Noun | 1 | Measure word | at once | Needed to count: หมาสองตัว | file |
|  | 2 | How formal | under More | Everyday or formal | AI or by hand |
| Adjective | 1 | With 很 | at once | Works as a verb by itself, no เป็น; after its noun | by rule |
|  | 2 | As a noun | under More | ความ + adjective | file |
| Other words | 1 | How it's used | at once | Where it stands in the sentence | AI or by hand |

### Latin (reading)

| Kind | # | Field | Shown | Why a learner needs it | Comes from |
|---|---|---|---|---|---|
| Verb | 1 | Main parts | at once | amō, amāre, amāvī, amātum: every form is built on these | file |
|  | 2 | Conjugation | at once | Tells the endings | file |
|  | 3 | Type | at once | Passive in form, active in meaning: only when so | file |
|  | 4 | Takes | at once | parēre + dative, ūtī + ablative | AI or by hand |
| Noun | 1 | Genitive | at once | rēx, rēgis: gives the stem | file |
|  | 2 | Gender | at once | m., f. or n. | file |
|  | 3 | Declension | at once | Tells the endings | file |
| Adjective | 1 | Feminine | at once | bonus, bona, bonum | file |
|  | 2 | Neuter | at once | bonum | file |
|  | 3 | More, most | under More | melior, optimus | file |
| Other words | 1 | Takes | at once | ad + accusative, cum + ablative | Wiktionary page, not in the file yet |

<!-- tables: end -->

## What the installed files hold (first count)

The commonest words of each kind in the app's own common-word lists: 50 for Spanish, 20 for the others. It counts whether the file has
the fact, **not** whether it is right; the check against a second source belongs to step 4. The files leave out regular plurals
and feminines, so those rows look low although the rule fills them.

| Language | Verb | Noun | Adjective |
|---|---|---|---|
| Spanish | present 49, past 49, subjunctive 49, past participle 49, -ing form 49 (of 50) | gender 48, plural 2 (of 50) | feminine 27, plurals 22, before a noun 2 (of 50) |
| Arabic and its dialects | present 18, verbal noun 18, verb form 18, root 18 (of 20) | plural 15, gender 20, root 19 (of 20) | feminine 14, plural 13, compared 3 (of 20) |
| German | type 15, he / she 20, past 20, past participle 20, helper verb 18 (of 20) | gender 19, plural 12, watch out 0 (of 20) | compared 12 (of 20) |
| French | present 6, past participle 16, subjunctive 19 (of 20) | gender 18, plural 0 (of 20) | feminine 13, before a noun 1 (of 20) |
| Italian | present 19, past participle 17, helper verb 6, subjunctive 19 (of 20) | gender 20, plural 14 (of 20) | feminine 11, plurals 15 (of 20) |
| Brazilian Portuguese | present 18, past 18, subjunctive 18, past participle 18, -ing form 18 (of 20) | gender 19, plural 0 (of 20) | feminine 8, plurals 5 (of 20) |
| Catalan | present 20, past participle 20, subjunctive 20, -ing form 20 (of 20) | gender 20, plural 6 (of 20) | feminine 13, plurals 18 (of 20) |
| English | past 9, past participle 7 (of 20) | plural 2 (of 20) | compared 9 (of 20) |
| Russian | aspect 17, aspect partner 14, present 17, past 17 (of 20) | gender 20, genitive 15, plural 14 (of 20) | feminine 11, compared 8 (of 20) |
| Japanese | verb group 7, needs an object 6 (of 20) | counted with 0 (of 20) | joined to a noun 8 (of 20) |
| Chinese | - | measure word 2 (of 20) | - |
| Korean | type 0 (of 20) | counted with 0 (of 20) | type 3 (of 20) |
| Persian | present stem 14 (of 20) | plural 11 (of 20) | compared 7 (of 20) |
| Hindi | past 20 (of 20) | gender 18, plural 19, before a small word 19 (of 20) | - |
| Tagalog | root 16, focus 11, prefix or ending 11, done 9, doing 13, not yet begun 13 (of 20) | - | plural 4 (of 20) |
| Bisaya | not yet begun 17, other focus forms 16 (of 20) | - | - |
| Thai | - | measure word 1 (of 20) | - |
| Latin (reading) | main parts 20, conjugation 8, type 0 (of 20) | genitive 18, gender 20, declension 19 (of 20) | feminine 14, neuter 18 (of 20) |

**Good enough to fill from the wiki alone:** Spanish, Portuguese, Italian and Catalan verbs; German verbs; Standard Arabic; Russian;
Latin; gender in every language that has it. **Partly:** German plurals (12 of 20), French (past tense helper missing), Persian, Hindi, Tagalog, Bisaya,
Japanese (verb group found for 7 of 20), English (countable or not isn't in the file). **Thin:** Chinese measure words (2 of 20), Thai
classifiers (1 of 20), Korean counters and irregular marks, Arabic dialect verbal nouns and plurals. **Nowhere in the files:** which
preposition a verb takes, ser or estar, Chinese splitting verbs, the case a German or Russian verb takes.

## Sources

Read for this table, unless marked:

- **Spanish:** Instituto Cervantes, Plan Curricular, grammar inventory A1-A2 and B1-B2 (irregular present, past, participles; el
  before stressed a; present subjunctive at B1 and how its irregular forms are grouped; verbs with a fixed preposition; ser and
  estar with a change of meaning at B2). RAE, Diccionario panhispánico de dudas: agua, hablar (seen through search, the site refuses
  automatic reading). Wikipedia, Spanish irregular verbs (the patterns; spelling changes aren't irregular).
- **Arabic:** Wikipedia, Arabic verbs (form I present vowel and verbal noun must be memorised). Georgetown, Al-Kitaab Part One, introduction
  (plurals and verb patterns taught early; Standard, Egyptian and Levantine side by side). University of Oregon, Introduction to
  Arabic: the b- present of the dialects (search summary).
- **German:** Goethe-Institut, Wortliste Zertifikat B1: "das Haus, ¨-er", "fahren, fährt, fuhr, ist/hat". Exactly these fields.
- **French:** Kwiziq grammar lists A1 and A2 (helper verb, irregular participles, feminines). **Italian:** University of Iowa,
  D'accordo; Victoria Department of Education (search summaries).
- **Portuguese:** Wikipedia, Portuguese verb conjugation; Whitlam, Modern Brazilian Portuguese Grammar (contents only).
  **Catalan:** Wikipedia, Catalan verbs.
- **English:** Cambridge Dictionary blog on [C], [U], [T], [I].
- **Russian:** University of Kansas, Mezhdunami (the я form and one other give the stress pattern); Cornell and Harvard aspect lists (search
  summaries); Wikibooks on aspect pairs.
- **Japanese:** Tofugu on verb groups. **Chinese:** Chinese Grammar Wiki A2 list and its page on separable verbs; Oxford CTCFL on measure
  words (search summaries). **Korean:** How to Study Korean, irregulars (search summary).
- **Persian:** University of Texas, Persian Online; Wikipedia, Persian verbs. **Hindi:** Snell, Skeleton Grammar (direct and oblique nouns,
  verbs marked N for ने). **Tagalog, Bisaya, Thai:** Wikipedia grammars; Bunye and Yap, Cebuano Grammar Notes (search summary).
- **Latin:** Dickinson College Commentaries, core vocabulary: "agō agere ēgī āctum", "ager agrī m.", "+acc.".

**Weakest:** Thai, Catalan, Bisaya, Italian and Portuguese rest on encyclopedias or summaries, and which facts to show is partly my own
judgement. A teacher's look would help there first.
