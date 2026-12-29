# Arabic word dictionaries

These files let Tamkeen work out the dictionary form (lemma) of an Arabic word, so that a word
the learner has seen counts as seen in every form it takes. The apps download them from here the
first time someone learning Arabic agrees to it (`app/lexicon.py` on the computer,
`mobile/src/js/lexicon-store.js` on the phone); `web/js/lexicon/arabic.js` reads them.

They are **not Tamkeen's own work**. Each is a cut-down copy of a morphology database published
by the [CAMeL Lab](https://nyuad.nyu.edu/en/research/faculty-labs-and-projects/computational-approaches-to-modeling-language-lab.html)
at New York University Abu Dhabi for [CAMeL Tools](https://github.com/CAMeL-Lab/camel_tools),
and each keeps the licence of the database it was made from:

| File | Made from | Licence |
|---|---|---|
| `ar-msa.json.gz` | `calima-msa-r13` (Modern Standard Arabic; derived from Aramorph 1.2.1 / the Buckwalter analyzer) | GNU GPL version 2: `LICENSE-GPL-2.0.txt` |
| `ar-egy.json.gz` | `calima-egy-r13` (Egyptian Arabic) | GNU GPL version 2: `LICENSE-GPL-2.0.txt` |
| `ar-glf.json.gz` | `calima-glf-01` (Gulf Arabic) | Creative Commons Attribution 4.0: `LICENSE-CC-BY-4.0.txt` |
| `ar-lev.json.gz` | `calima-lev-01` (Levantine Arabic) | Creative Commons Attribution 4.0: `LICENSE-CC-BY-4.0.txt` |

For Spanish, French and Italian the files are tables of word forms and their dictionary forms
(hablas → hablar), read by `web/js/lexicon/romance.js`:

| File | Made from | Licence |
|---|---|---|
| `es-lemmas.json.gz`, `fr-lemmas.json.gz`, `it-lemmas.json.gz`, `en-lemmas.json.gz` | [Lemmatization lists](https://github.com/michmech/lemmatization-lists) by Michal Měchura; word counts from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer (CC BY-SA 4.0) to keep the forms people meet and to choose between two dictionary forms for one spelling | Open Database License 1.0: `LICENSE-ODbL-1.0.txt` |

The English table also carries US pronunciations (IPA) for the 60,000 commonest words, converted
from the [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) (BSD-style licence:
`LICENSE-CMUdict.txt`); `web/js/lexicon/english.js` reads them, with a hand-written list of common
phrasal verbs.

Tagalog has no full table of forms: `tl-roots.json.gz` is [wordfreq](https://github.com/rspeer/wordfreq)'s
Filipino word list (CC BY-SA 4.0: `LICENSE-CC-BY-SA-4.0.txt`), most common first, made by
`tools/build_lemmas.py tl=wordfreq`. `web/js/lexicon/tagalog.js` takes prefixes, infixes, suffixes and
repeated syllables off a word and keeps the result only when it is a word in that list. Its `forms` are the
roots of about 10,000 verb forms (tumayo: tayo, kinuha: kuha), from Wiktionary's conjugation tables and
[UD_Tagalog-NewsCrawl](https://github.com/UniversalDependencies/UD_Tagalog-NewsCrawl)'s hand-made lemmas
(CC BY-SA 4.0), which the root finder takes before its rules. They are added by
`tools/build_meanings.py --grammar tl` (which also gives `tl-meanings.json.gz` its roots, verb focuses and
aspect forms): run it again after rebuilding the word list, which starts with no forms.

Russian has one table of word forms with stress, read by `web/js/lexicon/russian.js`:

| File | Made from | Licence |
|---|---|---|
| `ru-lemmas.json.gz` | The [OpenRussian.org dictionary data](https://github.com/Badestrand/russian-dictionary) (much of it from Wiktionary): every form of each noun, adjective and verb with its stress, and each verb's aspect partner; word counts from wordfreq (CC BY-SA 4.0) to keep common forms | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_russian.py`. The Spanish, French and Italian tables are rebuilt with `tools/build_lemmas.py` (see the top of that file); a few common Italian
words the lists get wrong are corrected there by hand (`EXTRA`).

Japanese and Chinese have a dictionary each that splits their text (written without spaces) into
words and gives each word's reading, for furigana and pinyin (`web/js/lexicon/japanese.js`,
`chinese.js`, `readings.js`):

| File | Made from | Licence |
|---|---|---|
| `ja-ipadic.bin.gz` | The IPADIC dictionary (mecab-ipadic-2.7.0-20070801, Nara Institute of Science and Technology) as prepared by [kuromoji.js](https://github.com/takuyaa/kuromoji.js) 0.1.2 (Apache 2.0), whose tokenizer is ported to `web/js/lexicon/kuromoji.js`: padding removed, entry descriptions shortened (pronunciations dropped), packed into one binary file | NAIST / ICOT notice, Apache 2.0 and MIT: `LICENSE-IPADIC.txt` |
| `zh-cedict.json.gz` | [CC-CEDICT](https://cc-cedict.org) (MDBG, 2026-10-17): every word in simplified characters with its pinyin and traditional spelling (definitions dropped; one reading per word, a few common characters' readings set by hand); word counts from [wordfreq](https://github.com/rspeer/wordfreq) to choose the likeliest way to cut a sentence | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

Both are rebuilt with `tools/build_cjk.py` (see the top of that file).

Thai has a table of how each word is said, shown over Thai text (`web/js/lexicon/thai.js`, `readings.js`):

| File | Made from | Licence |
|---|---|---|
| `th-readings.json.gz` | English Wiktionary's Thai entries as extracted by [Wiktextract](https://kaikki.org) (Tatu Ylonen): each word's Paiboon-style romanization with tone marks, and which words come from Pali or Sanskrit (from the etymologies) | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_thai_readings.py`.

German has a table of word forms like Spanish's, read by `web/js/lexicon/german.js` (which also joins a
separable verb's prefix back on, "fängt … an" is anfangen, and takes unknown compound words apart):

| File | Made from | Licence |
|---|---|---|
| `de-lemmas.json.gz` | [Lemmatization lists](https://github.com/michmech/lemmatization-lists) (`lemmatization-de.txt`) with wordfreq's counts, as above; keys keep their capitals (Essen "food", essen "to eat"); from the English Wiktionary's German entries (Wiktextract, CC BY-SA 4.0) only facts: which spellings the 1996 reform replaced (dictionary forms are in today's spelling, the old ones still find them), Switzerland's ss spellings, uninflected words the list leaves out (aber, dass), and `caps_first`, the words whose capitalised spelling is the commoner in the middle of a sentence in Wiktionary's example sentences (Zeit). Dictionary forms are listed commonest first (`ranked`) | Open Database License 1.0: `LICENSE-ODbL-1.0.txt` (the Wiktionary facts: CC BY-SA 4.0) |

Rebuilt with `tools/build_lemmas.py de=<lemmatization-de.txt>,<kaikki.org German .jsonl.gz>`.

Persian has a table of word forms (`web/js/lexicon/persian.js`), which also takes apart the forms it doesn't list
(the verbs' prefixes and person endings, the plural, ezafe and pronoun endings on nouns):

| File | Made from | Licence |
|---|---|---|
| `fa-lemmas.json.gz` | English Wiktionary's Persian entries as extracted by [Wiktextract](https://kaikki.org) (Tatu Ylonen): every headword, the forms in its conjugation and declension tables and which word each belongs to, and each verb's present and past stem; word counts from wordfreq (CC BY-SA 4.0) to keep the forms people meet | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_persian.py`; `fa-meanings.json.gz` (below) with `tools/build_meanings.py fa`.

Hindi has a table of word forms and their dictionary forms (लड़कों → लड़का, किया → करना), read by
`web/js/lexicon/hindi.js`, which also works out how each word is said (shown over Hindi text) and uses the
table's readings for the words its rule gets wrong:

| File | Made from | Licence |
|---|---|---|
| `hi-lemmas.json.gz` | English Wiktionary's Hindi entries as extracted by [Wiktextract](https://kaikki.org) (Tatu Ylonen): every word of its own, the forms in its inflection table and the "form of" entries, and Wiktionary's romanization where it differs from the app's rule; word counts from [wordfreq](https://github.com/rspeer/wordfreq) to order the words and to choose between two dictionary forms for one spelling | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_hindi.py`.

Korean has a list of dictionary words, read by `web/js/lexicon/korean.js`, which takes particles and verb
endings off a word (학교에서 → 학교, 먹었어요 → 먹다) and keeps a result only when it is a word of the list:

| File | Made from | Licence |
|---|---|---|
| `ko-words.json.gz` | English Wiktionary's Korean entries as extracted by [Wiktextract](https://kaikki.org) (Tatu Ylonen): each word, its part of speech, and each verb's and adjective's stems from its conjugation table; ranked by how often each word is used in Korean film and TV subtitles (OpenSubtitles 2018, as counted by [FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0), each counted form given to its dictionary word | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_korean_words.mjs` (see the top of that file). Korean's readings over the
text (Revised Romanization) need no file: the app works them out from the letters.

Latin has a table of word forms, read by `web/js/lexicon/latin.js`, matched without macrons, with j as i and v as
u (puellārum → puella, amāvisset → amō, jam = iam), and with -que, -ne and -ve taken off a word it doesn't know:

| File | Made from | Licence |
|---|---|---|
| `la-lemmas.json.gz` | English Wiktionary's Latin entries as extracted by [Wiktextract](https://kaikki.org) (Tatu Ylonen): every form their inflection tables and "form of" entries list, with its dictionary form written with macrons; a form two words share goes to the commoner, counted in Project Gutenberg's public-domain Latin books (only counts kept) | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |

It is rebuilt with `tools/build_latin.py` (see the top of that file).

What was changed in the Arabic files: only the fields the lookup needs were kept (word pieces, their categories and
which go together, lemma, part of speech, root, corpus frequency, spelling); glosses,
tokenizations and phonetics were dropped, and the result was written as gzipped JSON.

To rebuild them, download the four databases from
<https://github.com/CAMeL-Lab/camel-tools-data/releases> (the `morphology_db_calima-*` files), unzip, and run:

    python tools/build_lexicon.py msa=<path>/morphology.db egy=<path>/morphology.db glf=<path>/morphology.db lev=<path>/morphology.db

`index.json` lists each file's size and SHA-256 checksum; the apps refuse a file that doesn't match.
The rest of this repository is under its own licence (see `LICENSE` at the top); these files are
only stored alongside it.

## Word meanings (No AI)

Someone who chooses **No AI** in Settings → Word definitions gets a word's meanings from these files
instead of an AI provider (`web/js/meanings.js`, `web/js/lexicon/meaningdata.js`): one per language,
downloaded only then.

| File | Made from | Licence |
|---|---|---|
| `<lang>-meanings.json.gz` (ar, es, fr, it, ru, en, tl, ja, zh, pt, ca, ceb, th, ko, la) | The English [Wiktionary](https://en.wiktionary.org) as extracted by [Wiktextract](https://github.com/tatuylonen/wiktextract) ([kaikki.org](https://kaikki.org)): each word's part of speech, its first few definitions, its full spelling (Arabic vowels, Russian stress), reading (kana, pinyin), Arabic root or Korean Hanja, and which word each form belongs to. Arabic includes Wiktionary's Egyptian, Levantine, Gulf, Hijazi, Moroccan and Tunisian words; English keeps only common words and phrases made of them | Creative Commons Attribution-ShareAlike 4.0: `LICENSE-CC-BY-SA-4.0.txt` |
| `<language>-grammar.json.gz` (ar, fr, it, ja, th, zh; for Grammar notes only, by `tools/build_grammar.py`) | English Wiktionary, extracted by kaikki.org: helper verbs, measure words, prepositions, participles | CC BY-SA 4.0 |

Each meanings file also has words its language's own entries lack, from the translation tables of Wiktionary's English entries (the English word, with the sense it translates, as their meaning), and `english`: those tables turned round (English word: the language's words, main sense first), added by `tools/build_meanings.py --english` in one reading of the English file. Same source and licence.

Every meanings file (the second ones below too) also has `same`: pairs of English words that are one sense, among a
word's meanings ("enchantment|magic", "gratuity|tip"), so Add words' "Which meaning?" doesn't ask between them. A pair is
listed only when English Wiktionary gives each word as a synonym of the other (one-way links are left out). Added by
`python tools/add_same_senses.py <English .jsonl.gz>`, which must be run again after any of the build tools rewrites a
meanings file (they write it without the list; `tests/js/senses.test.mjs` fails until it is back). Same source and licence.

Rebuilt with `tools/build_meanings.py` (see the top of that file). The later languages (pt, ca, ceb, th, de)
are made the same way; German's keys write ß as ss, so today's spelling, the one from before 1996 and
Switzerland's (Straße, Strasse) find the same entries.

Arabic has a second meanings file, asked when Wiktionary lacks a word (or has it only as a name):

| File | Made from | Licence |
|---|---|---|
| `ar-camel-meanings.json.gz` | The English glosses of the CAMeL Tools morphology databases (CAMeL Lab, NYU Abu Dhabi), the same databases as the Arabic word tables above: calima-msa-r13 (Standard Arabic, from the SAMA/Buckwalter lexicon) and calima-egy-r13 (Egyptian; marked as Egyptian). 39,294 dictionary words with their part of speech, vowelled form and root, and each stem spelling pointing to its word. The Gulf and Levantine databases have no glosses yet | GNU GPL v2: `LICENSE-GPL-2.0.txt` |

Rebuilt with `tools/build_arabic_glosses.py` (see the top of that file).

Japanese has a second meanings file too, asked when Wiktionary lacks a word:

| File | Made from | Licence |
|---|---|---|
| `ja-jmdict-meanings.json.gz` | [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) (`JMdict_e`, the Electronic Dictionary Research and Development Group): only the words the Wiktionary file has no entry or form for, and of those the ones Tamkeen's Japanese word splitter gives as one word (`ja-ipadic.bin.gz`) or JMdict marks as common; each with its first two senses (two glosses each, shortened), part of speech and reading. No archaic or obsolete senses, no single kana. About 57,000 words in 1.5 MB | CC BY-SA 4.0 under the EDRDG licence (commercial use allowed with credit): `LICENSE-JMdict.txt` |

Rebuilt with `python tools/build_jmdict.py <JMdict_e.gz>`, then `node tools/trim_jmdict.mjs`. JMdict's example sentences
(the Tanaka corpus) are not used: they are Tatoeba's, which the examples files already have.


## Example sentences and the free Mnemonic maker (no AI key)

With no AI key, "Add words" fills in a real example sentence for a word and the review card's Mnemonic maker
finds English words that sound like it (`web/js/examples.js`, `web/js/lexicon/exampledata.js`,
`web/js/review/soundout.js`, `web/js/review/freemnemonic.js`). Their files are downloaded the first time they
are needed:

| File | Made from | Licence |
|---|---|---|
| `<lang>-examples.json.gz` (every language taught but English) | Short sentences from [Tatoeba](https://tatoeba.org) with their English translation, a few for each word, each keeping its Tatoeba number; the English Wiktionary's usage examples (Wiktextract, kaikki.org), filed under their word; each word's IPA from Wiktionary (Latin: the Church pronunciation; Arabic and Persian: every word a spelling can be, with its part of speech); Chinese also every CC-CEDICT word's pinyin; the Basics course's sentence for each of its 1,000 words (Tamkeen's own, source `b`); which dictionary word each word of the sentences is a form of (`forms`, `also`, from the meanings file: مشاكل → مشكلة, Teile → Teil) | CC BY 2.0 FR (Tatoeba), CC BY-SA 4.0 (Wiktionary, CC-CEDICT): `LICENSE-card-helpers.txt` |
| `en-keywords.json.gz` | 10,000 common English dictionary words with their US pronunciation (the CMU dictionary, from `en-lemmas.json.gz`), what kind of thing each names (WordNet 3.0's lexicographer files: animal, artifact, food...) and how common it is (FrequencyWords' OpenSubtitles counts), 2,600 common adjectives, and for 22,500 common meaning words (and "to <verb>"s) the keywords tied to them: WordNet's synonyms, kinds, parts, broader words, definition words and sister words, and GloVe 6B's nearest neighbours (only the ties are kept) | CMUdict, WordNet 3.0 licence, CC BY-SA 4.0, GloVe PDDL 1.0: `LICENSE-card-helpers.txt` |
| `<lang>-keywords.json.gz` (es, fr, de, it, pt, ru, ca) | Keywords in that app language: FrequencyWords' common words (rank ≤ 25,000) that its meanings file has as a noun, verb, adjective or adverb (main sense), with Wiktionary's IPA and the English words its first meanings come down to (for WordNet's kinds and en-keywords' ties) | CC BY-SA 4.0 (FrequencyWords, Wiktionary), WordNet 3.0 licence: `LICENSE-card-helpers.txt` |

Since 2026-11-17 the files also keep a further Tatoeba sentence for every word form that has none yet
(`tools/build_examples.py more <tatoeba dir> <langs> --wiki <dir>`, up to 150,000 Tatoeba sentences; Japanese and Chinese
the next shortest, up to 60,000), and, where Tatoeba is thin, sentences from Wikipedia with their English for word forms
with no sentence at all (source `p`): Catalan, Arabic, Korean, Persian, Tagalog and Latin, from
[OPUS](https://opus.nlpl.eu)'s WikiMatrix v1 (Schwenk et al. 2019; Wikipedia's text, CC BY-SA), at most 15,000 a language.
WikiMatrix's pairs are matched by machine and often wrong, so a pair is kept only when it is short and tidy (no numbers,
brackets or lists, a full stop at the end, an English line of a like length, no Latin letters in Arabic, Persian or Korean)
and the language's meanings file agrees with it: at least 40% (Tagalog and Latin 50%) of its words that the file knows, and
at least two, have a meaning with a word of the English line. The app ranks them after Tatoeba's
(`web/js/lexicon/exampledata.js`). Thai's OPUS wikimedia pairs and Hindi's WikiMatrix pairs were tried and left out
(nearly all names or wrongly matched). Licence: `LICENSE-card-helpers.txt`.

Rebuilt with `tools/build_examples.py` (see the top of that file), then `node tools/enrich_examples.mjs` (adds the
Basics course sentences and the forms table to every examples file, and updates their sha256 in index.json).
