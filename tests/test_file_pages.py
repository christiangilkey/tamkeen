"""Answers typed on a file's own pages (prototype file_pages, web/js/components/pagesheet.js) live in the lesson record
as `sheet` ({"a": {field id: text}}). They must travel like the lesson's other answers: a change to them alone makes the
library differ from Drive's copy (engine._content), and the copy changed last wins when two devices meet."""

from __future__ import annotations

from app import lessons


def rec(id_: str, updated: float, **more):
    return {"id": id_, "title": "Worksheet", "updated": updated, **more}


def test_page_answers_alone_make_the_library_differ():
    from app.sync import engine

    before = {"lessons": {"abc123def": rec("abc123def", 100)}}
    after = {"lessons": {"abc123def": rec("abc123def", 101, sheet={"a": {"1.1": "اشترت سارة البرتقال"}})}}
    assert engine._content(before) != engine._content(after)
    again = {"lessons": {"abc123def": rec("abc123def", 102, sheet={"a": {"1.1": "اشترت سارة الخضار"}})}}
    assert engine._content(after) != engine._content(again), "a changed answer counts too"


def test_page_answers_survive_cleaning_and_the_newer_copy_wins():
    mine = {"abc123def": rec("abc123def", 100, sheet={"a": {"1.1": "old", "1.4": "x"}})}
    theirs = {"abc123def": rec("abc123def", 200, sheet={"a": {"1.1": "new"}})}
    merged = lessons.merge_state(mine, theirs, now=300)
    assert merged["abc123def"]["sheet"] == {"a": {"1.1": "new"}}
    assert lessons.clean_state(mine)["abc123def"]["sheet"] == {"a": {"1.1": "old", "1.4": "x"}}
