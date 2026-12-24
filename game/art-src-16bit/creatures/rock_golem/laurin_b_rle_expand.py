# Expands a hand-typed run-length plan into an image (transport only), and reports row-length overruns.
import re, sys
from PIL import Image
def load(path):
    K = {}; ops = []; W = H = 0
    for line in open(path):
        line = line.strip()
        if not line or line.startswith('#'): continue
        if line.startswith('SIZE'): W, H = map(int, line.split()[1:]); continue
        if '=' in line: K.update(dict(t.split('=') for t in line.split())); continue
        p = line.split()
        if p[1].startswith('@'):                 # "y @x1,x2,... T": one letter at each listed x
            for x in p[1][1:].split(','): ops.append((int(p[0]), int(x), [p[2]]))
            continue
        y, x = int(p[0]), int(p[1]); px = []
        for t in p[2:]:
            m = re.fullmatch(r'([A-Za-z.])(\d*)', t); px += [m.group(1)] * int(m.group(2) or 1)
        ops.append((y, x, px))
    im = Image.new('RGBA', (W, H))
    for y, x, px in ops:
        if x + len(px) > W: print('overrun row', y, x, len(px))
        for i, ch in enumerate(px):
            if ch == '.': im.putpixel((x + i, y), (0, 0, 0, 0)); continue
            h = K[ch]; im.putpixel((x + i, y), tuple(int(h[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
    return im
if __name__ == '__main__':
    im = load(sys.argv[1]); im.save(sys.argv[2]); print(im.getbbox())
