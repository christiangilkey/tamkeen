"""Joins a foe's typed frame plans into one strip plan per animation, frames side by side. Transport only: no pixel changes.

Run from plans/:  python _archive_foes/join_strips.py LIST_OUT.txt
Writes plans/<id>/<id>_<anim>.txt and a job list (plan | out.aseprite | frames) for the hub's ase_transport.py.
"""
import re, string, sys
from pathlib import Path

PLANS = Path(__file__).resolve().parent.parent
FOES = PLANS.parent / "foes"
ANIMS = {"shelf_golem": {"idle": 4, "move": 4, "warn": 3, "attack": 4, "hurt": 2, "leave": 5},
         "index_mites": {"idle": 4, "move": 4, "warn": 3, "attack": 4, "hurt": 2, "leave": 5},
         "collector_jar": {"idle": 4, "hurt": 2, "leave": 5}}
NAMES = {"shelf_golem": "Shelf golem", "index_mites": "Index mites", "collector_jar": "Collector's jar"}


def read(p):
    key, grid = {}, []
    for l in p.read_text(encoding="utf-8").splitlines():
        if not l or l[0] == "#" or l.startswith("SIZE "):
            continue
        m = re.match(r"^(.)=#([0-9a-fA-F]{6})$", l)
        if m:
            key[m[1]] = m[2].lower()
        else:
            grid.append(l)
    return [[key.get(c) for c in row] for row in grid]


jobs = []
for fid, anims in ANIMS.items():
    jobs.append(f"{PLANS / fid / (fid + '_stand.txt')} | {FOES / fid / (fid + '_stand.aseprite')} | 1")
    for anim, n in anims.items():
        frames = [read(PLANS / fid / f"{fid}_{anim}_{i}.txt") for i in range(1, n + 1)]
        h = len(frames[0])
        rows = [sum((f[y] for f in frames), []) for y in range(h)]
        cols = sorted({c for r in rows for c in r if c})
        letter = dict(zip(cols, string.ascii_letters + string.digits))
        out = [f"# {NAMES[fid]}, {anim} strip: {n} frames of {h}x{h} side by side", f"SIZE {len(rows[0])} {h}"]
        out += [f"{letter[c]}=#{c}" for c in cols] + ["".join(letter[c] if c else "." for c in r) for r in rows]
        (PLANS / fid / f"{fid}_{anim}.txt").write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
        jobs.append(f"{PLANS / fid / (fid + '_' + anim + '.txt')} | {FOES / fid / (fid + '_' + anim + '.aseprite')} | {n}")
Path(sys.argv[1]).write_text("\n".join(jobs) + "\n", encoding="utf-8")
print(len(jobs), "jobs")
