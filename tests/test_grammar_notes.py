"""The one table of Grammar notes (web/js/grammarfields.js) and the tables of GRAMMAR-NOTES.md made from it."""
import gzip
import importlib.util
import json
import time
from pathlib import Path

from app import db, exporters, grammar_notes, paths
from test_sync import world  # noqa: F401  (two pretend devices and a pretend Drive)

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("grammar_notes", ROOT / "tools" / "grammar_notes.py")
gn = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gn)


def test_the_table_is_whole():
    assert gn.problems(gn.load()) == []


def test_spanish_verbs_show_what_the_owner_asked_for_at_once():
    verb = {r[0]: r[1] for r in gn.load()["languages"]["es"]["verb"]}
    assert list(verb)[0] == "type"
    for field in ("type", "present", "past", "subjunctive", "participle", "gerund"):
        assert verb[field] == "must"


def test_the_document_says_what_the_table_says():
    doc = gn.DOC.read_text(encoding="utf-8")
    assert gn.tables(gn.load()) in doc


# ----- what a card keeps (app/grammar_notes.py, the twin of web/js/lexicon/grammarrecord.js) -----

EXAMPLES = json.loads((ROOT / "tests" / "grammar_examples.json").read_text(encoding="utf-8"))


def _card(c: dict) -> dict:
    return {**c, "grammar": c["grammar"] if isinstance(c["grammar"], str) else json.dumps(c["grammar"], ensure_ascii=False)}


def test_the_python_twin_says_the_same():
    for text, want in EXAMPLES["fingerprints"]:
        assert grammar_notes.fingerprint(text) == want
    for c in EXAMPLES["cards"]:
        v = _card(c)
        assert grammar_notes.pieces(v) == c["pieces"]
        assert grammar_notes.export_notes(v) == c["export"]
        assert grammar_notes.without_facts(v, c["export"]) == c["notes"]
    for bad in EXAMPLES["bad"]:
        assert grammar_notes.stored(bad) == ""


def _set(device, **columns):
    with device, db.session() as conn:
        for k, v in columns.items():
            conn.execute(f"UPDATE vocab SET {k} = ? WHERE uid = 'vword1'", (v,))


def _get(device):
    with device, db.session() as conn:
        return dict(conn.execute("SELECT * FROM vocab WHERE uid = 'vword1'").fetchone())


REC = {"v": 1, "w": "كِتَاب", "k": "noun", "p": "noun", "t": {"plural": "كُتُب {~kutub}"}}


def _text(**more) -> str:
    return json.dumps({**REC, **more}, ensure_ascii=False, separators=(",", ":"))


def test_the_facts_reach_the_other_device_and_a_typed_one_is_never_lost(world):
    drive, a, b = world
    a.sync(drive), b.sync(drive)
    time.sleep(0.02)
    _set(b, grammar=_text(y={"plural": "typed on B"}))
    time.sleep(0.02)
    _set(a, grammar=_text(), notes="my own")  # changed later, on the other device
    a.sync(drive), b.sync(drive), a.sync(drive), b.sync(drive)
    for d in (a, b):
        row = _get(d)
        assert grammar_notes.fact(json.loads(row["grammar"]), "plural") == ("typed on B", "y")
        assert row["notes"] == "my own"


def test_an_older_app_neither_loses_nor_breaks_them(world):
    drive, a, b = world
    a.sync(drive)
    _set(a, grammar=_text())
    a.sync(drive)
    # an older app: takes the library, knows nothing of `grammar`, changes the card and sends it back without
    f = next(f for f in drive.files.values() if f["name"].startswith("library"))
    data = f["data"]
    packed = data[:2] == b"\x1f\x8b"
    lib = json.loads(gzip.decompress(data) if packed else data)
    for v in lib["vocab"]:
        assert v.pop("grammar")
        v.update(meaning="a book", updated_at=time.time() + 5)
    text = json.dumps(lib, ensure_ascii=False).encode("utf-8")
    drive.upload(f["name"], gzip.compress(text) if packed else text, "", f["id"])
    a.sync(drive)
    row = _get(a)
    assert (row["meaning"], row["grammar"]) == ("a book", _text())


def test_the_server_keeps_them_only_while_the_card_is_unchanged(tmp_path, monkeypatch):
    monkeypatch.setattr(paths, "db_path", lambda: tmp_path / "library.db")
    db.init_db(tmp_path / "library.db")
    from app.api import vocab
    with db.session() as conn:
        conn.execute("INSERT INTO vocab(uid, text, norm, sentence, meaning, notes, created_at, language) VALUES('v1','كتاب','كتاب','','book','mine',1,'ar')")
    one = vocab.GrammarItem(id=1, grammar=_text())
    assert vocab.keep_grammar(vocab.GrammarIn(items=[one])) == {"kept": [1]}
    assert vocab.keep_grammar(vocab.GrammarIn(items=[one])) == {"kept": []}, "it has some now: not what the sender saw"
    assert vocab.keep_grammar(vocab.GrammarIn(items=[vocab.GrammarItem(id=1, grammar="junk", before=_text())])) == {"kept": []}
    with db.session() as conn:
        row = dict(conn.execute("SELECT * FROM vocab").fetchone())
    assert (row["notes"], row["grammar"]) == ("mine", _text())
    assert "Plural: كُتُب (kutub)" in exporters.vocab_to_csv([row])
    assert "mine" in exporters.anki_fields(row)[1] and "Plural" in exporters.anki_fields(row)[1]
