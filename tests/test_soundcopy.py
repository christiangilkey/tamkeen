"""The words go with the sound, whichever copy of an episode the podcast's server hands out (app/soundcopy.py, the twin of
web/js/soundcopy.js; tests/js/soundcopy.test.mjs lines the copies up)."""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

from app import db, downloader, jobs, paths, soundcopy
from app.sync import engine
from app.transcriber.base import Segment, Word

FIXTURE = json.loads((Path(__file__).parent / "fixtures" / "soundcopy.json").read_text("utf-8"))
FRAME = 384


def sound(seconds: float, seed: int) -> bytes:
    n = round(seconds / 0.024)
    out = bytearray(n * FRAME)
    x = seed
    for i in range(len(out)):
        x = (x * 1103515245 + 12345) & 0x7FFFFFFF
        out[i] = (x >> 16) & 255
    for i in range(n):
        out[i * FRAME:i * FRAME + 4] = b"\xff\xfb\x94\x00"
    return bytes(out)


def test_the_marks_are_the_ones_the_phone_makes(tmp_path):
    mp3 = sound(FIXTURE["seconds"], FIXTURE["seed"])
    assert soundcopy.of_mp3(mp3) == FIXTURE["sound"]
    (tmp_path / "a.mp3").write_bytes(mp3)
    assert soundcopy.of_file(tmp_path / "a.mp3") == FIXTURE["sound"]
    # A tag block in front is stepped over; it says nothing about the sound.
    tagged = soundcopy.of_mp3(b"ID3\x04\x00\x00\x00\x00\x01\x00" + b"\x00" * 128 + mp3)
    assert (tagged["marks"], tagged["bytes"]) == (FIXTURE["sound"]["marks"], len(mp3) + 138)
    (tmp_path / "a.m4a").write_bytes(b"x" * 50)
    assert soundcopy.of_file(tmp_path / "a.m4a", seconds=9)["bytes"] == 50
    (tmp_path / "b.mp3").write_bytes(b"")
    assert soundcopy.of_file(tmp_path / "b.mp3")["marks"] == ""
    assert soundcopy.of_file(tmp_path / "none.mp3") is None
    assert soundcopy.clean({"v": 2}) is None and soundcopy.clean("nonsense") is None
    assert soundcopy.clean({"v": 1, "src": "javascript:x", "bytes": -1, "marks": 5}) == {
        "v": 1, "src": "", "bytes": 0, "seconds": 0, "kbps": 0, "frame": 0, "marks": ""}


@pytest.fixture
def episode(fresh_db):
    with db.session() as conn:
        conn.execute("INSERT INTO feeds(id, url, title, created_at) VALUES(1, 'https://x/f', 'F', 1)")
        conn.execute("INSERT INTO episodes(id, feed_id, guid, title, audio_url, status, created_at) "
                     "VALUES(1, 1, 'g', 'E', 'https://feed.example/a.mp3', 'queued', 1)")
    return 1


LINES = [Segment(0, 2, "hola", [Word(0, 2, "hola")])]


def _sound():
    with db.session() as conn:
        return conn.execute("SELECT sound FROM episodes WHERE id = 1").fetchone()[0]


def test_it_travels_inside_the_transcripts_file(episode):
    jobs._store(1, LINES, "m", "es", sound=soundcopy.stored(FIXTURE["sound"]))
    payload = engine.transcript_payload(1)
    assert payload["sound"] == FIXTURE["sound"]
    jobs._store(1, LINES, "edited", "es")  # corrected by hand: still the same sound
    assert soundcopy.clean(_sound()) == FIXTURE["sound"]
    # One from another device, with it and (an older version's) without.
    engine.store_transcript(1, {**payload, "rev": 5.0})
    assert soundcopy.clean(_sound()) == FIXTURE["sound"]
    payload.pop("sound")
    engine.store_transcript(1, {**payload, "rev": 6.0})
    assert _sound() is None and "sound" not in engine.transcript_payload(1)
    # The library file, which the devices merge, is as it was.
    assert "sound" not in engine.snapshot("d")["episodes"][0]


def test_the_player_is_told_only_when_the_sound_is_not_here(episode, monkeypatch):
    from fastapi.testclient import TestClient

    from app.main import create_app

    client = TestClient(create_app(start_worker=False))
    jobs._store(1, LINES, "m", "es", sound=soundcopy.stored({**FIXTURE["sound"], "src": "https://cdn.example/s/1.mp3"}))
    got = client.get("/api/episodes/1/sound").json()
    assert got["address"] == "https://feed.example/a.mp3" and got["sound"]["marks"] == FIXTURE["sound"]["marks"]
    words = client.get("/api/episodes/1/transcript").json()
    assert words["again"] is True and "sound" not in words["episode"]
    ask = lambda url, a=0, b=99: client.get("/api/episodes/1/sound/bytes", params={"url": url, "start": a, "end": b}).status_code  # noqa: E731
    assert ask("https://elsewhere.example/x") == 403
    assert ask("https://feed.example/a.mp3", 0, 10**7) == 400

    class Answer:
        status_code, url, headers = 206, "https://cdn.example/s/2.mp3", {"content-range": "bytes 0-3/1234"}
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def iter_bytes(self): yield b"abcd"

    asked = []
    from app.api import episodes
    monkeypatch.setattr(episodes.httpx, "stream", lambda method, url, **k: asked.append((url, k["headers"]["Range"])) or Answer())
    res = client.get("/api/episodes/1/sound/bytes", params={"url": "https://feed.example/a.mp3", "start": 0, "end": 3})
    assert (res.status_code, res.content, res.headers["x-total"], res.headers["x-copy-url"]) == (206, b"abcd", "1234", "https://cdn.example/s/2.mp3")
    assert ask("https://cdn.example/s/2.mp3") == 206, "where it led may be asked for next"
    assert asked[0] == ("https://feed.example/a.mp3", "bytes=0-3")
    # The file that was transcribed is on this computer: it is played, nothing to compare.
    here = paths.audio_dir() / "1.mp3"
    here.parent.mkdir(parents=True, exist_ok=True)
    here.write_bytes(b"x")
    try:
        with db.session() as conn:
            conn.execute("UPDATE episodes SET audio_path = ? WHERE id = 1", (str(here),))
        assert client.get("/api/episodes/1/sound").json() == {"sound": None}
        assert client.get("/api/episodes/1/transcript").json()["again"] is False
    finally:
        here.unlink()


@pytest.fixture
def podcast_server():
    """Sends each new listener to a copy of their own; `gone` ends the addresses given so far."""
    state = {"copies": [b"A" * 5000, b"B" * 6000], "given": {}, "asked": []}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            state["asked"].append((self.path, self.headers.get("Range")))
            if self.path not in state["given"]:
                path = f"/s/{len(state['asked'])}"
                state["given"][path] = state["copies"].pop(0) if len(state["copies"]) > 1 else state["copies"][0]
                self.send_response(302)
                self.send_header("Location", path)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            data = state["given"][self.path]
            start = int((self.headers.get("Range") or "bytes=0-")[6:].split("-")[0])
            self.send_response(206 if self.headers.get("Range") else 200)
            if self.headers.get("Range"):
                self.send_header("Content-Range", f"bytes {start}-{len(data) - 1}/{len(data)}")
            self.send_header("Content-Length", str(len(data) - start))
            self.end_headers()
            self.wfile.write(data[start:])

        def log_message(self, *args):
            pass

    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_port}/ep.mp3", state
    httpd.shutdown()
    httpd.server_close()


@pytest.mark.parametrize("gone", [False, True])
def test_a_download_carried_on_never_mixes_two_copies(tmp_path, podcast_server, gone):
    url, state = podcast_server
    dest = tmp_path / "1.mp3"
    downloader.download(url, dest)
    assert dest.read_bytes() == b"A" * 5000 and [p.name for p in tmp_path.iterdir()] == ["1.mp3"]
    # As it was left when the connection dropped at 2,000 bytes.
    given = next(iter(state["given"]))
    dest.unlink()
    (tmp_path / "1.mp3.part").write_bytes(b"A" * 2000)
    (tmp_path / "1.mp3.from.part").write_text(json.dumps({"url": url.replace("/ep.mp3", given), "total": 5000}))
    if gone:
        state["given"].clear()
    state["asked"].clear()
    downloader.download(url, dest)
    assert dest.read_bytes() == (b"B" * 6000 if gone else b"A" * 5000)
    if not gone:
        assert all(r == "bytes=2000-" for _, r in state["asked"]), "only the rest was fetched"


def test_a_half_download_from_an_older_version_begins_again(tmp_path, podcast_server):
    url, _ = podcast_server
    (tmp_path / "1.mp3.part").write_bytes(b"Z" * 2000)
    downloader.download(url, tmp_path / "1.mp3")
    assert (tmp_path / "1.mp3").read_bytes() == b"A" * 5000
