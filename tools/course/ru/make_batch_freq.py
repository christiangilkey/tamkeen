"""Turn a draft of Russian Frequency words 1001-3000 into a batch for tools/course/add_batch.py, checking it.

    python tools/course/ru/make_batch_freq.py tools/course/build/draft-ru-1001.txt  ->  tools/course/build/batch-ru-1001.json

Like make_batch.py (words 1-1000), but for words 1001-3000 (FREQUENCY-3000.md): the rank is the candidate's
`rank` in tools/course/ru/candidates.json, and the sentence marks the word with ⟦ ⟧ itself. A draft line:
    rank | word | pos | meaning | sentence with ⟦word⟧ | translation with ⟦ ⟧ [| say]
- meaning: short English; the word with its stress is added in brackets from the OpenRussian data (а́дрес),
  unless the meaning already ends with it; words of one vowel and words with ё get none; a perfective verb's
  bracket says so: "(поговори́ть, pf.)". Every other Russian word in the meaning must show its stress.
- form: the marked part of the sentence, when it isn't written like the word.
It stops on anything wrong: a rank out of order, used, or not a candidate; a word or a sentence already in
the course; a sentence too long or not ending like one; not exactly one ⟦ ⟧; a stress it can't tell.
Needs only the OpenRussian CSVs in tools/course/build/openrussian (no wordfreq: frequencies aren't used here).
"""

from __future__ import annotations

import gzip
import json
import re
import sys
import types
import unicodedata
from pathlib import Path

# rank.py imports wordfreq for its frequencies; the grouping used here doesn't need them.
if "wordfreq" not in sys.modules:
    try:
        import wordfreq  # noqa: F401
    except ImportError:
        stub = types.ModuleType("wordfreq")
        stub.word_frequency = lambda *a, **k: 0.0
        stub.top_n_list = lambda *a, **k: []
        stub.zipf_frequency = lambda *a, **k: 0.0
        sys.modules["wordfreq"] = stub

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from rank import BUILD, grouper, match  # noqa: E402

ROOT = HERE.parent.parent.parent
VOWELS = "аеёиоуыэюя"
ACUTE = "́"
POS = {"noun", "verb", "adj", "adv", "prep", "conj", "pron", "part", "num", "interj"}
DICT_POS = {"noun": "noun", "verb": "verb", "adj": "adj"}


def fold(s: str) -> str:
    return unicodedata.normalize("NFC", s).lower()


def plain(s: str) -> str:
    return unicodedata.normalize("NFC", unicodedata.normalize("NFD", s).replace(ACUTE, "")).lower().replace("ё", "е")


def main(draft_path: str) -> None:
    draft = Path(draft_path)
    cands = {c["rank"]: c for c in json.loads((HERE / "candidates.json").read_text(encoding="utf-8"))["words"]}
    table = json.loads(gzip.open(ROOT / "docs" / "lexicon" / "ru-lemmas.json.gz", "rt", encoding="utf-8").read())
    entries, owner, _ = grouper(str(BUILD / "openrussian"))
    course = json.loads((HERE / "words.json").read_text(encoding="utf-8"))["words"]
    seen = {f"{fold(w['word'])}|{w['pos']}": w["n"] for w in course}
    sentences = {plain(w["sentence"].replace("⟦", "").replace("⟧", "")): w["n"] for w in course}
    later = [w for w in course if w["n"] > 1000]
    last = later[-1]["rank"] if later else 1000
    out, problems, notes = [], [], []

    def entry(word: str, pos: str):
        k = (match(word), DICT_POS.get(pos, "other"))
        if k in entries:
            return entries[k]
        same = [e for (l, _), e in entries.items() if l == match(word)]
        return same[0] if len(same) == 1 else None

    def stress_of(word: str, pos: str) -> str | None:
        if all(sum(ch in VOWELS for ch in part) < 2 for part in plain(word).split()) or "ё" in fold(word):
            return ""
        e = entry(word, pos)
        if e:
            marked = {a for a in e["accented"] if ACUTE in a}
            if len(marked) == 1:
                return next(iter(marked)).lower() if word.islower() else next(iter(marked))
            if len(marked) > 1:
                return None
        n = table["stress"].get(plain(word))
        if n is None or n < 0 or n >= len(word):
            return None
        return word[: n + 1] + ACUTE + word[n + 1:]

    for i, line in enumerate(draft.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        parts = [p.strip() for p in line.split(" | ")]
        if len(parts) not in (6, 7):
            problems.append(f"line {i}: {len(parts)} fields: {line}")
            continue
        rank_s, word, pos, meaning, sentence, translation, *say = parts
        rank = int(rank_s)
        where = f"{rank} {word}"
        if rank not in cands:
            problems.append(f"{where}: no candidate has rank {rank}")
            continue
        if rank <= last:
            problems.append(f"{where}: rank {rank} isn't after {last}")
        last = rank
        if plain(word) != plain(cands[rank]["lemma"]):
            notes.append(f"{where}: the candidate is {cands[rank]['lemma']}")
        key = f"{fold(word)}|{pos}"
        if key in seen:
            problems.append(f"{where}: already word {seen[key]}")
        seen[key] = rank
        if pos not in POS:
            problems.append(f"{where}: pos {pos}")
        last_bracket = re.search(r"\(([^()]*)\)\s*$", meaning)
        first = re.split(r"[,;]", last_bracket.group(1))[0].strip() if last_bracket else ""
        if not (last_bracket and plain(word) in (plain(first), plain(first.split(" ")[0]))):
            s = stress_of(word, pos)
            e = entry(word, pos)
            perfective = pos == "verb" and e is not None and e["aspect"] == "perfective"
            if s is None:
                problems.append(f"{where}: can't tell the stress; write it in the meaning")
            elif s or perfective:
                meaning = f"{meaning} ({s or word}{', pf.' if perfective else ''})"
        for t in re.findall(r"[А-Яа-яЁё́-]+", unicodedata.normalize("NFC", meaning)):
            if (sum(ch in VOWELS for ch in plain(t)) >= 2 and ACUTE not in t and "ё" not in fold(t)
                    and plain(t) != plain(word)):
                problems.append(f"{where}: {t} in the meaning has no stress mark")
        marks = re.findall(r"⟦([^⟦⟧]+)⟧", sentence)
        bare = sentence.replace("⟦", "").replace("⟧", "")
        if len(marks) != 1 or not re.fullmatch(r"[^⟦⟧]*⟦[^⟦⟧]+⟧[^⟦⟧]*", sentence):
            problems.append(f"{where}: the sentence needs one ⟦ ⟧: {sentence}")
        if not 2 <= len(bare.split()) <= 12:
            problems.append(f"{where}: {len(bare.split())} words in the sentence")
        if not re.search(r"[.!?…][\"”»)]?$", bare):
            problems.append(f"{where}: the sentence doesn't end like one")
        if ACUTE in sentence:
            problems.append(f"{where}: stress marks in the sentence")
        if plain(bare) in sentences:
            problems.append(f"{where}: the same sentence as word {sentences[plain(bare)]}")
        sentences[plain(bare)] = rank
        if not re.fullmatch(r"[^⟦⟧]*⟦[^⟦⟧]+⟧[^⟦⟧]*", translation):
            problems.append(f"{where}: the translation needs one ⟦ ⟧: {translation}")
        form = None
        if marks:
            m = marks[0]
            if fold(m) != fold(word):
                form = m
                one = m.split()[0] if " " in m else m
                k = (match(word), DICT_POS.get(pos, "other"))
                if not any(plain(x) == plain(word) for x in m.split()) and owner(one) != k:
                    notes.append(f"{where}: is “{m}” a form of {word}? (the dictionary says {owner(one)})")
        row = [rank, word, pos, meaning, sentence, translation, form]
        if say and say[0]:
            row.append(json.loads(say[0]) if say[0].startswith("{") else say[0])
        out.append(row)

    for n in notes:
        print("note:", n)
    if problems:
        print("\n".join(problems))
        raise SystemExit(f"{len(problems)} problems; nothing written")
    target = BUILD / draft.name.replace("draft-", "batch-").replace(".txt", ".json")
    target.write_bytes(json.dumps(out, ensure_ascii=False, indent=0).encode("utf-8"))
    print(f"{len(out)} words -> {target}")


if __name__ == "__main__":
    main(sys.argv[1])
