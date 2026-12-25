# Expands the hand-typed cave plans into layers. It invents nothing: every pixel comes from a typed row (a patch, laid
# where the plan says) or a typed span (row, first pixel, last pixel, colour). The only thing it adds is the 1 px outline
# round the typed silhouette. Run from podcast-studio:
#   python game/art-src/adventure/plans/caves/paint.py PLAN OUTDIR
import importlib, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
KEY = {  # one letter a colour, Resurrect 64
    'K': '#2e222f', 'J': '#3e3546', 'I': '#625565', 'H': '#7f708a', 'G': '#9babb2', 'F': '#c7dcd0',       # stone
    'a': '#323353', 'b': '#484a77', 'c': '#4d65b4', 'd': '#4d9be6', 'e': '#8fd3ff', 'W': '#ffffff',       # blue crystal
    'h': '#45293f', 'p': '#753c54', 'q': '#a24b6f', 'r': '#cf657f', 's': '#f68181', 't': '#fca790', 'u': '#fdcbb0',  # rose
    'x': '#0b5e65', 'y': '#0b8a8f', 'n': '#0eaf9b', 'z': '#30e1b9'}                                       # glow-moss
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
SHADOW = hx('#2e222f', 110)

def patch(d, rows, x0, y0, inside=None):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            p = (x0 + i, y0 + j)
            if ch != '.' and (inside is None or p in inside): d[p] = SHADOW if ch == '~' else hx(KEY[ch])
def spans(d, rows):
    for y, x0, x1, ch in rows:
        for x in range(x0, x1 + 1): d[(x, y)] = SHADOW if ch == '~' else hx(KEY[ch])

def build(plan):
    out = {}
    for name, (size, layers) in plan.PICTURES.items():
        L = [(n, d) for n, d in layers()]
        solid = {p for n, d in L if n != 'shadow' for p in d}
        o = {}
        for x, y in solid:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in solid: o[q] = hx(KEY['K'])
        L.append(('outline', o)); out[name] = (size, L)
    return out

if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    for name, (size, L) in build(importlib.import_module(sys.argv[1])).items():
        flat = Image.new('RGBA', size)
        for k, (n, d) in enumerate(L):
            im = Image.new('RGBA', size)
            for (x, y), c in d.items():
                if 0 <= x < size[0] and 0 <= y < size[1]: im.putpixel((x, y), c)
                elif n != 'outline': print('outside the picture:', name, n, x, y)
            im.save(os.path.join(sys.argv[2], '%s__%d_%s.png' % (name, k, n))); flat.alpha_composite(im)
        flat.save(os.path.join(sys.argv[2], name + '.png'))
