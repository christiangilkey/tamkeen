"""The owner's lost Known ticks (2026-11-30): GET /api/lexemes also says which course words' marks were taken off
(`gone`, so redoing the Known conversion never ticks them again) and which words were first seen after the first
conversion (`after`: never old ticks). web/js/components/courseknown.js reads both."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app import db


def test_lexemes_tell_what_was_taken_off_and_what_came_after(fresh_db, monkeypatch, tmp_path):
    from app import paths
    from app.main import create_app

    monkeypatch.setattr(paths, "data_dir", lambda: tmp_path)
    with db.session() as conn:
        rows = [("ar|كتب|v", 100, 0), ("ar|بيت|n", 150, 0), ("course|ar|12", 160, 1), ("course|ar|7", 170, 0),
                ("course|ar|known-v2", 200, 0), ("ar|قلم|n", 300, 0), ("course|ar|40", 310, 0), ("ar|باب|n", 320, 1)]
        for key, at, deleted in rows:
            conn.execute("INSERT INTO known_lexemes(key, lang, lemma, pos, root, deleted, created_at, updated_at) "
                         "VALUES(?,?,?,?,?,?,?,?)", (key, key.split("|")[0], "x", "", "", deleted, at, at))
    with TestClient(create_app(start_worker=False)) as client:
        got = client.get("/api/lexemes").json()
    assert set(got["keys"]) == {"ar|كتب|v", "ar|بيت|n", "course|ar|7", "course|ar|known-v2", "ar|قلم|n", "course|ar|40"}
    assert got["gone"] == ["course|ar|12"], "a course word's mark taken off; never other words"
    assert got["after"] == ["ar|قلم|n"], "seen after the first conversion (not course marks, not removed words)"


def test_no_conversion_yet_means_every_mark_is_old(fresh_db, monkeypatch, tmp_path):
    from app import paths
    from app.main import create_app

    monkeypatch.setattr(paths, "data_dir", lambda: tmp_path)
    with db.session() as conn:
        conn.execute("INSERT INTO known_lexemes(key, lang, lemma, pos, root, deleted, created_at, updated_at) "
                     "VALUES('ar|قلم|n','ar','x','','',0,300,300)")
    with TestClient(create_app(start_worker=False)) as client:
        got = client.get("/api/lexemes").json()
    assert got["after"] == [] and got["gone"] == []
