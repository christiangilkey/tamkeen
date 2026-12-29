"""Transcript (TXT/SRT/VTT) and vocab (CSV/Anki) exporters. Pure functions."""

from __future__ import annotations

import csv
import html
import io
import re
import unicodedata
from collections.abc import Sequence
from typing import Any

from . import arabic, grammar_notes

RLM = "‏"  # right-to-left mark helps some subtitle players render Arabic punctuation


def _ts(seconds: float, sep: str) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    h, rem = divmod(ms_total, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"


def srt_timestamp(seconds: float) -> str:
    return _ts(seconds, ",")


def vtt_timestamp(seconds: float) -> str:
    return _ts(seconds, ".")


def to_txt(segments: Sequence[dict[str, Any]], title: str = "") -> str:
    lines = [title, ""] if title else []
    lines += [s["text"] for s in segments]
    return "\n".join(lines) + "\n"


def to_srt(segments: Sequence[dict[str, Any]]) -> str:
    out = []
    for i, s in enumerate(segments, 1):
        out.append(f"{i}\n{srt_timestamp(s['start'])} --> {srt_timestamp(s['end'])}\n{RLM}{s['text']}\n")
    return "\n".join(out)


def to_vtt(segments: Sequence[dict[str, Any]]) -> str:
    out = ["WEBVTT", ""]
    for s in segments:
        out.append(f"{vtt_timestamp(s['start'])} --> {vtt_timestamp(s['end'])}\n{RLM}{s['text']}\n")
    return "\n".join(out)


VOCAB_COLUMNS = ["text", "meaning", "notes", "sentence", "episode_title", "start", "end", "created_at"]


def vocab_to_csv(items: Sequence[dict[str, Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Word/Phrase", "Meaning", "Notes", "Sentence", "Episode", "Start (s)", "End (s)"])
    for v in items:
        writer.writerow([v["text"], v["meaning"], grammar_notes.export_notes(v), (v["sentence"] or "").replace("⟦", "").replace("⟧", ""), v["episode_title"],
                         f"{v['start']:.2f}" if v["start"] is not None else "",
                         f"{v['end']:.2f}" if v["end"] is not None else ""])
    # BOM so Excel opens UTF-8 Arabic correctly.
    return "﻿" + buf.getvalue()


# ----- Anki -----
# Every exported word is one Anki note in the "Tamkeen" card layout (web/anki-card/), whose
# fields are Front, Back, image and TTS Input:
#   Front  the sentence in the learner's own language with the word's [meaning] in brackets
#          (the prompt); just the meaning for a word that was saved without a translation
#   Back   <b>word</b><br>sentence with the [word] in brackets<br><i>(kind • Label: value)</i><br>Note: ...
#          and, after those, the learner's own notes on the word (its memo) as a second "Note: ..."
# The layout draws that as the word, its sentence with the word highlighted, a grammar box and
# note lines. The image field is never written, so what the learner types there in Anki is safe.

ANKI_NOTETYPE = "Tamkeen"
ANKI_DECK = "Tamkeen"
ANKI_TAG = "tamkeen"
_LABELLED = re.compile(r"^[^:]{1,30}:\s*\S")
# A saved translation whose ⟦ ⟧ marks pair up around some text (one marked part, or several).
_MARKED = re.compile(r"[^⟦⟧]*(?:⟦[^⟦⟧]+⟧[^⟦⟧]*)+")


def sentence_spans(sentence: str, word: str) -> tuple[str, list[tuple[int, int]]]:
    """(text, spans): a sentence without its ⟦ ⟧ marks and where its word is in that text: the marked
    parts (a basics course word, or one marked in a review card), else where it is found (the same as
    sentenceSpans in mobile/src/js/shared-logic.js)."""
    sentence = sentence or ""
    # An empty pair in front: the learner put out every lit word on the review card (cardtext.js NO_MARKS).
    if sentence.startswith("⟦⟧") and "⟦" not in sentence[2:] and "⟧" not in sentence[2:]:
        return sentence[2:], []
    if _MARKED.fullmatch(sentence):
        text, spans = "", []
        for part in re.split(r"(⟦[^⟦⟧]+⟧)", sentence):
            if part.startswith("⟦"):
                spans.append((len(text), len(text) + len(part) - 2))
                text += part[1:-1]
            else:
                text += part
        return text, spans
    text = sentence.replace("⟦", "").replace("⟧", "")
    return text, (arabic.find_spans(text, word) if word else [])


# ----- keeping the word off the front -----
# The reviewer's rule (hideAnswer in web/js/review/deck.js), written out again here and in
# mobile/src/js/shared-logic.js with the same letter ranges on both sides, so the computer and the
# phone make the same front and the two-way Anki sync has nothing to argue about. A meaning is
# whatever the AI or the learner wrote, and it sometimes names the word itself: "to raise your
# voice (Egyptian dialect: 'تعلّي' = to make a fuss)". On a card's front that gives the answer away.

_SCRIPT_LETTERS = {
    "Arabic": "؀-؋؍-ؚ؜-؞ؠ-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿",
    "Han": "々㐀-䶿一-鿿豈-﫿",
    "Hiragana": "぀-ゟ",
    "Katakana": "゠-ヿㇰ-ㇿ",
    "Cyrillic": "Ѐ-ԯ",
    "Hebrew": "֐-׿",
    "Greek": "Ͱ-Ͽἀ-῿",
    "Hangul": "ᄀ-ᇿ㄰-㆏가-힯",
    "Thai": "฀-๿",
    "Devanagari": "ऀ-ॿ",
}
_JAPANESE = ("Han", "Hiragana", "Katakana")
_MARKS = ("̀-ͯ҃-҉֑-ׇؐ-ًؚ-ٰٟۖ-ۜ۟-ۤۧۨ"
          "۪-ۭ࣓-ࣿऀ-ःऺ-ॏ॑-ॗॢॣัิ-ฺ็-๎"
          "゙゚")
_QUOTES = "\"'‘’“”«»「」『』"


def _answer_pattern(word: str) -> tuple[bool, re.Pattern[str]] | None:
    """What gives ``word`` away inside other text: for a word in its own script, any run of that
    script (with its vowel marks); for a word in Latin letters, that very word."""
    used = [name for name, letters in _SCRIPT_LETTERS.items() if re.search(f"[{letters}]", word)]
    if any(name in _JAPANESE for name in used):  # a kanji word's reading is in kana
        used = [name for name in _SCRIPT_LETTERS if name in used or name in _JAPANESE]
    if used:
        letter = "[" + "".join(_SCRIPT_LETTERS[name] for name in used) + "]"
        return True, re.compile(letter + "(?:[" + _MARKS + "ـ‌-‏\\s'’-]*" + letter + ")*[" + _MARKS + "]*")
    exact = word.strip()
    return (False, re.compile(r"(?<!\w)" + re.escape(exact) + r"(?!\w)", re.I)) if exact else None


# The word's other forms give it away as well (the owner, 2026-12-12: "despedir" shown as "(despedirse) to say
# goodbye"): see splitAnswer in web/js/review/deck.js, which this follows step by step.

def _fold(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", str(s)) if not unicodedata.category(c).startswith("M")).lower()


def _tokens(s: str) -> list[str]:
    return re.findall(r"[^\W_]+", _fold(s))


def _form_of(t: str, w: str) -> bool:
    """Whether ``t`` is a form of ``w`` (both folded, one word each)."""
    if t == w:
        return True
    if len(w) < 3:
        return False
    if t.startswith(w) and len(t) <= len(w) + 5:
        return True
    if len(w) < 4 or len(t) < len(w) - 1 or len(t) > len(w) + 4:
        return False
    p = 0
    while p < len(w) and p < len(t) and t[p] == w[p]:
        p += 1
    return p >= 3 and p >= len(w) - 2


def _mentions_form(s: str, word: str) -> bool:
    ws, ts = _tokens(word), _tokens(s)
    if not ws or not ts:
        return False
    if len(ws) == 1:
        return any(_form_of(t, ws[0]) for t in ts)
    if f" {' '.join(ws)} " in f" {' '.join(ts)} ":
        return True
    return any(len(w) >= 4 and _form_of(t, w) for t in ts for w in ws)


_LABELS = set((
    "a an the of to in on at by for from with as or and not no one ones someone something somebody "
    "person people thing things place time formal informal polite plain colloquial casual familiar literary written "
    "spoken slang dated rare archaic old vulgar rude humble honorific respectful figurative literal lit fig plural pl "
    "singular sg masculine masc feminine fem neuter noun verb adj adjective adv adverb prep preposition pronoun "
    "particle conj conjunction interjection intransitive transitive reflexive auxiliary modal measure counter "
    "classifier suffix prefix abbr abbreviation emphatic negative question approx esp especially also usually often "
    "mostly etc eg ie general generic regional dialect dialectal egyptian levantine gulf iraqi moroccan msa standard "
    "classical modern british american us uk math law medicine biology religion islam islamic quran computing sports "
    "music grammar it its my your his her our their this that these those he she we they you me him us them please "
    "very much more less so too").split())
_ROMAN_EXTRA = "'’ʼʻʿʾ·-"


def _roman_part(p: str) -> bool:
    return bool(p) and all(c in _ROMAN_EXTRA or unicodedata.category(c).startswith("M")
                           or (c.isalpha() and "LATIN" in unicodedata.name(c, "")) for c in p) \
        and any(c.isalpha() for c in p)


def _romanization(inner: str) -> bool:
    parts = inner.split()
    return 0 < len(parts) <= 3 and all(
        _roman_part(p) and (re.search(r"[^\x00-\x7f]", p) or re.sub(r"[^a-z]", "", p.lower()) not in _LABELS)
        for p in parts)


_VOWELS = "aeiouâāīūêôʉɛɔ'’ʼʻʿʾ"
_INITIALS = [
    ("اأإآٱعئؤء", _VOWELS), ("ب", "b"), ("پ", "p"), ("ت", "t"), ("ث", "st"), ("ج", "jg"), ("چ", "c"), ("ح", "h"), ("خ", "kx"),
    ("د", "d"), ("ذ", "zdt"), ("ر", "r"), ("ز", "z"), ("ژ", "zj"), ("سشص", "s"), ("ض", "zd"), ("ط", "t"), ("ظ", "zd"), ("غ", "g"),
    ("ف", "f"), ("ق", "gqk"), ("کك", "k"), ("گ", "g"), ("ل", "l"), ("م", "m"), ("ن", "n"), ("و", "vwuo"), ("هة", "hea"), ("یيى", "yie"),
    ("ก", "gk"), ("ขฃคฅฆ", "k"), ("ง", "n"), ("จ", "jc"), ("ฉชฌ", "c"), ("ซศษส", "s"), ("ญย", "y"), ("ฎด", "d"), ("ฏต", "dt"),
    ("ฐฑฒถทธ", "t"), ("ณน", "n"), ("บ", "b"), ("ป", "bp"), ("ผพภ", "p"), ("ฝฟ", "f"), ("ม", "m"), ("ร", "r"), ("ลฬ", "l"), ("ว", "w"),
    ("หฮ", "h"), ("อ", _VOWELS), ("अआइईउऊएऐओऔऋ", _VOWELS), ("क", "kq"), ("ख", "k"), ("गघ", "g"), ("ङञणन", "n"), ("चछ", "c"),
    ("ज", "jz"), ("झ", "j"), ("टठतथ", "t"), ("डढ", "dr"), ("दध", "d"), ("प", "p"), ("फ", "pf"), ("बभ", "b"), ("म", "m"), ("य", "y"),
    ("र", "r"), ("ल", "l"), ("व", "vw"), ("शषस", "s"), ("ह", "h"),
]
_PINYIN = re.compile(r"^(?:[bpmfdtnlgkhjqxrzcsyw]|zh|ch|sh)?(?:a|o|e|i|u|v|ai|ei|ao|ou|an|en|ang|eng|ong|er|ia|ie|iao|iu|"
                     r"ian|in|iang|ing|iong|ua|uo|uai|ui|uan|un|uang|ue|ve)$")


def _starts_as_word(word: str, inner: str) -> bool:
    first = next((c for c in str(word) if c.isalpha() and c not in "เแโใไ"), "")
    latin = _fold(inner).strip()
    if not first or not latin:
        return False
    for letters, allowed in _INITIALS:
        if first in letters:
            return latin[0] in allowed
    return "CJK" in unicodedata.name(first, "") and bool(_PINYIN.match(latin))


_FRAGMENT = re.compile(
    r"(^|[;,]\s*)((?:see(?:\s+also)?|cf\.?|compare|short\s+for|same\s+as|[^,;:()]{0,50}?\b(?:form|plural|singular|"
    r"feminine|masculine|neuter|diminutive|augmentative|participle|gerund|infinitive|abbreviation|contraction|variant|"
    r"spelling|tense|reflexive|imperative|subjunctive|indicative|conditional|inflection|conjugation|comparative|"
    r"superlative)s?\s+of)\s+)([^;,()]+)", re.I)
_HEAD = re.compile(r"^\s*([^:=()（）\[\]]{1,40}?)\s*[:=]\s*(?=\S)")


def _segments(text: str) -> list[str]:
    out, depth, start = [], 0, 0
    for i, c in enumerate(text):
        if c in "([（":
            depth += 1
        elif c in ")]）":
            depth = max(0, depth - 1)
        elif c == ";" and depth == 0:
            out.append(text[start:i])
            start = i + 1
    out.append(text[start:])
    return out


def _tidy(out: str) -> str:
    out = re.sub(r"[(\[（]\s*[)\]）]", "", out)                  # brackets left empty
    out = re.sub(r"([,;/(（]|^)\s*[=:→]\s*", r"\1 ", out)        # "= ..." with nothing before the sign
    out = re.sub(r"\s*[=:→]\s*(?=[,;/)）]|$)", "", out)          # "... =" with nothing after it
    out = re.sub(r"\s*([,;/])(?:\s*[,;/])+", r"\1", out)         # separators left side by side
    out = re.sub(r"\s{2,}", " ", re.sub(r"\s+([,;.)）])", r"\1", out))
    return re.sub(r"^[\s,;/=:–-]+|[\s,;/=:–-]+$", "", out)


def _exact_hide(original: str, script: bool, rx: re.Pattern[str]) -> str:
    """The rule before forms and romanizations were looked for: what is shown when the new one leaves nothing."""
    if not rx.search(original):
        return original
    out = original
    for _ in range(2):
        out = re.sub(r"\s*[(\[（][^()\[\]（）]*[)\]）]", lambda m: "" if rx.search(m.group(0)) else m.group(0), out)
    quoted = re.compile(r"\s*[" + _QUOTES + "]([^" + _QUOTES + "]{1,60})[" + _QUOTES + "]")
    out = quoted.sub(lambda m: "" if rx.search(m.group(1)) and not re.search(r"[^\W_]", rx.sub("", m.group(1)))
                     else m.group(0), out)
    if script:
        out = rx.sub("", out)
    return _tidy(out)


def split_answer(text: str, word: str) -> tuple[str, list[str]]:
    """``text`` (a meaning) without anything that gives ``word`` away, and what was taken out whole: the same
    as splitAnswer in web/js/review/deck.js (asides in brackets that mention the word or a form of it, a
    romanization in brackets at the start, the word in quote marks, a part explaining another phrase with the
    word, "form of …", and for a word in its own script any of that script left). A word in Latin letters is
    never removed bare ("animal" really does mean "animal")."""
    original = (text or "").strip()
    w = str(word or "")
    found = _answer_pattern(w)
    if not found:
        return original, []
    script, rx = found

    def has(s: str) -> bool:
        return bool(rx.search(s)) or (not script and _mentions_form(s, w))

    removed: list[str] = []
    out = original
    for _ in range(2):
        def aside(m: re.Match[str]) -> str:
            all_, at, inner = m.string, m.start(), m.group(1)
            edge = "start" if not all_[:at].strip() else "end" if not all_[m.end():].strip() else ""
            accented = bool(re.search(r"[^\x00-\x7f]", inner))
            roman = script and edge and _romanization(inner) and (accented or (edge == "start" and _starts_as_word(w, inner)))
            if not has(m.group(0)) and not roman:
                return m.group(0)
            removed.append(m.group(0).strip())
            return ""
        out = re.sub(r"\s*[(\[（]([^()\[\]（）]*)[)\]）]", aside, out)
    quoted = re.compile(r"\s*[" + _QUOTES + "]([^" + _QUOTES + "]{1,60})[" + _QUOTES + "]")

    def quote(m: re.Match[str]) -> str:
        inner = m.group(1)
        if script:
            only = bool(rx.search(inner)) and not re.search(r"[^\W_]", rx.sub("", inner))
        else:
            only = bool(_tokens(inner)) and all(any(_form_of(t, x) for x in _tokens(w)) for t in _tokens(inner))
        if not only:
            return m.group(0)
        removed.append(m.group(0).strip())
        return ""
    out = quoted.sub(quote, out)
    key = " ".join(_tokens(w))
    parts = []
    for seg in _segments(out):
        m = _HEAD.match(seg)
        if not m or not has(m.group(1)):
            parts.append(seg)
            continue
        head = m.group(1)
        if script:
            if re.search(r"[^\W_]", rx.sub("", head)) or " ".join(_tokens(head)) == key:
                parts.append(seg)
                continue
        else:
            if len(_tokens(head)) > 4:
                parts.append(seg)
                continue
            if " ".join(_tokens(head)) == key:
                parts.append(re.match(r"^\s*", seg).group(0) + seg[m.end():])
                continue
        removed.append(seg.strip())
        parts.append("")
    out = ";".join(parts)

    def fragment(m: re.Match[str]) -> str:
        if not has(m.group(3)):
            return m.group(0)
        removed.append((m.group(2) + m.group(3)).strip())
        return m.group(1)
    out = _FRAGMENT.sub(fragment, out)
    if script:
        out = rx.sub("", out)
    if out == original:
        return original, []
    meaning = _tidy(out)
    if any(c.isalnum() for c in meaning):
        return meaning, removed
    return _exact_hide(original, script, rx), []


def hide_answer(text: str, word: str) -> str:
    """``text`` (a meaning) without anything that gives ``word`` away (split_answer)."""
    return split_answer(text, word)[0]


def gives_away(text: str, word: str) -> bool:
    """Whether ``text`` shows ``word`` (as hide_answer would find it)."""
    found = _answer_pattern(str(word or ""))
    return bool(found and found[1].search(text or ""))


def anki_guid(v: dict[str, Any]) -> str:
    """The same word always gets the same id in Anki, so exporting twice never doubles a card."""
    return f"tk-{v.get('uid') or ''}"


def _anki_field(text: str) -> str:
    return text.replace("\t", " ").replace("\r", "").replace("\n", "<br>")


def anki_grammar(notes: str) -> tuple[str, list[str]]:
    """Split a word's notes into the grammar line and the free notes.

    Notes saved from a looked-up word read "Dictionary form: X · Root: Y · noun · a remark".
    The labelled pieces and the kind of word make the grammar line; everything else stays a note.
    Notes the learner typed themselves have no labels, so they stay notes untouched.
    """
    pieces = [p.strip() for line in notes.replace("\r", "").split("\n") for p in line.split(" · ")]
    pieces = [p for p in pieces if p]
    rows = [p for p in pieces if _LABELLED.match(p)]
    kind = ""
    if rows:
        kind = next((p for p in pieces if p not in rows and len(p) <= 30 and len(p.split()) <= 3
                     and not any(c in p for c in ".!?")), "")
    free = [p for p in pieces if p not in rows and p != kind]
    return " • ".join(([kind] if kind else []) + rows), free


def anki_front(v: dict[str, Any]) -> str:
    """The prompt side of a word's card.

    A word saved from a lookup carries its sentence translated, with ⟦ ⟧ around the part that
    renders the word; the marks become the [brackets] the card layout highlights (brackets of
    the translation's own turn into parentheses, so only the word's part lights up). A word
    without such a translation shows its meaning, kept from giving the word away (``hide_answer``).
    With nothing of the meaning left, it shows the translated sentence if that does not show the
    word, else its own sentence with "…" where the word is, else just "…": never the word itself.
    """
    translation = v.get("translation") or ""
    if _MARKED.fullmatch(translation):
        plain = translation.replace("[", "(").replace("]", ")")
        return html.escape(plain).replace("⟦", "[").replace("⟧", "]")
    text = v.get("text") or ""
    meaning = hide_answer(v.get("meaning") or "", text)
    if meaning:
        return html.escape(meaning)
    said = translation.replace("⟦", "").replace("⟧", "").strip()
    if said and not gives_away(said, text):
        return html.escape(said)
    plain, spans = sentence_spans(v.get("sentence") or "", text)
    if spans:  # the sentence with "…" where the word is, so the front doesn't give it away
        out, last = "", 0
        for a, b in spans:
            out, last = out + plain[last:a] + "…", b
        return html.escape((out + plain[last:]).strip())
    return "…"


def anki_fields(v: dict[str, Any]) -> tuple[str, str]:
    """(Front, Back) for one saved word."""
    word = html.escape(v["text"])
    # The word in [brackets], in the sentence's own spelling: where its ⟦ ⟧ marks say, else where found.
    plain, spans = sentence_spans(v["sentence"] or "", v["text"] or "")
    sentence, last = "", 0
    for a, b in spans:
        sentence, last = f"{sentence}{html.escape(plain[last:a])}[{html.escape(plain[a:b])}]", b
    sentence += html.escape(plain[last:])
    facts = grammar_notes.pieces(v)  # (the grammar notes, when the card has them: then `notes` is only the learner's own)
    grammar, free = anki_grammar(grammar_notes.own_notes(v))
    grammar = " • ".join([*facts, *([grammar] if grammar else [])])
    lines = [f"<b>{word}</b>"]
    if sentence:
        lines.append(sentence)
    if grammar:
        lines.append(f"<i>({html.escape(grammar)})</i>")
    lines += [("Note: " if n == 0 else "") + html.escape(note) for n, note in enumerate(free)]
    # The learner's own notes (a mnemonic, say) follow as a note of their own, line for line.
    own = [m.strip() for m in (v.get("memo") or "").replace("\r", "").split("\n") if m.strip()]
    lines += [("Note: " if n == 0 else "") + html.escape(m) for n, m in enumerate(own)]
    return _anki_field(anki_front(v)), _anki_field("<br>".join(lines))


def vocab_to_anki(items: Sequence[dict[str, Any]]) -> str:
    """Anki 'Notes in Plain Text' import format (File → Import), with header directives.

    Used where a deck file can't be built (the phone). The cards are the same as in the deck
    file, without audio; they take the Tamkeen layout once Anki has it from a deck file.
    """
    lines = [
        "#separator:tab",
        "#html:true",
        "#if matches:keep current",
        f"#notetype:{ANKI_NOTETYPE}",
        f"#deck:{ANKI_DECK}",
        "#guid column:1",
        "#tags column:4",
        "#columns:GUID\tFront\tBack\tTags",
    ]
    for v in items:
        front, back = anki_fields(v)
        lines.append("\t".join((anki_guid(v), front, back, ANKI_TAG)))
    return "\n".join(lines) + "\n"
