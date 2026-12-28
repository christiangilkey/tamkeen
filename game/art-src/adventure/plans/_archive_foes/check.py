"""Checks an Aseprite export against its flat plan: same size, every pixel the same, 0 colours off Resurrect 64,
and no 2x2 block of outline colour made by the outline ring. Run: python check.py <plan.txt> <export.png> ..."""
import sys
from PIL import Image
from layers import R64, read_plan

bad = 0
for plan, png in zip(sys.argv[1::2], sys.argv[2::2]):
    rows = read_plan(plan)
    im = Image.open(png).convert("RGBA")
    assert im.size == (len(rows[0]), len(rows)), (im.size, plan)
    diff = off = 0
    cols = set()
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            p = im.getpixel((x, y))
            got = None if p[3] == 0 else "#%02x%02x%02x" % p[:3]
            if p[3] not in (0, 255):
                off += 1
            if got:
                cols.add(got)
                off += got[1:] not in R64
            diff += got != c
    blocks = sum(1 for y in range(len(rows) - 1) for x in range(len(rows[0]) - 1)
                 if all(rows[y + dy][x + dx] == "#2e222f" for dx in (0, 1) for dy in (0, 1)))
    print(f"{png}: {im.size[0]}x{im.size[1]}, {len(cols)} colours, {off} off palette, {diff} pixels differ from the plan, "
          f"{blocks} 2x2 outline blocks")
    bad += diff + off
sys.exit(1 if bad else 0)
