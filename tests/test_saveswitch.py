"""Nobody loses a creature when a new version comes: the desktop's half of tests/js/saveswitch.test.mjs (read its notes)."""

import copy
import json
from pathlib import Path

import pytest

from app import db
from app.sync import gamemerge, oldgames

SAVES = json.loads((Path(__file__).parent / "fixtures" / "live_saves.json").read_text(encoding="utf-8"))["saves"]
FULL = next(v for k, v in SAVES.items() if "collection" in k)


@pytest.fixture
def path(tmp_path, monkeypatch):
    p = tmp_path / "library.db"
    monkeypatch.setattr(db.paths, "db_path", lambda: p)
    db.init_db(p)
    return p


def put(path, value: str) -> None:
    conn = db.connect(path)
    conn.execute("INSERT INTO settings(key, value) VALUES('game_state', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", (value,))
    conn.commit()
    conn.close()


def test_the_game_is_laid_beside_itself_once_and_never_sent_with_the_settings(path):
    assert db.game_before() is None
    put(path, json.dumps(FULL, ensure_ascii=False))
    db.init_db(path)
    assert db.game_before()["game"] == FULL
    db.set_settings({"game_state": {**FULL, "coins": 1}})
    db.init_db(path)
    assert db.game_before()["game"] == FULL
    assert db.get_settings()["game_state"]["coins"] == 1
    assert not {db.GAME_BEFORE, db.GAME_UNREAD} & set(db.get_settings())
    assert oldgames.get_for_page("here")["game"] == FULL


def test_a_game_that_cant_be_read_is_kept_and_the_page_is_told(path):
    put(path, '{"xp": 900, "ros')
    db.init_db(path)
    assert db.game_before() is None
    assert db.get_settings()["game_state"] == {"unread": True}
    conn = db.connect(path)
    kept = json.loads(conn.execute("SELECT value FROM settings WHERE key = ?", (db.GAME_UNREAD,)).fetchone()[0])
    conn.close()
    assert kept["game"] == '{"xp": 900, "ros'


def test_what_an_older_version_leaves_out_is_put_back():
    mine = copy.deepcopy(FULL)
    mine["roster"][3].update(cw=1798680000, halo="ar")
    mine["cardBack"] = {"id": "x", "at": 5}
    mine["adventure"]["items"]["jamshids_cup"] = 2
    mine["adventure"]["chains"] = {"fire": 1}
    theirs = copy.deepcopy(FULL)
    theirs["clock"] = {**theirs["clock"], "old-phone": 1}
    theirs["coins"] += 5
    theirs["updated_at"] += 50
    for a, b in ((mine, theirs), (theirs, mine)):
        keep, state = gamemerge.resolve(a, b)
        assert keep == "merged"
        assert (state["roster"][3]["cw"], state["roster"][3]["halo"]) == (1798680000, "ar")
        assert state["cardBack"] == {"id": "x", "at": 5}
        assert state["adventure"]["items"]["jamshids_cup"] == 2 and state["adventure"]["chains"] == {"fire": 1}
        assert state["coins"] == theirs["coins"] and len(state["roster"]) == len(FULL["roster"])
        assert gamemerge.resolve(state, theirs)[0] == "mine"
        assert gamemerge.resolve(mine, state)[0] == "theirs"
