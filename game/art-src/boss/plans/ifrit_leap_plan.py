"""Ifrit's blazing leap: ifrit_leap_1..5.txt, 112 x 112, once (0.4 s). The code lifts the pictures along the leap, so
these are poses. His standing picture sits 8 px in and 16 px down in this frame (feet on rows 102-109, middle x 56).
Run from podcast-studio: python game/art-src/boss/plans/ifrit_leap_plan.py
ONE IDEA: the same flaming fist (his right, at the picture's left) through the whole leap. A small flame in the crouch,
a little bigger on the raised fist, a big ball cocked behind his head at the high point, swung over and down with an
arc of fire behind it, and at last the fist on the ground with the ring of flame starting from it.
His head, horns, burning shoulders, chest and loincloth are his own finished picture (idle, picture 1): the body leaned
by pushing bands of rows sideways (typed), the head set on it whole, dropped and tilted by typed amounts.
Typed here: every arm and leg (shoulder or hip, elbow or knee, wrist or ankle, and the thickness at each), built in
his own tones across the limb (light on the upper left, dark below, a rim on the far edge), with the swell of the
muscle, a dark notch inside the bend and a few glowing cracks; the fists, the open hand and the feet in the air; every
tongue of every flame (foot, tip, thickness, bend); the sparks.
  1 the crouch: sunk 12 px, head ducked, knees wide, elbows back and up, a small flame on his right fist
  2 the spear: driving up and left, near knee to the belly, far leg stretched behind with a plume, the fist raised
  3 the high point: leaning back, the fist cocked over his head with a big ball of flame, the other arm swept back
  4 down: folded forward, the fist swung over and down with an arc of fire behind it, front foot reaching
  5 the landing: the fist on the ground, the ring of flame bursting from it and running out both ways"""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
LEG = {}
for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
    l = l.strip()
    if len(l) > 2 and l[1] == '=' and l[2] == '#': LEG.setdefault(l[0], l[2:].lower())
LEG['W'] = '#ffffff'
REV = {}
for k, v in LEG.items(): REV.setdefault(v, k)
im = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/idle.png')).convert('RGBA').crop((0, 0, 96, 96))
IDLE = [['.' if im.getpixel((x, y))[3] == 0 else REV['#%02x%02x%02x' % im.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
S = 112
ok = lambda x, y: 0 <= x < S and 0 <= y < S
new = lambda: [['.'] * S for _ in range(S)]
def write(G, n, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(HERE, 'ifrit_leap_%d.txt' % n), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE 112 112'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print('ifrit_leap_%d' % n, len(used), 'colours')
def stamp(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and ok(x + i, y + j): G[y + j][x + i] = c
def outline(G):
    for x, y in [(x, y) for y in range(S) for x in range(S) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
def body(G, ux, uy, bands=(), drop=0, tilt=0):
    """His own body (idle rows 0-72, no arms) at (ux, uy). bands: the lean, (last row, px sideways) from the top down.
    The head and horns (rows 0-21) go on whole: `drop` px lower, and tilted `tilt` px in 10 (left side down if > 0)."""
    def by(y):
        for last, d in bands:
            if y <= last: return d
        return 0
    head = lambda x, y: y <= 13 or (y <= 21 and 39 <= x <= 53)
    arm = lambda x, y: (x <= 29 and y >= 34) or (x >= 66 and 27 <= y <= 40) or (x >= 76 and y <= 40)
    for y in range(22, 73):
        for x in range(96):
            if IDLE[y][x] != '.' and not arm(x, y) and ok(x + ux + by(y), y + uy): G[y + uy][x + ux + by(y)] = IDLE[y][x]
    for y in range(14, 22):                                                      # the burning shoulders, beside the head
        for x in range(96):
            if IDLE[y][x] != '.' and not head(x, y) and not arm(x, y) and ok(x + ux + by(y), y + uy): G[y + uy][x + ux + by(y)] = IDLE[y][x]
    for y in range(22):
        for x in range(96):
            if IDLE[y][x] != '.' and head(x, y) and not arm(x, y):
                X, Y = x + ux + by(16), y + uy + drop + int(round((46 - x) * tilt / 10.0))
                if ok(X, Y): G[Y][X] = IDLE[y][x]
    return by
ACROSS = ['GLLGggkkg', 'GLGgggkkg', 'GLGggkkkg', 'GLGggkkkg']                    # his own tones across a limb, lit side first, for its four parts
def limb(G, a, b, c, widths, over=False, cap=False, cracks=()):
    """An arm or a leg: a = shoulder or hip, b = elbow or knee, c = wrist or ankle; widths at the three. The muscle swells
    between the joints. over: in front of what is there (it gets its own outline); otherwise behind."""
    mid = lambda p, q: ((p[0] + q[0]) / 2.0, (p[1] + q[1]) / 2.0)
    pts = [a, mid(a, b), b, mid(b, c), c]; ws = [widths[0], widths[0] + 1.5, widths[1], widths[1] + 1.5, widths[2]]; cells = {}
    seglen = [max(((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** 0.5, 1.0) for p, q in zip(pts, pts[1:])]
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        ux, uy = (x1 - x0) / seglen[k], (y1 - y0) / seglen[k]; nx, ny = -uy, ux
        if nx + ny > 0: nx, ny = -nx, -ny
        n = int(seglen[k] * 2) + 1
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (ws[k] + (ws[k + 1] - ws[k]) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    d2 = (x - cx) ** 2 + (y - cy) ** 2
                    if ok(x, y) and d2 <= r * r and ((x, y) not in cells or d2 < cells[(x, y)][0]): cells[(x, y)] = (d2, k, t, ((x - cx) * nx + (y - cy) * ny) / r)
    paint = {}
    for (x, y), (d2, k, t, s) in cells.items():
        if not over and G[y][x] != '.': continue
        paint[(x, y)] = ACROSS[k][max(0, min(8, int((1 - s) * 4.5)))]
        if k in (1, 2) and abs(t - (1 if k == 1 else 0)) < 0.12 and s < -0.2: paint[(x, y)] = 'k'      # the fold at the joint
    if cap:                                                                      # a round shoulder over the top of the arm
        r = widths[0] / 2.0 + 1.5
        for y in range(int(a[1] - r - 1), int(a[1] + r + 2)):
            for x in range(int(a[0] - r - 1), int(a[0] + r + 2)):
                d = ((x - a[0]) ** 2 + (y - a[1]) ** 2) ** 0.5
                if ok(x, y) and d <= r and (over or G[y][x] == '.' or (x, y) in paint):
                    q = (x - a[0]) + (y - a[1]); u, v = (x - a[0]) / r, (y - a[1]) / r
                    if cap == 'join':                                             # the far shoulder grows out of the chest: the chest's shade runs into it, the light sits only on its crown
                        paint[(x, y)] = 'k' if u < -0.55 else 'g' if u < -0.1 else 'L' if v < -0.45 and u < 0.6 else 'G' if u + v < 0.9 else 'g'
                    else: paint[(x, y)] = 'L' if q < -r * 0.7 else 'G' if q < r * 0.2 else 'g' if q < r * 0.9 else 'k'
        if cap == 'join':                                                        # and the dark line between it and the chest is dropped over its upper half
            for y in range(int(a[1] - r - 3), int(a[1] + 2)):
                for x in range(int(a[0] - r - 3), int(a[0] + 1)):
                    if ok(x, y) and G[y][x] == 'O' and r - 1.5 <= ((x - a[0]) ** 2 + (y - a[1]) ** 2) ** 0.5 <= r + 2.5 and all(ok(x + i, y + j) and (G[y + j][x + i] != '.' or (x + i, y + j) in paint) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        paint[(x, y)] = 'k'
    ix, iy = (a[0] - b[0]) + (c[0] - b[0]), (a[1] - b[1]) + (c[1] - b[1]); m = max((ix * ix + iy * iy) ** 0.5, 1.0)
    for q in (widths[1] / 2.0 - 0.3, widths[1] / 2.0 - 1.3):                     # the dark notch inside the bend
        p = (int(round(b[0] + ix / m * q)), int(round(b[1] + iy / m * q)))
        if p in paint: paint[p] = 'O'
    total = sum(seglen)
    for frac, side, tone in cracks:                                              # glowing cracks: how far along, which side, which tone
        want = frac * total; k = 0
        while k < 3 and want > seglen[k]: want -= seglen[k]; k += 1
        t = want / seglen[k]; (x0, y0), (x1, y1) = pts[k], pts[k + 1]; ux, uy = (x1 - x0) / seglen[k], (y1 - y0) / seglen[k]
        p = (int(round(x0 + (x1 - x0) * t - uy * side)), int(round(y0 + (y1 - y0) * t + ux * side)))
        if p in paint: paint[p] = tone
    for (x, y), ch in paint.items(): G[y][x] = ch
    if over:
        for (x, y) in paint:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = (x + dx, y + dy)
                if p not in paint and ok(*p) and G[p[1]][p[0]] != '.': G[p[1]][p[0]] = 'O'
CR = ((0.3, 1, '4'), (0.36, 0, '6'), (0.42, -1, '4'), (0.48, -1, '3'), (0.74, 1, '4'), (0.8, 0, '3'))
FIST = ['..OOOOO...', '.OGLGLGO..', 'OGLGOGOgO.', 'OGGGOgOgkO', 'OGLLLGggkO', 'OGGGGgggkO', '.OGggggkO.', '..OwOwOO..', '...O.O....']
FIST_DOWN = ['..OOOOOO..', '.OGLGGggO.', 'OGLGGgggkO', 'OGGGOgOgkO', 'OGLGOGOgkO', '.OGLGgGkO.', '..OwOwOvO.', '...O.O.O..']                    # knuckles on the ground
OPEN = ['....O........', '...OwO..O....', '...OvGOOwO...', '.O..OGLOvGO..', 'OwO.OGLGOGO..', 'OvGOOGLGGGO..', '.OGLOGGGGGgO.', '..OGLGGGGggO.', '...OGGGGgggkO', '....OGGggkkO.', '.....OGgkkO..', '......OOOO...']
FOOT_AIR = ['.OOOO..', 'OGggkO.', 'OGgkkO.', 'OHHkkO.', 'OHvHkkO', '.OHHHkO', '..OHHO.', '...OO..']                                           # toes down
FOOT_BACK = ['.OOOOO...', 'OGggkkOO.', 'OGgkkHHkO', '.OOkHvHkO', '...OHHkO.', '....OOO..']                                                   # trailing, sole to the right
FOOT_L = [''.join(IDLE[y][32:45]) for y in range(86, 94)]; FOOT_R = [''.join(IDLE[y][49:61]) for y in range(86, 94)]                          # his own feet
def tongue(F, foot, tip, w, bend=0):
    """One tongue of flame: where it stands, where its tip is, how thick at the foot, how far it bows to one side."""
    (x0, y0), (x1, y1) = foot, tip; L = max(((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5, 1.0); n = int(L * 2) + 1
    for i in range(n + 1):
        t = i / float(n); bow = bend * 4 * t * (1 - t)
        cx = x0 + (x1 - x0) * t - (y1 - y0) / L * bow; cy = y0 + (y1 - y0) * t + (x1 - x0) / L * bow; r = max(0.6, w / 2.0 * (1 - t) ** 0.8)
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: F.add((x, y))
def fire(G, F, behind=True, hot=False):
    """Paint the gathered tongues: orange at the edge (red underneath), then gold, yellow at the heart, white if hot."""
    F = {p for p in F if not behind or G[p[1]][p[0]] == '.'}; d = {}; edge = {p for p in F if any((p[0] + a, p[1] + b) not in F for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    layer, k = edge, 1
    while layer:
        for p in layer: d[p] = k
        layer = {(p[0] + a, p[1] + b) for p in layer for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} & F - set(d); k += 1
    for (x, y), k in d.items():
        G[y][x] = ('3' if (x, y + 1) not in F else '4') if k == 1 else '5' if k == 2 else '6' if k <= 4 else '7' if k <= 7 or not hot else 'W'
def dots(G, pts, c):
    for x, y in pts:
        if ok(x, y): G[y][x] = c

# ---------------------------------------------------------------- 1: the crouch
G = new(); body(G, 8, 28, drop=3)
limb(G, (46, 100), (30, 97), (33, 104), (9, 9, 7)); limb(G, (62, 100), (80, 97), (77, 104), (9, 9, 7)); stamp(G, 26, 102, FOOT_L); stamp(G, 72, 102, FOOT_R)
limb(G, (28, 62), (15, 57), (25, 78), (10, 8, 7), cracks=CR); stamp(G, 20, 78, FIST)                                # elbows back and up, fists by the hips
limb(G, (81, 61), (97, 57), (88, 78), (10, 8, 7), cap=True, cracks=CR); stamp(G, 84, 78, FIST)
outline(G)
F = set(); tongue(F, (23, 80), (20, 66), 7, 1); tongue(F, (26, 80), (27, 70), 5, -1); tongue(F, (20, 80), (15, 73), 4); fire(G, F, False)   # the small flame on his right fist
stamp(G, 20, 79, FIST[1:]); outline(G)
dots(G, [(22, 98), (16, 94), (88, 99), (94, 95), (50, 108), (60, 106)], '6'); dots(G, [(20, 92), (90, 91), (10, 100), (100, 102)], '4')
write(G, 1, 'Ifrit blazing leap 1 of 5: the crouch')
# ---------------------------------------------------------------- 2: the spear
LEAN2 = [(3, -17), (7, -16), (11, -15), (15, -14), (19, -13), (23, -12), (27, -11), (31, -10), (35, -9), (39, -8), (43, -7), (47, -6), (51, -5), (55, -4), (59, -3), (63, -2), (67, -1)]
G = new(); body(G, 14, 4, LEAN2, tilt=1)
limb(G, (68, 76), (79, 89), (89, 101), (9, 8, 6)); stamp(G, 86, 101, FOOT_BACK)                                      # the far leg stretched out behind
limb(G, (84, 36), (95, 47), (100, 59), (10, 8, 7), cap='join', cracks=CR); stamp(G, 96, 59, FIST)                      # the other arm back
limb(G, (27, 35), (20, 25), (15, 15), (10, 8, 7), cracks=CR); stamp(G, 9, 8, FIST)                                   # his right fist raised
outline(G)
limb(G, (55, 75), (41, 65), (45, 80), (10, 9, 7), over=True, cracks=CR); stamp(G, 42, 81, FOOT_AIR)                  # the near knee pulled up to the belly
outline(G)
F = set()                                                                                                           # the plume off the stretched leg and foot
for foot, tip, w, bend in (((74, 82), (92, 90), 8, 2), ((78, 88), (104, 96), 11, -2), ((82, 94), (111, 106), 14, 2), ((86, 99), (108, 111), 13, -2), ((88, 103), (96, 111), 10, 1), ((90, 100), (111, 92), 8, 2),
                           ((80, 98), (86, 111), 8, -1), ((70, 78), (82, 82), 5, 1), ((84, 92), (100, 84), 6, 2)): tongue(F, foot, tip, w, bend)
fire(G, F)
F = set(); tongue(F, (13, 9), (10, 0), 7, 1); tongue(F, (16, 9), (18, 1), 5, -1); tongue(F, (10, 9), (5, 3), 4, 1); fire(G, F, False); stamp(G, 9, 9, FIST[1:])
outline(G)
write(G, 2, 'Ifrit blazing leap 2 of 5: up, the spear')
# ---------------------------------------------------------------- 3: the high point
LEAN3 = [(5, 11), (11, 10), (17, 9), (23, 8), (29, 7), (35, 6), (41, 5), (47, 4), (53, 3), (59, 2), (65, 1)]
G = new(); body(G, 6, 22, LEAN3, tilt=-2)
limb(G, (66, 96), (80, 103), (93, 97), (9, 8, 6)); stamp(G, 91, 94, FOOT_BACK)                                       # the far leg trailing, bent
limb(G, (40, 52), (31, 28), (58, 14), (10, 8, 7), cracks=CR)                                                        # the same arm cocked over his head, elbow high
limb(G, (92, 56), (102, 68), (105, 80), (10, 8, 7), cap='join', cracks=CR); stamp(G, 100, 80, FIST)                 # the other arm swept back, as in 2: his chest stays free under the ball
outline(G)
limb(G, (51, 95), (37, 87), (40, 102), (10, 9, 7), over=True, cracks=CR); stamp(G, 37, 103, FOOT_AIR)                # the near knee up
outline(G)
F = set(); tongue(F, (60, 16), (74, 12), 26); tongue(F, (64, 14), (70, 18), 24)                                     # the ball of flame, 26 px, and its tongues licking backward
for foot, tip, w, bend in (((72, 8), (92, 0), 10, 2), ((76, 14), (100, 10), 11, -2), ((74, 22), (98, 26), 9, 2), ((66, 4), (78, 0), 7, 1), ((70, 26), (86, 36), 7, -2), ((80, 18), (108, 20), 6, 2),
                           ((58, 6), (52, 0), 6, -1), ((54, 22), (46, 26), 5, 1)): tongue(F, foot, tip, w, bend)
fire(G, F, True, True); outline(G)
stamp(G, 54, 9, FIST); outline(G)
write(G, 3, 'Ifrit blazing leap 3 of 5: the high point, the ball of flame cocked over his head')
# ---------------------------------------------------------------- 4: down
LEAN4 = [(y, -int((72 - y) * 0.47)) for y in range(1, 72, 2)]
G = new(); body(G, 34, 12, LEAN4, drop=5, tilt=3)
limb(G, (86, 86), (98, 91), (106, 81), (9, 8, 6)); stamp(G, 102, 76, FOOT_BACK)                                      # the back leg still up behind
limb(G, (89, 46), (100, 55), (106, 68), (10, 8, 7), cap='join', cracks=CR); stamp(G, 101, 68, FIST)                    # the other arm swings back
limb(G, (72, 86), (60, 95), (52, 104), (10, 9, 7), cracks=CR); stamp(G, 47, 103, FOOT_AIR)                           # the front foot reaching for the ground
outline(G)
limb(G, (36, 44), (25, 55), (17, 67), (10, 8, 7), over=True, cracks=CR)                                             # the flaming fist swung over and down in front
outline(G)
F = set()                                                                                                           # the arc of fire behind the fist, from over his head down to it
ARC = [(92, 16), (78, 7), (62, 3), (46, 4), (32, 9), (20, 19), (12, 33), (9, 48), (11, 62)]
for (p, q), w in zip(zip(ARC, ARC[1:]), (5, 9, 13, 16, 18, 17, 14, 11)): tongue(F, p, q, w); tongue(F, q, p, w)
for foot, tip, w, bend in (((70, 4), (88, 0), 7, 1), ((52, 3), (68, -6), 8, 1), ((36, 6), (50, -6), 9, 2), ((24, 14), (32, -2), 9, 2), ((14, 26), (16, 8), 9, 2), ((9, 40), (2, 22), 8, 2), ((8, 54), (0, 40), 7, 1),
                           ((86, 12), (104, 12), 6, -1), ((96, 18), (110, 26), 5, 1), ((44, 10), (56, 16), 6, -1), ((26, 22), (36, 28), 6, -1), ((16, 38), (24, 44), 5, -1)): tongue(F, foot, tip, w, bend)
fire(G, F, True, True)
F = set(); tongue(F, (15, 70), (10, 58), 9, 1); tongue(F, (19, 70), (22, 60), 6, -1); tongue(F, (12, 72), (5, 66), 5, 1); fire(G, F, False, True)
stamp(G, 12, 68, FIST_DOWN); outline(G)
write(G, 4, 'Ifrit blazing leap 4 of 5: down, the fist swung over with an arc of fire')
# ---------------------------------------------------------------- 5: the landing
G = new(); body(G, 10, 30, [(12, -5), (24, -4), (34, -3), (46, -2), (58, -1)], drop=3, tilt=2)
limb(G, (48, 102), (31, 98), (35, 105), (9, 9, 7)); limb(G, (64, 102), (84, 97), (82, 105), (9, 9, 7)); stamp(G, 28, 102, FOOT_L); stamp(G, 77, 102, FOOT_R)
limb(G, (82, 62), (99, 55), (105, 41), (10, 8, 7), cap='join', cracks=CR); stamp(G, 100, 33, FIST)                     # the other arm thrown back
limb(G, (27, 64), (15, 81), (22, 96), (10, 8, 7), cracks=CR)                                                        # the fist on the ground
outline(G)
F = set()                                                                                                           # the ring of flame: it bursts from the fist and runs out both ways along the ground
for foot, tip, w, bend in (((22, 106), (8, 68), 11, 3), ((24, 106), (30, 62), 11, -3), ((18, 107), (0, 82), 10, 2), ((28, 107), (46, 78), 10, -2), ((14, 108), (0, 96), 8, 1), ((34, 108), (54, 90), 9, -1),
                           ((21, 104), (18, 74), 8, 0), ((44, 109), (58, 92), 8, -1), ((54, 109), (66, 95), 7, -1), ((64, 109), (76, 94), 8, -1), ((74, 109), (86, 96), 7, -1), ((84, 109), (96, 95), 8, -1),
                           ((94, 109), (104, 97), 7, -1), ((102, 109), (111, 99), 6, -1), ((8, 109), (0, 103), 5, 0)): tongue(F, foot, tip, w, bend)
for x in range(0, 112):                                                                                             # the ring itself: four rows thick by the fist, three a little further out, two at the edges
    for y in range(107 if 4 <= x <= 44 else 108 if x <= 70 else 109, 111): F.add((x, y))
fire(G, F, True, True)
stamp(G, 17, 97, FIST_DOWN); outline(G)
dots(G, [(8, 78), (30, 70), (44, 82), (2, 84), (60, 92), (96, 94)], '6'); dots(G, [(16, 72), (36, 78), (50, 90), (108, 98)], '4')
write(G, 5, 'Ifrit blazing leap 5 of 5: the landing, the fist on the ground and the ring of flame')
