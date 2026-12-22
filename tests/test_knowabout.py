"""A transcript asked for only to count its words (web/js/components/knowabout.js, prototype know_about)."""

from __future__ import annotations

import pytest

from app import db, tashkeel

from test_corrections import LINES, _episode


@pytest.fixture()
def client(fresh_db):
    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app(start_worker=False)) as c:
        yield c


def test_a_quiet_transcript_has_the_words_and_starts_nothing(client, monkeypatch):
    with db.session() as conn:
        ep = _episode(conn, LINES)
        conn.execute("UPDATE episodes SET language = 'ar' WHERE id = ?", (ep,))
    kicked = []
    monkeypatch.setattr(tashkeel, "installed", lambda: True)
    monkeypatch.setattr(tashkeel, "kick", lambda **k: kicked.append(k))
    t = client.get(f"/api/episodes/{ep}/transcript?quiet=1").json()
    assert t["words"]["text"][:3] == ["Hello", "there.", "I"] and t["words"]["seg"][2] == 1
    assert t["vowels"] is None and kicked == [], "no vowel marks are made for a text only being counted"
    client.get(f"/api/episodes/{ep}/transcript")
    assert kicked == [{"first": ep}], "opening it still makes them"


def test_the_list_says_when_a_text_last_changed(client):
    with db.session() as conn:
        ep = _episode(conn, LINES)
    row = next(e for e in client.get("/api/episodes").json()["items"] if e["id"] == ep)
    assert row["transcribed_at"] == 100.0, "a kept count is thrown away when the text changes"
