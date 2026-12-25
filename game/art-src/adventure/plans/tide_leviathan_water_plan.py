"""Tide leviathan in the water: swimming (4, loops), diving (5, once: the warning for his leap) and leaping (4, once).
All 128x96, he faces left. In the water the waterline is row 90 and nothing is drawn below it; the leap lands on
row 93, one row above the stranded picture's ground. Same creature as the standing and stranded pictures: long sea
serpent, teal, purple frill, gold crest, blue legs. He is big through LENGTH: a chain of neck, loop, loop, tail.
In the water his back is dark (0b8a8f over 0b5e65) with a pale 8ff8e2 rim, so he stands off the shallows; the leap
goes over to the stranded picture's lighter teal by its last picture.

How it is made (as the stranded plan): his level head is today's head, carried over unchanged from
tide_leviathan_idle_1.txt (rows 23-47, columns 0-45), without its old frill. Everything else is typed by hand here:
  LOOPS, HOOPS  a piece lying along the water: for every second column its top row and the row of its underside
                (89 = it stands in the water there; less = water shows under the loop)
  NECKS, TAIL   a piece standing up: for every second row its first and last column
  HEAD_DOWN     the nose-down head of the dive: for every row its first column, last column and the mouth line
  FINS, FLUKE, LEGS, CREST, the eye and the marks: typed shapes put at typed places
The tones inside a piece follow from its typed edges: the pale rim along the back, then 0eaf9b, 0b8a8f, 0b5e65
inward; on the neck the pale throat with its scute lines along the inner side.
  swim  1-4: he rolls: loop 1 sinks 7 px while loop 2 rises 6 and drifts 2 px sideways, the neck sways 3 px and the
        head follows it a frame late, the tail's tip flicks once
  dive  1 he looks down, the neck a hook   2 the head goes in, the neck a hoop behind it   3 the hoop rolls
        forward, the gold crest just at the surface   4 the tail stands up in an S, the big fluke spread, water
        running off both tips   5 the fluke's two tips go under, a ring of foam
  leap  1 out chest first, front legs tucked, the body still bent in the water   2 one long arc, legs tucked back,
        the fluke folded   3 coming down head first, legs spread, the fluke open   4 down on the belly, the rear
        still in the air, the fluke flopping down
Writes tide_leviathan_swim_1..4.txt, _dive_1..5.txt, _leap_1..4.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'tide_leviathan_idle_1.txt')).read().split('\n')
LEG = dict(l.split('=') for l in src if len(l) == 9 and l[1] == '=')
idle = [l for l in src if len(l) == 96 and l[1:2] != '=']
W, H = 128, 96
WATER = 90

def grid(): return [['.'] * W for _ in range(H)]
def put(G, x, y, shape, only_empty=False, limit=None):
    limit = WATER if limit is None else limit
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < limit and 0 <= x + i < W and (not only_empty or G[y + j][x + i] == '.'): G[y + j][x + i] = c
# The frill behind the level head: ONE webbed sail from the cheek to the nape (2026-12-25; four separate points read
# as a hand). Darker purple, its back edge scalloped in three shallow dips, three thin gold ribs running through it,
# no gaps down to the body. Typed in the head's own coordinates (its first column is 30, its first row 24):
# for every row the sail's first and last column, then each rib's pixels (column, row).
SAIL = {'rows': {0: (12, 13), 1: (9, 14), 2: (6, 14), 3: (4, 15), 4: (2, 16), 5: (1, 18), 6: (1, 20), 7: (2, 20), 8: (3, 19), 9: (4, 18), 10: (5, 19), 11: (6, 20),
                 12: (7, 21), 13: (8, 21), 14: (9, 19), 15: (10, 17), 16: (11, 16)},
        'ribs': [[(5, 5), (6, 5), (7, 4), (8, 3), (9, 3), (10, 2), (11, 1), (12, 1), (13, 0)],
                 [(6, 9), (7, 9), (8, 8), (9, 8), (10, 8), (11, 8), (12, 7), (13, 7), (14, 7), (15, 7), (16, 7), (17, 6), (18, 6), (19, 6), (20, 6)],
                 [(7, 11), (8, 11), (9, 11), (10, 11), (11, 12), (12, 12), (13, 12), (14, 12), (15, 12), (16, 12), (17, 12), (18, 13), (19, 13), (20, 13), (21, 13)]]}
# The same sail in the leap: it lies flatter along his back and ends at the shoulder.
SAIL_FLAT = {'rows': {2: (11, 14), 3: (7, 15), 4: (4, 16), 5: (2, 17), 6: (1, 19), 7: (2, 21), 8: (3, 22), 9: (4, 21), 10: (5, 19), 11: (6, 19), 12: (7, 20), 13: (8, 20),
                      14: (9, 17), 15: (10, 14)},
             'ribs': [[(5, 6), (6, 6), (7, 5), (8, 5), (9, 4), (10, 4), (11, 3), (12, 3), (13, 2), (14, 2)],
                      [(6, 9), (7, 9), (8, 9), (9, 9), (10, 9), (11, 9), (12, 9), (13, 8), (14, 8), (15, 8), (16, 8), (17, 8), (18, 8), (19, 8), (20, 8), (21, 8), (22, 8)],
                      [(7, 11), (8, 11), (9, 11), (10, 11), (11, 12), (12, 12), (13, 12), (14, 12), (15, 12), (16, 12), (17, 13), (18, 13), (19, 13), (20, 13)]]}
def sail(G, x, y, shape, limit):
    for j, (c0, c1) in shape['rows'].items():
        for i in range(c0, c1 + 1):
            if 0 <= y + j < limit and 0 <= x + i < W and G[y + j][x + i] == '.':
                top = j == min(r for r, (a, b) in shape['rows'].items() if a <= i <= b)
                low = j >= 13 or (j >= 10 and i <= c0 + 4)
                G[y + j][x + i] = 'Q' if top else 'H' if low else 'N'
    for rib in shape['ribs']:
        for i, j in rib:
            if 0 <= y + j < limit and 0 <= x + i < W and G[y + j][x + i] in 'NHQ':
                G[y + j][x + i] = 'U'
                if 0 <= y + j + 1 < limit and G[y + j + 1][x + i] == 'N': G[y + j + 1][x + i] = 'H'      # the web's shadow under a rib
def level_head(G, dx, dy, limit=None, flat=False):
    """Today's head, unchanged (idle rows 23-47, columns 0-45), moved by dx, dy, without the old frill behind it and
    without the drips under the jaw; cut on a slant, the way the neck runs, so no seam shows. Then the new fan."""
    limit = WATER if limit is None else limit
    for y in range(23, 48):
        for x in range(0, 46):
            c = idle[y][x]
            if y >= 41 and x >= 44 - (y - 41) * 4: continue
            if c == '.' or (c in 'LJ' and y > 44) or (x >= 28 and c in 'NQTHI') or (x >= 30 and y <= 33 and c == 'D'): continue
            if 0 <= y + dy < limit and 0 <= x + dx < W: G[y + dy][x + dx] = c
    sail(G, 30 + dx, 24 + dy, SAIL_FLAT if flat else SAIL, limit)

# ---------------------------------------------------------------- the tones inside a typed piece
def tone(do, di, throat):
    """do: how far in from the back edge; di: how far from the inner edge (None: none). The water set."""
    if do <= 1.0: return 'M'
    if di is not None and throat:                                               # a neck: bands by how far across it the pixel is
        t = do / float(do + di)
        return 'C' if t < 0.14 else 'B' if t < 0.48 else 'A' if t < 0.66 else 'M' if di <= 1.0 else 'E'
    if do <= 2.6: return 'C'
    if do <= 6.6: return 'B'
    return 'A'
def lying(G, steps, end, dx=0, dy=0, throat=False, air=None):
    """A piece along the water. steps: (x, top, underside), each holding until the next x. Returns its top row a column."""
    T, U = {}, {}
    for i, (x0, t, u) in enumerate(steps):
        x1 = steps[i + 1][0] if i + 1 < len(steps) else end
        for x in range(x0, x1):
            T[x + dx] = t + dy; U[x + dx] = (u + dy) if (u < 89 or air) else 89
    xs = sorted(T); lo, hi = xs[0], xs[-1]
    floor = 89 if not air else 95
    outer, inner = [], []
    for x in xs:
        outer.append((x, T[x] - 1))
        for nb in (x - 1, x + 1):
            tn = T.get(nb, floor + 1)
            if tn > T[x]: outer += [(nb, y) for y in range(T[x], min(tn, floor + 1))]
        if U[x] < floor:
            inner.append((x, U[x] + 1))
            for nb in (x - 1, x + 1):
                un = U.get(nb, -1)
                if un > U[x]: inner += [(x, y) for y in range(U[x] + 1, un + 1)]
    for x in xs:
        for y in range(max(0, T[x]), min(U[x], floor) + 1):
            if G[y][x] != '.': continue
            if air:
                up, down = y - T[x], U[x] - y
                G[y][x] = ('E' if up < 1 else 'M' if down < 2 else 'E' if down < air else 'C' if up * 2 < (U[x] - T[x]) else 'B')
                if 2 <= down < air and (x + dx) % 5 == 0: G[y][x] = 'C'            # the belly's scute lines
                continue
            do = min(((x - a) ** 2 + (y - b) ** 2) ** 0.5 for a, b in outer)
            di = min(((x - a) ** 2 + (y - b) ** 2) ** 0.5 for a, b in inner) if inner else None
            c = tone(do, di, throat)
            if c == 'E' and (x + y) % 5 == 0: c = 'C'                             # the throat's scute lines
            G[y][x] = c
    return T
def standing(G, spans, y_end, dx=0, throat=True, limit=None):
    """A piece standing up. spans: (y, first column, last column), each holding until the next y. Back edge right."""
    limit = WATER if limit is None else limit
    for i, (y0, x0, x1) in enumerate(spans):
        y1 = spans[i + 1][0] if i + 1 < len(spans) else y_end
        for y in range(min(y0, y1), min(max(y0, y1), limit)):
            for x in range(x0 + dx, x1 + dx + 1):
                if G[y][x] != '.': continue
                c = tone(x1 + dx - x + 1, x - x0 - dx + 1, throat) if throat else ('M' if x - x0 - dx < 1 else 'C' if x - x0 - dx < 3 else 'A' if x1 + dx - x < 3 else 'B')
                if c == 'E' and y % 4 == 0: c = 'C'
                G[y][x] = c
MARKS = [(3, 5, 'B', 'C'), (9, 4, 'B', 'C'), (15, 6, 'B', 'C'), (21, 5, 'B', 'C'), (27, 4, 'B', 'C'), (6, 9, 'A', 'B'), (13, 10, 'A', 'B'), (19, 9, 'A', 'B'), (25, 11, 'A', 'B'),
         (11, 7, 'B', 'A'), (23, 8, 'B', 'A'), (31, 6, 'B', 'C'), (33, 10, 'A', 'B'), (17, 3, 'C', 'E'), (29, 3, 'C', 'E'), (5, 3, 'C', 'E')]
def marks(G, T, every=1):
    """Speckles on a lying piece: typed (columns in from its first column, rows down from its back there, tone it must be, new tone)."""
    xs = sorted(T)
    for k, (i, d, was, new) in enumerate(MARKS):
        if k % every or i >= len(xs): continue
        x = xs[i]; y = T[x] + d
        if 0 <= y < WATER and G[y][x] == was: G[y][x] = new

FIN = ['...T..', '..TQ..', '.TQQN.', '.QQNNH', 'QQNNHH', 'QNNIHH', 'NNNIHH']
FIN_S = ['..T.', '.TQN', 'QQNH', 'QNIH']
SIDE_FIN = ['Q....', 'QQT..', 'NNQQT', 'NNNH.', 'HH...']                         # on the back of a standing neck, pointing back
def fins(G, T, places, limit=None):
    for x, big in places:
        shape = FIN if big else FIN_S
        if x + 2 not in T: continue
        put(G, x, T[x + 2] - len(shape) + 2, shape, True, limit)
def side_fins(G, places, limit=None):
    for y, x in places: put(G, x, y, SIDE_FIN, True, limit)
def finish(G, name, head, foam=True, limit=None):
    limit = WATER if limit is None else limit
    f = lambda x, y: 0 <= x < W and 0 <= y < limit and G[y][x] != '.'
    for x, y in [(x, y) for y in range(limit) for x in range(W) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'D'
    if foam:                                                                    # where a part enters the water: a few broken pale dashes
        row = list(G[89]); runs = []; x = 0
        while x < W:
            if row[x] != '.':
                x0 = x
                while x < W and row[x] != '.': x += 1
                runs.append((x0, x - 1))
            x += 1
        for x0, x1 in runs:
            for xx, c in ((x0 - 4, 'R'), (x0 - 2, 'W'), (x0 - 1, 'W'), (x0 + 1, 'R'), (x1 - 1, 'R'), (x1 + 1, 'W'), (x1 + 2, 'W'), (x1 + 4, 'R')):
                if 0 <= xx < W and (row[xx] == '.' or x0 <= xx <= x1): G[89][xx] = c
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Tide leviathan %s (128x96, faces left): %s' % (name, head), 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, 'tide_leviathan_%s.txt' % name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print('tide_leviathan_%s.txt' % name, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')

# ---------------------------------------------------------------- the typed pieces
# The first loop of his body: it leans back (he travels left), its legs narrow toward the water, its top is thicker than its legs.
LOOP1 = [(56, 86, 89), (58, 80, 89), (60, 75, 89), (62, 70, 89), (64, 66, 89), (66, 63, 89), (67, 61, 86), (68, 60, 82), (70, 57, 77), (72, 55, 73), (74, 53, 70), (76, 52, 68),
         (78, 51, 67), (80, 50, 66), (82, 50, 66), (84, 50, 67), (86, 51, 69), (88, 53, 73), (89, 54, 78), (90, 56, 89), (92, 60, 89), (94, 66, 89), (96, 74, 89), (98, 83, 89)]
LOOP1_FINS = [(62, False), (67, True), (73, True), (79, True), (85, True), (91, False), (95, False)]
# The second loop: lower, nearly closed.
LOOP2 = [(102, 86, 89), (103, 82, 89), (104, 79, 89), (106, 76, 89), (108, 74, 86), (110, 73, 85), (112, 73, 85), (113, 74, 86), (114, 75, 89), (116, 78, 89), (117, 82, 89), (118, 86, 89)]
LOOP2_FINS = [(104, False), (108, False), (112, False)]
LOW = [(72, 86, 89), (74, 83, 89), (76, 81, 89), (80, 80, 89), (86, 81, 89), (90, 83, 89), (92, 86, 89)]      # a low back
TIP = {0: ['.T....T.', 'QQN..NQQ', '.QNNNNQ.', '..HNNH..', '...MB...', '...MCB..', '..MCBA..', '..MCBA..', '.MCBBA..', '.MCBBA..', 'MCCBBA..', 'MCCBBAA.'],
       1: ['..T....T', '.QQN..NQ', '..QNNNNQ', '...HNNH.', '...MB...', '..MCB...', '..MCBA..', '.MCBA...', '.MCBBA..', 'MCBBA...', 'MCCBBA..', 'MCCBBAA.']}
# (the tail's tip: a short curved tail with its little fluke; resting, flicked)
# The swimming neck: it rises out of the water in an S and leans out over the player; 24 px thick.
NECK = [(34, 30, 44), (36, 26, 45), (38, 22, 45), (40, 20, 45), (42, 20, 45), (44, 21, 46), (46, 21, 46), (48, 22, 47), (50, 23, 48), (52, 24, 49), (54, 26, 50), (56, 28, 52), (58, 30, 53), (60, 32, 55), (62, 33, 56),
        (64, 34, 57), (66, 35, 58), (68, 36, 58), (70, 36, 58), (72, 36, 58), (74, 35, 58), (76, 34, 57), (78, 33, 56), (80, 32, 55), (82, 30, 53), (84, 28, 52), (86, 27, 50),
        (88, 26, 49)]
NECK_FINS = [(45, 47), (53, 50), (61, 56), (69, 59), (78, 57), (85, 52)]

# ---------------------------------------------------------------- swimming
# loop 1 down, loop 2 down (minus = up), loop 2 sideways, the neck sideways, the head sideways (it follows the neck a frame late), the tail's tip
SWIM = {1: (0, 2, 0, 0, -1, 0), 2: (3, -1, 1, -2, 0, 0), 3: (7, -4, 2, -3, -2, 1), 4: (3, -1, 1, -1, -3, 0)}
for n, (d1, d2, x2, nx, hx, tip) in SWIM.items():
    G = grid(); level_head(G, hx, -4)
    standing(G, NECK, 90, nx); side_fins(G, [(y, x + nx) for y, x in NECK_FINS])
    T = lying(G, LOOP1, 100, 3, d1); marks(G, T); fins(G, T, [(x + 3, b) for x, b in LOOP1_FINS])
    T = lying(G, LOOP2, 119, 1 + x2, d2); marks(G, T, 2); fins(G, T, [(x + 1 + x2, b) for x, b in LOOP2_FINS])
    put(G, 120, 78 + (d2 // 2), TIP[tip])
    finish(G, 'swim_%d' % n, 'swimming %d of 4' % n)

# ---------------------------------------------------------------- the nose-down head of the dive
# For every row: first column, last column, the mouth line's column (None above the mouth's corner and at the snout's tip).
HEAD_ROWS = {8: (20, 24, None), 9: (19, 28, None), 10: (19, 31, None), 11: (18, 33, None), 12: (17, 34, None), 13: (17, 34, None), 14: (16, 34, None), 15: (15, 34, None),
             16: (14, 34, None), 17: (13, 34, None), 18: (12, 34, None), 19: (11, 34, None), 20: (11, 34, None), 21: (10, 34, None), 22: (10, 34, None), 23: (9, 33, 25),
             24: (9, 32, 24), 25: (8, 31, 24), 26: (8, 30, 23), 27: (7, 29, 22), 28: (6, 28, 21), 29: (6, 27, 20), 30: (5, 26, 20), 31: (5, 25, 19), 32: (4, 23, 18),
             33: (4, 22, 17), 34: (3, 21, 16), 35: (2, 20, 15), 36: (2, 19, 14), 37: (1, 18, 13), 38: (1, 17, 12), 39: (1, 16, 11), 40: (1, 15, 10), 41: (2, 14, 9),
             42: (3, 12, None), 43: (5, 10, None)}
CREST = ['.............................V', '........................V...VU', '.......................VU..VUS', '......................VUS.VUUS..V', '.....................VUUSVUUSP.VU',
         '....................VUUSPUUSP.VUS', '....................VUSPVUSPPVUUS', '...................VUUSPUSPP.VUSP']
HEAD_MARKS = [(21, 14, 'GQT'), (22, 14, 'GGG'), (19, 13, 'AAAAAA'), (20, 12, 'A'), (20, 18, 'BA'), (23, 14, 'BBBB'), (38, 4, 'D'), (37, 4, 'A'), (42, 9, 'D'), (42, 10, 'D'),
              (14, 22, 'A'), (15, 22, 'A'), (16, 23, 'A'), (17, 23, 'A'), (18, 24, 'A'), (19, 24, 'A'), (20, 25, 'A'), (21, 25, 'A'), (22, 26, 'A'),
              (12, 26, 'C'), (15, 30, 'C'), (18, 29, 'C'), (13, 31, 'C'), (20, 31, 'C'), (11, 22, 'E'), (13, 19, 'E'), (16, 18, 'E'), (27, 12, 'B'), (30, 10, 'B'), (33, 8, 'B')]
def head_down():
    S = [['.'] * 36 for _ in range(44)]
    for y, (xl, xr, xm) in HEAD_ROWS.items():
        for x in range(xl, xr + 1):
            if x == xl: c = 'M'
            elif x == xl + 1: c = 'E'
            elif xm is None or x < xm - 1: c = 'E' if (x >= 23 and 10 <= y <= 22) else 'C'
            elif x == xm - 1: c = 'A'
            elif x == xm: c = 'D'
            else: c = 'E' if x == xr else 'M'
            S[y][x] = c
        if xm and y in (33, 36, 39): S[y][xm + 1] = 'W'                           # teeth
    for j, row in enumerate(CREST):
        for i, c in enumerate(row):
            if c != '.': S[j + 1][i] = c
    for y, x, row in HEAD_MARKS:
        for i, c in enumerate(row): S[y][x + i] = c
    return [''.join(r) for r in S]
HEAD_DOWN = head_down()

# ---------------------------------------------------------------- diving
HOOK = [(20, 46, 60), (22, 42, 59), (24, 38, 58), (26, 35, 57), (28, 32, 56), (30, 30, 55), (32, 28, 54), (34, 27, 53), (36, 26, 52), (38, 25, 51), (40, 25, 51), (42, 25, 51), (44, 26, 52),
        (46, 27, 56), (47, 27, 62), (48, 28, 70), (49, 28, 78), (50, 28, 89), (52, 29, 89), (54, 30, 89), (56, 32, 89), (58, 34, 89), (60, 37, 89), (62, 41, 89), (64, 47, 89),
        (65, 56, 89), (66, 68, 89), (67, 82, 89)]
HOOP2 = [(18, 70, 76), (20, 64, 76), (22, 59, 75), (24, 55, 74), (26, 52, 73), (28, 50, 72), (30, 48, 71), (32, 47, 70), (34, 46, 69), (38, 45, 68), (42, 45, 68), (46, 46, 70),
         (48, 47, 73), (50, 48, 78), (51, 49, 84), (52, 50, 89), (54, 52, 89), (56, 55, 89), (58, 59, 89), (60, 64, 89), (62, 70, 89), (64, 77, 89), (66, 84, 89)]
HOOP3 = [(12, 85, 89), (14, 78, 89), (16, 72, 89), (18, 67, 89), (20, 63, 89), (22, 60, 89), (24, 57, 89), (25, 56, 84), (26, 55, 78), (28, 53, 73), (30, 52, 70), (32, 51, 68),
         (36, 50, 67), (40, 50, 67), (44, 51, 68), (46, 52, 70), (48, 53, 73), (50, 55, 78), (51, 56, 84), (52, 58, 89), (54, 61, 89), (56, 65, 89), (58, 71, 89), (60, 78, 89),
         (61, 85, 89)]
SUNK = [(20, 86, 89), (22, 82, 89), (24, 79, 89), (28, 77, 89), (36, 77, 89), (44, 79, 89), (48, 82, 89), (50, 86, 89)]
CREST_UP = ['....V', '...VU....V', '...VUS..VU', '..VUUS..VUS', '..VUUSP.VUUS', '.VUUUSPVUUSP']            # the gold crest just out of the water
# dive 4: the tail standing up in an S, thinning toward the end, leaning the way he dives
TAIL_S = [(38, 73, 76), (40, 74, 77), (42, 75, 78), (44, 76, 80), (46, 77, 81), (48, 78, 82), (50, 79, 84), (52, 80, 85), (54, 81, 86), (56, 82, 88), (58, 83, 89), (60, 84, 91),
          (62, 85, 92), (64, 86, 93), (66, 86, 94), (68, 87, 94), (70, 87, 95), (72, 86, 95), (74, 86, 95), (76, 85, 95), (78, 84, 94), (80, 83, 94), (82, 82, 94), (84, 81, 93),
          (86, 80, 93), (88, 80, 93)]
# The fluke: two swept fins like a whale's, 39 px across, frill purple with gold ribs, a notch in the middle.
FLUKE = ['.T...................................T.', 'TQQ.................................QQT', 'QQNQ...............................QNQQ', '.QNNQQ...........................QQNNQ.',
         '.QNNNNQQ.......................QQNNNNQ.', '..QNUNNNQQ...................QQNNNUNQ..', '..QNNUNNNNQQ...............QQNNNNUNNQ..', '...QNNUUNNNNQQQ.........QQQNNNNUUNNQ...',
         '...HNNNNUUNNNNNQQ.....QQNNNNNUUNNNNH...', '....HNNNNNUUNNNNNQ...QNNNNNUUNNNNNH....', '.....HNNNNNNUUNNNNQ.QNNNNUUNNNNNNH.....', '......HHNNNNNNUUNNNQNNNUUNNNNNNHH......',
         '........HHNNNNNNUNNNNNUNNNNNNHH........', '..........HHINNNNNNNNNNNNNIHH..........', '............HHIINNNNNNNIIHH............', '..............HHIINNNIIHH..............',
         '................HIIIIIH................', '.................HIIIH.................']
for n in (1, 2, 3, 4, 5):
    G = grid()
    if n == 1:
        put(G, 0, 42, HEAD_DOWN)
        T = lying(G, HOOK, 68, 0, 0, True); fins(G, T, [(28, True), (34, True), (40, True), (46, True), (52, True), (58, False)]); side_fins(G, [(48, 64), (60, 66), (72, 67)])
        T = lying(G, LOOP1, 100, 18, 9); marks(G, T); fins(G, T, [(x + 18, b) for x, b in LOOP1_FINS])
        put(G, 121, 80, TIP[0])
    if n == 2:
        put(G, -2, 62, HEAD_DOWN)
        T = lying(G, HOOP2, 68, 0, 0, True); fins(G, T, [(22, False), (27, True), (33, True), (39, True), (45, True), (51, True), (57, False), (61, False)])
        T = lying(G, LOOP1, 100, 18, 17); marks(G, T); fins(G, T, [(x + 18, b) for x, b in LOOP1_FINS])
        put(G, 121, 82, TIP[1])
    if n == 3:
        put(G, 1, 84, CREST_UP)
        T = lying(G, HOOP3, 62, 0, 0, True); fins(G, T, [(16, False), (21, True), (27, True), (33, True), (39, True), (45, True), (51, False), (56, False)])
        T = lying(G, LOW, 94); marks(G, T, 2); fins(G, T, [(76, False), (81, False), (86, False)])
        put(G, 104, 76, TIP[1])
    if n == 4:
        T = lying(G, SUNK, 52); marks(G, T, 2); fins(G, T, [(25, False), (31, False), (37, False), (43, False)])
        standing(G, TAIL_S, 90, 0, False)
        for j, row in enumerate(FLUKE): put(G, 55 - (17 - j) // 6, 21 + j, [row])                     # it leans left: the upper rows a little further over
        for y, x, c in [(27, 53, 'L'), (30, 53, 'L'), (31, 53, 'J'), (35, 54, 'L'), (40, 52, 'L'), (41, 52, 'J'), (28, 93, 'L'), (29, 93, 'J'), (33, 94, 'L'), (38, 92, 'L'), (39, 92, 'J'),
                        (46, 94, 'L'), (50, 55, 'L')]: G[y][x] = c                                    # water running off both tips
    if n == 5:
        for j, row in enumerate(FLUKE[:9]): put(G, 50, 81 + j, [row])
    finish(G, 'dive_%d' % n, 'diving %d of 5' % n)
    if n == 5:                                                                  # the ring of foam round the place he went under
        p = os.path.join(HERE, 'tide_leviathan_dive_5.txt'); L = open(p).read().split('\n')
        rows = [list(l) for l in L if len(l) == W and l[1:2] != '=']
        for y, x, s in [(78, 62, 'RRWR'), (78, 74, 'RWW'), (79, 54, 'RWR'), (79, 82, 'WRR'), (81, 46, 'WWR'), (81, 88, 'RWW'), (84, 40, 'RW'), (84, 95, 'WR'), (87, 38, 'WRR'),
                        (87, 96, 'RRW'), (89, 42, 'RWWR'), (89, 60, 'WW'), (89, 76, 'WRW'), (89, 92, 'RWW'), (86, 48, 'W'), (86, 90, 'W'), (83, 66, 'R'), (88, 68, 'R')]:
            for i, c in enumerate(s):
                if rows[y][x + i] == '.': rows[y][x + i] = c
        used = sorted({c for r in rows for c in r if c != '.'})
        open(p, 'w', newline='\n').write('\n'.join([L[0], L[1]] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in rows]) + '\n')

# ---------------------------------------------------------------- leaping
LEG_TUCK = ['.LJJJJ......', 'LJJJJJJJ....', 'LJJJJJJJJJ..', '.JJJIJJJJJJ.', '..IIIIJJJJJI', '....HIIJJJII', '......HIIRIR', '........HR.R']        # folded back against the body
LEG_REACH = ['....LJJJ.', '...LJJJJJ', '...LJJJJI', '..LJJJJII', '..LJJJII.', '.LJJJJI..', '.LJJJII..', 'LJJJJI...', 'LJJJII...', 'LJJJI....', 'JJJJIH...', 'JJIJIHH..', 'R.R.RH...']
LEG_SPLAY = ['......LJJJJJ', '...LLJJJJJJI', '.LJJJJJJJIII', 'RJJJJIIIIH..', 'R.RJIHH.....', '..R.........']
back = lambda shape: [r[::-1] for r in shape]
CHEST = [(26, 50, 58), (28, 46, 59), (30, 42, 60), (32, 38, 61), (34, 34, 62), (36, 31, 62), (38, 29, 63), (40, 28, 63), (42, 27, 64), (44, 26, 64), (46, 26, 65), (48, 26, 66), (50, 27, 67), (52, 28, 68),
         (54, 29, 69), (56, 30, 70), (58, 32, 72), (60, 33, 73), (62, 35, 75), (64, 37, 76), (66, 39, 78), (68, 41, 79), (70, 43, 81), (72, 45, 82), (74, 47, 84), (76, 49, 85),
         (78, 51, 86), (80, 53, 88), (82, 55, 89), (84, 57, 90), (86, 58, 91), (88, 59, 92)]
ARC2 = [(30, 34, 56), (33, 32, 57), (36, 30, 58), (39, 28, 58), (42, 26, 58), (45, 24, 58), (48, 23, 57), (51, 21, 56), (54, 20, 55), (57, 19, 54), (60, 18, 53), (63, 17, 51),
        (66, 17, 50), (69, 17, 49), (72, 17, 48), (75, 17, 47), (78, 18, 46), (81, 19, 45), (84, 20, 45), (87, 22, 44), (90, 25, 44), (93, 28, 44), (96, 31, 45), (98, 34, 45),
        (100, 36, 46), (102, 39, 46), (104, 41, 47), (106, 43, 48), (108, 45, 49)]
ARC3 = [(30, 60, 86), (32, 58, 86), (34, 56, 86), (36, 54, 86), (38, 52, 85), (40, 50, 84), (42, 48, 83), (44, 46, 82), (46, 44, 80), (48, 42, 79), (50, 40, 77), (52, 38, 75),
        (54, 37, 73), (56, 35, 71), (58, 34, 69), (60, 32, 67), (62, 31, 65), (64, 30, 63), (66, 29, 61), (68, 28, 59), (70, 27, 57), (72, 26, 55), (74, 26, 53), (76, 25, 51),
        (78, 25, 50), (80, 24, 48), (82, 24, 47), (84, 24, 45), (86, 24, 44), (88, 24, 42), (90, 24, 41), (92, 24, 40), (94, 25, 39), (96, 25, 38), (98, 26, 38), (100, 27, 38),
        (102, 28, 38), (104, 29, 38), (106, 30, 38), (108, 31, 38), (110, 32, 38), (112, 33, 37)]
FLAT4 = [(30, 67, 92), (33, 66, 92), (36, 65, 93), (40, 64, 93), (44, 63, 93), (48, 62, 93), (52, 62, 93), (56, 62, 93), (60, 63, 93), (64, 64, 93), (68, 65, 93), (72, 66, 93),
         (76, 68, 93), (80, 69, 92), (84, 70, 92), (87, 71, 91), (90, 71, 90), (93, 71, 88), (96, 70, 87), (99, 69, 85), (102, 68, 83), (104, 67, 80), (106, 66, 77), (108, 65, 74),
         (110, 64, 71), (112, 64, 69)]
ENDS = {2: 110, 3: 114, 4: 114}
# His tail's fluke as the leap shows it (the dive shows it spread, from behind): both lobes, purple with gold ribs.
FLUKE_FOLDED = (108, 42, ['....DDDDD', '..DDQQQQQDDDD', '.DNNNUUUNNQQQDDD', 'DNNNNNNNUUUNNQQTD', 'DNNNNNNNNNNUUNQTD', 'DHNNNUUUNNNNNNDD', '.DHHNNNNUUUNNQDD', '..DDHHNNNNNUUQTD',
                          '....DDDHHNNNNQD', '.......DDDDDDD'])                       # leap 2: trailing, the lobes laid together
FLUKE_OPEN = (113, 26, ['..........DD', '........DDQTD', '......DDQQNQD', '....DDQNNUNND', '...DQNNUUNNHD', '..DNNNUNNNHD', '.DNNUNNNHHD', 'DNNNNNNHDD', 'DNNNNNND', 'DNNNNUNNDD',
                        'DNNNNNUUNNDD', '.DHNNNNNUUNQDD', '..DHHNNNNNUNQTD', '...DDHHNNNNNQTD', '.....DDDHHNNQD', '........DDDDD'])   # leap 3: open
FLUKE_FLOP = (112, 62, ['.DDDD', 'DNNNNDDD', 'DNNUNNQQDD', 'DNNNUUNNQQD', '.DHNNNUUNNQD', '.DHNNNNNUNNQD', '..DHNNDNNUNQTD', '..DHNND.DNNNTD', '...DNQD..DNNQD', '...DNQD...DNQD',
                        '...DQTD....DTD', '....DD......D'])                                # leap 4: flopping down behind him
for n in (1, 2, 3, 4):
    G = grid()
    if n == 1:
        level_head(G, 20, -12)
        put(G, 34, 52, LEG_TUCK); put(G, 44, 63, LEG_TUCK)                       # the front legs, tucked against the chest
        standing(G, CHEST, 90, 0); side_fins(G, [(31, 61), (39, 63), (47, 66), (55, 70), (63, 76), (71, 82), (79, 88)])
        T = lying(G, LOOP2, 119, -4, 2); marks(G, T, 2); fins(G, T, [(x - 4, b) for x, b in LOOP2_FINS])
        finish(G, 'leap_1', 'leaping 1 of 4: out chest first')
        continue
    WATER = 96
    steps, hd, lg, fn = {2: (ARC2, (2, 4), [(40, 56, LEG_TUCK), (52, 55, LEG_TUCK), (88, 44, LEG_TUCK), (99, 46, LEG_TUCK)],
                             [(44, True), (51, True), (58, True), (65, True), (72, True), (79, True), (86, False), (92, False), (98, False), (104, False), (110, False)]),
                         3: (ARC3, (0, 30), [(24, 80, LEG_REACH), (36, 83, LEG_REACH), (74, 54, back(LEG_REACH)), (86, 44, back(LEG_REACH))],
                             [(40, True), (47, True), (54, True), (61, True), (68, True), (75, True), (82, False), (88, False), (94, False), (100, False), (106, False)]),
                         4: (FLAT4, (0, 42), [(14, 88, LEG_SPLAY), (26, 90, LEG_SPLAY), (78, 89, back(LEG_SPLAY))],
                             [(38, True), (45, True), (52, True), (59, True), (66, True), (73, True), (80, False), (86, False), (92, False), (98, False), (104, False), (110, False)])}[n]
    level_head(G, hd[0], hd[1], 96, True)
    for x, y, shape in lg: put(G, x, y, shape, False, 96)
    T = lying(G, steps, ENDS[n], 0, 0, False, 6); fins(G, T, [f for f in fn if f[0] + 6 < ENDS[n]], 96)
    fx, fy, fl = {2: FLUKE_FOLDED, 3: FLUKE_OPEN, 4: FLUKE_FLOP}[n]; put(G, fx, fy, fl, False, 96)
    for k, (i, d, was, new) in enumerate(MARKS):                               # speckles along the flank
        for rep in (0, 34, 68):
            x = 32 + i + rep
            if x in T and 0 <= T[x] + d + 2 < 96 and G[T[x] + d + 2][x] in 'CB': G[T[x] + d + 2][x] = 'E' if new == 'C' else 'A' if new == 'B' else 'B'
    finish(G, 'leap_%d' % n, 'leaping %d of 4' % n, False, 96)
    WATER = 90
