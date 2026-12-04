"""Folders in My files (prototype my_files_folders): the computer's merge (app/filefolders.py) agrees with the phones'
(web/js/filefolders.js), the settings route merges what the page saves, and a sync carries it."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app import filefolders

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture()
def client(fresh_db):
    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app(start_worker=False)) as c:
        yield c


def folder(fid: str, name: str, updated: float, **more):
    return {"id": fid, "name": name, "lang": "ar", "made": updated, "updated": updated, **more}


MINE = {"folders": {"folderaa": folder("folderaa", "Unit 3", 10), "folderbb": folder("folderbb", "News", 12),
                    "foldercc": folder("foldercc", "Week 1", 13)},
        "places": {"e1111": {"folder": "folderaa", "updated": 20}, "lesson:abc123": {"folder": "folderbb", "updated": 21},
                   "folder:foldercc": {"folder": "folderaa", "updated": 22}, "folder:folderaa": {"folder": "folderbb", "updated": 23}},
        "sort": {"by": "az", "updated": 15}}
THEIRS = {"folders": {"folderaa": folder("folderaa", "Unit three", 30), "folderbb": {"id": "folderbb", "gone": 40, "updated": 40},
                      "bad": {"id": "x", "name": "?"}},
          "places": {"e1111": {"folder": "", "updated": 25}, "e2222": {"folder": "folderaa", "updated": 26}, "bad key!": {},
                     "folder:nothere1": {"folder": "folderaa", "updated": 27}, "folder:folderbb": {"folder": "folderaa", "updated": 28}},
          "order": {"folderaa": {"pos": 2.5, "updated": 31}, "folderbb": {"pos": 1, "updated": 39}, "nothere1": {"pos": 1},
                    "folderzz": {"pos": "x"}},
          "sort": {"by": "mine", "updated": 32}}


def test_each_folder_and_place_merges_on_its_own():
    out = filefolders.merge_state(MINE, THEIRS, now=100)
    assert out["folders"]["folderaa"]["name"] == "Unit three", "renamed last wins"
    assert out["folders"]["folderbb"] == {"id": "folderbb", "gone": 40.0, "updated": 40.0}, "the deletion wins"
    assert out["places"]["e1111"] == {"folder": "", "updated": 25.0}, "taken out of the folder last"
    assert out["places"]["e2222"]["folder"] == "folderaa"
    assert "lesson:abc123" not in out["places"], "what was in a deleted folder goes back to the top level"
    assert "bad" not in out["folders"] and "bad key!" not in out["places"]
    assert out["places"]["folder:foldercc"]["folder"] == "folderaa", "a folder inside a folder keeps its place"
    assert "folder:folderaa" not in out["places"], "a folder whose folder was deleted goes back to the top"
    assert "folder:nothere1" not in out["places"] and "folder:folderbb" not in out["places"], "the place of a folder gone or unknown is dropped"
    assert out["order"] == {"folderaa": {"pos": 2.5, "updated": 31.0}}, "a deleted or unknown folder's spot is dropped"
    mine_moved = {**MINE, "order": {"folderaa": {"pos": 7, "updated": 35}}}
    assert filefolders.merge_state(mine_moved, THEIRS, now=100)["order"]["folderaa"]["pos"] == 7, "dragged last wins"
    gone_later = filefolders.merge_state(out, {}, now=40 + (filefolders.GONE_DAYS + 1) * 86400)
    assert "folderbb" not in gone_later["folders"], "deletions are forgotten after GONE_DAYS"
    assert out["sort"] == {"by": "mine", "updated": 32.0}, "the order picked last wins"
    assert filefolders.merge_state({**MINE, "sort": {"by": "az", "updated": 50}}, THEIRS, now=100)["sort"]["by"] == "az"
    empty = {"folders": {}, "places": {}, "order": {}, "sort": {"by": "new", "updated": 0}}
    assert filefolders.clean_state("not json") == empty
    assert filefolders.clean_state({"sort": {"by": "sideways", "updated": 9}}) == empty, "an order that doesn't exist"


def test_the_merge_agrees_with_the_phones(tmp_path):
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node isn't on PATH")
    script = tmp_path / "m.mjs"
    script.write_text(
        f"import {{ mergeStates }} from {json.dumps((ROOT / 'web/js/filefolders.js').as_uri())};\n"
        f"console.log(JSON.stringify(mergeStates({json.dumps(MINE)}, {json.dumps(THEIRS)}, 100)));\n", encoding="utf-8")
    js = json.loads(subprocess.run([node, str(script)], capture_output=True, text=True, check=True).stdout)
    assert js == filefolders.merge_state(MINE, THEIRS, now=100)


def test_the_setting_is_merged_when_the_page_saves_it(client):
    from app import db

    assert client.patch("/api/settings", json={"file_folders": MINE}).status_code == 200
    # another device's folder arrived by sync after the page read the setting: the page's save can't drop it
    kept = db.get_settings()["file_folders"]
    kept["folders"]["folderzz"] = folder("folderzz", "From the phone", 50)
    db.set_settings({"file_folders": kept})
    out = client.patch("/api/settings", json={"file_folders": {**MINE, "places": {**MINE["places"], "e3333": {"folder": "folderaa", "updated": 60}}}}).json()
    assert set(out["file_folders"]["folders"]) == {"folderaa", "folderbb", "foldercc", "folderzz"}
    assert out["file_folders"]["places"]["e3333"]["folder"] == "folderaa"


def test_a_sync_sends_it_and_takes_the_other_devices(fresh_db):
    from app import db
    from app.sync import engine

    db.set_settings({"file_folders": MINE})
    snap = engine.snapshot("test-device")
    assert snap["file_folders"] == filefolders.clean_state(MINE)
    # (a change to the folders alone makes the library differ, so it is uploaded)
    assert engine._content(snap) != engine._content({**snap, "file_folders": THEIRS})
    assert engine._content({k: v for k, v in snap.items() if k != "file_folders"}) == engine._content({**snap, "file_folders": {}}), \
        "a device from before folders sends none: the same as having none"
