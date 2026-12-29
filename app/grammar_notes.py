"""Grammar notes kept with a card (its ``grammar`` column; prototype "grammar_notes").

A short JSON text: the dictionary form, the kind of word, and the facts, each with who said it (Wiktionary, the AI, or
the learner), apart from the learner's own ``notes``. The shape is explained in web/js/lexicon/grammarrecord.js, whose
twin this is: both must agree letter for letter. Here: what may be stored, two devices' copies joined, and the facts as
text for the exports. The words come from the one table, web/js/grammarfields.js.
"""

from __future__ import annotations

import functools
import json
import re
import zlib
from typing import Any

from . import paths

MAX_VALUE = 160
MAX_RECORD = 3000
IN_HEAD = ("type", "gender", "form")
_HEADS = {"m": "Masculine noun", "f": "Feminine noun", "n": "Neuter noun", "mf": "Masculine or feminine noun", "c": "Common gender noun"}
_POS = {"adv": "Adverb", "prep": "Preposition", "conj": "Conjunction", "pron": "Pronoun", "det": "Determiner", "article": "Article",
        "num": "Number", "intj": "Exclamation", "particle": "Particle", "postp": "Postposition", "phrase": "Phrase",
        "contraction": "Contraction"}


@functools.lru_cache(maxsize=1)
def table() -> dict[str, Any]:
    text = (paths.web_dir() / "js" / "grammarfields.js").read_text(encoding="utf-8")
    return json.loads(text[text.index("\nexport default") + len("\nexport default"):].strip().rstrip(";"))


def _u16(s: str, n: int) -> str:
    """The first n UTF-16 units, as JavaScript's slice counts them (never half a character)."""
    raw = s.encode("utf-16-le")[: n * 2]
    return raw.decode("utf-16-le", "ignore")


# What JavaScript's \\s and trim() take for a space (Python's own set differs a little).
_JS_SPACE = "\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
_SPACES = re.compile(f"[{_JS_SPACE}]+")


def _text(x: Any, n: int) -> str:
    if not isinstance(x, str):
        return ""
    return _u16(_SPACES.sub(" ", re.sub("[\x00-\x1f\u2028\u2029]+", " ", x)).strip(" "), n)


def fingerprint(s: str) -> str:
    return f"{zlib.crc32(str(s or '').encode('utf-8', 'replace')) & 0xffffffff:08x}"


def _facts(raw: Any, empty: bool = False) -> dict[str, str]:
    out: dict[str, str] = {}
    if not isinstance(raw, dict):
        return out
    labels = table()["labels"]
    for f in sorted(k for k in raw if isinstance(k, str)):
        if f not in labels or not isinstance(raw[f], str):
            continue
        v = _text(raw[f], MAX_VALUE)
        if v or empty:
            out[f] = v
    return out


def clean(raw: Any) -> dict[str, Any] | None:
    """A record as it may be kept (JSON text or a dict), or None when it is wrong."""
    r = raw
    if isinstance(r, str):
        if not r.strip() or len(r) > MAX_RECORD * 2:
            return None
        try:
            r = json.loads(r)
        except (json.JSONDecodeError, RecursionError):
            return None
    if not isinstance(r, dict) or r.get("v") != 1 or isinstance(r.get("v"), bool):
        return None
    w = _text(r.get("w"), 100)
    k = r.get("k")
    if not w or not isinstance(k, str) or k not in table()["kinds"]:
        return None
    out: dict[str, Any] = {"v": 1, "w": w, "k": k}
    for key, n in (("p", 24), ("f", 120), ("e", 40)):
        v = _text(r.get(key), n)
        if v:
            out[key] = v
    for key in ("t", "a", "y"):
        f = _facts(r.get(key), empty=key == "y")
        if f:
            out[key] = f
    if r.get("d") == 1:
        out["d"] = 1
    if isinstance(r.get("n"), str) and re.fullmatch(r"[0-9a-f]{8}", r["n"]):
        out["n"] = r["n"]
        x = _text(r.get("x"), 600)
        if x:
            out["x"] = x
    return out


def stored(raw: Any) -> str:
    """The text a card keeps: exactly as sent when it is already right (so every device's copy compares equal), or ""."""
    r = clean(raw)
    if r is None:
        return ""
    if isinstance(raw, str) and len(raw) <= MAX_RECORD and json.loads(raw) == r:
        return raw
    s = json.dumps(r, ensure_ascii=False, separators=(",", ":"))
    return s if len(s.encode("utf-16-le")) // 2 <= MAX_RECORD else ""


def merge(newer: Any, older: Any) -> str:
    """The copy to keep of two devices': the newer, with what a person typed on the other one where it has nothing typed."""
    if newer is None:
        return older if isinstance(older, str) else ""
    a, b = clean(newer), clean(older)
    if not b or not b.get("y"):
        return stored(newer)
    if not a:
        return stored(b)
    if all(f in a.get("y", {}) for f in b["y"]):
        return stored(newer)
    return stored({**a, "y": {**b["y"], **a.get("y", {})}})


def _get(v: Any, key: str) -> Any:
    try:
        return v[key]
    except (KeyError, IndexError):
        return None


def fact(rec: dict[str, Any], field: str) -> tuple[str, str] | None:
    """(text, who said it: "t", "a" or "y"): the learner's own first, then the dictionary's, then the AI's."""
    if field in rec.get("y", {}):
        return (rec["y"][field], "y") if rec["y"][field] else None
    for by in ("t", "a"):
        if rec.get(by, {}).get(field):
            return rec[by][field], by
    return None


def own_notes(v: Any) -> str:
    """The learner's own Grammar notes: ``notes``, unless it is still the old automatic text."""
    notes = str(_get(v, "notes") or "")
    rec = clean(_get(v, "grammar")) if notes else None
    if rec and rec.get("n") == fingerprint(notes):
        return rec.get("x", "")
    return notes


def _say(code: str) -> str:
    key, eq, rest = code.partition("=")
    s = table()["codes"].get(key, "")
    return s.replace("{0}", rest, 1) if eq else s


def _heading(rec: dict[str, Any]) -> str:
    kind, gender = fact(rec, "type"), fact(rec, "gender")
    codes = re.split(r"[ ](?=[a-z0-9_]+(?:=|\s|$))", kind[0]) if kind and kind[1] != "y" else []
    known = [c for c in codes if c.split("=")[0] in table()["codes"]]
    if rec["k"] == "verb":
        form = fact(rec, "form")
        title = ("Irregular verb" if known[:1] == ["irr"] else "Regular verb" if known[:1] == ["reg"]
                 else f"Verb, form {form[0]}" if form and re.fullmatch(r"[IVX]+", form[0]) else "Verb")
    elif rec["k"] == "noun":
        title = _HEADS.get(gender[0], "Noun") if gender else "Noun"
    elif rec["k"] == "adj":
        title = "Adjective"
    else:
        title = _POS.get(rec.get("p", ""), table()["kinds"]["other"])
    if kind and (kind[1] == "y" or not known):
        notes = [kind[0]]
    else:
        notes = [n for n in (_say(c) for c in known if c not in ("irr", "reg")) if n]
    return f"{title}: {'; '.join(notes)}" if notes else title


def _form(rec: dict[str, Any], lang: str) -> str:
    f = rec.get("f", "")
    if f.startswith("raw:"):
        return f[4:]
    what, _, person = f.partition(" ")
    s = table()["forms"].get(what, "")
    if not s:
        return ""
    who = table()["persons"].get(lang, {}).get(person.split(" ")[0], "")
    return s.replace("{0}", rec["w"], 1) + (f" · {who}" if who else "")


_PIECE = re.compile(r"\{([a-z0-9_]+)(?:=([^}]*))?\}|\{~([^}]*)\}|\*([^*]*)\*|([^{*]+|[{*])")


def _plain(value: tuple[str, str]) -> str:
    text, by = value
    if by == "y":
        return text
    out: list[tuple[str, str]] = []
    for m in _PIECE.finditer(text):
        if m.group(1):
            if re.fullmatch(r"p\d+|tu", m.group(1)):
                continue
            s = _say(m.group(1) if m.group(2) is None else f"{m.group(1)}={m.group(2)}")
            if s:
                out.append(("note", s))
        elif m.group(3) is not None:
            if m.group(3):
                out.append(("note", m.group(3)))
        elif m.group(4) is not None:
            if m.group(4):
                out.append(("irr", m.group(4)))
        else:
            out.append(("text", m.group(5)))
    if out and out[-1][0] == "text":
        out[-1] = ("text", out[-1][1].rstrip())
    bare = all(t == "note" for t, _ in out)
    return "".join(f"({s})" if t == "note" and not bare else s for t, s in out)


def pieces(v: Any) -> list[str]:
    """The facts as the pieces of a line for the exports, in English."""
    rec = clean(_get(v, "grammar"))
    if rec is None:
        return []
    lang = str(_get(v, "language") or "")
    flat = lambda s: re.sub(r"\s*[·•]\s*", ", ", s)  # noqa: E731
    out = [flat(_heading(rec))]
    form = _form(rec, lang)
    if form:
        out.append(flat(f"Form: {form}"))
    rows = table()["languages"].get(lang, {}).get(rec["k"], [])
    order = [r[0] for r in rows if r[1] == "must"] + [r[0] for r in rows if r[1] != "must"]
    order += [f for f in table()["labels"] if f not in order]
    for field in order:
        value = fact(rec, field) if field not in IN_HEAD else None
        s = _plain(value) if value else ""
        if s:
            out.append(flat(f"{table()['labels'][field]}: {s}"))
    return out


def export_notes(v: Any) -> str:
    """The notes as a table's one column has them: the facts, then the learner's own."""
    own = own_notes(v)
    return " · ".join(pieces(v) + ([own] if own.strip() else []))


def without_facts(v: Any, notes: str) -> str:
    """Notes read back from an Anki card, without the facts the card shows (they aren't the learner's own notes)."""
    facts = set(pieces(v))
    return " · ".join(p for p in notes.split(" · ") if p.strip() not in facts) if facts else notes
