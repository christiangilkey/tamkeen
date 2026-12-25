"""Tide leviathan in the water: SHAPE CHECK for swimming, diving and leaping (no detail; flat tones; not game pictures).
Faces left. Waterline row 90 (nothing is drawn below it). Swim and dive 96x96, leap 128x96.
  swim  1 key picture: head and thick neck high out of the water, a big hump of his back behind it, a second hump further back
  dive  5 pictures, the warning for his leap: the head goes down nose first while the back arches high (1, 2); the head
        is under and only the crest's gold spikes cut the water, moving left, as the arch sinks behind them (3, 4);
        spike tips and a sliver of back (5)
  leap  4 pictures: bursting up out of the water (1), stretched in one long arc (2), coming down head first (3), flat (4)
The head is his finished head, carried over from tide_leviathan_idle_1.txt (rows 23-51) and flattened to the check's
tones, moved to its place in each picture. Everything else is typed here: each body piece as steps (x, top row,
bottom row) that hold until the next step; the frill fins and legs as small typed shapes put at typed columns.
Writes lev_shape_<name>.txt into the folder given as the first argument (a scratch folder)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'tide_leviathan_idle_1.txt')).read().split('\n')
LEG = dict(l.split('=') for l in src if len(l) == 9 and l[1] == '=')
idle = [l for l in src if len(l) == 96 and l[1:2] != '=']
FLAT = dict(A='C', B='C', C='C', M='E', E='E', W='E', N='N', Q='N', T='N', H='N', I='N', F='N', V='U', U='U', S='U', P='U', D='D', G='D', K='E', R='E', O='E')
WATER = 90

def grid(w): return [['.'] * w for _ in range(96)]
def head(G, dx, dy, x1=37):
    """His head (idle rows 23-51, columns 0 to x1), flattened, moved by dx, dy; cut at the waterline."""
    for y in range(23, 52):
        for x in range(0, x1):
            c = FLAT.get(idle[y][x])
            if c and y + dy < WATER and 0 <= x + dx < len(G[0]): G[y + dy][x + dx] = c
def body(G, steps, belly=7, end=None):
    """Steps (x, top, bottom): each holds until the next step's x. The lowest `belly` rows of a column are pale."""
    tops = {}
    for i, (x0, t, b) in enumerate(steps):
        x1 = steps[i + 1][0] if i + 1 < len(steps) else (end or x0 + 2)
        for x in range(x0, x1):
            if not 0 <= x < len(G[0]): continue
            tops[x] = t
            for y in range(t, min(b, WATER - 1) + 1):
                if G[y][x] == '.': G[y][x] = 'E' if (b < WATER - 1 and b - y < belly) else 'C'
    return tops
FIN = ['...N.', '..NN.', '.NNNN', 'NNNNN', 'NNNNN', 'NNNNN']
FIN_S = ['..N', '.NN', 'NNN', 'NNN']
def fins(G, tops, places):
    """A frill fin standing on the back at each typed column (big or small), leaning back."""
    for x, big in places:
        shape = FIN if big else FIN_S
        y0 = tops[x + 1] - len(shape) + 2
        for j, row in enumerate(shape):
            for i, c in enumerate(row):
                if c != '.' and 0 <= y0 + j < WATER and G[y0 + j][x + i] == '.': G[y0 + j][x + i] = c
def put(G, lines):
    for y, x, row in lines:
        for i, c in enumerate(row):
            if c != '.' and 0 <= y < WATER and 0 <= x + i < len(G[0]): G[y][x + i] = c
def finish(G, name):
    w = len(G[0]); f = lambda x, y: 0 <= x < w and 0 <= y < WATER and G[y][x] != '.'
    for x, y in [(x, y) for y in range(WATER) for x in range(w) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'D'
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Tide leviathan, shape check: ' + name, 'SIZE %d 96' % w] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(OUT, 'lev_shape_%s.txt' % name), 'w', newline='\n').write('\n'.join(out) + '\n')

# ---- swim: the head and neck (idle rows 23-51 to column 62, 8 rows lower), the thick neck on down into the water in a
# slow S (typed as rows: y, first column, last column), a big hump of his back behind it and a second one further back
def rowsbody(G, spans, y_end):
    for i, (y0, x0, x1) in enumerate(spans):
        y1 = spans[i + 1][0] if i + 1 < len(spans) else y_end
        for y in range(y0, y1):
            for x in range(x0, x1 + 1):
                if G[y][x] == '.': G[y][x] = 'E' if x - x0 < 11 - (y - 60) // 5 else 'C'
G = grid(96); head(G, 0, 8, 63)
rowsbody(G, [(60, 21, 58), (63, 20, 57), (66, 19, 56), (70, 19, 54), (74, 20, 53), (78, 21, 52), (82, 22, 52), (86, 23, 53), (88, 24, 54)], 90)
t = body(G, [(55, 84, 89), (56, 78, 89), (58, 72, 89), (60, 67, 89), (62, 63, 89), (64, 61, 89), (66, 60, 89), (70, 61, 89), (72, 63, 89), (74, 66, 89), (76, 70, 89), (78, 75, 89),
             (80, 81, 89), (82, 86, 89)], 0, 84)
t.update(body(G, [(85, 86, 89), (86, 82, 89), (87, 79, 89), (88, 77, 89), (90, 76, 89), (92, 77, 89), (93, 79, 89), (94, 83, 89)], 0, 96))
fins(G, t, [(60, True), (65, True), (70, True), (75, False), (87, False), (90, False)])
finish(G, 'swim')

# ---- dive: (head dx, dy), the arch's steps, its fins, extra typed bits
DIVE = {
    1: ((0, 44), [(28, 76, 89), (30, 68, 89), (32, 62, 89), (34, 57, 89), (36, 54, 89), (38, 52, 89), (42, 50, 89), (46, 49, 89), (50, 50, 89), (54, 52, 89), (58, 55, 89),
                  (62, 59, 89), (66, 63, 89), (70, 68, 89), (74, 72, 89), (78, 76, 89), (82, 79, 89), (86, 83, 89), (90, 86, 89)], 94,
        [(36, True), (43, True), (50, True), (57, True), (64, True), (71, False), (78, False), (85, False)]),
    2: ((-2, 55), [(24, 78, 89), (26, 68, 89), (28, 60, 89), (30, 54, 89), (32, 50, 89), (34, 47, 89), (38, 45, 89), (42, 44, 89), (46, 45, 89), (50, 47, 89), (54, 50, 89),
                   (58, 54, 89), (62, 58, 89), (66, 63, 89), (70, 68, 89), (74, 73, 89), (78, 77, 89), (82, 81, 89), (86, 85, 89)], 90,
        [(31, True), (38, True), (45, True), (52, True), (59, True), (66, False), (73, False), (80, False)]),
    3: ((-4, 61), [(30, 82, 89), (32, 74, 89), (34, 68, 89), (36, 64, 89), (38, 61, 89), (42, 59, 89), (46, 58, 89), (50, 59, 89), (54, 61, 89), (58, 64, 89), (62, 68, 89),
                   (66, 72, 89), (70, 76, 89), (74, 80, 89), (78, 84, 89)], 82, [(36, True), (43, True), (50, True), (57, False), (64, False), (71, False)]),
    4: ((-10, 61), [(36, 86, 89), (40, 82, 89), (44, 79, 89), (48, 77, 89), (54, 77, 89), (60, 79, 89), (64, 82, 89), (68, 86, 89)], 71, [(43, False), (49, True), (56, False)]),
    5: ((-14, 63), [(44, 87, 89), (48, 86, 89), (56, 87, 89), (60, 88, 89)], 63, [(50, False)])}
for n, ((dx, dy), steps, end, places) in DIVE.items():
    G = grid(96); head(G, dx, dy)
    fins(G, body(G, steps, 0, end), places)
    if n == 4: body(G, [(84, 82, 89), (86, 78, 89), (88, 80, 89), (90, 85, 89)], 0, 92)     # the tail's tip flicks up behind
    finish(G, 'dive%d' % n)

# ---- leap (128 wide): (head dx, dy), the body's steps, where it ends, fins, legs as typed shapes
LEG_DOWN = ['..JJJJ.', '.JJJJJJ', '.JJJJJJ', '..JJJJJ', '..JJJJ.', '.JJJJ..', '.JJJJ..', 'JJJJJ..', 'JJJJJJ.', 'J.J.JJ.']
LEG_BACK = ['JJJJ......', 'JJJJJJ....', '.JJJJJJJ..', '..JJJJJJJJ', '....JJJJJJ', '......J.JJ']
LEG_FWD = ['......JJJJ', '....JJJJJJ', '..JJJJJJJ.', 'JJJJJJJJ..', 'JJJJJJ....', 'JJ.J......']
def legs(G, places):
    for x, y, shape in places: put(G, [(y + j, x, row) for j, row in enumerate(shape)])
LEAP = {
    1: ((14, -16), [(44, 26, 52), (48, 27, 58), (52, 29, 64), (56, 32, 69), (60, 36, 74), (64, 41, 79), (68, 47, 84), (72, 53, 89), (76, 58, 89), (80, 62, 89), (84, 66, 89),
                    (88, 71, 89), (92, 77, 89), (96, 83, 89), (100, 87, 89)], 103,
        [(48, True), (55, True), (62, True), (69, True), (76, False), (83, False), (90, False)], [(30, 38, LEG_FWD), (40, 52, LEG_FWD)]),
    2: ((2, 4), [(30, 34, 56), (36, 30, 58), (42, 26, 58), (48, 23, 57), (54, 20, 55), (60, 18, 53), (66, 17, 50), (72, 17, 48), (78, 18, 46), (84, 20, 45), (90, 23, 45),
                 (96, 27, 46), (102, 32, 48), (108, 37, 50), (112, 42, 52), (116, 46, 54), (120, 50, 55), (124, 53, 56)], 128,
        [(44, True), (51, True), (59, True), (67, True), (75, True), (83, False), (90, False), (97, False), (104, False)], [(36, 57, LEG_BACK), (48, 56, LEG_BACK), (86, 45, LEG_BACK), (96, 46, LEG_BACK)]),
    3: ((0, 30), [(30, 60, 86), (34, 56, 86), (38, 52, 85), (42, 48, 83), (46, 44, 80), (50, 40, 77), (54, 37, 73), (58, 34, 69), (62, 31, 65), (66, 29, 61), (70, 27, 57),
                  (74, 26, 53), (78, 25, 50), (82, 24, 47), (86, 24, 44), (90, 24, 41), (94, 25, 39), (98, 26, 38), (102, 28, 38), (106, 30, 39), (110, 33, 40), (114, 36, 42),
                  (118, 40, 44), (122, 44, 47), (125, 47, 49)], 128,
        [(40, True), (47, True), (54, True), (62, True), (70, True), (78, False), (86, False), (94, False), (102, False)], [(26, 82, LEG_DOWN), (38, 84, LEG_DOWN), (72, 58, LEG_BACK), (84, 48, LEG_BACK)]),
    4: ((0, 42), [(30, 66, 92), (36, 64, 93), (44, 62, 93), (52, 62, 93), (60, 63, 93), (68, 65, 93), (76, 68, 93), (84, 70, 92), (90, 71, 90), (96, 70, 87), (102, 68, 83),
                  (108, 65, 78), (114, 62, 73), (119, 60, 68), (123, 59, 64), (126, 59, 62)], 128,
        [(40, True), (48, True), (56, True), (64, True), (72, True), (80, False), (88, False), (96, False), (104, False)], [(18, 88, LEG_FWD), (78, 89, LEG_BACK)])}
WATER = 96                                                                     # out of the water: nothing is cut
for n, ((dx, dy), steps, end, places, lg) in LEAP.items():
    G = grid(128)
    if n == 1: WATER = 90                                                      # still half in the water
    head(G, dx, dy)
    t = body(G, steps, 8, end)
    fins(G, t, places); legs(G, lg)
    finish(G, 'leap%d' % n); WATER = 96
print('shapes written')
