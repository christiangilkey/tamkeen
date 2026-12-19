"""Settings → Reset Tamkeen (app/reset.py): the library is set aside whole and comes back whole."""

import sqlite3

import pytest

from app import aikeys, db, paths, reset
from app.api import limits

# A made-up key for each place one can be pasted.
DUMMIES = {name: f"DUMMY-{name}" for name in aikeys.SECRETS}


@pytest.fixture()
def data(tmp_path, monkeypatch):
    monkeypatch.setattr(paths, "data_dir", lambda: tmp_path)
    monkeypatch.setattr(paths, "db_path", lambda: tmp_path / "library.db")
    monkeypatch.setattr(reset.events, "publish", lambda *a, **k: None)
    db.init_db(tmp_path / "library.db")
    with db.session() as conn:
        conn.execute("INSERT INTO feeds (url, title, created_at) VALUES ('https://example.com/rss', 'My podcast', 1)")
        conn.execute("INSERT INTO vocab (text, norm, meaning, created_at) VALUES ('هزار', 'هزار', 'joking', 1)")
    db.set_settings({"welcome_seen": True, "onboarded": True, "study_language": "ar", "ui_language": "en",
                     "google_refresh_token": "", **DUMMIES, "tts_region_azure": "eastus", "theme": "dark", "device_id": "pc-1",
                     aikeys.TIMES: {name: 1000 for name in (*aikeys.SECRETS, "tts_region_azure")}})
    return tmp_path


def count(table):
    conn = db.connect()
    try:
        return conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    finally:
        conn.close()


def test_reset_starts_empty_and_signed_out_without_deleting_anything(data):
    assert reset.reset()["ok"]
    assert reset.parked()
    assert count("feeds") == 0 and count("vocab") == 0
    s = db.get_settings()
    assert not s["welcome_seen"] and not s["study_language"] and not s["llm_key_claude"], "first-run again, keys gone"
    copies = list((data / "reset").glob("library-*.db"))
    assert len(copies) == 1, "the library is kept, set aside"
    assert reset.reset()["ok"] is False, "a second reset while set aside is refused"


def test_finishing_the_first_run_screens_brings_everything_back_with_the_new_choices(data):
    reset.reset()
    db.set_settings({"welcome_seen": True, "study_language": "it", "ui_language": "es"})
    assert reset.maybe_restore() is False, "not yet: the first-run questions aren't answered"
    db.set_settings({"onboarded": True})
    assert reset.maybe_restore() is True
    assert not reset.parked()
    assert count("feeds") == 1 and count("vocab") == 1
    s = db.get_settings()
    assert s["tts_region_azure"] == "eastus" and s["theme"] == "dark", "the old settings are back"
    assert s["study_language"] == "it" and s["ui_language"] == "es", "what was chosen meanwhile wins"
    assert list((data / "reset").glob("library-*-restored.db")), "the set-aside copy is kept"


def files_with_keys(folder):
    """Every file of the app's data that still has a made-up key in it, even in a part no longer used."""
    return [f.relative_to(folder).as_posix() for f in folder.rglob("*") if f.is_file() and b"DUMMY-" in f.read_bytes()]


def test_the_pasted_keys_are_deleted_everywhere_and_the_words_come_back(data):
    assert files_with_keys(data), "the keys were saved to begin with"
    assert reset.reset()["ok"]
    assert files_with_keys(data) == [], "after the reset"
    db.init_db()  # opened again
    db.set_settings({"welcome_seen": True, "onboarded": True, "study_language": "ar"})
    assert reset.maybe_restore() is True
    assert files_with_keys(data) == [], "after the first screens"
    db.init_db()
    s = db.get_settings()
    assert not any(s[name] for name in aikeys.SECRETS), "and opened once more"
    assert files_with_keys(data) == []
    assert count("vocab") == 1 and count("feeds") == 1 and s["theme"] == "dark"


def test_a_key_pasted_after_the_reset_is_kept(data):
    reset.reset()
    db.set_settings({"llm_key_gemini": "pasted-again"})
    db.set_settings({"welcome_seen": True, "onboarded": True, "study_language": "ar"})
    assert reset.maybe_restore() is True
    s = db.get_settings()
    assert s["llm_key_gemini"] == "pasted-again" and not s["llm_key_claude"]


def test_the_deleted_keys_are_never_deleted_from_drive_or_other_devices(data):
    reset.reset()
    db.set_settings({"google_refresh_token": "new-token"})
    assert reset.maybe_restore() is True
    s = db.get_settings()
    mine = aikeys.from_settings(s)
    assert not set(mine) & set(aikeys.SECRETS), "this device says nothing about them"
    assert mine["tts_region_azure"]["at"] == 1000, "what isn't a key still says when it changed"
    taken = aikeys.take(s, {name: {"value": "from-drive", "at": 1000} for name in aikeys.SECRETS})
    assert all(taken[name] == "from-drive" for name in aikeys.SECRETS), "Drive's copy wins"


def test_if_the_keys_cant_be_deleted_nothing_is_reset(data, monkeypatch):
    def fail(_conn):
        raise sqlite3.OperationalError("disk full")

    monkeypatch.setattr(reset, "_delete_keys", fail)
    out = reset.reset()
    assert out["ok"] is False and "nothing was reset" in out["error"]
    assert not reset.parked() and not list((data / "reset").iterdir())
    assert count("vocab") == 1 and db.get_settings()["llm_key_claude"] == DUMMIES["llm_key_claude"]


def test_copies_from_an_older_version_are_left_alone(data):
    old = data / "reset" / "library-20260101-000000-restored.db"
    old.parent.mkdir()
    old.write_bytes(b"old copy DUMMY-old")
    reset.reset()
    db.set_settings({"welcome_seen": True, "onboarded": True, "study_language": "ar"})
    assert reset.maybe_restore() is True
    assert old.read_bytes() == b"old copy DUMMY-old"


def test_every_setting_that_holds_a_pasted_key_is_one_the_reset_deletes():
    assert set(aikeys.SECRETS) == set(limits.SECRET_KEYS) == {k for k in db.DEFAULT_SETTINGS if "_key_" in k}


def test_finishing_the_first_run_screens_signs_nobody_in_to_google_again(data, monkeypatch):
    from app import sync

    monkeypatch.setattr(sync.manager, "sync_now", lambda: {"state": "idle"})  # (a signed-in library is synced first)
    db.set_settings({"google_refresh_token": "old-token", "google_email": "old@example.com", "google_scopes": "x"})
    assert reset.reset()["ok"]
    assert not db.get_settings()["google_refresh_token"]
    db.set_settings({"welcome_seen": True, "onboarded": True, "study_language": "ar"})
    assert reset.maybe_restore() is True
    s = db.get_settings()
    assert count("vocab") == 1 and s["theme"] == "dark", "everything else is back"
    assert not s["google_refresh_token"] and not s["google_email"] and not s["google_scopes"], "still signed out"


def test_the_egg_shown_meanwhile_never_replaces_the_old_game(data):
    db.set_settings({"game_state": {"xp": 900, "roster": [{"id": "c1", "seed": 7, "xp": 900}], "updated_at": 5}})
    reset.reset()
    db.set_settings({"game_state": {"xp": 10, "roster": [{"id": "n1", "seed": 9, "xp": 10}], "updated_at": 9},
                     "welcome_seen": True, "onboarded": True, "study_language": "ar"})
    assert reset.maybe_restore() is True
    game = db.get_settings()["game_state"]
    assert game["xp"] >= 900 and "c1" in [c["id"] for c in game["roster"]]


def test_signing_in_brings_it_back_and_unfinished_first_run_screens_still_show(data):
    reset.reset()
    db.set_settings({"google_refresh_token": "new-token"})
    assert reset.maybe_restore() is True
    s = db.get_settings()
    assert s["google_refresh_token"] == "new-token"
    assert not s["welcome_seen"] and not s["onboarded"], "the first-run screens not reached yet still come"
    assert count("vocab") == 1


def test_nothing_is_reset_while_something_is_being_transcribed(data):
    with db.session() as conn:
        conn.execute("INSERT INTO episodes (feed_id, guid, title, audio_url, status, created_at) VALUES (1, 'g', 'Ep', 'https://x/a.mp3', 'transcribing', 1)")
    out = reset.reset()
    assert out["ok"] is False and "transcribed" in out["error"]
    assert not reset.parked() and count("feeds") == 1


def test_sync_does_nothing_while_the_library_is_set_aside(data, monkeypatch):
    from app import sync

    reset.reset()
    called = []
    monkeypatch.setattr(sync.engine, "run", lambda *a, **k: called.append(1))
    sync.manager.sync_now()
    assert not called
