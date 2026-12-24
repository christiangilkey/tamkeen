# Expand a hand-typed half grid (mirrored to the right) into a PNG with the bat keys. Transport only.
import sys
from PIL import Image
K = dict(t.split('=') for l in open('keys.txt') for t in l.split())
im = Image.new('RGBA', (32, 32)); dy = int(sys.argv[3]) if len(sys.argv) > 3 else 0
for line in open(sys.argv[1]):
    if line.startswith('#') or not line.strip(): continue
    n, row = line.split(); y = int(n) + dy
    assert len(row) == 16, (n, len(row))
    for x, ch in enumerate(row):
        if ch == '.': continue
        c = tuple(int(K[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
        im.putpixel((x, y), c); im.putpixel((31 - x, y), c)
im.save(sys.argv[2]); print(im.getbbox())
