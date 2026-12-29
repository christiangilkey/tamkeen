"""The one table of Grammar notes (web/js/grammarfields.js) and the tables of docs/GRAMMAR-NOTES.md made from it."""
import importlib.util
from pathlib import Path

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
