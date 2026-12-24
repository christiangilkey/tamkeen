# Turns a hand-typed letter grid (one text row per pixel row, '.' = empty) into a PNG. Transport only.
import sys
from PIL import Image
K = {}; rows = []
for line in open(sys.argv[1]):
    line = line.rstrip('\n')
    if not line or line.startswith('#'): continue
    if '=#' in line: K.update(dict(t.split('=') for t in line.split())); continue
    rows.append(line.split()[-1])
W = max(len(r) for r in rows); im = Image.new('RGBA', (W, len(rows)))
for y, r in enumerate(rows):
    assert len(r) == W, (y, len(r), r)
    for x, ch in enumerate(r):
        if ch != '.': h = K[ch]; im.putpixel((x, y), tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
im.save(sys.argv[2]); print(im.size, im.getbbox())
