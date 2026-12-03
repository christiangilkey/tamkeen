"""Folders in My files (prototype "my_files_folders", web/js/filefolders.js): the learner's own videos, audio and lesson
files sorted into folders. Kept in the synced setting `file_folders` = {folders: {id: folder}, places: {item key: place}}.

This file is the computer's twin of filefolders.js cleanState / mergeStates (tests/test_filefolders.py checks they
agree): each folder and each place merged on its own, the one changed last wins (mine on a tie); a deleted folder is a
short record {id, gone, updated} kept GONE_DAYS days so another device doesn't bring it back. Deleting a folder never
deletes what was in it: a place in a folder deleted after it was put there is dropped (the item is at the top level).
"""

from __future__ import annotations

import json
import math
import re
import time
from typing import Any

MAX_FOLDERS = 300
MAX_PLACES = 6000
MAX_NAME = 60
GONE_DAYS = 60
_ID = re.compile(r"^[A-Za-z0-9_-]{6,40}$")
_KEY = re.compile(r"^[A-Za-z0-9:_.-]{1,80}$")


def _num(v: Any) -> float:
    if isinstance(v, bool):
        v = int(v)
    try:
        x = float(v)
    except (TypeError, ValueError):
        return 0.0
    return x if x > 0 and math.isfinite(x) else 0.0


def _name(v: Any) -> str:
    return re.sub(r"\s+", " ", "" if v is None else str(v)).strip()[:MAX_NAME]


def _folder(f: Any) -> dict[str, Any] | None:
    if not isinstance(f, dict) or not _ID.match(str(f.get("id") or "")):
        return None
    fid = str(f["id"])
    if _num(f.get("gone")):
        gone = _num(f.get("gone"))
        return {"id": fid, "gone": gone, "updated": _num(f.get("updated")) or gone}
    name = _name(f.get("name"))
    if not name:
        return None
    return {"id": fid, "name": name, "lang": str(f.get("lang") or "")[:12], "made": _num(f.get("made")),
            "updated": _num(f.get("updated"))}


def _place(p: Any) -> dict[str, Any] | None:
    if not isinstance(p, dict):
        return None
    folder = str(p.get("folder") or "")
    if folder and not _ID.match(folder):
        return None
    return {"folder": folder, "updated": _num(p.get("updated"))}


def clean_state(raw: Any) -> dict[str, dict[str, Any]]:
    """The setting as kept: good folders (the newest MAX_FOLDERS) and places (the newest MAX_PLACES)."""
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except json.JSONDecodeError:
            raw = {}
    out: dict[str, dict[str, Any]] = {"folders": {}, "places": {}}
    if not isinstance(raw, dict):
        return out
    fs = raw.get("folders")
    folders = [f for f in (_folder(x) for x in (fs.values() if isinstance(fs, dict) else [])) if f]
    folders.sort(key=lambda f: (-f["updated"], f["id"]))
    for f in folders[:MAX_FOLDERS]:
        out["folders"][f["id"]] = f
    ps = raw.get("places")
    places = []
    for key, p in (ps.items() if isinstance(ps, dict) else []):
        if not isinstance(key, str) or not _KEY.match(key):
            continue
        c = _place(p)
        if c is None:
            continue
        f = out["folders"].get(c["folder"]) if c["folder"] else None
        if f and f.get("gone") and f["gone"] >= c["updated"]:
            continue
        places.append((key, c))
    places.sort(key=lambda kc: (-kc[1]["updated"], kc[0]))
    for key, c in places[:MAX_PLACES]:
        out["places"][key] = c
    return out


def merge_state(mine: Any, theirs: Any, now: float | None = None) -> dict[str, dict[str, Any]]:
    """Two devices' folders as one: each folder and place, the one changed last wins (mine on a tie)."""
    now = time.time() if now is None else now
    a, b = clean_state(mine), clean_state(theirs)
    folders, places = dict(a["folders"]), dict(a["places"])
    for fid, f in b["folders"].items():
        if fid not in folders or f["updated"] > folders[fid]["updated"]:
            folders[fid] = f
    for key, p in b["places"].items():
        if key not in places or p["updated"] > places[key]["updated"]:
            places[key] = p
    folders = {k: f for k, f in folders.items() if not (f.get("gone") and now - f["gone"] > GONE_DAYS * 86400)}
    return clean_state({"folders": folders, "places": places})
