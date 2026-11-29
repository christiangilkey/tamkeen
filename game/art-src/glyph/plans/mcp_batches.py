"""Turns a hand-written plan (rewards_art.py's .txt) into the Aseprite MCP calls that draw it, frame by frame: long
one-colour runs as filled rectangles, the rest as single pixels, and for every frame after the first only the pixels
that differ from frame 1 (drawn on a duplicate of it; '#00000000' clears one). It never invents a pixel: it only reads
the plan. Usage: mcp_batches.py PLAN.txt FRAME_W OUT.json
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, r"C:\Users\chris\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_baaec0af-0d45-4a10-82e7-e6890f9401b9\16bit-sprites")
from grid import load  # noqa: E402

RUN = 5  # (a run this long or longer is one rectangle)


def frames(rows, fw):
    n = len(rows[0]) // fw
    return [[r[k * fw:(k + 1) * fw] for r in rows] for k in range(n)]


def batches(pal, f):
    rects, px = [], []
    for y, r in enumerate(f):
        x = 0
        while x < len(r):
            ch = r[x]
            if ch == ".":
                x += 1
                continue
            e = x
            while e < len(r) and r[e] == ch:
                e += 1
            if e - x >= RUN:
                rects.append([x, y, e - x, pal[ch]])
            else:
                px += [[xx, y, pal[ch]] for xx in range(x, e)]
            x = e
    return rects, px


def diff(pal, base, f):
    out = []
    for y, (a, b) in enumerate(zip(base, f)):
        for x, (ca, cb) in enumerate(zip(a, b)):
            if ca != cb:
                out.append([x, y, "#00000000" if cb == "." else pal[cb]])
    return out


if __name__ == "__main__":
    plan, fw, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    pal, rows = load(plan)
    fs = frames(rows, fw)
    rects, px = batches(pal, fs[0])
    res = {"w": fw, "h": len(rows), "frames": len(fs), "rects": rects, "pixels": px, "diffs": [diff(pal, fs[0], f) for f in fs[1:]]}
    Path(out).write_text(json.dumps(res, separators=(",", ":")))
    print(f"{len(fs)} frames: frame 1 {len(rects)} rects + {len(px)} pixels; later frames {[len(d) for d in res['diffs']]} pixels")
