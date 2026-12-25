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
    'N': '#966c6c', 'Q': '#ab947a', 'R': '#e6904e', 'w': '#fbb954', 'L': '#f9c22b', 'M': '#fbff86', 'O': '#f79617',      # lamplight, warm stone
    'S': '#cd683d', 'T': '#9e4539', 'U': '#7a3045', 'V': '#4c3e24', 'X': '#676633', 'Y': '#6e2727', 'Z': '#694f62',     # timber, rust
    'v': '#6b3e75', 'i': '#905ea9', 'm': '#a884f3', 'o': '#eaaded',                                                       # violet: ink's sheen, the singing crystal
    'x': '#0b5e65', 'y': '#0b8a8f', 'n': '#0eaf9b', 'z': '#30e1b9', 'f': '#8ff8e2'}                                       # glow-moss
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
# see-through ones: the ground shadow, the fog's four, the pale light's three
SHADOW = hx('#2e222f', 110)
SEE = {'0': hx('#ab947a', 70), '!': hx('#2e222f', 225), '@': hx('#e6904e', 62), '9': hx('#f9c22b', 90), '~': SHADOW, '1': hx('#6b3e75', 150), '2': hx('#905ea9', 180), '3': hx('#a884f3', 215), '4': hx('#eaaded', 235),
       '5': hx('#8fd3ff', 30), '6': hx('#8fd3ff', 58), '7': hx('#8fd3ff', 92), '8': hx('#8fd3ff', 132)}
def ink(ch): return SEE.get(ch) or hx(KEY[ch])

def run(r):
    """A row typed short: '3K2T.' is KKKTT. (a number is how often the next letter stands)."""
    out, n = '', ''
    for ch in r:
        if ch.isdigit(): n += ch
        else: out += ch * int(n or 1); n = ''
    return out
def beam(d, y0, xs, grain):
    """A leaning beam: where it starts on each row (typed), and its own grain rows, one after the other."""
    for k, x in enumerate(xs): patch(d, [grain[k % len(grain)]], x, y0 + k)

def patch(d, rows, x0, y0, inside=None):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            p = (x0 + i, y0 + j)
            if ch != '.' and (inside is None or p in inside): d[p] = ink(ch)
def spans(d, rows):
    for y, x0, x1, ch in rows:
        for x in range(x0, x1 + 1): d[(x, y)] = ink(ch)

def outlined(L):
    """The layers, and the 1 px outline round everything but the shadow (and cracks or light in the air)."""
    solid = {p for n, d in L if n not in ('shadow', 'cracks', 'air') for p in d}; o = {}
    for x, y in solid:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in solid: o[q] = hx(KEY['K'])
    return L + [('outline', o)]

def paint(plan, out):
    """Each picture: (size, layers) or (size, layers of a frame, frames, outline?). Frames stand side by side."""
    os.makedirs(out, exist_ok=True)
    for name, (size, layers, *more) in plan.PICTURES.items():
        frames, line = (more + [1, True][len(more):])
        strip = Image.new('RGBA', (size[0] * frames, size[1]))
        for f in range(frames):
            L = list(layers(f) if frames > 1 else layers()); L = outlined(L) if line else L
            for k, (n, d) in enumerate(L):
                im = Image.new('RGBA', size)
                for (x, y), c in d.items():
                    if 0 <= x < size[0] and 0 <= y < size[1]: im.putpixel((x, y), c)
                    elif n != 'outline': print('outside the picture:', name, n, x, y)
                im.save(os.path.join(out, '%s__%s%d_%s.png' % (name, 'f%d_' % f if frames > 1 else '', k, n)))
                strip.alpha_composite(im, (size[0] * f, 0))
            two = {'shadow': Image.new('RGBA', size), 'art': Image.new('RGBA', size)}      # (as the .aseprite sources keep them)
            for n, d in L:
                for (x, y), c in d.items():
                    if 0 <= x < size[0] and 0 <= y < size[1]:
                        im = Image.new('RGBA', (1, 1), c); two['shadow' if n == 'shadow' else 'art'].alpha_composite(im, (x, y))
            for n, im in two.items(): im.save(os.path.join(out, '%s--%d_%s.png' % (name, f + 1, n)))
        strip.save(os.path.join(out, name + '.png'))

if __name__ == '__main__': paint(importlib.import_module(sys.argv[1]), sys.argv[2])
