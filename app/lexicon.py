"""Arabic word dictionaries: fetched once, when someone learning Arabic agrees to it.

The player shows which words are new to the learner. For Arabic that means knowing each word's
dictionary form, which needs dictionaries (see web/js/lexicon/arabic.js for how they are used
and tools/build_lexicon.py for how they are made from the CAMeL Tools databases). They are a
few megabytes, are not part of the installer, and live in the data folder once downloaded.

The same files serve the Android app, which downloads them from the same address.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
import sys
import threading
import time
from pathlib import Path
from typing import Any

import httpx

from . import paths

log = logging.getLogger(__name__)

BASE_URL = "https://christiangilkey.github.io/tamkeen/lexicon/"
# The files each language uses, by name (Standard Arabic first: it is the one tried first).
# Spanish, French and Italian have one table of word forms each (tools/build_lemmas.py); Russian
# has one with stress marks too (tools/build_russian.py). Japanese and Chinese have a dictionary that
# also splits their text into words (tools/build_cjk.py; the Japanese one is binary). Thai has a table of
# how each word is said, shown over Thai text (tools/build_thai_readings.py; web/js/lexicon/thai.js). Hindi has a
# table of word forms with Wiktionary's readings of the words its reading rule gets wrong (tools/build_hindi.py).
# Korean has a list of dictionary words with their verb stems (tools/build_korean_words.mjs; web/js/lexicon/korean.js).
# Latin has a table of every form Wiktionary lists, matched without macrons (tools/build_latin.py; web/js/lexicon/latin.js).
LANGUAGES = {"ar": ("msa", "egy", "lev", "glf"), "es": ("es",), "fr": ("fr",), "it": ("it",), "ru": ("ru",), "en": ("en",), "tl": ("tl",),
             "ja": ("ja",), "zh": ("zh",), "pt": ("pt",), "ca": ("ca",), "ceb": ("ceb",), "th": ("th",),
             "de": ("de",), "fa": ("fa",), "hi": ("hi",), "ko": ("ko",), "la": ("la",)}
FILES = {"msa": "ar-msa.json.gz", "egy": "ar-egy.json.gz", "lev": "ar-lev.json.gz", "glf": "ar-glf.json.gz",
         "es": "es-lemmas.json.gz", "fr": "fr-lemmas.json.gz", "it": "it-lemmas.json.gz", "ru": "ru-lemmas.json.gz",
         "en": "en-lemmas.json.gz", "tl": "tl-roots.json.gz", "ja": "ja-ipadic.bin.gz", "zh": "zh-cedict.json.gz",
         "pt": "pt-lemmas.json.gz", "ca": "ca-lemmas.json.gz", "ceb": "ceb-roots.json.gz", "th": "th-readings.json.gz",
         "de": "de-lemmas.json.gz", "fa": "fa-lemmas.json.gz", "hi": "hi-lemmas.json.gz", "ko": "ko-words.json.gz",
         "la": "la-lemmas.json.gz"}
# Word meanings for "No AI" in Settings (tools/build_meanings.py, from Wiktionary): one file a language,
# downloaded only when that is chosen. `kind="meanings"` below.
# Arabic and Bisaya have a second file, asked when Wiktionary lacks a word: the CAMeL databases' glosses
# (tools/build_arabic_glosses.py), and John Wolff's Dictionary of Cebuano Visayan (tools/build_cebuano_glosses.py);
# Japanese too: JMdict's words Wiktionary lacks (tools/build_jmdict.py).
MEANINGS = {lang: (f"mean-{lang}",) for lang in LANGUAGES} | {"ar": ("mean-ar", "mean-arc"), "ceb": ("mean-ceb", "mean-cebw"),
                                                             "ja": ("mean-ja", "mean-jaj")}
FILES.update({f"mean-{lang}": f"{lang}-meanings.json.gz" for lang in LANGUAGES}
             | {"mean-arc": "ar-camel-meanings.json.gz", "mean-cebw": "ceb-wolff-meanings.json.gz",
                "mean-jaj": "ja-jmdict-meanings.json.gz"})
# Card helpers with no AI (tools/build_examples.py): each language's example sentences with Wiktionary's
# pronunciations ("Add words", the free Mnemonic maker), and the English keyword list of the free Mnemonic
# maker (kind "keywords", lang "en"). Downloaded the first time they are needed.
EXAMPLES = {lang: (f"ex-{lang}",) for lang in LANGUAGES if lang != "en"}
FILES.update({f"ex-{lang}": f"{lang}-examples.json.gz" for lang in EXAMPLES} | {"kw-en": "en-keywords.json.gz"})
# Keywords in an app language other than English (the free Mnemonic maker, when the app is shown in it).
OWN_KEYWORDS = ("es", "fr", "de", "it", "pt", "ru", "ca")
FILES.update({f"kw-{lang}": f"{lang}-keywords.json.gz" for lang in OWN_KEYWORDS})
# Grammar notes (tools/build_grammar.py): a small second file with the grammar the meanings files leave out, for the
# languages that have one. Fetched the first time grammar notes are made (web/js/meanings.js grammarExtra).
GRAMMAR = {lang: (f"gram-{lang}",) for lang in ("ar", "fr", "it", "ja", "ko", "th", "zh")}
FILES.update({f"gram-{lang}": f"{lang}-grammar.json.gz" for lang in GRAMMAR})
KINDS = {"words": LANGUAGES, "meanings": MEANINGS, "examples": EXAMPLES, "grammar": GRAMMAR,
         "keywords": {"en": ("kw-en",)} | {lang: (f"kw-{lang}",) for lang in OWN_KEYWORDS}}
# Reading the text in a photo ("Add words" → Scan, web/js/ocr.js; files made by tools/build_ocr.mjs): Tesseract
# itself (the "core": one build for devices with WebAssembly SIMD, kind "ocr", one for older ones, kind "ocr-plain")
# and each language's trained data, by Tesseract's names. For these kinds `lang` is the study language and the
# learner's own, "es+en": a list of words with their meanings has both on the page. web/js/scanwords.js OCR_LANGS
# is the same list (tests/test_scan_words.py checks).
OCR_LANGS = {"ar": ("ara",), "es": ("spa",), "fr": ("fra",), "ja": ("jpn",), "zh": ("chi_sim", "chi_tra"), "ru": ("rus",),
             "it": ("ita",), "tl": ("tgl",), "pt": ("por",), "ca": ("cat",), "ceb": ("ceb",), "th": ("tha",), "de": ("deu",),
             "fa": ("fas",), "hi": ("hin",), "ko": ("kor",), "en": ("eng",), "la": ("lat",)}
OCR_CORES = {"ocr": "ocr-core", "ocr-plain": "ocr-core-plain"}
FILES.update({"ocr-core": "ocr-core-simd-lstm.wasm.js.gz", "ocr-core-plain": "ocr-core-lstm.wasm.js.gz"}
             | {f"ocr-{code}": f"ocr-{code}.traineddata.gz" for codes in OCR_LANGS.values() for code in codes})


def names_for(lang: str, kind: str = "words") -> tuple[str, ...]:
    """The files a language needs for `kind`: its dictionaries, or, for reading text, the core and the
    trained data of each language in "es+en" (a "+" may arrive as a space, from a web address)."""
    if kind in OCR_CORES:
        codes = [code for part in re.split(r"[+\s]+", lang or "") for code in OCR_LANGS.get(part, ())]
        return (OCR_CORES[kind], *dict.fromkeys(f"ocr-{code}" for code in codes)) if codes else ()
    return KINDS.get(kind, LANGUAGES).get(lang, ())

_lock = threading.Lock()


class LexiconError(RuntimeError):
    pass


def lexicon_dir() -> Path:
    path = paths.data_dir() / "lexicon"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _source_dir() -> Path | None:
    """The repository's own copy of the files, when running from source (so development and
    tests need no network). An installed app has none and downloads them."""
    if getattr(sys, "frozen", False):
        return None
    path = Path(__file__).resolve().parent.parent / "docs" / "lexicon"
    return path if (path / "index.json").exists() else None


def _fetch(name: str) -> bytes:
    src = _source_dir()
    if src is not None and (src / name).exists():
        return (src / name).read_bytes()
    try:
        r = httpx.get(BASE_URL + name, timeout=60, follow_redirects=True)
        r.raise_for_status()
    except httpx.HTTPError as exc:
        raise LexiconError(f"Couldn't download the dictionaries ({exc}). Check your connection and try again.") from exc
    return r.content


INDEX_MAX_AGE = 24 * 3600  # the published list is looked at again after a day, for newer files


def index(refresh: bool = False) -> dict[str, Any]:
    """What can be downloaded: {files: {name: {file, bytes, sha256, title, license, ...}}}."""
    src = _source_dir()
    if src is not None:  # (running from source: the repository's own list is the newest)
        return json.loads((src / "index.json").read_text(encoding="utf-8"))
    cached = lexicon_dir() / "index.json"
    if cached.exists() and not refresh:
        try:
            return json.loads(cached.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass
    data = json.loads(_fetch("index.json").decode("utf-8"))
    cached.write_text(json.dumps(data), encoding="utf-8")
    return data


def file_path(name: str) -> Path | None:
    """The downloaded dictionary `name` ("msa", "egy", "es", ...), or None if it isn't here."""
    if name not in FILES:
        return None
    path = lexicon_dir() / FILES[name]
    return path if path.exists() else None


# ----- newer files: a file downloaded before is replaced when a newer one is published -----
# Each downloaded file's checksum is kept (installed.json, {name: sha256}); the published list gives each
# file's checksum too. When they differ, the file is fetched again in the background, checked, and swapped
# in; until then (and with no connection) the copy here keeps working.

def _installed_path() -> Path:
    return lexicon_dir() / "installed.json"


def _installed() -> dict[str, str]:
    try:
        return json.loads(_installed_path().read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def _remember(name: str, sha: str | None) -> None:
    have = _installed()
    if sha:
        have[name] = sha
    else:
        have.pop(name, None)
    _installed_path().write_text(json.dumps(have, sort_keys=True), encoding="utf-8")


def local_sha(name: str) -> str | None:
    """The checksum of the copy of `name` here (worked out once for a file downloaded before it was kept)."""
    sha = _installed().get(name)
    if sha:
        return sha
    path = file_path(name)
    if path is None:
        return None
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    _remember(name, sha)
    return sha


def stale(names, files: dict[str, Any]) -> list[str]:
    """Of `names`, the ones here whose published file is newer (another checksum)."""
    out = []
    for name in names:
        meta = files.get(name)
        if meta and file_path(name) is not None and local_sha(name) != meta.get("sha256"):
            out.append(name)
    return out


_updating: set[str] = set()


def _refresh_index_if_old() -> None:
    cached = lexicon_dir() / "index.json"
    try:
        old = not cached.exists() or time.time() - cached.stat().st_mtime > INDEX_MAX_AGE
        if old and _source_dir() is None:
            index(refresh=True)
    except (LexiconError, OSError, json.JSONDecodeError, httpx.HTTPError) as exc:
        log.info("The dictionary list couldn't be checked: %s", exc)


def update_in_background(lang: str, kind: str) -> None:
    """Look at the published list now and then and fetch newer copies of this language's files, in a thread."""
    key = f"{kind}|{lang}"
    with _lock:
        if key in _updating:
            return
        _updating.add(key)

    def run() -> None:
        try:
            _refresh_index_if_old()
            if stale(names_for(lang, kind), index().get("files", {})):
                download(lang, kind)
        except (LexiconError, OSError, json.JSONDecodeError, httpx.HTTPError) as exc:
            log.info("A newer dictionary couldn't be fetched: %s", exc)
        finally:
            _updating.discard(key)

    threading.Thread(target=run, daemon=True, name=f"lexicon-update-{key}").start()


def status(lang: str = "ar", kind: str = "words", update: bool = True) -> dict[str, Any]:
    names = names_for(lang, kind)
    try:
        files = index().get("files", {})
    except (LexiconError, OSError, json.JSONDecodeError):
        files = {}
    # (an installed app only: run from source, the repository's files are read as they are)
    if update and _source_dir() is None and any(file_path(n) is not None for n in names):
        update_in_background(lang, kind)
    out = {name: {"title": files.get(name, {}).get("title", name), "bytes": files.get(name, {}).get("bytes", 0),
                  "license": files.get(name, {}).get("license", ""), "installed": file_path(name) is not None}
           for name in names}
    return {"lang": lang, "kind": kind, "needed": bool(names), "names": list(names),
            "installed": bool(names) and all(f["installed"] for f in out.values()),
            "bytes": sum(f["bytes"] for f in out.values()), "files": out, "stale": stale(names, files)}


def download(lang: str = "ar", kind: str = "words") -> dict[str, Any]:
    """Fetch every dictionary for a language that isn't here yet. Each file is checked against
    the published checksum before it is kept."""
    with _lock:
        files = index(refresh=True).get("files", {})
        newer = set(stale(names_for(lang, kind), files))
        for name in names_for(lang, kind):
            if file_path(name) is not None and name not in newer:
                continue
            meta = files.get(name)
            if not meta:
                raise LexiconError(f"The {name} dictionary isn't published yet.")
            blob = _fetch(meta["file"])
            if hashlib.sha256(blob).hexdigest() != meta["sha256"]:
                raise LexiconError("A dictionary arrived damaged. Try again.")
            tmp = lexicon_dir() / f"{name}.part"
            tmp.write_bytes(blob)
            tmp.replace(lexicon_dir() / FILES[name])
            _remember(name, meta["sha256"])
    return status(lang, kind, update=False)


def remove(lang: str = "ar", kind: str = "words") -> dict[str, Any]:
    with _lock:
        for name in names_for(lang, kind):
            path = file_path(name)
            if path is not None:
                path.unlink(missing_ok=True)
            _remember(name, None)
    return status(lang, kind, update=False)
