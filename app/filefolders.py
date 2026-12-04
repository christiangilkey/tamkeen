"""Folders in My files (prototype "my_files_folders", web/js/filefolders.js): the learner's own videos, audio and lesson
files sorted into folders. Kept in the synced setting `file_folders` = {folders: {id: folder}, places: {item key: place},
order: {folder id: {pos, updated}}} (order = where the learner dragged each folder; see filefolders.js liveFolders).

This file is the computer's twin of filefolders.js cleanState / mergeStates (tests/test_filefolders.py checks they
agree): each folder, place and spot in the order merged on its own, the one changed last wins (mine on a tie); a deleted folder is a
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
_MAX_POS = 1e12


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


def _spot(o: Any) -> dict[str, Any] | None:
    if not isinstance(o, dict):
        return None
    v = o.get("pos")
    if isinstance(v, bool) or v is None or v == "":
        return None
    try:
        pos = float(v)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(pos) or abs(pos) > _MAX_POS:
        return None
    return {"pos": pos, "updated": _num(o.get("updated"))}


SORTS = ("new", "az", "mine")


def _sort(o: Any) -> dict[str, Any]:
    by = o.get("by") if isinstance(o, dict) and o.get("by") in SORTS else "new"
    if by == "new" and not (isinstance(o, dict) and o.get("by") == "new"):
        return {"by": "new", "updated": 0}
    return {"by": by, "updated": _num(o.get("updated"))}


def clean_state(raw: Any) -> dict[str, dict[str, Any]]:
    """The setting as kept: good folders (the newest MAX_FOLDERS), places (the newest MAX_PLACES) and the spots of
    folders that are still there."""
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except json.JSONDecodeError:
            raw = {}
    out: dict[str, dict[str, Any]] = {"folders": {}, "places": {}, "order": {}, "sort": _sort(None)}
    if not isinstance(raw, dict):
        return out
    out["sort"] = _sort(raw.get("sort"))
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
        if key.startswith("folder:"):  # (a folder's own place: dropped once that folder is gone or unknown)
            me = out["folders"].get(key[7:])
            if not me or me.get("gone"):
                continue
        places.append((key, c))
    places.sort(key=lambda kc: (-kc[1]["updated"], kc[0]))
    for key, c in places[:MAX_PLACES]:
        out["places"][key] = c
    order = raw.get("order")
    for fid, o in sorted(order.items() if isinstance(order, dict) else [], key=lambda kv: str(kv[0])):
        f = out["folders"].get(fid) if isinstance(fid, str) else None
        c = _spot(o) if f and not f.get("gone") else None
        if c is not None:
            out["order"][fid] = c
    return out


def merge_state(mine: Any, theirs: Any, now: float | None = None) -> dict[str, dict[str, Any]]:
    """Two devices' folders as one: each folder and place, the one changed last wins (mine on a tie)."""
    now = time.time() if now is None else now
    a, b = clean_state(mine), clean_state(theirs)
    folders, places, order = dict(a["folders"]), dict(a["places"]), dict(a["order"])
    for fid, f in b["folders"].items():
        if fid not in folders or f["updated"] > folders[fid]["updated"]:
            folders[fid] = f
    for key, p in b["places"].items():
        if key not in places or p["updated"] > places[key]["updated"]:
            places[key] = p
    for fid, o in b["order"].items():
        if fid not in order or o["updated"] > order[fid]["updated"]:
            order[fid] = o
    folders = {k: f for k, f in folders.items() if not (f.get("gone") and now - f["gone"] > GONE_DAYS * 86400)}
    sort = b["sort"] if b["sort"]["updated"] > a["sort"]["updated"] else a["sort"]
    return clean_state({"folders": folders, "places": places, "order": order, "sort": sort})
