"""The Si'lat's effects: the shapes they share, and the bush's shadow. Run from podcast-studio:
python game/art-src/boss/plans/silat_fx_plan.py
  the leaf shapes (LEAF), their three tones, the sparks, and the small helpers: used by silat_whirl_plan.py (the whirl
  of leaves, 96 x 80), silat_crest_plan.py (the bramble crest, 48 x 32) and silat_bush_plan.py (the bush coming apart)
  silat_bush_shadow.txt      48 x 16: a plain dark oval (one solid colour; the code sets how see-through it is)
Everything is typed by hand in Resurrect 64; the scripts only place typed shapes at typed places and draw the outline."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'a': '#165a4c', 'b': '#239063', 'c': '#1ebc73', 'd': '#91db69', 'e': '#cddf6c', 'k': '#374e4a', 'T': '#8ff8e2', 't': '#30e1b9', 'W': '#ffffff',
       'w': '#694f62', 'x': '#966c6c', 'X': '#ab947a', 'P': '#45293f', 'M': '#6b3e75', 'L': '#a884f3'}
def new(w, h): return [['.'] * w for _ in range(h)]
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(HERE, name + '.txt'), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
def stamp(G, x, y, shape, tone=None):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < len(G) and 0 <= x + i < len(G[0]): G[y + j][x + i] = (tone or {}).get(c, c)
def outline(G):
    h, w = len(G), len(G[0]); f = lambda x, y: 0 <= x < w and 0 <= y < h and G[y][x] not in '.O'
    for x, y in [(x, y) for y in range(h) for x in range(w) if G[y][x] == '.' and (f(x + 1, y) or f(x - 1, y) or f(x, y + 1) or f(x, y - 1))]: G[y][x] = 'O'

# ---------------------------------------------------------------- the leaves (willow: narrow, pointed at both ends)
LEAF = {'H': ['..OOOOO...', '.OdeddcOO.', 'OdccccbbaO', '.OObbaOO..', '...OOO....'],                                       # lying, tip to the right
        'G': ['...OOOOO..', '.OOeeddcO.', 'OdccccbbaO', '..OObbaOO.', '....OOO...'],                                       # lying, tip to the left
        'U': ['.....OOO', '....OdeO', '...OdecO', '..OdccbO', '.OdcbbO.', 'ObcbaO..', 'ObaOO...', '.OO.....'],             # tip up and right
        'N': ['OOO.....', 'OedO....', 'OcddO...', 'ObccdO..', '.ObbcdO.', '..OabcbO', '...OOabO', '.....OO.'],             # tip up and left
        'V': ['..O..', '.OdO.', '.OeO.', 'OdecO', 'OdcbO', 'OdcbO', 'OccbO', '.ObaO', '.ObO.', '..O..'],                   # upright
        'E': ['.OOOOOO.', 'OdecbbaO', '.OOOOOO.'],                                                                         # seen from its edge
        's': ['..OO', '.OeO', 'OdcO', 'ObO.', 'OO..']}                                                                     # a small one
TONE = {'n': None, 'f': {'e': 'c', 'd': 'b', 'c': 'b', 'b': 'a'}, 'p': {'a': 'b', 'b': 'c', 'c': 'd', 'd': 'e'}}      # near, far side of the whirl, pale
def leaves(G, places, dx=0, dy=0):
    for kind, x, y, tone in places: stamp(G, x + dx, y + dy, LEAF[kind], TONE[tone])
SPARK = ['.T.', 'TWT', '.T.']
def sparks(G, pts):
    for x, y in pts: stamp(G, x - 1, y - 1, SPARK)
JIT = [0, 1, 0, 2, 1, 0, 1, 2]
def mass(G, rows, y0, phase=0, shift=None):
    """A solid body of leaves in shadow: for every row from y0 its spans (from, to), typed; dark bands on the slant."""
    for j, spans in enumerate(rows):
        y = y0 + j; s = (shift or [0])[j % len(shift or [0])]
        for a, b in spans:
            for x in range(a + s, b + s + 1):
                if 0 <= x < len(G[0]): G[y][x] = 'aak'[((x + 2 * y + JIT[y % 8] + phase) // 5) % 3] if ((x + 2 * y + phase) // 5) % 4 else 'b'

# ---------------------------------------------------------------- 1. the whirl (in silat_whirl_plan.py), 2. the crest (silat_crest_plan.py), 3. the bush (silat_bush_plan.py)
G = new(48, 16)
for y, (a, b) in zip(range(2, 14), [(16, 31), (10, 37), (6, 41), (4, 43), (2, 45), (1, 46), (1, 46), (2, 45), (4, 43), (6, 41), (10, 37), (16, 31)]):
    for x in range(a, b + 1): G[y][x] = 'O'
write(G, 'silat_bush_shadow', "Si'lat's bush: its shadow (48x16; one solid colour, the code sets how see-through)")
print('written')
