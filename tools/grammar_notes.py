"""Write the tables of docs/GRAMMAR-NOTES.md from the one table of Grammar notes, web/js/grammarfields.js.

    python tools/grammar_notes.py          write them
    python tools/grammar_notes.py --check  say whether they are up to date (exit code 1 when not)
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TABLE = ROOT / "web" / "js" / "grammarfields.js"
DOC = ROOT / "docs" / "GRAMMAR-NOTES.md"
START, END = "<!-- tables: start (tools/grammar_notes.py) -->", "<!-- tables: end -->"
NAMES = {"es": "Spanish", "ar": "Arabic and its dialects", "de": "German", "fr": "French", "it": "Italian",
         "pt": "Brazilian Portuguese", "ca": "Catalan", "en": "English", "ru": "Russian", "ja": "Japanese",
         "zh": "Chinese", "ko": "Korean", "fa": "Persian", "hi": "Hindi", "tl": "Tagalog", "ceb": "Bisaya",
         "th": "Thai", "la": "Latin (reading)"}
SOURCES = {"pack": "file", "form": "file, form list", "words": "file", "root": "file", "reading": "file",
           "word": "the word itself", "rule": "by rule", "page": "Wiktionary page, not in the file yet", "ai": "AI or by hand"}


def load() -> dict:
    """The table: the strict JSON after "export default"."""
    text = TABLE.read_text(encoding="utf-8")
    return json.loads(re.search(r"^export default (\{.*\});\s*$", text, re.S | re.M).group(1))


def problems(table: dict) -> list[str]:
    """What is wrong with the table, in words; empty when nothing is."""
    out = []
    for lang, kinds in table["languages"].items():
        if lang not in NAMES:
            out.append(f"{lang}: no name")
        for kind, rows in kinds.items():
            where = f"{lang} {kind}"
            if kind not in table["kinds"]:
                out.append(f"{where}: unknown kind")
            if len({r[0] for r in rows}) != len(rows):
                out.append(f"{where}: a field twice")
            for row in rows:
                field, level, source, why = row
                if field not in table["labels"]:
                    out.append(f"{where}: no label for {field}")
                if level not in ("must", "more"):
                    out.append(f"{where} {field}: {level}?")
                head, _, rest = source.partition(":")
                if head not in SOURCES or (head in ("pack", "form", "words")) != bool(rest):
                    out.append(f"{where} {field}: source {source}?")
                if not why:
                    out.append(f"{where} {field}: no reason")
        if set(kinds) != set(table["kinds"]):
            out.append(f"{lang}: a kind is missing")
    out += [f"{lang}: missing" for lang in NAMES if lang not in table["languages"]]
    return out


def tables(table: dict) -> str:
    out = []
    for lang, kinds in table["languages"].items():
        out.append(f"### {NAMES[lang]}\n")
        out.append("| Kind | # | Field | Shown | Why a learner needs it | Comes from |\n|---|---|---|---|---|---|")
        for kind, rows in kinds.items():
            for n, (field, level, source, why) in enumerate(rows, 1):
                shown = "at once" if level == "must" else "under More"
                name = table["kinds"][kind] if n == 1 else ""
                out.append(f"| {name} | {n} | {table['labels'][field]} | {shown} | {why} | {SOURCES[source.partition(':')[0]]} |")
        out.append("")
    return "\n".join(out)


def main() -> int:
    table = load()
    wrong = problems(table)
    if wrong:
        print("\n".join(wrong))
        return 1
    doc = DOC.read_text(encoding="utf-8")
    before, rest = doc.split(START)
    after = rest.split(END)[1]
    new = f"{before}{START}\n\n{tables(table)}\n{END}{after}"
    if "--check" in sys.argv:
        print("up to date" if new == doc else "out of date: run python tools/grammar_notes.py")
        return 0 if new == doc else 1
    DOC.write_text(new, encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
