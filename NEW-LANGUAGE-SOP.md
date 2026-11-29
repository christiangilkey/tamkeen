# Adding a new study language to Tamkeen: the full SOP

Written 2026-11-28 from the code, the git history and the notes of the chats that added the 18 languages
Tamkeen teaches today (`es ar fr ja zh ru it tl pt ca ceb th de fa hi ko la en`, plus five Arabic dialects).
Every chat that adds a language reads this first, follows it in order, and adds what it learns to it.

**In plain words (for the owner).** A "language" in Tamkeen is not one thing: it is about 30 small lists
spread over the app (its name, how its words are cut apart, which dictionary it uses, which voice reads
it, which news sites and YouTube searches it gets, the Muffles' lines in the village...), plus four big
pieces of content that take days each (the word dictionary, the 3,000 Frequency words, the grammar course
and the translations of the new on-screen text). This SOP lists every one of them in the order they have to
be done, what has to be found out about the language first, what went wrong last time, and which data we
may and may not use now that Tamkeen will be a paid app.

Related briefs that go deeper on one piece (read them when you reach that step):
- `tools/course/README.md`, `tools/course/LANGUAGES.md`, `tools/course/FREQUENCY-3000.md`, `tools/course/SOURCES.md`
  (Frequency words / Basics course). The README is partly out of date: it says 1000 words, leaves out the
  ⟦ ⟧ marks in sentences and still talks of one .ogg per word. This SOP wins where they differ.
- `tools/grammar/README.md`, `tools/grammar/LANGUAGES.md` (grammar courses)
- `tools/dli/DECKS.md`, `tools/dli/ICPT.md` (only if the owner has DLI material for the language)
- `docs/lexicon/README.md`, `web/js/wordlists/README.md`, `licenses/index.json`
- HANDOFF.md sections: "Languages" (~line 198), the Latin section (~6680, the best worked example of a
  study-only language), "Merging the new languages" (~4378), "Basics courses" (~5464), "Arabic dialect
  courses" (~6353), "Course audio packs" (~8976). Line numbers drift: search for the heading.

**Best templates in git** (run `git show --stat <hash>` to see every file touched):

| Language | Commit(s) | Why look at it |
|---|---|---|
| Latin | `803c608a6` (91 files), `70b2a0136` books, `80cef3754` Italian voice | Study-only language (no UI translation); newest, cleanest |
| Korean | `4fea37c5c` (merge `92337b582`) | Study + UI language, readings over words, own word table |
| Hindi | `b9d676321` (merge `45302d2f4`) | New script, romanization rule, sentence-end marks, "heard as Urdu" |
| Persian | `c38affc9f` (merge `adc876279`) | Second right-to-left language, bundled font, Whisper letter fixes |
| German | `75a5f03e7` + `fe5446981` (merge `3929b9ed2`) | Plain Latin-script language with a full UI translation |
| pt, ca, ceb, th | `6221556cc` (292 files) and follow-ups `c3268e1bc`, `44bf151cc`, `a22b9a40e`, `05bd87a8c` | Bisaya: a language Whisper doesn't know; Thai: unspaced script |
| it, tl | `423974067` | Small early additions (14 files) |

---

## Part A. Rules that apply to every step

1. **Licences: nothing non-commercial, ever.** Tamkeen will be a paid subscription app. No data, voice, model,
   corpus or text with a "non-commercial" (NC), "no derivatives" (ND), "all rights reserved", "research only"
   or unclear-for-commercial licence may ship, and none may be used to choose words either. Examples already
   refused: Leipzig corpora (check only, never used to pick words), TED (CC BY-NC-ND), Spoken BNC2014, COCA,
   Tatoeba *recordings* (mostly NC; owner chose none, `b5e690501`), Piper voices for ja/zh/th/hi/ko, Meta MMS
   TTS (CC BY-NC), XTTS (CPML), Living Arabic (removed after a legal review; a test fails on any link to it),
   Vatican News (forbids linking). Tatoeba *text* (CC BY 2.0 FR) is fine.
2. **GPL data stays a separate optional download.** The CAMeL Arabic tables (`ar-msa`, `ar-egy`) and
   `ar-camel-meanings` are GPL v2. They live in `docs/lexicon` with their licence text and are downloaded only
   after the learner agrees. Never bundle a GPL file into the app (`packaging/app.spec`, the phone's `www`),
   never copy GPL code into Tamkeen's code. Any new GPL source follows the same pattern.
3. **ShareAlike carries over.** A file made from CC BY-SA data (Wiktionary, wordfreq, FrequencyWords,
   CC-CEDICT, OpenRussian, JMdict) is itself CC BY-SA 4.0 and says so in `docs/lexicon/index.json`. That is
   fine for a paid app (the licence covers the data file, not the app) as long as the credit is shown.
4. **When in doubt, ask the owner** through the main chat, with the licence quoted and a recommendation.
   Precedents he OK'd: OpenRussian, the Thai National Corpus counts (no official terms), deeper Tagalog lists.
5. **New features start as prototypes** (CLAUDE.md). A new language itself has always shipped without a
   prototype gate, but a new *switch or screen* made for it (a new reading mode, a new popup row) goes behind
   `feature("<id>")` in `web/js/prototype.js` until the owner releases it. Ask the main chat whether the new
   language should be hidden from the picker until it is ready.
6. **Files stay LF.** `add_batch.py`, `build_ocr.mjs` and the Write/Edit tools can save CRLF on Windows. Check
   with `git ls-files --eol <files>` before committing.
7. **Commit with explicit paths** (`git commit -- path1 path2`); other chats stage files in the same checkout.
   Never push, tag or release: the main chat ("Temkeen Main Chat") does that. Message it when done (what was
   done, commits, test results, what is unfinished).
8. **Shared files need coordination.** About 30 shared lists get one new entry each. Two chats adding
   languages at the same time clashed on the last line of every list (Persian 42 clashes in 27 files, Hindi
   54 in 30, Korean 70 in 32). Work in your own worktree/branch, add your entry **after `la` and before
   `en`** in every list (the order is tested), and never hand-merge generated files (`tools/i18n/strings.json`,
   `web/i18n/*.json`, `web/js/podcast-picks.js`, `web/js/game/glyphfreq.js`, the `docs/*/index.json` files):
   take main's copy and re-run the generator.
9. **Data must be published before the apps can use it.** Dictionaries, books, audiobooks and courses are
   downloaded from GitHub Pages (`christiangilkey.github.io/tamkeen/...`, the repo's `docs/` folder). Phones and
   the web app see them only after a release is pushed. Test before that with the `lexicon_base` /
   `books_base` settings or `APS_COURSE_DIR` / `APS_GRAMMAR_DIR` pointing at your local `docs/`.
10. **No installs or downloads without asking the owner.** Several steps need a corpus, a dictionary dump or a
    Python package (wordfreq, FrequencyWords files, kaikki.org Wiktionary data, OCR data). List what you need,
    its size and licence, and ask first.
11. **Owner's word rules for word lists:** swear words stay in "as counted"; slurs aimed at a group of people
    stay out (the main chat's rule, 2026-11-28, from commits `04e65148b` Bisaya *bayot* and `1652dc2c3`
    Tagalog *bading*; Italian *negro* also left out). Judge by how the word is used in *that* language: Spanish
    and Portuguese *negro* ("black") stayed, Tagalog *bakla* (neutral "gay man") stayed while *bading* went.
    Ask the main chat when unsure. Never pad a short list with weak words (Bisaya stopped at 2,465 and
    `planned` was set to the real count, `efe6ea244`).

---

## Part B. Research questions sheet (fill this in before writing any code)

Copy this into the notes folder as `<code>-research.md`, answer every line, and send it to the main chat. The
owner decides the starred (★) ones.

### B1. Identity
- ★ Which variety exactly? (Brazilian vs European Portuguese, Mexican Spanish, Mandarin with simplified
  characters, Manila Tagalog, MSA vs a dialect...). It must match the voice that will read the course.
- Language code: **2 or 3 lowercase letters** (ISO 639-1, else 639-3). Several regexes enforce this
  (`app/course.py`, `app/grammar.py`, `web/js/grammardata.js`, `tools/grammar/build.mjs`): codes like `pt-PT`
  or `zh-TW` do not fit. A variety of an existing language is either a dialect (only Arabic has these:
  `ar-<3 letters>`) or a new code.
- English name and native name (as speakers write it). Is the English name the same in `app/languages.py`?
  (Anki deck names are built from it: "Tamkeen – <Name>".)
- ★ Study language only, or also a UI language (the whole app translated into it, ~7,900 strings)? Latin is
  study-only; every other one is both. A study-only language needs a test exception (see Step 14).
- Which countries speak it (for podcast charts, YouTube country, news sites)?

### B2. Script and writing
- Script(s)? Does it have its own Unicode block that tells it apart from neighbours (Thai, Hangul,
  Devanagari), or does it share one (Latin: es/fr/it/pt/ca/tl/ceb/de/la/en; Arabic letters: ar/fa;
  Cyrillic: ru)? Shared scripts need word-based detection (`LATIN_LANGUAGES`, `looksPersian`).
- Direction: left-to-right or right-to-left? (Only ar and fa are RTL today; see trap list in Step 2.)
- Spaces between words? (ja, zh, th have none: "unspaced".) Are there spaces *inside* words or joiners
  (Persian ZWNJ half-space)?
- Its own full stop / sentence marks (Hindi । ॥, CJK 。！？, Arabic ؟ ؛, Armenian ։, Amharic ።, Burmese ။,
  Urdu ۔, Khmer ។)? Opening marks (Spanish ¿ ¡)?
- Diacritics or vowel marks that are usually left out (Arabic tashkeel, Latin macrons, Russian stress,
  Hebrew niqqud)? Letters with several spellings that should match in search (Arabic alef forms, ة/ه, ى/ي;
  Persian ی/ي and ک/ك; Russian ё/е; German ß/ss; Hindi nukta)?
- Capital letters meaningful (German nouns)? Upper/lower case at all?
- Does a system font cover it on Windows, Android, iPhone, or must one be bundled (Vazirmatn for Persian,
  Noto Naskh for Arabic, both SIL OFL)?
- Is there an easy reading aid learners need (romanization, pinyin, furigana, Paiboon, Revised Romanization,
  IPA)? Which system is standard for learners? Does a free table or a rule exist?

### B3. Word structure (decides the word splitter and the dictionary-form finder)
- Isolating (zh: little to do), inflecting (Romance, Slavic, German: endings), agglutinating (Korean,
  Japanese, Turkish: chains of endings), root-and-pattern (Arabic), affixing with infixes and reduplication
  (Tagalog, Bisaya)?
- Clitics or attached pieces (Spanish *dámelo*, French *l'*, Arabic *وبالكتاب*, Persian *‌ها*, Latin *-que*)?
- Separable or multi-part verbs (German *anfangen → fängt ... an*, English phrasal verbs, French *ne ... pas*)?
- What should the "dictionary form" be (infinitive, masculine singular, verb stem, root)?
- Gender, plural, noun classes, cases, aspect pairs, focus/voice, honorifics, tones, classifiers: which of
  these does a learner need to see in the word popup?

### B4. Data available, with licences (fill a table: source, licence, OK for a paid app?, size)
- Frequency counts: is it in `wordfreq` (`wordfreq.available_languages()`)? In FrequencyWords 2018
  (`content/2018/<code>/`, subtitles)? If neither: a commercially usable corpus (precedents: Thai National
  Corpus counts CC0 via PyThaiNLP; OPUS NLLB Cebuano text, ODC-By; Gutenberg public-domain books for Latin).
- Lemma / inflection table: Lemmatization Lists (ODbL, ~20 European languages), Wiktionary via kaikki.org
  (CC BY-SA; works for almost any language), a language-specific open dictionary (OpenRussian CC BY-SA,
  CC-CEDICT CC BY-SA, IPADIC, Wolff's Cebuano dictionary public domain).
- Meanings in English: kaikki.org English Wiktionary (the default for every language); a second dictionary?
- Example sentences: Tatoeba (CC BY 2.0 FR), Wiktionary examples, WikiMatrix (CC BY-SA).
- Readings / romanization table (Wiktionary has them for many scripts).
- OCR data: is there a `tessdata` 4.0.0 model (Apache 2.0)?
- Free books (Gutenberg, Wikisource, Aozora: public domain) and LibriVox audiobooks.

### B5. Speech
- Does Whisper know the language (it covers ~100)? How well (check its published word error rates)? If not:
  which close relative to ask for, and is there an open fine-tuned model (Bisaya used BuzzASR; Thai Pathumma)?
- Does Azure have a neural voice (`<locale>-<Name>Neural`)? Which locale matches the variety? Man or woman
  (affects first-person sentences: Hindi needed feminine forms for a woman's voice)?
- Is there a Piper voice with a commercial licence (CC0, CC BY, public domain, MIT)? Check each voice's
  model card: many are NC.
- Does Azure pronunciation assessment support the locale?
- Do phones have a device voice for it (Android/iOS)?

### B6. Content and media
- Apple Podcasts storefronts (2-letter country codes) where it is spoken; does any chart carry it?
- 1 common word + country + YouTube interface code (`hl`) that brings back videos in it; 12 topic words.
- 12+ news sites (learner-friendly ones first), each checked live.
- Netflix's caption name for it (sometimes odd: "Filipino" for Tagalog).
- Close neighbours that look alike in text and must be told apart (ca vs es, ceb vs tl, de vs nl, fa vs
  ar/ur, hi vs mr/ne, pt vs es).

### B7. Audio budget
- How many Azure characters will its course need (about 50,000 per 1,000 words; 20k-80k depending on the
  language)? The free tier is ~500,000 a month and is booked through about March 2027 (DLI decks Dec-Jan,
  Basics 1001-3000 Feb-Mar). ★ Wait for a slot, or move to the paid tier (S0)?

---

## Part C. The checklist, in order

Each step: **find out**, **files**, **examples**, **traps**. "T" marks a list a test checks, so a test
fails until it is filled in.

### Step 0. Decide and plan
- Fill the research sheet (Part B) and get the owner's choices (variety, UI language or not, voice, budget).
- Get the owner's OK for every download (corpus, dictionary dump, packages) with sizes and licences.
- Ask the main chat for a worktree/branch name and whether another language is being added at the same time
  (if so, agree who merges first).
- Decide the order: Steps 1-10 make the language usable (tap words, get meanings, hear it); Steps 11-13 are
  content that can follow in later releases; Step 14 (translations) must be done before release.

### Step 1. Register the language
**Files:**
- `web/js/languages.js` `LANGUAGES` (T: `tests/js/languages.test.mjs` checks the exact code list, order and
  every field). Spread `...LTR` (defaults: `dir:"ltr", unspaced:false, reading:"below", root:"",
  standard:"Standard form", note:"Usage"`). Fields:

  | Field | Meaning | Example |
  |---|---|---|
  | `name`, `native` | English name (translated into every UI language), own name | "Korean", "한국어" |
  | `dir` | "ltr" or "rtl" | ar, fa: rtl |
  | `unspaced` | no spaces between words | ja, zh, th |
  | `reading` | where the AI's `vocalized` reading goes in the popup: "below" (a line) or "replace" (replaces the headword) | ar (tashkeel), ru (stress), la (macrons): replace |
  | `root` | label for the root/characters row; "Root" shows a chip | ar, tl, ceb "Root"; ja, zh "Characters"; ko "Hanja" |
  | `standard`, `note` | labels for the "standard form" and "usage" rows | ar: "In MSA", "Dialect" |
  | `hello`, `hi`, `search`, `word`, `wordOrPhrase` | short samples for welcome screen, placeholders | |
  | `greet` | exactly 3 greetings (morning, afternoon, evening) | |
  | `sample`, `pageSample` | a sentence and a paragraph (voice and reader previews) | |
  | `test` | `{word, marked: "... ⟦word⟧ ...", podcast}` for the AI key test | |
  | `searchNote` | optional: what search folds | ar |

- Same file, if the script is new: `SCRIPTS` and the end of `detectLanguage`; `LATIN_LANGUAGES` if written in
  Latin letters; `looksPersian`-style signs if it shares the Arabic script; `SPACED_START/END` for unspaced.
- `app/languages.py` `LANGUAGES` (without it, saving the language in Settings returns error 400), `_SCRIPTS` /
  `detect` (same structure as the JS), `WHISPER_CODES`, `INITIAL_PROMPTS`, `SPOKEN_ALIKE` (Step 9).
- `web/js/definer.js` `TEACH[code]`: **mandatory**, a code in `LANGUAGES` but missing here throws. Fields:
  `name, variety, why, vocalized` (how to write the reading: tashkeel, IPA, hiragana+romaji, pinyin, stress,
  macrons, RR+IPA, RTGS+IPA), `lemma, root` (or "Empty string."), `morphology, dialect, dialect_note,
  msa_equivalent`. Field names are the same for every language (tested). The prompt forbids the studied
  language in "meaning" (it is the question side of the card).
- `web/js/converse.js` `NAMES` (Conversation mode).
- Tests: `tests/test_languages.py` (detect cases), `tests/js/languages.test.mjs`.

**Traps:** add it in **both** the JS and Python tables (HANDOFF "Languages"). Keep the English name identical in
both. New codes go before `en`.

### Step 2. Script, direction, fonts, search, sentence ends
**Find out:** B2 answers.
**Files:**
- `web/css/app.css` (~lines 312-332): one `:lang(<code>){--ar-font: ...}` rule per script; the reset list that
  puts Latin/Cyrillic study text back to Literata inside a non-Latin UI (line ~330; **`la` is missing there
  today**); `html:lang(<code>)` UI font only if it becomes a UI language; reader sizes (~1157) and italics-off
  (~1176) for scripts that look wrong in italics; the `[lang="ar"], [lang="fa"]` block (~2501-2546) for any
  new RTL language.
- A bundled font: `web/fonts/` + `licenses/<font>.txt` + `licenses/index.json`. Cut it down with fontTools
  like Vazirmatn. Most scripts use system fonts (Hiragino/Yu Gothic, PingFang/YaHei, Leelawadee, Nirmala UI,
  Malgun Gothic): check all three platforms.
- Search folding, three twins that must agree: `app/arabic.py` (`normalize`, `find_spans`; also feeds the
  search index), `mobile/src/js/shared-logic.js`, `tests/fixtures/parity.json` (shared cases). Also
  `web/js/cardtext.js fold`. Folding today: tashkeel, alef forms, ة, ى, ؤ ئ, Persian ی ک ۀ and ZWNJ, Latin
  macrons, Hindi nukta/chandrabindu. Latin j/i and v/u were deliberately *not* folded in search.
- Sentence ends: `web/js/wordlookup.js` `TERMINAL` (the main one) and its copies in `lexicon/words.js`
  `SENTENCE_END`, `addwords.js`, `cardtext.js`, `lexicon/german.js`; `OPENS`/`startsSentence` for ¿ ¡.
- `app/jobs.py _store`: letter fixes applied to Whisper's output (Thai ำ written as ํ+า, Persian ك/ي → ک/ی).
  Apply the same fix in `regroupWords` for old transcripts and on the phone.

**Traps:**
- RTL and unspaced are **hard-coded** in many places instead of reading `LANGUAGES[x].dir/.unspaced`:
  RTL as `ar || fa` in `game/habitat.js` (~1026), `game/quests-ui.js` (~135), `browser-home.js RTL`,
  `wordscan.js`, `lexicon/meaningdata.js`, `lexicon/exampledata.js`, `review/wordcore.js`,
  `review/soundout.js`, `voiceask-native.js`; unspaced as `["ja","zh","th"]` in `habitat.js`, `quests-ui.js`,
  `exampledata.js`, `librarysentence.js`; `["ja","zh","ko"]` in `wordscan.js`, `soundout.js`.
  `languages.test.mjs` asserts that only ar and fa are RTL. A new RTL or unspaced language must fix all of
  these (better: switch them to read the table).
- Arabic-script detection only knows ar vs fa: Urdu would be read as Persian. Search maps ی→ي for everyone.
- Hindi । ॥ are missing from `words.js SENTENCE_END` today; `cardtext.js` lacks the CJK stops.

### Step 3. Word splitting
**Find out:** B2/B3. Spaces? Joiners? Does `Intl.Segmenter("<code>")` cut it well (test 1,000 common words)?
**How each kind is done today:**
- Spaced languages: nothing to do. `wordRanges` splits on spaces; `wordPart` trims punctuation; combining marks
  are never cut off.
- Arabic: clitics stay on the word on screen; they are split only inside the analyzer (Step 4).
- Persian: pieces joined by ZWNJ are one word (`persianWords`, `persianJoins` in `languages.js`). Bare نمی always
  joins; می joins only in speech (in writing it can mean "wine").
- Thai: `Intl.Segmenter` + `joinThai` + `mendThai` + `THAI_APART` exceptions (the segmenter alone split 117 of
  the 1000 commonest Thai words).
- Japanese and Chinese: a dictionary splitter registered with `setWordSplitter` from `lexicon/readings.js
  install()` (kuromoji/IPADIC for ja; cheapest-path cut over CC-CEDICT with wordfreq costs for zh).
  `Intl.Segmenter` cut 食べました into pieces (`1d9b9b1cd`).
**Files:** `web/js/languages.js` (`regroupWords`, `setWordSplitter`, `deviceBreaker`), `web/js/lexicon/readings.js`
(`READING_LANGUAGES`, `install`).
**Traps:** screens must `await readingsReady(lang)` before `regroupWords` (player.js, book.js, reader.js, reels.js,
lessonwords.js, lessonwordlist.js; bug fixed in `c87fa98`). For Khmer, Lao, Burmese there is no precedent:
test the segmenter on every platform.

### Step 4. Dictionary forms and "seen words" (the word table)
**Find out:** B3/B4. Which pattern fits the language:
- a **lemma table** (form → dictionary form) from Lemmatization Lists or Wiktionary (es fr it pt ca en de ru fa
  hi la);
- a **root finder** over a word list with affix/infix/reduplication rules (tl, ceb);
- a **stem table** with particle and ending rules (ko);
- a **dictionary splitter** that also gives the dictionary form (ja, zh);
- **none** (Thai: words are known by spelling; `surfaceLexeme`).
**Files:**
1. A pure analyzer `web/js/lexicon/<code>.js` exporting `<code>Lexeme(token, table)` → `{key, lemma, pos, root}`
   or null: clean the token (EDGE_PUNCT, NFC, a match key), look it up, apply rules, fall back to the
   spelling. Export its key function (the meanings code and the build tool reuse it).
2. `web/js/lexicon/words.js`: a branch in `lexemesFor` (otherwise words are known by spelling only) and the code
   in `usesDictionaries` (otherwise no download is offered). `needsDictionaries` is Arabic only.
3. `web/js/lexicon/seen.js`: `readDictionaries` picks the reader class by the file's `kind` (lemmas →
   `LemmaTable`, zh → ChineseDictionary, ko → KoreanWords, ja read as bytes; **an unknown kind is silently read
   as an Arabic dictionary**, so add a branch for a new kind); `EXAMPLES[code]` (example word in the offer, goes
   in `ignore.txt`), `SOURCES[code]` (translated credit text), `READERS` (splitter dictionaries only),
   `UPGRADES[code] = "<code>:lemmas1"` (re-keys words seen by spelling once per device; bump the marker when
   the analyzer changes keys).
4. `LemmaTable` (in `lexicon/romance.js`) reads `{format:1, kind:"lemmas", name, lang, lemmas, forms}` plus
   optional `stress, shown, ipa, ranked, caps_first, stems, readings`: a new extra field needs adding to its
   constructor.
5. The builder in `tools/` (`build_lemmas.py`, or a new `build_<language>.py` like `build_persian.py`,
   `build_hindi.py`, `build_latin.py`, `build_korean_words.mjs`), output `docs/lexicon/<code>-lemmas.json.gz`.
6. Download lists (all must agree; T: `tests/test_lexicon.py
   test_the_published_dictionaries_match_their_index` checks names and sha256): `app/lexicon.py`
   `LANGUAGES`/`FILES` (`MEANINGS` `mean-<code>` and `EXAMPLES` `ex-<code>` are generated from `LANGUAGES`, so
   those files must exist too), `mobile/src/js/lexicon-store.js` `LANGUAGES` + `ESTIMATE` + `MEANING_ESTIMATE`
   (sizes; `de` is missing today), `docs/lexicon/index.json` (`file, bytes, sha256, title, db, license,
   counts`), `docs/lexicon/README.md` (a row and the rebuild command).
**Key format:** seen words are stored as `<code>|<lemma key>|x` in `known_lexemes` (desktop `app/db.py`; phone
`lib.lexemes`; synced in library.json). Only Arabic uses word classes (`v/n/pn/fw/x`). The server does no word
analysis: all of it runs in the page.
**Examples:** romance.js handles elision and pronouns off verbs; german.js capitals, old/Swiss spellings,
separable verbs, compounds; russian.js no stress marks, ё=е, aspect pairs; tagalog.js affixes, infixes,
reduplication, d→r; cebuano.js syncope; korean.js particles, endings, irregular stems; latin.js no macrons,
j=i, v=u, -que/-ne/-ve; english.js contractions and phrasal verbs (`en|give up|x`).
**Traps:**
- JS and Python key functions must agree exactly (`matchKey` ↔ `build_meanings.py key()`, `latinKey` ↔
  `latin_key`, `persianKey`, `hindiKey`: checked equal on 74k spellings). Test both on the same list.
- An analyzer fix changes keys, so old seen words turn "new" again: use/bump `UPGRADES` (seen with Spanish,
  Tagalog `f9890fda4`, the ar/ru/ja/zh fixes).
- Probe real forms against the real file with a before/after table and record agreement numbers (the Spanish
  parser lesson, notes `spanish-parser-table.md`). Data bugs met: build_russian.py chose lemmas alphabetically
  (были→быль); CAMeL lacked قبل/كل; CC-CEDICT simplification broke 什么 (么→幺); Wiktextract moved Arabic roots
  into categories; Tagalog tables lost their labels; German pronouns folded into "ich"; Latin needed ~250 hand
  overrides.
- Devices kept old tables until `ea61a3bc0` (they now re-fetch when the sha256 changes).
- Analyze in ~600-word pieces, words on screen first (`70da14a45`); `seenpieces.test.mjs` checks pieces equal
  the whole.
- Tests to copy: `tests/js/<language>.test.mjs` (latin, korean, hindi, persian, german, russian, english,
  tagalog, cebuano, romance, cjk, thai-*), `tests/test_lexicon.py test_<lang>_word_table_and_meanings`,
  `seenpieces.test.mjs`.

### Step 5. Meanings without AI, example sentences, mnemonics
**Files:**
- `tools/build_meanings.py <code>` (English Wiktionary via kaikki.org, streamed, never stored; `--grammar <code>`
  adds gender, plurals, roots, classifiers, verb tables to the popup) → `docs/lexicon/<code>-meanings.json.gz`.
  Then **always** `tools/add_same_senses.py` (else `senses.test.mjs` fails; it reads the 530 MB English kaikki
  file).
- `web/js/lexicon/meaningdata.js` `matchKey` (must equal `key()` in build_meanings.py), `ACCENT_LANGS` (accentless
  typing still finds the word: es fr it pt ca de tl), per-language branches in `wordKeys, lookUp, answerFrom,
  commonestFirst, translatedForms, homographs`; `web/js/meanings.js`; `web/js/defsource.js` (`dictionaryNames`
  for a second dictionary, order of dictionaries).
- A second dictionary when Wiktionary is thin: Bisaya Wolff (`build_cebuano_glosses.py`, asked first), Japanese
  JMdict (`build_jmdict.py` + `trim_jmdict.mjs`, only words Wiktionary lacks), Arabic CAMeL glosses (GPL).
  List it in `app/lexicon.py MEANINGS` and `lexicon-store.js`.
- Examples: `tools/build_examples.py` (Tatoeba, Wiktionary examples, WikiMatrix where good; `WIKI`, `NOT_LATIN`)
  → `<code>-examples.json.gz`; then `node tools/enrich_examples.mjs <code>` (adds course sentences; rerun after
  every course change). `web/js/examples.js` `OWN_KEYWORDS`, `web/js/lexicon/exampledata.js`.
- Free Mnemonic maker: `web/js/review/soundout.js` (sound rules), `review/freemnemonic.js`,
  `review/wordcore.js` `CORE_LANGS`/`RULES`; own keyword list via `build_examples.py ownkeywords` (es fr de it pt
  ru ca have one).
**Rebuild order (met before):** `build_lemmas tl` before `--grammar tl`; Arabic meanings before Persian;
tl-meanings before the Bisaya glosses (its look-alike check once dropped 38-49 words); `add_same_senses` and
`enrich_examples` last.
**Traps:** a "form of X" line is not a meaning (`formof.js`, `9725b1451`). Leaving single characters out
(SKIP_POS) cost Chinese 300 words of coverage until fixed. WikiMatrix pairs were unusable for Thai and Hindi:
spot-check 50 pairs before using them.

### Step 6. Readings, romanization, vowel marks
**Find out:** does the learner need a reading over or beside each word (scripts they can't read yet)?
**Patterns today:** furigana from IPADIC (ja), pinyin from CC-CEDICT (zh, with `zh_script`), Paiboon from a
Wiktionary table (th, downloaded), a JS rule reused by Python (`hindi.js romanize` via
`tools/hindi_romanize.mjs`), a rule with no data (`korean.js romanize`), Russian stress painted in
(`stressed()`), English IPA from CMUdict, Arabic vowels from the CATT model (`app/tashkeel.py`, Apache-2.0,
desktop only; `web/js/vowels.js`, `vowelmarks.js`).
**Files:** `web/js/lexicon/readings.js` (`READING_LANGUAGES`, `switchedOn`, loader in `readingsReady`,
`install`, a `<code>Html` renderer using ruby `<rt data-r>`, `readingHtml`, `wordReading`, the Settings row,
the style block with a word box `.thw/.hiw/.kow`), `web/js/wordface.js wordHtml` (lists the reading languages by
hand: **must** add), the setting key in **both** `app/db.py DEFAULT_SETTINGS` and `mobile/src/js/store.js`
(the desktop silently drops unknown setting keys; `parity.test.mjs` checks they match), `settingsui.js FINDS`
row with `langs: ["<code>"]`, `aikeys.js KEYS` if synced.
**Traps:** draw readings and vowels without changing the word's text (lookups, saving, seen words and search use
the original). A reading wider than its word spreads the word's letters (Thai ชู came apart): wrap the word in an
inline-block box and raise line-height only while readings show. All five word-drawing places must call
`wordHtml` (`3dcbb7c`).

### Step 7. The word popup
**Find out:** B3 last line: what a learner must see for this language (gender and article, plural, root,
characters/Hanja breakdown, tones, classifier, aspect pair, focus/aspect forms, principal parts, honorific
level, register "vulgar").
**Where it is drawn:** `web/js/components/wordbubble.js` `render()` (~line 360): headword (or `vocalized` when
`reading` is "replace") + reading span from `pronounceWord` (`seen.js`: only th, hi, ko, en today); meaning,
explanation; chips (part of speech, grammar words, a root chip when the label is "Root", dialect); the reading
line when `reading` is "below"; "Dictionary form"; the root row; `formRows(def.forms)` (plurals, principal parts,
focus/aspect rows); Form, Also, the `standard` and `note` rows; the sentence translation.
**What each language shows today:**

| Code | Popup extras |
|---|---|
| es fr it pt ca | IPA reading below; subjunctive yo forms; accentless lookup |
| ar | vowelled headword (replace); Root chip; In MSA / Dialect rows; CAMeL glosses; card saved vowelled |
| ja | hiragana + romaji below; Characters row; JMdict second meanings |
| zh | pinyin below; Characters row; classifier rows |
| ru | stressed headword (replace); aspect pairs |
| tl, ceb | Root chip; focus/aspect rows; ceb: Wolff first, o/u e/i folded |
| th | RTGS + IPA below; Paiboon beside the headword |
| de | IPA below; article and plural; ß→ss matching |
| fa | Latin transcription below; Arabic root from etymology |
| hi | romanization beside the headword |
| ko | RR + IPA below; Hanja row |
| la | macrons in the headword (replace); principal parts |
| en | US IPA beside the headword; phrasal verbs |

**Traps:** grammar facts in the popup come from the meanings file (`build_meanings.py grammar_info`,
`meaningdata.js grammarOf`); AI answers carry no grammar table. The IPA tooltip is hard-coded (th, ko,
otherwise "US pronunciation (CMU)"): it is already wrong for Hindi and will be wrong for a new language: fix it
when you add one.

### Step 8. The 1,000 common written forms ("I've already started")
**What it is:** `web/js/wordlists/<code>.js`, exactly 1,000 lower-case written *forms*, bundled in the app,
marked as seen when a learner says they've already started (`web/js/commonwords.js`). Different from the
Frequency words course (Step 11).
**How:** `python tools/make_wordlists.py <code>` (with wordfreq 3.1.1; **never run it with no arguments**: it
rebuilds every language). For a language wordfreq lacks: a `word<TAB>count` file via `FROM_FILE` + `SOURCE_NOTE`
(`th=tnc_freq.txt ceb=ceb_freq.tsv ko=ko_lemma_counts.tsv la=la_lemma_counts.tsv`). Add to the script:
`WORDFREQ_CODE` (tl → fil), a `SCRIPT` regex (required: a missing one is a KeyError), `ONE_LETTER`,
`same_word_key()` folding that agrees with the app, junk filters in `keep()` (English words, names, pieces).
Then `web/js/wordlists/README.md`, the licence text, and `tests/js/wordlists.test.mjs` (T: a list for every code
unless in `NOT_YET`; 1,000 unique entries, no digits; `detectLanguage` recognises it (`expected`); at least 990
become seen-word keys, so Step 4 must be done first).
**Traps:** wordfreq is not in the app's `.venv` and the old scratch venv (`Temp\tlt\wfvenv`) is gone: a new
scratch venv with `pip install wordfreq==3.1.1` is needed (ask first). Korean's `KO_NOT_WORDS` removes swear
words, which contradicts the "keep as counted" rule the courses follow (open question).

### Step 9. Speech: transcription, voices, pronunciation
**Transcription (Whisper):**
- `app/languages.py` `WHISPER_CODES` (a language Whisper doesn't know is asked as its closest relative:
  `ceb → tl`), `INITIAL_PROMPTS` (zh simplified prompt; Bisaya prompt chosen on real audio: 97% of speech kept vs
  84% with a shorter one; Indonesian/Malay lost a quarter), `SPOKEN_ALIKE` (hi heard as ur). Twins:
  `web/js/stt.js` (`WHISPER_CODES`, `whisperCode`, `SPOKEN_ALIKE`, `LANGUAGE_CODES` name map),
  `mobile/src/js/transcribe-service.js PROMPTS` (a test compares the Bisaya prompt word for word),
  `app/transcriber/cloud.py _LANGUAGE_CODES` (cloud providers' names, e.g. "farsi", "filipino").
- An own speech model: `app/models_manager.py LANGUAGE_MODELS` (th Pathumma with `cloud_ok`, ceb BuzzASR with
  cloud off) + `stt.js OWN_MODEL_LANGUAGES`/`LANGUAGE_MODEL_INFO` (`tests/test_language_models.py` checks they
  agree). If no cloud provider knows the language, the phone must route transcription to the computer: today
  that is hard-coded for Bisaya only (`mobile/src/js/backend.js` ~427/638/653, `reels-phone.js BISAYA_REELS`,
  `web/js/pages/library.js computerOnlyNotice`): generalise it.
**Card voices:** `web/js/cardvoice.js` `AZURE_VOICES` (T: `cardvoice.test`, one per code except ceb),
`AZURE_BY_COUNTRY`, `DEVICE_TAGS`, `azurePrefix`, `READ_BY` (a language read by another's voice: Latin by
Italian, with the `tts_latin` switch; twin in `app/voices.py`).
**Computer (Piper) voices:** `app/voices.py` `VOICES` or `NO_VOICE` with the reason (e.g. "noncommercial");
`LOCAL_VOICE_LANGUAGES` must equal the `VOICES` keys (T: `tests/test_voices.py`). Credit in `licenses/piper.txt`.
**Pronunciation scoring:** `web/js/pronscore.js PRON_LOCALES` (missing for fa tl ceb la). **Ask by voice:**
`web/js/voiceask.js` `EXAMPLE_WORDS` (must be in the built-in dictionary, `voiceask.test`), `ALIASES`,
`hearingTag`; `web/js/voiceask-native.js` the new language's name in every UI language's `NATIVE[ui].names`.
**Traps:** never publish Piper or MMS audio for courses. Bisaya has no Azure card voice ("a Tagalog one would
say it wrongly") yet its course is read by the Filipino voice (owner's choice after a listening test, 0.81 vs
MMS 0.62): decide course and card voice together for each new language.

### Step 10. Media and content tables
All keyed by language code; add an entry after `la`:
- `web/js/trending.js` (Apple Podcasts): `STOREFRONTS` (T), `COUNTRY_NAMES` (T; UI strings), optional
  `CATEGORY_CHARTS`/`HOME_CHART`, and the text-detection tables (`SCRIPTS, LITTLE_WORDS, OWN, FAMILIES, STRICT,
  LOOKALIKES, OTHER_LITTLE_WORDS`, special `inPersian`/`inHindi`): without them every show in the country's
  chart is kept. Telling neighbours apart is the main tuning job (ca vs es/fr, ceb vs tl, de vs nl "als", fa vs
  ar/ur/ps/ku, hi vs mr/ne/Hinglish, pt vs es).
- `web/js/podcast-picks.js`: generated by `node tools/build_podcast_picks.mjs <code>`; only for a language no
  chart carries (ceb, la).
- `web/js/youtube-home.js`: `START [word, country, hl, length]` (T), `COUNTRIES` (T; UI strings),
  `TOPIC_WORDS` 12 topics (T, unless listed in the test's `without` map like ceb, la), optional
  `START_WITHIN/TOPIC_WITHIN`. Check every word against live results: country names don't work as words;
  Latin needed quotes and a one-year window.
- `web/js/ytcaptions.js baseLanguage` (fil→tl, cmn/yue→zh), `PERSON_ONLY` (+ twin in `youtube-browser.js`).
- `web/js/browser-home.js` `NEWS` (T: keys equal the codes, at least 12 sites, unique urls and names, a note on
  each, learner sites first with notes starting "Easier"), `NAMES` (T), `RTL`. Open each site live (403s, robot
  checks, empty pages, legal notes forbidding links).
- `app/reels.py COMEDY_WORDS` (4 words; the computer's "popular" reels). Random reels and Filmot were removed
  (`0ec96f3ab`, `6b6727974`): ignore older HANDOFF sections about `RANDOM_WORDS` and `filmot.js`.
- Books: `tools/build_books.py` `BOOKS[code]` (+ `NO_SPACES`, `TABLE_POEMS`, `UNCASED`, `CAPS_HEADINGS`,
  heading/contents/THE_END patterns, per-language cleaners) → `docs/books/`; `licenses/free-books.txt`;
  `tests/test_books.py` (~72, fixed tuple to extend). Book blurbs stay English (never translated).
- Audiobooks: `tools/build_audiobooks.py LANGUAGES` (LibriVox name → code) → `docs/audiobooks/<code>.json.gz`.
  Optional (Thai has none).
- OCR: `tools/build_ocr.mjs LANGS` → `docs/lexicon/ocr-<tess>.traineddata.gz`; `web/js/scanwords.js` `OCR_LANGS`
  + `OCR_BYTES` and twin `app/lexicon.py OCR_LANGS` (T: `scanwords.test.mjs`, `test_scan_words.py`); special
  scripts in `wordscan.js`, `addwords.js`. **Trap:** `build_ocr.mjs` rewrites `vendor/tesseract` line endings.
- Netflix: `web/js/netflix.js NETFLIX_NAMES` (zh tl pt ceb fa have custom names) and folds in
  `netflix-common.js` / `app/netflix.py _FOLD`.
- DLI: `web/js/dli.js DLI_LANGUAGES`, `app/api/limits.py dli_language`, `tools/dli/*` (only with DLI material).

### Step 11. Frequency words (the Basics course): words 1-1000 with audio, then 1001-3000
Full detail: `tools/course/README.md`, `LANGUAGES.md`, `FREQUENCY-3000.md`. In the app this is "Frequency
words" / "Words", never "course" in owner-facing text.
**Shape:** 3,000 dictionary words in 60 units of 50. Each: dictionary form, short English meaning, one everyday
sentence (3-8 words, at most 12; zh/ja/th 2-30 characters) and a natural English translation. Audio: the word,
0.9 s gap, the sentence at -10% speed. Words 1-1000 are **frozen** once published (progress and the Wellspring
Glyph count on them); swaps need `replaces`.
**Prerequisites:** the code is in `languages.js` (Step 1); an analyzer or lemma table exists (Step 4); an Azure
voice is listed in **both** `tools/course/build_course.py AZURE` (T: `course-content.test` greps for it, unless
words.json has its own `voice` or `audio:false`) and `cardvoice.js AZURE_VOICES`.
**Steps:**
1. Variety = the voice's (record it in words.json `variety`).
2. Count forms: `python tools/course/forms.py <code>` → `tools/course/build/<code>-forms.json` (top 20,000;
   `build/` is git-ignored). Languages outside wordfreq need their own counts (th TNC, ceb NLLB); ja/zh/ko have
   their own forms scripts (`forms_ja.py` etc.).
3. Group into dictionary words with the language's rank script `tools/course/<code>/rank.mjs` (or `.py`) →
   `build/<code>-ranked.json` (`RANK_TOP` to go deeper). Add it to `audit.mjs RANK` if named differently.
4. Choose by hand, commonest first: leave out names, places, nationalities (follow precedent), junk,
   abbreviations, forms of words already in; fix the analyzer's wrong groupings by writing the real word at
   the same rank; `rank` must rise. Swear words in, group slurs out (Part A rule 11).
5. Write batches of 100 in `tools/course/build/batch-<code>-NNN.json` as rows `[rank, word, pos, meaning,
   sentence, translation, form?, say?]` and add each with `.venv/Scripts/python.exe tools/course/add_batch.py
   <code> <batch>`. Header of `tools/course/<code>/words.json`: `{lang, title "<Language> basics", variety,
   planned, about, words}` (+ optional `voice`, `audio:false`). **The title is permanent** (card folder names and
   dialect voices use it).
6. Mark ⟦ ⟧ around each part of the sentence that carries the word (the build refuses otherwise; `5dbea791b`) and
   exactly one ⟦ ⟧ pair in the translation. Mark the form used; clitics mark only themselves; articles,
   attached pronouns and linkers stay outside; every piece of a split word is marked (separable verbs,
   ne...pas, phrasal verbs).
7. Meaning conventions (enforced by per-language tests): pinyin (zh), kana (ja), Paiboon (th), romanization (hi,
   fa) in brackets first; German nouns with article and plural; Portuguese verbs as "to ..."; English meanings
   as simple English definitions.
8. `say` for words misread when said alone: text (は→わ) or `{"alphabet":"ipa","ph":"..."}` (ipa, sapi, ups,
   x-sampa; `75f3093ed`).
9. Tests after every batch: `node --test tests/js/course-content.test.mjs` (+ your own
   `tests/js/course-<code>.test.mjs` with whole-word checks: the shared "uses its word" check passes "ir" inside
   "dormir", `9a8066eb5`, `b693f638d`).
10. **Audio sample first:** build 20 words with audio, have them listened to and approved, then the rest.
    `.venv/Scripts/python.exe tools/course/build_course.py <code> --voice azure` → `docs/course/<code>/course.json`,
    `audio/uNN-<hash>.pack` (one pack per 50-word unit; never single .ogg files, `eb13b23e`), entry in
    `docs/course/index.json` (merged by language: keep the others). Builds share Azure through a lock file.
11. Audio check: `.venv/Scripts/python.exe tools/course/check_audio.py <code>` (faster-whisper large-v3, letter by
    letter for unspaced scripts; `LISTENERS` for an own model). The coordinator runs this, one language at a time.
    The 17 courses scored 0.98-1.00.
12. Words 1001-3000: download FrequencyWords 2018 `<code>_50k.txt` (or `_full.txt` for small sets) into
    `tools/course/build/freqwords/<code>/` (ask first), `forms.py <code> --blend` (70% subtitles + 30% wordfreq),
    rank deep, `node tools/course/candidates.mjs <code>` → `candidates.json` + report (`KEEP_BY_LANG` to keep more
    for web-text languages: ceb 6000, tl 7000), review, batches of 50, `"planned": 3000` (or the real count),
    build text-only with `--no-new-audio` until an Azure slot is free (the device voice reads them meanwhile).
13. Afterwards: `node tools/enrich_examples.mjs <code>` and `node tools/glyph/make_freq.mjs` (rebuilds
    `web/js/game/glyphfreq.js`; needs the git-ignored ranked files on the PC that built the course).
**Traps:**
- A draft `tools/course/<code>/words.json` breaks every chat's tests at once: keep drafts in `tools/course/build/`
  until the first 100 words pass.
- Run `candidates.mjs` only while words.json holds just 1-1000, with every input present (without
  `-forms-english.json` "the" comes back and ranks shift).
- No repeated sentence frames anywhere in the 3,000 (`775bc4d50`, `8e640db55`...); read every helper-drafted row
  (copies of 1-1000 sentences, neighbour-language words: a Tagalog word in a Bisaya sentence, `b6000fca9`).
- Subtitle data: names flood it (Spanish dropped 484 words), English creeps in (hey, okay), accentless spellings
  (ecoute, citta), colloquial spellings (Persian), wrong scripts (traditional characters in simplified lists).
- Web-text languages give few usable candidates (fa ~1,727 of 2,600, hi ~1,774, ceb ~38%): raise KEEP with the
  main chat's OK, never pad.
- Azure: ~20 requests a minute; 401/403 can mean the month's allowance is used up (tell the owner at once).
  Breaking `build_course.py` also breaks `tools/dli/voice_deck.py`, which imports it (`eb13b23e`).
- A language with no Azure voice: use a related voice with the owner's OK (Bisaya → Filipino) or ship with
  `audio:false` (Moroccan Arabic did, rather than a fake). `build_course.py` does not apply `READ_BY`, so a
  Latin-style course would need a change there.
- Size: ~14 KB per word, ~40 MB for 3,000 voiced words; `docs/` is near 315 MB of a ~1 GB GitHub Pages limit.

### Step 12. Grammar course
Full detail: `tools/grammar/README.md` and `LANGUAGES.md`.
- Name `<from>-<to>`: explanations in `from`, teaching `to`. A new study language needs `en-<code>`
  (English speakers learning it). It needs `<code>-en` (English for its speakers, written natively, not
  translated) only if it is also a UI language. Other pairs are translated on the learner's device with their own
  AI key.
- The owner's principle (not optional): each lesson is a capability with a `goal` sentence, then meaning, form,
  `mistakes`, practice ending with `free` ("your turn"); a spiral (from lesson 4, each lesson has a question with
  `from`). 40-55 lessons in 6-9 units, about 40% A1, 40% A2, 20% B1. Examples use the Frequency-words variety and
  words. A `reading` + `r` on every example for scripts the learner can't read.
- Commands: write `tools/grammar/en-<code>/PLAN.md`, then `lessons.json` a unit at a time; `node
  tools/grammar/format.mjs <pair>`; `node tools/grammar/build.mjs <pair>` → `docs/grammar/<pair>/course.json`;
  `node --test tests/js/grammar.test.mjs` (fails if the published copy is stale: rebuild after every edit); own
  `tests/js/grammar-<code>.test.mjs`.
- Lesson ids are permanent (progress is keyed `en-<code>/<id>`). No recorded audio: examples use the card voice.

### Step 13. The game
- `web/js/game/muffle-script.js`: an `<code>:` line on every `SCRIPT` entry (67 entries) and the code in
  `SCRIPT_LANGS`. These are lines *in the study language* the Muffles speak, never translated. T:
  `muffles.test.mjs` (6-8 lines per place: market, tavern, hall, pier, square), `glyphrewards.test.mjs` (fixed
  `LANGS` list of 18, 3 elder stories of 6 lines). The owner keeps a "Muffle Script" spreadsheet that must stay in
  step: tell the main chat.
- `web/js/game/muffles.js` special handling (`KO_BACK`, `AR_FRONT`, `ELIDED`) if the language needs it.
- `web/js/game/glyphfreq.js` from `tools/glyph/make_freq.mjs` (after Step 11). The Glyph goal is fixed at 3,000:
  a language with fewer words (Bisaya 2,465) can never reach the last chapter (open question).
- The hard-coded RTL/unspaced checks in `habitat.js` and `quests-ui.js` (Step 2).

### Step 14. Translations of the new on-screen text
A study language adds UI strings even when the app is not translated into it: its name (`extract.mjs` reads
`LANGUAGE_FIELDS` = name/root/standard/note/searchNote from `languages.js`), country names, news-site notes,
podcast-pick descriptions, `seen.js SOURCES`, any new settings text, the What's new line.
1. `node tools/i18n/extract.mjs`
2. `node tools/i18n/build.mjs --todo <ui code>` for each of the 16 UI languages
   (es ar fr ja zh ru it tl pt ca ceb th de fa hi ko).
3. Write `tools/i18n/tr/<ui code>/NNN-<language>.txt` (one `id<TAB>translation` per line) in all 16; earlier
   files: `50-german`, `50-persian`, `50-hindi`, `50-korean`, `111-latin`; pick the next free number (~270).
4. Put things that must not be translated in `tools/i18n/ignore.txt`: site names, podcast titles and makers,
   text in the language itself, YouTube/search words, the seen-words example, transcription prompts (Latin: 29
   translated, 62 ignored). Licence names go in `tools/i18n/extra.txt`.
5. `node tools/i18n/build.mjs --check`, then the JS tests.
- `i18n.test.mjs`: every study language must also be a UI language **except la**. A new study-only language needs
  the same exception added to that test.
- Style on record: es tú, fr vous, it tu, ru вы, de du, Arabic MSA; German country names in the dative; Catalan
  avoids `word{1}` plurals and uses "d'{0}"; use `{0:lower}` for language names mid-sentence.
- **Also making it a UI language** (a separate, bigger job): `UI_LANGUAGES` + `SPEAK_QUESTION` in `web/js/i18n.js`,
  the full translation (~7,900 strings) in `tr/<code>/01..NN.txt`, `html:lang(<code>)` font in app.css,
  `voiceask-native.js NATIVE.<code>` + `QUOTE_MARKS`, `<code>-en` grammar (Step 12). Parallel language branches
  need cross files (e.g. `tr/de/51-persian.txt`).
- Never translated: anything with a `lang` attribute, class `ar`, `translate=no`, the `TEACH` block, Muffle lines.

### Step 15. Platform parity (desktop, Android, iPhone, web app, extension)
- Phones and the web app are built by `node mobile/scripts/build-www.mjs` from `web/` plus `mobile/src`
  overrides. **A new top-level `web/js` file must be added to its `SHARED` list** or the page fails to load there
  (`js/lexicon`, `js/wordlists`, `fonts`, `i18n` are copied as whole folders). iPhone (AltStore) and the web app
  (`webapp/build-web.mjs`, then `webapp/publish-site.mjs` to learntamkeen.com) come from the same bundle: no
  native language code anywhere.
- Desktop ↔ phone twins to keep equal: `app/languages.py` ↔ `languages.js`/`stt.js`/`transcribe-service.js`;
  `app/transcriber/cloud.py` ↔ `stt.js LANGUAGE_CODES`; `app/models_manager.py` ↔ `stt.js OWN_MODEL_*`;
  `app/lexicon.py` ↔ `lexicon-store.js` ↔ `scanwords.js`; `app/arabic.py` ↔ `shared-logic.js` (`parity.json`);
  `app/voices.py` ↔ `cardvoice.js`; `app/db.py` ↔ `store.js` (`parity.test.mjs`).
- Computer-only features: Piper voice, local Whisper/own model, popular Reels, the in-app browser news page.
- Extension: nothing per language beyond the Netflix names.

### Step 16. Tests and checks
- Run: `.venv/Scripts/python.exe -m pytest` and `node --test tests/js/*.test.mjs` (the folder form fails on
  Windows).
- Tests that loop over every language and fail until it is filled in: `languages`, `wordlists`, `trending`,
  `youtube-home`, `browser-home`, `muffles`, `i18n`, `cardvoice`, `grammar`, `course-content`,
  `test_lexicon`, `test_voices`, `parity`.
- Tests with fixed lists to extend: `languages.test.mjs` (~14, exact order), `glyphrewards.test.mjs` (~25),
  `test_books.py` (~72), `scanwords.test.mjs` (~401) and `test_scan_words.py` (~42), `senses.test.mjs` (~125),
  `wordcore.test.mjs` (~38), `library-courses.test.mjs` (~85), `pronscore.test.mjs` (~18), `youtube.test` and
  `ytcaptiontag.test` (`TAUGHT`), `netflix`.
- Add your own `tests/js/<language>.test.mjs` plus cases in `test_languages.py`, `test_lexicon.py`,
  `test_arabic.py` (search folding) and `tests/fixtures/parity.json`.
- **The hands-on check used for every language so far** (web app at 375×812 on fresh storage, `lexicon_base` /
  `books_base` pointing at your local `docs/`): pick the language with an English UI; download its tables and
  meanings; open a book and tap words with No AI; open News, YouTube topics, Trending; check a Frequency-words
  unit plays; check the popup in light and dark; switch the UI to another language and check the new strings.
  Never done yet for any language (say so in your report): the real desktop window, a real phone, real audio
  through Whisper, the AI popup in that language.

### Step 17. Licences, data, release notes, ship
1. Licences: a `licenses/<language>-sources.txt` (what the data is, which files use it, bundled or download,
   source URL and version/date, licence and URL, what was changed, credit lines) + an entry in
   `licenses/index.json` (`{name, license, file, on?}`; T: `parity.test.mjs` test 7, `tests/test_licenses.py`).
   It shows in Settings → Data & updates → "Open-source licenses" and the desktop About page. Also a row in
   `docs/lexicon/README.md` and `tools/course/SOURCES.md` (with its "Free for a paid app?" column). Keep the raw
   download's version and date there (CC-CEDICT's dated edition is the model).
2. Data in `docs/` (lexicon, books, audiobooks, course, grammar) committed with its index entries and sha256,
   LF. It reaches users only when the main chat pushes the release.
3. Tell the main chat what the release notes need (it writes them): a CHANGELOG.md line, `web/changelog.md`,
   `web/js/whatsnew.js`, a bullet in `web/whatis-special.md` if something clever was done, and the counts that
   name every language: `webapp/site/index.html` (learntamkeen.com: "17 languages" plus one native-name span per
   language; **Latin is missing there today**), `docs/index.html`, the counts in `whatis-special.md` ("217 books in
   18 languages", "interface in 17 languages"...). Don't edit CHANGELOG.md or `web/js/prototype.js` yourself when
   other chats are working.
4. Message "Temkeen Main Chat": what was added, commits, test results, what the hands-on check covered, what is
   unfinished (often: audio for 1001-3000, grammar, audiobooks), and any decisions the owner must make.

---

## Part D. What each existing language has (2026-11-28)

| Code | Variety / voice (Azure) | Script, dir, spaces | Word table (licence) | Readings | Course words (voiced) | Grammar en-X / X-en | UI lang | Notes |
|---|---|---|---|---|---|---|---|---|
| es | Mexico / es-MX Dalia | Latin, ltr | Lemmatization Lists (ODbL) | IPA | 3000 (1000) | 50 / 48 | yes | vosotros out; *coger* out (vulgar in Mexico) |
| ar | MSA (+5 dialects) / ar-SA Zariyah | Arabic, **rtl** | CAMeL msa/egy (**GPL**), glf/lev (CC BY) | vowels (CATT) | 3000 (998) | 54 / 50 | yes | dialect courses ar-lev/egy/glf/irq/mor; DLI + ICPT |
| fr | France / fr-FR Denise | Latin | Lemmatization Lists | IPA | 3000 (1000) | 48 / 48 | yes | elided l' d' qu' |
| ja | Standard / ja-JP Nanami | kana+kanji, **unspaced** | IPADIC via kuromoji (NAIST/Apache/MIT) | furigana | 3000 (1000) | 47 / 45 | yes | JMdict second meanings; は needs `say` |
| zh | Mandarin, simplified / zh-CN Xiaoxiao | Han, **unspaced** | CC-CEDICT (CC BY-SA) | pinyin | 3000 (998) | 49 / 49 | yes | `zh_script` switch; DLI |
| ru | Russian / ru-RU Svetlana | Cyrillic | OpenRussian (CC BY-SA) | stress | 3000 (1000) | 50 / 49 | yes | ё=е; aspect pairs |
| it | Italy / it-IT Elsa | Latin | Lemmatization Lists | IPA | 3000 (1000) | 48 / 48 | yes | accentless subtitle spellings |
| tl | Manila / fil-PH Blessica | Latin | tl-roots (CC BY-SA) | — | 3000 (1000) | 48 / 48 | yes | wordfreq code `fil`; root finder |
| pt | Brazil / pt-BR Francisca | Latin | Lemmatization Lists | IPA | 3000 (1000) | 48 / 50 | yes | European forms out |
| ca | Central Catalan / ca-ES Joana | Latin | Lemmatization Lists | IPA | 3000 (1000) | 48 / 48 | yes | Valencian/Balearic forms out |
| ceb | Bisaya / fil-PH Blessica (course only) | Latin | ceb-roots (ODC-By) | — | 2465 (1000) | 48 / 47 | yes | Whisper asked as tl + prompt; BuzzASR, computer only; Wolff dictionary |
| th | Central Thai / th-TH Premwadee | Thai, **unspaced** | none (spelling); th-readings (CC BY-SA) | Paiboon | 3000 (996) | 50 / 52 | yes | TNC counts (CC0); Pathumma model; no full stop |
| de | Germany / de-DE Katja | Latin | Lemmatization Lists + Wiktionary | IPA | 3000 (1000) | 48 / 48 | yes | capitals and ß restored |
| fa | Iran / fa-IR Dilara | Arabic, **rtl** | Wiktionary (CC BY-SA) | Latin transcription | 3000 (997) | 48 / 48 | yes | ZWNJ; Vazirmatn font; ي/ك fixed; DLI |
| hi | India / hi-IN Swara | Devanagari | Wiktionary | romanization (rule) | 3000 (993) | 51 / 50 | yes | English loans out; heard as Urdu |
| ko | Korea / ko-KR SunHi | Hangul | Wiktionary + FrequencyWords | Revised Romanization | 3000 (1000) | 50 / 46 | yes | Hanja row; DLI |
| la | Latin (card voice: it-IT Elsa) | Latin | Wiktionary + Gutenberg counts | macrons | **none** | **none** | **no** | study-only; Italian voice switch |
| en | US / en-US Jenny | Latin | Lemmatization Lists + CMUdict | US IPA | 3000 (1000) | taught by X-en | source | phrasal verbs |

Words 1001-3000 are text only everywhere (device voice) until the Azure slot in Feb-Mar 2027.
Piper (computer) voices exist for es ar fr ru it pt ca de fa en la(Italian); none for ja zh th hi ko (NC
licences) or tl ceb.

---

## Part E. Traps met before, by language (short)

- **ar:** GPL tables must stay downloads; dialect forms kept out of MSA (مش, بس, اللي); a dialect is hard-wired
  in ~10 lists (coursedata `ARABIC_VARIETIES`, grammardata `DIALECTS`, build_course `DIALECT_ID`,
  `dialect/overlap.mjs`, dialectvoice `DIALECT_VOICES` + `COURSE_TITLES`...); Whisper writes MSA for dialect audio
  (check scores 0.40-0.78); Iraqi IPA: plain `g` works, final `gg`.
- **ceb:** Whisper doesn't know it (asked as Tagalog with a tested prompt); cloud transcription off, phone sends to
  the computer; NLLB text full of English, names, Tagalog, Hiligaynon; Wolff's three vowels (o/u, e/i folded).
- **de:** wordfreq lower-cases and writes ß as ss; separable verbs; country names in the dative in translations.
- **en:** contraction pieces (didn, ll); heteronyms need `say`; no examples pack.
- **fa:** colloquial subtitle spellings written standard; ZWNJ; Arabic letters from Whisper; reuses Arabic RTL and
  search folding but not its analyzer.
- **hi:** English loans out; heard as Urdu; । ॥; woman's voice → feminine first-person sentences; caste/clan
  names out.
- **ja:** wordfreq splits verb pieces (own forms script); Intl.Segmenter cuts words; kana and kanji spellings are
  one word.
- **ko:** wordfreq splits into pieces (own counts from subtitles); particles; swear words removed from the
  1000-form list but kept in the course; lowest agreement with other corpora (48%).
- **la:** no wordfreq (Gutenberg counts); no Azure voice (Italian reads it); j/i, v/u folding in keys but not search;
  study-only (test exception); YouTube needs quotes.
- **pt:** Brazilian only; "o" needs `say`.
- **ru:** OpenRussian picked lemmas alphabetically until fixed; ё/е.
- **th:** not in wordfreq; segmenter needs fix-ups; no full stop (test `NO_STOP`); WikiMatrix unusable; the
  Pathumma listening model isn't downloaded now, so `check_audio th` fails.
- **tl:** wordfreq `fil`; Taglish loans only where natural; ranking not fully repeatable (~140 roots differ between
  runs, cause unknown).
- **zh:** traditional characters in subtitle lists; CEDICT simplification bug (什么); single characters matter.

---

## Part F. Known gaps and open questions (as of 2026-11-28)

Bugs or loose ends a new-language chat will run into (fix them in passing, with the main chat's OK):
1. The popup's IPA tooltip says "US pronunciation (CMU)" for every language but th and ko (wrong for Hindi).
2. `la` is missing from the app.css Latin-font reset list (~line 330); `de` from the phone's download size
   estimates (`lexicon-store.js`).
3. Five separate sentence-end patterns; Hindi । ॥ missing from `words.js`, CJK stops from `cardtext.js`.
4. RTL and unspaced checks hard-coded to ar/fa and ja/zh/th in ~13 files (Step 2).
5. Phone "computer only" transcription written for Bisaya only.
6. `seen.js readDictionaries` reads an unknown file kind as an Arabic dictionary; `teach()` throws for a code
   missing from `TEACH`.
7. learntamkeen.com says "17 languages" and leaves out Latin; the OCR tests don't list `la`; `test_books.py` and
   `glyphrewards.test.mjs` use fixed lists.
8. `tools/course/README.md` is out of date (Step 11 note); the wordfreq scratch venv is gone; Pathumma (Thai
   listening check) isn't downloaded.
9. Licence files: no `licenses/*.txt` names `th-readings.json.gz`; `tagalog-sources.txt` doesn't name wordfreq;
   Persian has no `persian-sources.txt` (one convention should be chosen: one file per language).
10. Building examples and Glyph data needs git-ignored files that exist only on the PC that built the course.

Questions for the owner:
1. Should a new language be hidden behind a prototype switch until it is complete (it would appear only on his
   devices), or appear for everyone as soon as the basics work, as every language so far did?
2. Korean's 1000-form list removes swear words while every course keeps them "as counted": which rule wins?
3. The "no group slurs" rule exists only in commit messages and notes: confirm it as a written rule (this SOP
   states it).
4. Azure is booked to about March 2027: should a new language's audio wait, or move to the paid tier?
5. Bisaya has 2,465 Frequency words, but the Glyph's last chapter needs 3,000: lower the goal per language?
6. A language with no Azure voice and no commercially usable voice: read it with a related language's voice (as
   Bisaya and Latin), or ship it without course audio (as Moroccan Arabic)?
7. Pending licence calls already on the list: non-commercial quotes kept only as evidence in the Gulf and Iraqi
   dialect files; whether the Thai National Corpus's unclear terms are acceptable.
