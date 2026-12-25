"""The Si'lat's three effects, typed by hand in Resurrect 64. Run from podcast-studio:
python game/art-src/boss/plans/silat_fx_plan.py
  silat_leaves_1..8.txt      64 x 64, once (0.8 s): willow leaves whirl up from the ground (row 61, middle x 32), a solid
                             mass in pictures 4 and 5 that hides a creature completely, then they fall
  silat_crest_1..4.txt       48 x 32, loops: five thorns in a fan out of the ground (row 30, middle x 24), in the look
                             of her sprouts (white tips, her teal below, purple body); the tips glint in turn
  silat_bush_burst_1..6.txt  64 x 48, once: the copy is a clump of leaves over woven twigs; it cracks, splits in three,
                             flies apart, and leaves a small pile of twigs (ground row 44, middle x 32)
  silat_bush_shadow.txt      48 x 16: a plain dark oval (one solid colour; the code sets how see-through it is)
Typed here: every leaf, twig and thorn shape; where each one sits in each picture; the outline of the two masses, row
by row; the cracks; the sparks. The script only places the typed shapes at the typed places and draws the dark outline."""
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

# ---------------------------------------------------------------- 1. the whirl of leaves, 64 x 64
WHIRL = [[(20, 25), (38, 43)], [(17, 28), (35, 46)], [(14, 48)], [(12, 50)], [(10, 53)], [(9, 53)], [(8, 54)], [(8, 55)], [(7, 55)], [(8, 56)],                           # rows 4-13
         [(9, 54)], [(8, 55)], [(9, 55)], [(8, 54)], [(9, 54)], [(8, 53)], [(8, 54)], [(9, 55)], [(8, 55)], [(7, 54)], [(8, 55)], [(8, 56)], [(7, 55)], [(8, 55)],        # 14-27
         [(7, 56)], [(8, 56)], [(8, 55)], [(7, 55)], [(8, 56)], [(9, 56)], [(8, 55)], [(8, 54)], [(9, 55)], [(8, 55)], [(9, 54)], [(9, 55)], [(10, 54)], [(9, 54)],       # 28-41
         [(9, 55)], [(8, 54)], [(9, 55)], [(8, 54)], [(9, 55)], [(9, 54)], [(8, 55)], [(9, 54)], [(9, 55)], [(8, 54)], [(9, 54)], [(10, 55)], [(9, 54)],                  # 42-54
         [(9, 53)], [(10, 54)], [(9, 53)], [(10, 54)], [(10, 53)], [(10, 53)]]                                                                                           # 55-60
# The wind: pale streaks that wrap the front of the whirl, typed corner to corner. They climb from picture to picture.
WIND = [[(5, 44), (14, 48), (26, 49), (40, 46), (52, 40), (58, 34)], [(4, 26), (12, 31), (24, 33), (38, 31), (50, 26), (59, 19)], [(8, 12), (16, 16), (28, 17), (40, 15), (50, 10)]]
def wind(G, which, dx, dy, broken=False):
    for k in which:
        pts = WIND[k]; i = 0
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0))
            for q in range(n):
                x, y = int(round(x0 + (x1 - x0) * q / float(n))) + dx, int(round(y0 + (y1 - y0) * q / float(n))) + dy; i += 1
                if i % 9 in (7, 8) or (broken and i % 9 in (3, 4)) or not (0 <= x < 64 and 0 <= y < 62): continue
                G[y][x] = 'T' if i % 9 == 0 else 'e'
SHIFT5 = [1, 0, -1, -1, 0, 1, 1, 0]
L1 = [('E', 10, 57, 'n'), ('s', 20, 54, 'n'), ('U', 26, 50, 'n'), ('E', 40, 57, 'f'), ('N', 36, 52, 'f'), ('s', 48, 53, 'n'), ('G', 2, 52, 'n')]
L2 = [('G', 4, 50, 'n'), ('U', 10, 46, 'n'), ('U', 18, 50, 'p'), ('N', 26, 52, 'f'), ('U', 32, 48, 'n'), ('N', 40, 50, 'f'), ('H', 50, 48, 'n'), ('U', 44, 42, 'n'), ('N', 36, 40, 'f'),
      ('U', 26, 40, 'n'), ('U', 16, 38, 'p'), ('G', 6, 38, 'n'), ('N', 12, 32, 'f'), ('U', 22, 30, 'n'), ('U', 34, 32, 'n'), ('H', 48, 34, 'n'), ('E', 14, 58, 'n'), ('E', 42, 58, 'f'), ('s', 30, 57, 'n')]
L4_TOP = [('U', 36, 0, 'n'), ('V', 30, 1, 'f'), ('N', 22, 3, 'n'), ('U', 44, 4, 'p'), ('H', 48, 9, 'n'), ('G', 8, 8, 'f'), ('U', 14, 7, 'n'), ('U', 24, 9, 'p'), ('N', 34, 8, 'f'), ('U', 38, 12, 'n'),
          ('G', 4, 15, 'n'), ('U', 10, 15, 'n'), ('N', 18, 14, 'f'), ('U', 28, 16, 'n'), ('N', 42, 15, 'f'), ('H', 50, 17, 'n'), ('U', 46, 20, 'p')]
L4_LOW = [('G', 2, 24, 'n'), ('U', 8, 23, 'n'), ('N', 14, 22, 'f'), ('U', 20, 20, 'p'), ('U', 32, 22, 'n'), ('N', 38, 21, 'f'), ('U', 16, 29, 'n'), ('N', 24, 27, 'f'), ('U', 28, 27, 'n'),
          ('U', 40, 26, 'n'), ('N', 46, 28, 'f'), ('H', 52, 27, 'n'), ('H', 53, 35, 'p'), ('G', 3, 33, 'n'), ('U', 9, 33, 'p'), ('N', 18, 35, 'f'), ('U', 22, 34, 'n'), ('N', 30, 33, 'f'),
          ('U', 34, 32, 'n'), ('U', 44, 34, 'n'), ('U', 12, 41, 'n'), ('N', 20, 42, 'f'), ('U', 26, 40, 'p'), ('N', 34, 40, 'f'), ('U', 38, 39, 'n'), ('U', 46, 41, 'n'), ('G', 5, 43, 'n'),
          ('H', 51, 44, 'n'), ('U', 14, 49, 'n'), ('N', 22, 49, 'f'), ('U', 30, 47, 'n'), ('N', 38, 48, 'f'), ('U', 42, 47, 'p'), ('G', 7, 51, 'n'), ('H', 49, 52, 'n'), ('U', 18, 54, 'n'),
          ('U', 28, 54, 'p'), ('N', 34, 54, 'f'), ('U', 40, 53, 'n'), ('E', 10, 58, 'n'), ('E', 46, 58, 'f'), ('s', 24, 57, 'n'), ('s', 36, 56, 'n')]
L3_TOP = [('U', 20, 12, 'n'), ('N', 30, 10, 'f'), ('U', 38, 16, 'n'), ('U', 12, 20, 'n'), ('H', 46, 22, 'n'), ('G', 6, 26, 'n')]
L5_LEFT = [('U', 3, 30, 'n'), ('U', 5, 44, 'n'), ('U', 7, 14, 'n'), ('U', 9, 52, 'n'), ('G', 1, 20, 'p'), ('N', 50, 40, 'f'), ('N', 49, 12, 'f'), ('U', 22, 6, 'n'), ('U', 30, 10, 'p'),
           ('N', 26, 16, 'f'), ('U', 34, 16, 'n'), ('U', 20, 24, 'n'), ('N', 36, 26, 'f'), ('U', 28, 20, 'n'), ('H', 54, 2, 'n'), ('G', 0, 54, 'n'), ('N', 14, 2, 'f')]      # the leaves that come round as the others leave
L7 = [('G', 1, 30, 'n'), ('U', 8, 40, 'n'), ('E', 6, 52, 'f'), ('N', 14, 26, 'f'), ('U', 20, 36, 'p'), ('E', 18, 50, 'n'), ('V', 27, 42, 'n'), ('N', 32, 28, 'f'), ('U', 36, 46, 'n'),
      ('H', 42, 36, 'n'), ('E', 44, 54, 'f'), ('U', 48, 28, 'n'), ('H', 53, 46, 'n'), ('s', 58, 38, 'n'), ('E', 12, 58, 'n'), ('E', 34, 58, 'n'), ('s', 24, 56, 'n')]
L8 = [('E', 4, 58, 'n'), ('E', 16, 59, 'f'), ('E', 30, 58, 'n'), ('E', 44, 59, 'n'), ('H', 52, 55, 'f'), ('s', 10, 50, 'n'), ('s', 38, 50, 'n'), ('s', 24, 54, 'p')]
def turned(places, near, far):
    """The same leaves a moment later: the near ones have gone one way round, the far ones the other (typed steps)."""
    return [(k, x + (far if t == 'f' else near)[0], y + (far if t == 'f' else near)[1], t) for k, x, y, t in places]
def spread(places, out, down):
    return [(k, x + (-out if x < 28 else out), y + down, t) for n, (k, x, y, t) in enumerate(places) if n % 3 and y + down < 56]
for n in range(1, 9):
    G = new(64, 64)
    if n == 1: leaves(G, L1); sparks(G, [(32, 46), (16, 50)])
    if n == 2: leaves(G, L2); sparks(G, [(30, 24), (46, 28), (12, 26)])
    if n == 3: leaves(G, turned(L4_LOW, (-3, 2), (3, 1)) + L3_TOP); sparks(G, [(26, 5), (50, 12), (8, 12)])
    if n == 4: mass(G, WHIRL, 4); leaves(G, L4_TOP + L4_LOW + [('H', 54, 12, 'n'), ('G', 0, 48, 'n'), ('N', 12, 0, 'f')]); sparks(G, [(56, 4), (6, 4), (60, 22)])
    if n == 5: mass(G, WHIRL, 4, 7, SHIFT5); leaves(G, turned(L4_TOP + L4_LOW, (5, -2), (-5, 1)) + L5_LEFT); sparks(G, [(4, 8), (58, 14), (2, 40)])
    if n == 6: leaves(G, spread(turned(L4_TOP + L4_LOW, (5, -2), (-5, 1)), 5, 5)); sparks(G, [(32, 6), (60, 30)])
    if n == 7: leaves(G, L7)
    if n == 8: leaves(G, L8)
    outline(G)
    if n == 3: wind(G, (0, 1), 0, 5, True)
    if n == 4: wind(G, (0, 1, 2), 0, 0)
    if n == 5: wind(G, (0, 1, 2), 2, -6)
    if n == 6: wind(G, (1, 2), 3, -9, True)
    for row in G[62:]:
        for i in range(64): row[i] = '.'
    write(G, 'silat_leaves_%d' % n, "Si'lat whirl of leaves %d of 8 (64x64, ground row 61, middle x 32)" % n)
    if n in (4, 5): print('leaves %d: empty pixels inside x 11-52, rows 8-60:' % n, sum(G[y][x] == '.' for y in range(8, 61) for x in range(11, 53)))

# ---------------------------------------------------------------- 2. the crest, 48 x 32
TC = ['....O.....', '...OWO....', '...OWO....', '...OWPO...', '...OTPO...', '..OLTPO...', '..OLTPO...', '..OLMPO...', '..OLMPO...', '..OLMMPO..', '..OLMMPO..', '..OLMMPO..',
      '.OLMMMPO..', '.OLMMMPO..', '.OLMMMPO..', '.OLMMMPPO.', '.OLLMMPPO.', '.OLLMMPPO.', 'OLLMMMPPO.', 'OLLMMMPPO.', 'OLLMMMPPPO', 'OLLMMMPPPO', 'OLLLMMPPPO', 'OLLLMMMPPO']
T30L = ['.O............', 'OWO...........', 'OWWO..........', '.OWPO.........', '.OTTPO........', '..OLTPO.......', '..OLMPO.......', '...OLMPO......', '...OLMMPO.....',
        '....OLMMPO....', '....OLMMPO....', '.....OLMMPO...', '.....OLMMPPO..', '......OLMMPO..', '......OLMMPPO.', '.......OLMMPO.', '.......OLLMPPO', '........OLMMPO', '........OLLMPO']
T30R = ['............O.', '...........OWO', '..........OWWO', '.........OWPO.', '........OTTPO.', '.......OLTPO..', '.......OLMPO..', '......OLMPO...', '.....OLMMPO...',
        '....OLMMPO....', '....OLMMPO....', '...OLMMPO.....', '..OLMMPPO.....', '..OLMMPO......', '.OLMMPPO......', '.OLMMPO.......', 'OLLMPPO.......']
T60L = ['OO.............', 'OWWOO..........', '.OWTLLOO.......', '..OOTLLLOO.....', '....OPMLLLOO...', '.....OOPMMLLOO.', '.......OOPMMMLO', '.........OOPPMO', '...........OOO.']
T60R = ['...........OO', '........OOWWO', '.....OOLLTWO.', '...OOLLMTOO..', '.OOLLMMPOO...', 'OLMMMPPOO....', 'OMPPPOO......', '.OOO.........']
THORNS = [(T60L, 1, 21), (T60R, 33, 22), (T30L, 7, 11), (T30R, 27, 13), (TC, 19, 6)]               # outer ones first, the tall one last
TIP = [(1, 22), (45, 23), (8, 12), (39, 14), (23, 7)]                                               # where each thorn's point is
LIFT = {1: (0, 0, 0, 0, 0), 2: (0, 0, 0, 0, 1), 3: (0, 0, 1, 1, 0), 4: (1, 1, 0, 0, 0)}             # which thorns stand 1 px taller in each picture
GLINT = {1: [], 2: [4], 3: [2, 3], 4: [0, 1]}                                                       # which points glint
for n in range(1, 5):
    G = new(48, 32)
    for k, (shape, x, y) in enumerate(THORNS):
        up = LIFT[n][k]
        if up: stamp(G, x, y + len(shape) - 1, [shape[-1]])                                        # its foot stays on the ground
        stamp(G, x, y - up, shape)
    stamp(G, 11, 30, ['.OOOOOOwxOOOOOOOOxOOOOOwOOOO.', '...OO....OO......O.....OO....'])           # the broken ground at their feet
    for k in GLINT[n]:
        x, y = TIP[k]; y -= LIFT[n][k]
        for a, b, c in ((0, -2, 'T'), (-2, 0, 'T'), (2, 0, 'T'), (0, -1, 'W'), (-1, 0, 'W'), (1, 0, 'W'), (0, 0, 'W')):
            if 0 <= x + a < 48 and 0 <= y + b < 32 and G[y + b][x + a] in '.O': G[y + b][x + a] = c
    write(G, 'silat_crest_%d' % n, "Si'lat crest of thorns %d of 4 (48x32, ground row 30, middle x 24)" % n)

# ---------------------------------------------------------------- 3. the bush coming apart, 64 x 48
TW_H = ['.OOOOOOOOOOO.', 'OXXXxXXXxxxwO', '.OOOOOOwwOOO.', '.......OO....']
TW_U = ['.......OO', '......OXO', '.....OXxO', '.OO.OXxO.', 'OXXOXxO..', '.OxXxwO..', '..OxwO...', '.OXwO....', 'OXwO.....', 'OwO......', '.O.......']
TW_N = ['OO......', 'OXO.....', 'OxXO....', '.OxXO...', '..OxXO..', '...OxwO.', '....OwwO', '.....OO.']
TW_Y = ['OO....OO', 'OXO..OXO', '.OXOOXO.', '..OXxO..', '..OxwO..', '..OxwO..', '..OwwO..', '...OO...']
CLUMP = [[(22, 26)], [(20, 28), (36, 39)], [(18, 30), (34, 41)], [(17, 31), (33, 43)], [(16, 44)], [(15, 45)], [(14, 46)], [(14, 47)], [(13, 47)], [(13, 48)], [(12, 48)], [(12, 49)],   # rows 10-21
         [(13, 49)], [(12, 50)], [(12, 50)], [(11, 50)], [(12, 51)], [(12, 51)], [(11, 50)], [(12, 51)], [(12, 50)], [(13, 51)], [(12, 50)], [(13, 50)], [(13, 49)], [(14, 50)],         # 22-35
         [(14, 49)], [(15, 49)], [(15, 48)], [(16, 48)], [(16, 47)], [(17, 47)], [(18, 46)], [(19, 45)], [(21, 43)]]                                                                     # 36-44
B1 = [('U', 20, 6, 'n'), ('N', 34, 7, 'n'), ('U', 40, 10, 'p'), ('G', 8, 18, 'n'), ('U', 14, 13, 'n'), ('N', 24, 12, 'f'), ('U', 30, 14, 'n'), ('H', 44, 17, 'n'), ('N', 16, 20, 'f'), ('U', 22, 19, 'p'),
      ('U', 34, 20, 'n'), ('N', 40, 21, 'f'), ('G', 6, 27, 'n'), ('U', 12, 26, 'n'), ('N', 20, 27, 'f'), ('U', 28, 25, 'n'), ('U', 38, 28, 'n'), ('H', 46, 26, 'n'), ('N', 14, 33, 'f'), ('U', 22, 33, 'n'),
      ('N', 30, 32, 'f'), ('U', 36, 35, 'p'), ('H', 45, 34, 'n'), ('G', 9, 36, 'n'), ('U', 16, 38, 'n'), ('N', 26, 39, 'f'), ('U', 32, 39, 'n'), ('E', 40, 41, 'n'), ('E', 18, 42, 'f'), ('s', 30, 41, 'n')]
CRACKS = [[(28, 14), (27, 18), (29, 22), (27, 27), (28, 32), (26, 38), (27, 43)], [(13, 23), (20, 24), (27, 22)], [(29, 22), (38, 24), (49, 22)]]
B3 = [('G', 0, 10, 'n'), ('U', 6, 2, 'n'), ('N', 16, 4, 'f'), ('U', 26, 0, 'p'), ('N', 36, 3, 'f'), ('U', 46, 2, 'n'), ('H', 54, 8, 'n'), ('G', 2, 22, 'n'), ('U', 10, 16, 'n'), ('N', 20, 14, 'f'),
      ('U', 42, 16, 'n'), ('H', 52, 20, 'n'), ('U', 56, 28, 'p'), ('G', 0, 34, 'n'), ('U', 8, 30, 'n'), ('N', 12, 38, 'f'), ('U', 48, 32, 'n'), ('H', 50, 40, 'f'), ('E', 22, 9, 'n'), ('s', 36, 12, 'n')]
B4 = [('G', 0, 24, 'n'), ('U', 4, 12, 'n'), ('N', 14, 14, 'f'), ('U', 24, 8, 'p'), ('N', 38, 10, 'f'), ('U', 50, 10, 'n'), ('H', 54, 22, 'n'), ('G', 2, 38, 'n'), ('U', 10, 28, 'n'), ('U', 46, 26, 'n'),
      ('H', 52, 36, 'f'), ('E', 8, 42, 'n'), ('E', 48, 43, 'n'), ('s', 30, 16, 'n')]
B5 = [('U', 4, 24, 'n'), ('N', 14, 28, 'f'), ('U', 48, 22, 'n'), ('H', 52, 34, 'n'), ('E', 6, 42, 'n'), ('E', 46, 43, 'f'), ('s', 28, 24, 'p'), ('G', 2, 36, 'n')]
B6 = [('E', 8, 43, 'n'), ('E', 44, 43, 'f'), ('s', 38, 39, 'n'), ('E', 52, 44, 'n')]
PILE = [(TW_N, 33, 37), (TW_Y, 22, 37), (TW_H, 20, 41), (TW_H, 30, 42)]
def twigs(G, places):
    for shape, x, y in places: stamp(G, x, y, shape)
def line(G, pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x, y = int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n)))
            if G[y][x] != '.': G[y][x] = c
def clump():
    G = new(64, 48); twigs(G, [(TW_U, 44, 3), (TW_N, 8, 5)]); mass(G, CLUMP, 10, 3); leaves(G, B1); outline(G)
    return G
for n in range(1, 7):
    G = new(64, 48)
    if n == 1:
        G = clump()
        for pts in CRACKS: line(G, pts, 'O')
        sparks(G, [(54, 12), (6, 10)])
    if n == 2:                                                                  # split in three along the cracks: the top lifts, the sides part; the woven twigs show between
        C = clump(); twigs(G, [(TW_U, 30, 13), (TW_N, 20, 16), (TW_Y, 28, 24), (TW_H, 25, 35)])
        for y in range(48):
            for x in range(64):
                if C[y][x] == '.': continue
                dx, dy = (0, -4) if y < 22 + (x % 5 > 2) else (-5, 1) if x < 28 else (5, 2)
                if 0 <= x + dx < 64 and 0 <= y + dy < 46: G[y + dy][x + dx] = C[y][x]
        outline(G); sparks(G, [(32, 8), (58, 20), (4, 22)])
    if n == 3: twigs(G, [(TW_U, 24, 18), (TW_N, 36, 22), (TW_Y, 16, 24), (TW_H, 28, 32)]); leaves(G, B3); sparks(G, [(32, 14), (44, 28), (20, 34)])
    if n == 4: twigs(G, [(TW_U, 28, 28), (TW_N, 36, 31), (TW_Y, 18, 33), (TW_H, 22, 39)]); leaves(G, B4)
    if n == 5: twigs(G, PILE); leaves(G, B5)
    if n == 6: twigs(G, PILE); leaves(G, B6)
    write(G, 'silat_bush_burst_%d' % n, "Si'lat's bush coming apart %d of 6 (64x48, ground row 44, middle x 32)" % n)
G = new(48, 16)
for y, (a, b) in zip(range(2, 14), [(16, 31), (10, 37), (6, 41), (4, 43), (2, 45), (1, 46), (1, 46), (2, 45), (4, 43), (6, 41), (10, 37), (16, 31)]):
    for x in range(a, b + 1): G[y][x] = 'O'
write(G, 'silat_bush_shadow', "Si'lat's bush: its shadow (48x16; one solid colour, the code sets how see-through)")
print('written')
