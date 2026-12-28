# Turns a typed plan module into pictures: every piece is a pixel grid typed by hand, every picture a typed list of pieces
# with their places. No randomness, no shapes made here.
#   python game/art-src/adventure/plans/deep_halls/kit.py PLANMODULE OUTDIR [picture ...]     (from podcast-studio)
# writes OUTDIR/<picture>_<frame>.png and prints any colour off Resurrect 64.
import importlib, os, re, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
PAL = {'0': '#2e222f', '1': '#3e3546', '2': '#625565', '3': '#694f62', '4': '#7f708a', '5': '#9babb2', '6': '#c7dcd0', '7': '#ffffff',
       'a': '#45293f', 'b': '#7a3045', 'c': '#9e4539', 'd': '#cd683d', 'e': '#e6904e', 'f': '#fbb954', 'g': '#4c3e24', 'h': '#966c6c',
       'i': '#ab947a', 'j': '#fdcbb0', 'k': '#6b3e75', 'l': '#905ea9', 'm': '#a884f3', 'n': '#eaaded', 'q': '#6e2727', 'r': '#ae2334',
       'R': '#e83b3b', 'y': '#f9c22b', 'Y': '#fbff86', 't': '#0b5e65', 'T': '#0b8a8f', 'u': '#0eaf9b', 'U': '#30e1b9', 'v': '#8ff8e2',
       'w': '#313638', 'x': '#374e4a', 'X': '#547e64', 'z': '#92a984', 'A': '#323353', 'B': '#484a77', 'C': '#4d65b4', 'D': '#4d9be6',
       'o': '#fb6b1d', 'O': '#f57d4a', 'Q': '#ea4f36', 'V': '#8fd3ff', 'p': '#cf657f', 'J': '#676633', 'K': '#a2a947',
       's': '#2e222f6e', 'W': '#323353a8', 'Z': '#2e222fb0', 'E': '#6b3e75a0', 'F': '#905ea9b4', 'G': '#a884f3c0', 'H': '#eaadedd0', 'L': '#c7dcd020', 'M': '#c7dcd038', 'N': '#c7dcd054'}
R64 = set('2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0'.split())
def hx(h): return tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)) + ((255,) if len(h) == 7 else ())
def grid(P, name):
    '''A piece's rows; {c:n} in a row is the letter c, n times.'''
    if name[0] == '@': return GLYPH[int(name[1:])]       # '@4': the Muffle letter 4, drawn in '#' (give its colour as a swap)
    rows = [re.sub(r'\{(.):(\d+)\}', lambda m: m[1] * int(m[2]), r) for r in P.PIECES[name]]
    if name not in seen:
        seen.add(name); w = max(map(len, rows)); bad = [(j, len(r)) for j, r in enumerate(rows) if len(r) != w]
        if bad and name in getattr(P, 'FULL', ()): print('uneven rows in', name, w, bad)
    return rows
seen = set()
_g = Image.open('web/game-art/muffle/glyphs.png').convert('RGBA')
GLYPH = [[''.join('#' if _g.getpixel((k * 8 + x, y))[3] > 200 else '.' for x in range(7)) for y in range(7)] for k in range(12)]
def frame(P, size, items):
    im = Image.new('RGBA', size)
    for it in items:
        name, x, y = it[:3]; swap = it[3] if len(it) > 3 else {}
        for j, row in enumerate(grid(P, name)):
            for i, c in enumerate(row):
                if c == '.' or c == ' ': continue
                c = swap.get(c, c); q = (x + i, y + j)
                if not (0 <= q[0] < size[0] and 0 <= q[1] < size[1]) or c == '.': continue
                im.putpixel(q, hx(PAL[c]))
    return im
if __name__ == '__main__':
    P = importlib.import_module(sys.argv[1]); out = sys.argv[2]
    for name, (size, frames) in P.PICTURES.items():
        if sys.argv[3:] and name not in sys.argv[3:]: continue
        cols = set()
        for k, items in enumerate(frames):
            im = frame(P, size, items); im.save(os.path.join(out, f'{name}_{k}.png'))
            cols |= {'%02x%02x%02x' % c[:3] for n, c in im.getcolors(99999) if c[3]}
        print(name, size, len(frames), 'frames', len(cols), 'colours, off palette:', cols - R64)
