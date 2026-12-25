# Shared helpers for Cibola's natural pieces: they only turn hand-typed rows into pixels and check the rules of
# game/ART-STYLE.md (Resurrect 64, one outline outside only, no doubled outline pixels). No shape is made here.
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT, SHADOW = '#2e222f', '#2e222f6e'
R64 = set('''2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334
e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73
91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff
45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0'''.split())
def hx(h): return tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)) + (() if len(h) > 7 else (255,))

class Cell:
    def __init__(s, w, h): s.w, s.h, s.p = w, h, {}
    def rows(s, text, key, dx=0, dy=0):
        """Typed rows: 'y x0 letters'; '.' leaves what is there."""
        for ln in text.strip().splitlines():
            y, x0, r = ln.split()
            y, x0 = int(y) + dy, int(x0) + dx
            if x0 < 0 or x0 + len(r) > s.w: print('row outside the cell:', ln, 'ends at', x0 + len(r) - 1)
            for i, ch in enumerate(r):
                if ch != '.' and 0 <= x0 + i < s.w: s.p[(x0 + i, y)] = key[ch]
    def stamp(s, text, key, x, y, step=0):
        """A typed block of digits (tones) at x, y; step moves every tone up or down the ramp."""
        for j, r in enumerate(text.strip('\n').splitlines()):
            for i, ch in enumerate(r):
                if ch != '.': s.p[(x + i, y + j)] = key[str(max(0, min(7, int(ch) + step)))] if ch.isdigit() else key[ch]
    def outline(s):
        body = set(s.p)
        for x, y in body:
            for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + d[0], y + d[1])
                if q not in body and 0 <= q[0] < s.w and 0 <= q[1] < s.h: s.p[q] = OUT
    def shadow(s, spans):
        for y, x0, x1 in spans:
            for x in range(x0, x1 + 1): s.p.setdefault((x, y), SHADOW)
    def image(s):
        im = Image.new('RGBA', (s.w, s.h))
        for (x, y), c in s.p.items():
            assert 0 <= x < s.w and 0 <= y < s.h, ('outside the cell', x, y, c)
            assert c[1:7] in R64, c
            im.putpixel((x, y), hx(c))
        return im
    def report(s, name):
        im = s.image(); solid = {q: c for q, c in s.p.items() if c != SHADOW}
        inner = [q for q, c in solid.items() if c != OUT]
        diff = sum(any(solid.get((x + a, y + b), solid[(x, y)]) != solid[(x, y)] for a, b in ((1, 0), (0, 1))) for x, y in inner)
        dbl = [(x, y) for (x, y), c in solid.items() if c == OUT and all(solid.get((x + a, y + b)) == OUT for a, b in ((1, 0), (0, 1), (1, 1)))]
        print(name, im.getbbox(), len(set(s.p.values())), 'colours, flecks %d%%' % (100 * diff / len(inner)), 'doubled outline', dbl)
def write_plan(im, name, title):
    cols = sorted({p for p in im.get_flattened_data() if p[3]})
    L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    hexed = lambda p: '#%02x%02x%02x' % p[:3] + ('' if p[3] == 255 else '%02x' % p[3])
    m = {p: L[i] for i, p in enumerate(cols)}
    out = ['# ' + title, 'SIZE %d %d' % im.size] + ['%s=%s' % (m[p], hexed(p)) for p in cols]
    out += [''.join(m.get(im.getpixel((x, y)), '.') for x in range(im.width)) for y in range(im.height)]
    open(os.path.join(HERE, name + '.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
