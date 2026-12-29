"""The computer app's own page as doors, with made-up data: starts this copy's server on a fresh data folder (never the
owner's), fills it, and photographs it with desk.mjs.  .venv/Scripts/python tools/design/content-tab/desk.py OUT_FOLDER"""
import json, os, shutil, sqlite3, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

repo = Path(__file__).resolve().parents[3]
data = Path(tempfile.mkdtemp(prefix="tk-content-desk-"))
port = "47261"
env = {**os.environ, "APS_DATA_DIR": str(data)}
server = subprocess.Popen([sys.executable, str(repo / "run.py"), "--server", "--port", port], cwd=repo, env=env,
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(120):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=2)
            break
        except OSError:
            time.sleep(0.5)
    found = [p for p in data.rglob("*") if p.is_file() and p.read_bytes()[:15] == b"SQLite format 3"]
    con = next(c for c in (sqlite3.connect(p, timeout=20) for p in found)
               if c.execute("SELECT 1 FROM sqlite_master WHERE name='episodes'").fetchone())
    now = time.time()
    feed = lambda url, title: con.execute("INSERT INTO feeds(url,title,description,created_at,uid,updated_at,language) VALUES(?,?,?,?,?,?,?)",
                                          (url, title, "Una historia corta con cada café." if url.startswith("http") else "", now, title, now, "es")).lastrowid
    pod, vids = feed("https://example.test/cafe.xml", "Café con historia"), feed("local:videos", "My videos")
    for i in range(24):  # (somebody who follows many: they must not push the episodes down)
        feed(f"https://example.test/{i}.xml", f"Podcast de ejemplo {i + 1}")
    sound = data / "sound.mp3"
    sound.write_bytes(b"0")
    rows = [(pod, "El café que cambió una ciudad", "done", None, None), (pod, "La carta que nunca llegó", "done", None, str(sound)),
            (pod, "Un puente entre dos pueblos", "transcribing", None, str(sound)), (pod, "Mi abuela y el tranvía", "new", None, None),
            (pod, "Las noticias del lunes, despacio", "failed", "The podcast's server didn't answer. Check the connection, then press Retry.", None),
            (vids, "Mi clase del martes", "done", None, str(sound))]
    for i, (f, title, status, error, path) in enumerate(rows):
        con.execute("INSERT INTO episodes(feed_id,guid,title,published,duration,audio_url,audio_type,audio_path,status,progress,error,created_at,uid,updated_at,language)"
                    " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (f, f"g{i}", title, now - i * 86400, 1320 + i * 60, f"https://example.test/{i}.mp3", "video/mp4" if f == vids else "audio/mpeg",
                     path, status, 42 if status == "transcribing" else 0, error, now - i * 3600, f"u{i}", now, "es"))
    con.commit()
    con.close()
    code = subprocess.call(["node", str(Path(__file__).with_name("desk.mjs")), sys.argv[1], port, *sys.argv[2:]], cwd=repo)
finally:
    server.terminate()
    server.wait(20)
    time.sleep(1)
    shutil.rmtree(data, ignore_errors=True)
sys.exit(code)
