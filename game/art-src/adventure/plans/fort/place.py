# Places typed grids (fort_plan.py, market_plan.py) into one PNG per Aseprite layer, plus the whole for checking the exports.
# It draws no shapes of its own but the 1 px outline round each frame's finished silhouette.
# Run from the repo root: python .../place.py PLAN OUTDIR [NAME ...]
import importlib, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# the colour key every grid is typed in (Resurrect 64); '.' is empty, '~' the soft ground shadow
KEY = {'0': '2e222f', '1': '3e3546', '2': '625565', '3': '7f708a', '4': '9babb2', '5': 'c7dcd0', '6': 'ffffff', 'm': '694f62',   # stone, iron
       'k': '45293f', 'r': '7a3045', 'n': '9e4539', 'o': 'cd683d', 'O': 'e6904e', 'y': 'fbb954',                                # wood, straw
       'w': '966c6c', 't': 'ab947a', 'T': 'fdcbb0', 'e': 'fca790',                                                            # bone, canvas, parchment
       'x': '6e2727', 'b': 'b33831', 'd': 'ae2334', 'D': 'e83b3b', 'B': 'ea4f36', 'P': 'f68181',                              # reds, wax
       'f': 'fb6b1d', 'g': 'f79617', 'G': 'f9c22b', 'Y': 'fbff86',                                                            # gold, light
       'v': '6b3e75', 'V': '905ea9', 'l': 'a884f3', 'L': 'eaaded',                                                            # violet
       'i': '323353', 'I': '484a77', 'j': '4d65b4', 'J': '4d9be6', 's': '8fd3ff',                                             # blue glass
       'h': '374e4a', 'H': '547e64', 'c': '92a984', 'z': '239063', 'Q': '0b5e65', 'q': '0b8a8f', 'a': '0eaf9b'}               # greens, teal
SHADE = ('2e222f', 110)
def rgb(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)
def put(im, g, x0, w, h):
    """One typed grid (x, y, rows[, {letter: other letter}]) into the frame starting at x0."""
    gx, gy, rows = g[:3]; swap = g[3] if len(g) > 3 else {}
    widths = {len(r) for r in rows}
    assert len(widths) == 1, ('row widths', gx, gy, [(k, len(r)) for k, r in enumerate(rows)])
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            x, y = gx + i, gy + j
            if ch == '.' or not (0 <= x < w and 0 <= y < h): continue
            c = swap.get(ch, ch)
            im.putpixel((x0 + x, y), rgb(*SHADE) if c == '~' else rgb(KEY[c]))
def build(p):
    w, h = p['size']; frames = p['frames']; W = w * len(frames)
    L = {n: Image.new('RGBA', (W, h)) for n in ('shadow', 'outline', 'art', 'air')}
    for f, fr in enumerate(frames):
        x0 = f * w
        for y, (a, b) in p.get('shadow', {}).items():
            for x in range(a, b + 1): L['shadow'].putpixel((x0 + x, y), rgb(*SHADE))
        for g in fr['art']: put(L['art'], g, x0, w, h)
        for g in fr.get('air', []): put(L['air'], g, x0, w, h)
        if p.get('outline', True):
            for y in range(h):
                for x in range(w):
                    if L['art'].getpixel((x0 + x, y))[3]: continue
                    if any(0 <= x + a < w and 0 <= y + b < h and L['art'].getpixel((x0 + x + a, y + b))[3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        L['outline'].putpixel((x0 + x, y), rgb(KEY['0']))
    L = {n: im for n, im in L.items() if im.getbbox()}
    whole = Image.new('RGBA', (W, h))
    for im in L.values(): whole.alpha_composite(im)
    return L, whole
if __name__ == '__main__':
    P = importlib.import_module(sys.argv[1]).PIECES; out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[3:] or P:
        L, whole = build(P[n]); whole.save(os.path.join(out, n + '.png'))
        for k, im in L.items(): im.save(os.path.join(out, n + '__' + k + '.png'))
        print(n, whole.size, list(L))
