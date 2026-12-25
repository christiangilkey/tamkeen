# Compares an Aseprite export with the planned strip (the anchors at (0,0) and (31,31) of each frame are ignored).
import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGBA'); b = Image.open(sys.argv[2]).convert('RGBA')
n = int(sys.argv[3]) if len(sys.argv) > 3 else a.width // 32
bad = []
for y in range(32):
    for x in range(32 * n):
        p, q = a.getpixel((x, y)), b.getpixel((x, y))
        if (x % 32, y) in ((0, 0), (31, 31)) and p[:3] == (255, 0, 255): continue
        if (p[3] == 0 and q[3] == 0): continue
        if p != q: bad.append((x, y, p, q))
print(a.size, 'diffs', len(bad), bad[:8])
