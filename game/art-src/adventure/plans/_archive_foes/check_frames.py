"""Checks every flat plan of a foe without drawing anything: Resurrect 64 only, the lowest pixel row (feet line),
doubled outline (2x2 blocks of the outline colour), pixels touching the frame's edge, and, for a strip that must
not slide, whether the bottom rows are the same in every frame. Run: python check_frames.py <foe id> [...]"""
import glob
import sys
from layers import R64, read_plan

for fid in sys.argv[1:]:
    files = sorted(glob.glob(f"../{fid}/{fid}_*.txt"))
    files = [f for f in files if not f.endswith(".src.txt")]
    off = blocks = edge = 0
    lows, cols, feet = {}, set(), {}
    for f in files:
        r = read_plan(f)
        h, w = len(r), len(r[0])
        name = f.replace("\\", "/").split("/")[-1][len(fid) + 1:-4]
        for y in range(h):
            for x in range(w):
                c = r[y][x]
                if c:
                    cols.add(c)
                    off += c[1:] not in R64
                    edge += x in (0, w - 1) and c != "#2e222f"
        b = [(x, y) for y in range(h - 1) for x in range(w - 1) if all(r[y + dy][x + dx] == "#2e222f" for dx in (0, 1) for dy in (0, 1))]
        blocks += len(b)
        if b:
            print("  doubled outline in", name, b[:6])
        lows[name] = max(y for y in range(h) if any(r[y]))
        feet[name] = tuple(tuple(row) for row in r[h - 5:])
    idle = [v for k, v in feet.items() if k.startswith("idle")]
    print(f"{fid}: {len(files)} plans, {len(cols)} colours, {off} off palette, {blocks} doubled outline blocks, {edge} coloured pixels on the side edges")
    print("  lowest row:", {k: v for k, v in lows.items()})
    print("  idle feet the same in every frame:", len(set(idle)) <= 1)
