"""The Marid's storm rods (Stormwatch tarn). He beats himself with these: his bolts go for a READY rod, and a rod he has
CALLED on answers with lightning; a used rod lies bent until it comes up again; in his second half he throws them.
  marid_storm_rod_1..4.txt       48 x 80: ready 1, ready 2 (loops), called 1, called 2. The level's own iron rod stands
        in the middle (x 16-31, ground row 79, the ball's middle at (24, 43)). The states differ as ROUND against TALL:
        ready   a crackling ball round the rod's head, 27 px across: seven short jagged bolts of unequal length like a
                burr, none level, not mirrored, two pixels thick near the ball and thin at the tips, one arc of light
                between two tips. Yellow and white only. In picture 2 the bolts are in other places.
        called  one tall zigzag bolt straight up from the head to the frame's top, 6 px thick at the foot, gold with a
                white middle and a broken pale-blue edge on its lit side, one thin fork on one side; the ball a tight
                white core with blue specks; a thin bolt winding twice round the pole, behind it on every half turn.
                Picture 2 zigzags the other way.
  marid_storm_rod_bent_1..4.txt  64 x 48: falls, lies, lies, comes up. The foot stands at the left (its middle x 12,
        ground row 47), the pole kinked above the collar and bent over to the right, the ball dull on the ground, a pale
        upper edge so it shows on dark heather, a thin wisp of smoke from the ball while it lies. No light round it.
  marid_storm_rod_fly_1..2.txt   16 x 48: the rod in the air, POINTING UP (its point on row 2), pulled out of its stone
        foot, a short crackle behind it at the bottom. The code turns it the way it flies.
The level's rod (ROD below) is the level artist's own, copied letter for letter from thing_iron_rod.txt, picture 1
(branch art-storm-tarn), without its soft ground shadow: the code draws that. Everything else is typed here by hand:
a bolt as its corner points with straight runs between them, a bent pole as its edge for every second column or row."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'0': '#2e222f', '1': '#323353', '2': '#484a77', '3': '#625565', '4': '#7f708a', '5': '#9babb2', '6': '#c7dcd0', '7': '#ffffff', '8': '#3e3546', 'm': '#966c6c',
       'b': '#4d65b4', 'B': '#4d9be6', 'C': '#8fd3ff', 'F': '#fbff86', 'Y': '#f9c22b'}
ROD = ['................', '................', '........0.......', '.......050......', '.......050......', '.......0480.....', '.......0480.....', '.......0480.....',
       '......00400.....', '.....0CBb20.....', '....0BCBbb20....', '....0BBbb210....', '....0bbb2210....', '.....022110.....', '......00000.....', '.......0480.....',
       '.......0480.....', '......0480......', '......0480......', '......0m80......', '......0480......', '......0480......', '......0480......', '......0m80......',
       '......0m80......', '......0480......', '......0480......', '.....0544800....', '.....0438880....', '......04800.....', '......0480......', '......0480......',
       '......0480......', '......0480......', '......0m80......', '......0480......', '......0480......', '......0480......', '.....00480......', '....0664800.....',
       '...066554430....', '..06655444330...', '..05544433320...', '..00333222100...', '.0665540265430..', '.05544302544320.', '.04433202333210.', '..0000000000000.']
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, sum(c != '.' for r in G for c in r), 'px')
def put(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < len(G) and 0 <= x + i < len(G[0]): G[y + j][x + i] = c
def dots(G, pts, tone):
    for x, y in pts:
        if 0 <= y < len(G) and 0 <= x < len(G[0]): G[y][x] = tone
def run(G, pts, tone, wide=1, side=None):
    """Straight runs between typed corner points. wide 2: a second pixel beside it (right if the run is steep, below if not)."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0)); sx, sy = side or ((1, 0) if abs(y1 - y0) >= abs(x1 - x0) else (0, 1))
        for i in range(n + 1):
            x = int(round(x0 + (x1 - x0) * i / float(n))); y = int(round(y0 + (y1 - y0) * i / float(n)))
            for w in range(wide):
                if 0 <= y + sy * w < len(G) and 0 <= x + sx * w < len(G[0]): G[y + sy * w][x + sx * w] = tone

# ---------------------------------------------------------------- ready and called
CX, CY = 24, 43
BURR = {1: [[(1, -3), (4, -7), (2, -10), (6, -15)], [(3, -1), (7, -4), (9, -2), (13, -5)], [(3, 2), (6, 3), (7, 7), (11, 8)], [(-2, 3), (-6, 5), (-5, 9), (-9, 12)],
            [(-3, 1), (-6, 4), (-10, 3), (-13, 6)], [(-3, -2), (-6, -3), (-8, -7), (-12, -8)], [(-1, -3), (-4, -6), (-3, -9)]],
        2: [[(2, -3), (6, -5), (5, -9), (9, -13)], [(3, 1), (6, -1), (10, 2), (12, 5)], [(2, 3), (5, 7), (4, 10), (8, 13)], [(-2, 3), (-3, 7), (-7, 8), (-8, 12)],
            [(-3, 0), (-7, -2), (-9, 1), (-13, -3)], [(-2, -3), (-6, -6), (-5, -10), (-9, -13)], [(0, -3), (1, -8), (-1, -11), (1, -15)]]}
ARC = {1: [(8, -14), (9, -13), (10, -12), (11, -11), (12, -9), (13, -8), (13, -7)], 2: [(-11, -12), (-12, -11), (-13, -9), (-14, -8), (-14, -6), (-14, -5)]}       # one arc of light between two tips
SPECKS = {1: [(8, -17), (15, -6), (13, 10), (-11, 14), (-15, 8), (-14, -10), (-2, -12)], 2: [(11, -15), (14, 7), (10, 15), (-9, 14), (-15, -4), (-11, -15), (3, -17)]}   # a spark just off a tip
def hot_ball(G):
    for y in range(41, 46):                                                     # the glass ball white-hot (its outline stays)
        for x in range(16, 32):
            if G[y][x] in 'CBb21': G[y][x] = '7'
for n in (1, 2):
    G = [['.'] * 48 for _ in range(80)]
    put(G, 16, 32, ROD); hot_ball(G)
    for b in BURR[n]:
        pts = [(CX + dx, CY + dy) for dx, dy in b]
        run(G, pts, 'F'); run(G, pts[:3], 'F', 2); run(G, pts[:2], '7')         # thick in its inner half, white where it leaves the ball, thin at the tip
    dots(G, [(CX + dx, CY + dy) for dx, dy in ARC[n]], 'F'); dots(G, [(CX + dx, CY + dy) for dx, dy in SPECKS[n]], 'F')
    for y in (47, 48, 49):                                                      # the pole lit under the ball
        if G[y][23] == '4': G[y][23] = '6'
    write(G, 'marid_storm_rod_%d.txt' % n, 'Marid storm rod %d of 4: ready %d (48x80, ground row 79, ball (24,43))' % (n, n))
BOLT = {1: ([(24, 40), (21, 31), (27, 24), (22, 15), (26, 8), (23, 0)], [(24, 13), (30, 12), (33, 8), (37, 7)]),
        2: ([(24, 40), (27, 31), (21, 24), (26, 15), (22, 8), (25, 0)], [(24, 13), (18, 11), (15, 7), (11, 5)])}
WIDE = [6, 5, 4, 3, 2]
TONES = {6: 'YF77FY', 5: 'YF7FY', 4: 'Y77Y', 3: 'Y7Y', 2: 'YF'}
# the thin bolt winding round the pole: two wide turns. Front runs (left high to right low), then the bulge beside the
# pole on the right before it goes behind, and the bulge on the left where it comes back.
WIND = {1: [[(19, 50), (18, 49), (18, 48), (19, 47)], [(20, 51), (22, 52), (24, 53), (26, 54), (28, 55)], [(29, 56), (29, 57), (28, 58)],
            [(19, 62), (18, 61), (18, 60), (19, 59)], [(20, 63), (22, 64), (24, 65), (26, 66), (28, 67)], [(29, 68), (29, 69), (28, 70)]],
        2: [[(19, 53), (18, 52), (18, 51), (19, 50)], [(20, 54), (22, 55), (24, 56), (26, 57), (28, 58)], [(29, 59), (29, 60), (28, 61)],
            [(19, 65), (18, 64), (18, 63), (19, 62)], [(20, 66), (22, 67), (24, 68), (26, 69), (28, 70)], [(29, 48), (29, 49), (28, 50)]]}
BLUE = {1: [(19, 44), (28, 41), (20, 39), (29, 46), (18, 41)], 2: [(29, 44), (19, 42), (28, 39), (18, 46), (30, 41)]}
for n in (1, 2):
    G = [['.'] * 48 for _ in range(80)]
    put(G, 16, 32, ROD); hot_ball(G)
    pts, fork = BOLT[n]
    run(G, fork, 'Y', 2); run(G, fork[:3], 'F')
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        w = WIDE[k]
        for y in range(y1, y0 + 1):
            x = int(round(x0 + (x1 - x0) * (y0 - y) / float(y0 - y1))) - w // 2
            for i in range(w): G[y][x + i] = TONES[w][i]
            if y % 4 != 1 and y < 40 and G[y][x - 1] == '.': G[y][x - 1] = 'C'  # the broken blue edge on the lit side
    for part in WIND[n]:
        run(G, part, 'Y', 2, (0, 1)); run(G, part[1:-1], 'F')
    dots(G, BLUE[n], 'C')
    for y in range(47, 71):                                                     # the pole lit by it
        if G[y][22] == '4': G[y][22] = '6'
        if G[y][23] == '4': G[y][23] = '6'
    write(G, 'marid_storm_rod_%d.txt' % (n + 2), 'Marid storm rod %d of 4: called %d (48x80, ground row 79)' % (n + 2, n))

# ---------------------------------------------------------------- the used rod, bent right over (64 x 48)
BASE = ['.....00480......', '....0664800.....', '...066554430....', '..06655444330...', '..05544433320...', '..00333222100...', '.0665540265430..', '.05544302544320.',
        '.04433202333210.', '..0000000000000.']                                      # the rod's stone foot, typed after the level's
STUB = ['.0480', '.0580', '.0m80', '.0480', '.0480', '.0480']                      # the pole's lower end, still standing
def outline(G, cells):
    for x, y in cells:
        for xx, yy in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= yy < len(G) and 0 <= xx < len(G[0]) and G[yy][xx] == '.': G[yy][xx] = '0'
def lying(G, steps, end):
    """The pole lying: (x, top row, bottom row), each holding until the next x. A pale upper edge, dark under it."""
    cells = []
    for i, (x0, t, b) in enumerate(steps):
        for x in range(x0, steps[i + 1][0] if i + 1 < len(steps) else end):
            for y in range(t, b + 1): G[y][x] = '5' if y == t else '8' if y == b else '4'; cells.append((x, y))
    outline(G, cells)
def leaning(G, rows):
    """The pole leaning: (row, first column), three pixels wide, each holding for two rows. Pale on its upper left side."""
    cells = []
    for y0, x0 in rows:
        for y in (y0, y0 - 1):
            for i, c in enumerate('548'): G[y][x0 + i] = c; cells.append((x0 + i, y))
    outline(G, cells)
BALL_DULL = ['..0000..', '.055320.', '05322110', '03221110', '.021110.', '..0000..']
BALL_FADE = ['..0000..', '.05b220.', '0bb22110', '0b221110', '.021110.', '..0000..']
BALL_LIT = ['..0000..', '.0CBb20.', '0BCBbb20', '0BBbb210', '.0bb2210', '..00000.']
TIP_FLAT = ['.000...', '0554800', '0488800', '.000...']                             # the rod's point: lying, leaning
TIP_UP = ['..00', '.050', '0580', '0480', '000.']
SMOKE = {2: ([(44, 39), (44, 38), (45, 37), (45, 36), (44, 35), (43, 34), (43, 33), (44, 32)], [(45, 31), (45, 29), (44, 27)]),
         3: ([(44, 39), (45, 38), (45, 37), (44, 36), (44, 35), (45, 34), (46, 33), (46, 32)], [(45, 31), (44, 29), (44, 28), (45, 26)])}
LIE = [(14, 30, 33), (16, 30, 32), (18, 31, 33), (20, 32, 34), (22, 33, 35), (24, 34, 36), (26, 35, 37), (28, 36, 38), (30, 37, 39), (32, 38, 40), (34, 39, 41), (36, 40, 42),
       (38, 41, 43), (40, 42, 44)]
for n, name in ((1, 'falls'), (2, 'lies'), (3, 'lies'), (4, 'comes up')):
    G = [['.'] * 64 for _ in range(48)]
    put(G, 4, 38, BASE); put(G, 9, 32, STUB)
    if n == 1:                                                                  # falling: half way over, the ball's light going out, two last sparks
        leaning(G, [(31, 13), (29, 14), (27, 16), (25, 18), (23, 19), (21, 21), (19, 23), (17, 24), (15, 26), (13, 28), (11, 29), (9, 31)])
        put(G, 31, 3, BALL_FADE); put(G, 37, 0, TIP_UP)
        dots(G, [(42, 6), (43, 5), (29, 2), (40, 12)], 'F'); dots(G, [(44, 4), (28, 1)], 'Y')
    if n in (2, 3):
        lying(G, LIE, 42); put(G, 41, 41, BALL_DULL); put(G, 48, 43, TIP_FLAT)
        low, high = SMOKE[n]
        dots(G, low, '5'); dots(G, high, '4')
        if n == 2: dots(G, [(51, 46), (39, 46), (54, 45)], '3')                  # dust where it has just hit the ground
    if n == 4:                                                                  # coming up: steeper, the ball blue again, one spark
        leaning(G, [(31, 13), (29, 14), (27, 15), (25, 16), (23, 17), (21, 18), (19, 19), (17, 20), (15, 21), (13, 22), (11, 23), (9, 24)])
        put(G, 22, 3, BALL_LIT); put(G, 28, 0, ['.00.', '0580', '0480']); dots(G, [(24, 5)], '7'); dots(G, [(32, 2), (20, 1)], 'F')
    write(G, 'marid_storm_rod_bent_%d.txt' % n, 'Marid used rod %d of 4: %s (64x48, ground row 47, the foot\'s middle x 12)' % (n, name))

# ---------------------------------------------------------------- the rod in the air (16 x 48, pointing up)
END = ['......0480......', '......0480......', '.......080......', '.......00.......']     # its bare iron end, out of the stone foot
# the crackle behind it: three jagged bolts running back along its end and trailing off, 18 rows (typed corner points)
CRACKLE = {1: ([[(5, 30), (3, 34), (5, 37), (3, 41), (4, 45)], [(10, 31), (12, 35), (10, 39), (12, 43), (11, 47)], [(7, 40), (8, 43), (6, 45), (8, 47)]], [(7, 40), (8, 41), (4, 36), (11, 37)]),
           2: ([[(4, 31), (6, 35), (4, 38), (5, 42), (3, 46)], [(11, 30), (10, 34), (12, 38), (10, 42), (12, 46)], [(8, 40), (6, 43), (8, 45), (7, 47)]], [(7, 40), (8, 41), (5, 36), (11, 39)])}
SPARK = {1: [(8, 0), (6, 1), (10, 2)], 2: [(8, 0), (10, 1), (6, 2)]}                  # a small spark on its point
for n in (1, 2):
    G = [['.'] * 16 for _ in range(48)]
    put(G, 0, 2, ROD[2:38]); put(G, 0, 38, END)
    bolts, white = CRACKLE[n]
    for b in bolts: run(G, b, 'F')
    dots(G, white, '7'); dots(G, SPARK[n], 'F'); dots(G, SPARK[n][:1], '7')
    write(G, 'marid_storm_rod_fly_%d.txt' % n, 'Marid rod in the air %d of 2 (16x48, points UP: its point on row 2, the crackle behind it at the bottom)' % n)
