"""SHAPE CHECK, not finished art: the Marid's storm rods (Stormwatch tarn). Run: python marid_rod_shapes.py OUT_FOLDER LEVEL_ROD_PLAN
  storm_rod       48 x 80, 4 pictures: ready 1, ready 2 (loops), called 1, called 2. The level's own iron rod stands in the
                  middle (its 16 columns at x 16-31, its ground row on row 79), read unchanged from the level artist's plan
                  thing_iron_rod.txt (branch art-storm-tarn). Typed here: the sparks. READY is ROUND (a crackling ball),
                  CALLED is TALL (one bolt straight up): see below.
  storm_rod_bent  64 x 32, 4 pictures: falls, lies, lies, comes up. Typed here from scratch: the rod's base at the left
                  (its middle x 12, ground row 31), the pole kinked just above the collar and bent right over to the right,
                  the glass ball dull on the ground. Dead: nothing round it.
Writes marid_shape_<name>.txt into OUT_FOLDER."""
import os, sys
OUT, ROD = sys.argv[1], sys.argv[2]
LEG = {'0': '#2e222f', '1': '#323353', '2': '#484a77', '3': '#625565', '4': '#7f708a', '5': '#9babb2', '6': '#c7dcd0', '7': '#ffffff', '8': '#3e3546', 'm': '#966c6c',
       'b': '#4d65b4', 'B': '#4d9be6', 'C': '#8fd3ff', 'F': '#fbff86', 'Y': '#f9c22b', 'U': '#f79617'}
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'marid_shape_%s.txt' % name), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
def put(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < len(G) and 0 <= x + i < len(G[0]): G[y + j][x + i] = c
# the level's rod, plain (its first picture), without its soft ground shadow
rod = [l.replace(',', '.') for l in open(ROD).read().split('\n')[2:50]]
assert len(rod) == 48 and all(len(r) == 16 for r in rod)

# ---------------------------------------------------------------- ready and called (second shape check, 2026-12-25)
# The three-pronged crown is gone (a pole with two arms and a tip reads as a sign of a faith). The two states now differ
# as ROUND against TALL, in a 48 x 80 frame: the level's rod at x 16-31, its ground row on row 79, its ball's middle (24, 43).
#   ready   a crackling ball round the rod's head, about 27 px across: seven short jagged bolts of unequal length in all
#           directions like a burr, none level, not mirrored, a broken arc of light between some tips. They jump in picture 2.
#   called  one tall zigzag bolt straight up from the head to the frame's top, 6 px thick at the foot, one fork near the top
#           on one side; the ball a tight white core; a thin bolt winding down round the pole. Picture 2 zigzags the other way.
# A bolt is typed as its corner points (offsets from the ball's middle) and drawn as straight runs between them.
CX, CY = 24, 43
def run(G, pts, tone, wide=1):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x = int(round(x0 + (x1 - x0) * i / float(n))); y = int(round(y0 + (y1 - y0) * i / float(n)))
            for w in range(wide):
                if 0 <= y < 80 and 0 <= x + w < 48: G[y][x + w] = tone
BURR = {1: [[(1, -3), (4, -7), (2, -10), (6, -15)], [(3, -1), (7, -4), (9, -2), (13, -5)], [(3, 2), (6, 3), (7, 7), (11, 8)], [(-2, 3), (-6, 5), (-5, 9), (-9, 12)],
            [(-3, 1), (-6, 4), (-10, 3), (-13, 6)], [(-3, -2), (-6, -3), (-8, -7), (-12, -8)], [(-1, -3), (-4, -6), (-3, -9)]],
        2: [[(2, -3), (6, -5), (5, -9), (9, -13)], [(3, 1), (6, -1), (10, 2), (12, 5)], [(2, 3), (5, 7), (4, 10), (8, 13)], [(-2, 3), (-3, 7), (-7, 8), (-8, 12)],
            [(-3, 0), (-7, -2), (-9, 1), (-13, -3)], [(-2, -3), (-6, -6), (-5, -10), (-9, -13)], [(0, -3), (1, -8), (-1, -11), (1, -15)]]}
ARCS = {1: [(8, -13), (9, -12), (11, -10), (12, -8), (-14, 3), (-14, 2), (-14, -1), (-14, -2), (-13, -5)],
        2: [(-13, -6), (-12, -8), (-12, -9), (-10, -12), (11, -10), (12, -8), (13, -4), (13, -3), (13, 0)]}
def hot_ball(G):
    for y in range(41, 46):                                                     # the glass ball white-hot (its outline stays)
        for x in range(16, 32):
            if G[y][x] in 'CBb21': G[y][x] = '7'
for n in (1, 2):
    G = [['.'] * 48 for _ in range(80)]
    put(G, 16, 32, rod); hot_ball(G)
    for b in BURR[n]:
        pts = [(CX + dx, CY + dy) for dx, dy in b]
        run(G, pts, 'F'); run(G, pts[:2], 'F', 2); run(G, pts[:2], '7')         # two pixels thick and white where it leaves the ball
    for dx, dy in ARCS[n]: G[CY + dy][CX + dx] = 'F'
    write(G, 'ready_%d' % n, 'Marid storm rod, shape check 2: ready %d of 2 (48x80)' % n)
# called: the bolt's corner points (frame coordinates), its width for every stretch, its fork
BOLT = {1: ([(24, 40), (21, 31), (27, 24), (22, 15), (26, 8), (23, 0)], [(24, 13), (30, 12), (33, 8), (37, 7)]),
        2: ([(24, 40), (27, 31), (21, 24), (26, 15), (22, 8), (25, 0)], [(24, 13), (18, 11), (15, 7), (11, 5)])}
WIDE = [6, 5, 4, 3, 2]
WIND = {1: [48, 55, 62, 69], 2: [51, 58, 65]}                                     # rows where the thin bolt crosses in front of the pole
for n in (1, 2):
    G = [['.'] * 48 for _ in range(80)]
    put(G, 16, 32, rod); hot_ball(G)
    pts, fork = BOLT[n]
    run(G, fork, 'Y', 2)
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        w = WIDE[k]
        for y in range(y1, y0 + 1):
            x = int(round(x0 + (x1 - x0) * (y0 - y) / float(y0 - y1))) - w // 2
            for i in range(w):
                if 0 <= x + i < 48: G[y][x + i] = 'Y' if i in (0, w - 1) else '7'
    for y in WIND[n]:
        for i, (dx, dy) in enumerate([(-3, 0), (-2, 0), (-1, 1), (0, 1), (1, 2), (2, 2), (3, 3), (3, 4)]):
            x = 24 + (dx if n == 1 else -dx)
            G[y + dy][x] = 'F' if i in (2, 3) else 'Y'
    write(G, 'called_%d' % n, 'Marid storm rod, shape check 2: called %d of 2 (48x80)' % n)

# ---------------------------------------------------------------- the used rod, bent right over
BASE = ['.....00...00....', '....0664800.....', '...066554430....', '..06655444330...', '..05544433320...', '..00333222100...', '.0665540265430..', '.05544302544320.',
        '.04433202333210.', '..0000000000000.']                                      # typed after the level rod's foot, 16 x 10
STUB = ['.0480', '.0480', '.0m80', '.0480', '.0480', '.0480']                      # the pole's lower end, still standing
def pole(G, steps, end):
    """The bent part of the pole: (x, top row, bottom row), each holding until the next x. Light on top, dark under it."""
    T = {}
    for i, (x0, t, b) in enumerate(steps):
        for x in range(x0, steps[i + 1][0] if i + 1 < len(steps) else end): T[x] = (t, b)
    for x, (t, b) in T.items():
        for y in range(t, b + 1): G[y][x] = '4' if y == t else '8'
    for x, (t, b) in T.items():
        for xx, yy in [(x, t - 1), (x, b + 1), (x - 1, t), (x + 1, t), (x - 1, b), (x + 1, b)]:
            if 0 <= yy < 32 and 0 <= xx < 64 and G[yy][xx] == '.': G[yy][xx] = '0'
BALL_DULL = ['..0000..', '.032210.', '0322110.', '0221110.', '.011100.', '..0000..']
BALL_LIT = ['..0000..', '.0CBb20.', '0BCBbb20', '0BBbb210', '.0bb2210', '..00000.']
TIP_FLAT = ['0000...', '044480.', '0888800', '0000...']                             # the rod's point, lying
BENT = {'falls': ([(14, 14, 16), (16, 12, 15), (18, 11, 13), (21, 10, 12), (24, 9, 11), (27, 8, 10), (30, 7, 9), (33, 6, 8)], 36, (35, 2, BALL_DULL), None),
        'lies_1': ([(14, 14, 17), (16, 14, 16), (18, 15, 17), (21, 16, 18), (24, 17, 19), (27, 19, 21), (30, 20, 22), (33, 21, 23), (36, 23, 25), (39, 24, 26)], 42, (41, 23, BALL_DULL), (48, 26)),
        'lies_2': ([(14, 14, 17), (16, 14, 16), (18, 15, 17), (21, 16, 18), (24, 18, 20), (27, 19, 21), (30, 21, 23), (33, 22, 24), (36, 24, 26), (39, 25, 27)], 42, (41, 24, BALL_DULL), (48, 27)),
        'comes_up': ([(14, 13, 16), (16, 11, 14), (18, 9, 12), (20, 8, 10), (23, 6, 8), (26, 5, 7), (29, 3, 5)], 32, (31, 0, BALL_LIT), None)}
for name, (steps, end, (bx, by, ball), tip) in BENT.items():
    G = [['.'] * 64 for _ in range(32)]
    put(G, 4, 22, BASE); put(G, 9, 16, STUB)
    pole(G, steps, end); put(G, bx, by, ball)
    if tip: put(G, tip[0], tip[1], TIP_FLAT)
    write(G, name, 'Marid storm rod, shape check: used rod, %s (64x32)' % name)
print('written')
