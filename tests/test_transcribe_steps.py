"""What the computer says while it transcribes: the step it is on until there is a percentage (app/jobs.py _process)."""

import threading

import numpy as np
import pytest

from app import db, jobs
from app.transcriber import cloud
from app.transcriber.base import Segment, Word

RATE = 16000


def _line(start: float, end: float) -> Segment:
    return Segment(start, end, "hola", [Word(start, end, "hola")])


class Scanning:
    """As faster-whisper: says how far its scan is."""
    engine, device, model_size, scans = "fake", "cpu", "test", True

    def transcribe(self, audio, cancel=None, language="ar", on_scan=None):
        on_scan(50.0)
        on_scan(100.0)
        return iter([_line(0, 0.5), _line(0.5, 40), _line(41, 39.5), _line(60, 100)])


class Stepping:
    """As the cloud and Apple's engine: only names the steps."""
    engine, device, model_size, steps = "fake", "cpu", "test", True

    def transcribe(self, audio, cancel=None, language="ar", on_step=None):
        on_step("scan")
        on_step("first")
        yield _line(0, 50)


class Breaking(Stepping):
    def transcribe(self, audio, cancel=None, language="ar", on_step=None):
        on_step("scan")
        raise RuntimeError("no")
        yield


@pytest.fixture
def world(tmp_path, monkeypatch, fresh_db):
    """Runs an episode through the worker with an engine: the news sent, in order."""
    news = []
    monkeypatch.setattr(jobs.events, "publish", lambda kind, data: news.append((data, jobs.live(1))) if kind == "episode" else None)
    monkeypatch.setattr(jobs, "_ensure_audio", lambda ep, cancel: (tmp_path / "a.mp3", False))
    monkeypatch.setattr(jobs.audio, "probe_duration", lambda p: 100.0)
    monkeypatch.setattr(jobs.audio, "decode", lambda p: np.zeros(RATE, dtype=np.float32))
    monkeypatch.setattr(jobs, "_make_sync_copy", lambda *args: None)
    # (a test before this one may have closed the app, which leaves the shared worker stopped: a cancel means quitting then)
    monkeypatch.setattr(jobs.worker, "_stop", threading.Event())
    with db.session() as conn:
        conn.execute("INSERT INTO feeds(id, url, title, created_at) VALUES(1, 'https://x/f', 'F', 1)")
        conn.execute("INSERT INTO episodes(id, feed_id, guid, title, audio_url, status, created_at) VALUES(1, 1, 'g', 'E', 'https://x/a.mp3', 'queued', 1)")

    def run(engine, load=True, cancel=None):
        def get(language=None, on_load=None):
            if load:
                on_load()
            return engine
        monkeypatch.setattr(jobs.transcriber, "get", get)
        with db.session() as conn:
            conn.execute("DELETE FROM jobs")
            conn.execute("INSERT INTO jobs(episode_id, state, created_at) VALUES(1, 'running', 1)")
            job = dict(conn.execute("SELECT * FROM jobs").fetchone())
        news.clear()
        jobs._process(job, cancel or threading.Event())
        return news
    return run


def test_steps_then_percentages_never_back(world):
    news = world(Scanning())
    seen = [(d["status"], d["step"], d["scan"], d["progress"]) for d, _ in news]
    assert seen[:7] == [("queued", "model", None, 0), ("transcribing", "audio", None, 0), ("transcribing", None, 0.0, 0),
                        ("transcribing", None, 50.0, 0), ("transcribing", None, 100.0, 0), ("transcribing", "first", 100.0, 0),
                        ("transcribing", "first", 100.0, 0.5)]
    shares = [p for *_, p in seen[1:-1]]
    assert shares == sorted(shares) and max(shares) == 99.0
    assert seen[-1] == ("done", None, None, 100)
    assert news[0][1] == {"scan": None, "step": "model"}, "a page opened meanwhile is told too"
    assert jobs.live(1) == {}


def test_engines_without_a_measured_scan_name_their_steps(world):
    seen = [(d["step"], d["scan"], d["progress"]) for d, _ in world(Stepping(), load=False)]
    assert seen == [("audio", None, 0), ("scan", None, 0), ("first", None, 0), (None, None, 50.0), (None, None, 100)]


def test_a_failure_or_a_cancel_leaves_no_step(world):
    last = world(Breaking())[-1][0]
    assert (last["status"], last["step"]) == ("failed", None) and jobs.live(1) == {}
    stop = threading.Event()
    stop.set()
    news = world(Scanning(), cancel=stop)
    assert [(d["status"], d["step"]) for d, _ in news] == [("queued", "model"), ("new", None)], "stopped once the model is loaded"
    assert jobs.live(1) == {}


def test_the_cloud_engine_says_its_steps(monkeypatch):
    monkeypatch.setattr(cloud, "speech_spans", lambda audio: [(0, RATE)])
    monkeypatch.setattr(cloud, "encode_mp3", lambda pcm: b"")
    monkeypatch.setattr(cloud, "_count", lambda *args: None)
    steps = []
    monkeypatch.setattr(cloud, "send", lambda *args, **kw: steps.append("sent") or {"segments": []})
    list(cloud.CloudTranscriber("groq", "k", "m").transcribe(np.zeros(RATE, dtype=np.float32), None, "es", on_step=steps.append))
    assert steps == ["scan", "first", "sent"]
