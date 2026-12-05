"""Compare an exported PNG with its hand plan. Usage: python cmpplan.py PLAN.txt PNG"""
import sys
from PIL import Image
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2]]
src = open(sys.argv[1], encoding="utf-8").read().splitlines()
pal, rows, size = {}, [], None
for l in src:
    if l.startswith("#") or not l.strip(): continue
    if l.startswith("SIZE"): size = tuple(map(int, l.split()[1:])); continue
    if len(l) >= 3 and l[1] == "=" and l[2] == "#" and not rows: pal[l[0]] = l[2:].lower(); continue
    rows.append(l)
im = Image.open(sys.argv[2]).convert("RGBA")
off = 0
if im.size != size: print("size", im.size, "want", size)
for y, r in enumerate(rows):
    for x, ch in enumerate(r):
        p = im.getpixel((x, y)) if x < im.width and y < im.height else (0, 0, 0, 0)
        want = pal.get(ch)
        got = None if p[3] == 0 else "#%02x%02x%02x" % p[:3]
        if want != got: off += 1
print(f"{off} pixels off")
