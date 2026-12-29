"""Grammar notes (prototype "grammar_notes"): what the meanings files leave out, for the words learners meet.

    python tools/build_grammar.py fr=<saved kaikki file> it=<...> ... [--out <folder>] [--all]

docs/lexicon/<lang>-meanings.json.gz (tools/build_meanings.py) holds of a word's grammar what the dictionary popup shows.
This makes a small second file, docs/lexicon/<lang>-grammar.json.gz, with only what is missing there and a card's grammar
notes need (web/js/lexicon/grammarfacts.js): the helper verb of French and Italian and their irregular forms, the gender
Wiktionary gives with a meaning and not with the word, the measure words of Chinese, Japanese and Thai, the Arabic participles,
the preposition a verb takes. Without `--all` only for the common words (the app's own list, web/js/wordlists, and the
course); the files there are made with `--all`. (Korean gains nothing: four words.)

Source: English Wiktionary by way of kaikki.org (Wiktextract), CC BY-SA 4.0, as the meanings files; read from a file saved
before (this never downloads). Each entry is matched to its meaning by key, written form, part of speech and place among
those: build this again after the meanings file of the language is.
"""

from __future__ import annotations

import gzip
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_meanings as bm  # noqa: E402

PREPOSITIONS = {"fr": {"à", "de", "en", "sur", "avec", "pour", "contre", "dans", "par"},
                "it": {"a", "di", "da", "in", "su", "con", "per"},
                "ar": {"بِ", "بـ", "ب", "فِي", "عَلَى", "مِن", "مِنْ", "إِلَى", "عَن", "عَنْ", "لِ", "لـ", "مَعَ"}}
WITH = re.compile(r"\[(?:\+|with|construed with)\s+(\S+?)[\s\]]")
CLASSIFIERS = re.compile(r"\(Classifiers?: ([^()]*)\)")


def plain(word: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", word) if not unicodedata.combining(c))


def measures(entry: dict, lang: str) -> list[str]:
    """The measure words of the first meaning that names any, two at most; for Chinese, Mandarin ones."""
    for sense in entry.get("senses") or []:
        for gloss in sense.get("glosses") or []:
            m = CLASSIFIERS.search(str(gloss))
            if not m:
                continue
            out: list[str] = []
            for part in re.split(r";|\bor\b", m.group(1)):
                bits = part.split()
                # (the letters behind it say the variety: "m" Mandarin, "c" Cantonese ...; none: every variety)
                if bits and (len(bits) == 1 or "m" in bits[1:]) and bits[0] not in out:
                    out.append(bits[0])
            if out:
                return out[:2]
    return []


def told(entry: dict, *tags: str, form_of: str = "conjugation") -> str:
    """The first one-word form of the entry's table with exactly these tags (its plain set, not the reflexive one)."""
    want = set(tags)
    for f in entry.get("forms") or []:
        form = str(f.get("form") or "")
        if f.get("source") == form_of and form not in ("", "-") and " " not in form and "'" not in form and set(f.get("tags") or []) == want:
            return form
    return ""


def more_info(entry: dict, lang: str) -> tuple[list[str], list[list[str]]]:
    """(grammar words, rows) of an entry, the ones build_meanings doesn't have; labels as grammarfacts.js reads them."""
    words: list[str] = []
    rows: list[list[str]] = []
    pos = entry.get("pos")
    senses = [s for s in entry.get("senses") or [] if s.get("glosses") and not s.get("form_of")]
    head = [f for f in entry.get("forms") or [] if not f.get("source")]

    def add(label: str, form: str, said: str = "") -> None:
        if form and form != entry.get("word"):
            rows.append([label, form, said] if said else [label, form])

    if lang in ("fr", "it") and pos == "noun" and senses:
        tags = set(senses[0].get("tags") or [])
        if tags & {"masculine", "feminine"}:
            words.append("masculine or feminine" if {"masculine", "feminine"} <= tags else "masculine" if "masculine" in tags else "feminine")
    if lang in ("fr", "it") and pos in ("noun", "adj"):
        for f in head:
            tags = set(f.get("tags") or [])
            if tags in ({"plural"}, {"feminine"}, {"masculine", "plural"}, {"feminine", "plural"}):
                label = bm.form_label(tags)
                if not any(r[0] == label for r in rows):
                    add(label, str(f.get("form") or ""))
    if lang == "fr" and pos == "verb":
        helper = next((str(f["form"]) for f in entry.get("forms") or [] if f.get("source") == "conjugation"
                       and "multiword-construction" in (f.get("tags") or []) and "gerund" in (f.get("tags") or [])), "")
        if re.match(r"(ayant|étant)\b", helper):
            rows.append(["auxiliary", "avoir" if helper.startswith("ayant") else "être"])
        add("present (je)", told(entry, "first-person", "indicative", "present", "singular"))
        add("present (nous)", told(entry, "first-person", "indicative", "present", "plural"))
        add("past participle", told(entry, "participle", "past"))
        add("future (je)", told(entry, "first-person", "future", "indicative", "singular") or told(entry, "first-person", "future", "singular"))
    if lang == "it" and pos == "verb":
        for f in head:
            tags, form = set(f.get("tags") or []), str(f.get("form") or "")
            if tags == {"auxiliary"} and plain(form) in ("essere", "avere"):
                rows.append(["auxiliary", plain(form)])
            elif tags == {"first-person", "present", "singular"}:
                add("first-person singular present", form)
            elif tags == {"participle", "past"}:
                add("past participle", form)
        add("present subjunctive (io)", told(entry, "first-person", "present", "singular", "subjunctive"))
    if lang in PREPOSITIONS and pos == "verb":
        found: list[str] = []
        for s in senses[:3]:
            for t in s.get("info_templates") or []:
                m = WITH.search(str(t.get("expansion") or ""))
                if m and unicodedata.normalize("NFC", m.group(1)) in PREPOSITIONS[lang] and m.group(1) not in found:
                    found.append(m.group(1))
        for p in found[:2]:
            rows.append(["preposition", p])
    if lang == "zh":
        rows += [["classifier", c] for c in measures(entry, lang)]
        if pos == "verb" and any("verb-object" in (s.get("tags") or []) for s in senses):
            words.append("verb-object")
    if lang in ("ja", "ko", "th"):
        label = "classifier" if lang == "th" else "counter"
        named = [str(f["form"]) for f in head if label in (f.get("tags") or []) and f.get("form")] if pos == "noun" else []
        if not named and pos == "noun":
            named = measures(entry, lang)
        rows += [[label, c] for c in list(dict.fromkeys(named))[:2]]
    if lang == "th":
        for f in head:
            if "abstract-noun" in (f.get("tags") or []):
                rows.append(["abstract-noun", str(f["form"])])
    if lang == "ja" and pos == "verb" and senses:
        tags = set(senses[0].get("tags") or [])
        if len(tags & {"transitive", "intransitive"}) == 1:
            words.append("transitive" if "transitive" in tags else "intransitive")
    if lang == "ja" and pos == "adj":
        if any("-na" in (s.get("tags") or []) for s in senses):
            words.append("na-adjective")
    if lang == "ar" and pos == "verb":
        for label, tags in (("active participle", {"active", "participle"}), ("passive participle", {"passive", "participle"})):
            f = next((f for f in entry.get("forms") or [] if f.get("source") == "conjugation" and {"active", "passive", "participle"} & set(f.get("tags") or []) == tags
                      and str(f.get("form") or "-") != "-"), None)
            if f:
                add(label, str(f["form"]), str(f.get("roman") or ""))
    return words, rows


def common(lang: str) -> set[str]:
    """The keys of the words in the app's word list of the language and in its course."""
    text = (bm.ROOT / "web" / "js" / "wordlists" / f"{lang}.js").read_text(encoding="utf-8")
    words = set(re.findall(r"[^\s\"'`,\[\];]+", text))
    course = bm.ROOT / "docs" / "course" / lang / "course.json"
    if course.exists():
        words |= set(re.findall(r'"word":\s*"([^"]+)"', course.read_text(encoding="utf-8")))
    return {bm.key(w, lang) for w in words}


def register(lang: str, packed: bytes, words: int) -> None:
    """The file's line in docs/lexicon/index.json: its size and checksum, which the app checks before it keeps the file."""
    path = bm.OUT / "index.json"
    index = json.loads(path.read_text(encoding="utf-8"))
    index["files"][f"gram-{lang}"] = {
        "file": f"{lang}-grammar.json.gz", "bytes": len(packed), "sha256": hashlib.sha256(packed).hexdigest(),
        "title": f"{bm.NAMES[lang]} grammar", "db": "English Wiktionary (Wiktextract, kaikki.org)", "license": "CC-BY-SA-4.0", "words": words}
    index["files"] = dict(sorted(index["files"].items()))
    path.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")


def build(lang: str, source: str, out: Path, every: bool) -> None:
    main_file = json.loads(gzip.decompress((bm.OUT / f"{lang}-meanings.json.gz").read_bytes()))
    data, forms = main_file["words"], main_file["forms"]
    wanted = None if every else common(lang)
    seen: dict[tuple, int] = {}
    words: dict[str, list] = {}
    kept = 0
    with gzip.open(source, "rt", encoding="utf-8") as lines:
        for line in lines:
            try:
                e = json.loads(line)
            except ValueError:
                continue
            word, pos = e.get("word"), e.get("pos", "")
            if e.get("lang_code") not in (lang, "cmn" if lang == "zh" else lang) or not word or not bm.senses(e, lang)[0]:
                continue
            k, shown = bm.key(word, lang), bm.shown_form(e, lang)
            place = (k, shown, pos)
            nth = seen.get(place, 0)
            seen[place] = nth + 1
            simplified = [bm.key(str(f["form"]), lang) for f in e.get("forms") or [] if "Simplified-Chinese" in (f.get("tags") or [])] if lang == "zh" else []
            if wanted is not None and k not in wanted and not any(s in wanted for s in simplified):
                continue
            groups = [g for g in data.get(k) or [] if g[0] == shown and g[1] == pos]
            if nth >= len(groups):
                continue
            had = groups[nth][4] if len(groups[nth]) > 4 and groups[nth][4] else [[], []]
            base = bm.grammar_info(e, lang) or [[], []]
            w2, r2 = more_info(e, lang)
            ws = [w for w in dict.fromkeys(base[0] + w2) if not any(w == x or w in x.split() for x in had[0])]
            labels = {r[0] for r in had[1]}
            rs = [r for i, r in enumerate(base[1] + r2) if r[0] not in labels and r not in (base[1] + r2)[:i]]
            if pos in ("noun", "adj"):  # (a plural the file's list of forms has already: "maisons: plural of maison")
                rs = [r for r in rs if not any(f[0] == k for f in forms.get(bm.key(r[1], lang)) or [])]
            if ws or rs:
                words.setdefault(k, []).append([shown, pos, nth, ws, rs])
                kept += 1
    packed = gzip.compress(json.dumps({"format": 1, "kind": "grammar", "lang": lang, "source": "English Wiktionary (Wiktextract, kaikki.org)",
                                       "license": "CC-BY-SA-4.0", "words": words}, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0)
    (out / f"{lang}-grammar.json.gz").write_bytes(packed)
    if out == bm.OUT:
        register(lang, packed, len(words))
    print(f"{lang}: {kept} entries, {len(packed):,} bytes, sha256 {hashlib.sha256(packed).hexdigest()[:12]}", flush=True)


def main(args: list[str]) -> None:
    out, every = bm.OUT, "--all" in args
    args = [a for a in args if a != "--all"]
    if "--out" in args:
        i = args.index("--out"); out = Path(args[i + 1]); del args[i:i + 2]
    for arg in args:
        lang, _, source = arg.partition("=")
        build(lang, source, out, every)


if __name__ == "__main__":
    main(sys.argv[1:])
