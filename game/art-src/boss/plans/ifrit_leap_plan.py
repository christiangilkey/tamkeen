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
muscle, a dark notch inside the bend and a few glowing cracks on the arms; the fists and the feet in the air; every
tongue of every flame (foot, tip, thickness, bend); the sparks.
HIS SHEET, measured on his standing picture (the owner, 2026-12-25: 'his legs here are all messed up'):
  leg: hip under the cloth (idle row 54, x 40 and 54), thigh 18 to 20 long and 13 thick, under the cloth; knee; shin 13
  to 15 long, 9 to 10 thick with the calf; his own heavy grey foot, 12 x 6. No glowing cracks on the legs.
  arm: upper arm 16 from inside the shoulder (idle 23,31 and 66,31), forearm 18, then the fist. Lengths are printed.
Every leg here is built from the hip in that order, the cloth lying over the thigh and following it to just above the
knee; every arm starts inside the shoulder, behind the chest and under the flames, with no cap.
  1 the crouch: a real squat, thighs outward, shins upright, feet flat; elbows back and up, a small flame on his fist
  2 going up: near knee up in front with the shin hanging from it, far leg pushed out behind, the fist raised
  3 the high point: both knees bent, shins folded back and down, the fist cocked by his head with a big ball of flame
  4 down: folded forward, near thigh forward and shin down, the fist swung over and down with an arc of fire behind it
  5 the landing: weight on the fist, near foot flat with the knee up, far leg back with its knee by the ground"""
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
    for x, y, m, c in LEAP_CLOTH.get(n, ()):                                     # the cloth's typed dashes; they only lie on cloth that still shows
        for i in range(m):
            if G[y][x + i] in '1fq': G[y][x + i] = c
    for x, y, c in LEAP_HEM.get(n, ()): G[y][x] = c                              # the hem's tatters: single typed cells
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
    arm = lambda x, y: (x <= 29 and y >= 34) or (x >= 66 and 27 <= y <= 40) or (x >= 76 and y <= 40) or (x >= 74 and y <= 21)      # the last: two outline pixels of the raised forearm, which floated beside the horn
    for y in range(22, 59):                                                      # down to the cloth's waist; each thigh gets its own cloth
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

# ---------------------------------------------------------------- legs, from the hip: ifrit_limbs.py, shared with his other strips
import sys
sys.path.insert(0, HERE)
from ifrit_limbs import make, HANG, POINT, flip, LENGTHS
tube, leg = make(S, S)
def arm(G, a, b, c, over=False):
    dist = lambda p, q: ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5
    LENGTHS.append(('arm', round(dist(a, b), 1), round(dist(b, c), 1)))
    limb(G, a, b, c, (10, 8, 7), over=over, cracks=CR)
def shifted(tongues, dx, dy): return [((f[0] + dx, f[1] + dy), (t[0] + dx, t[1] + dy), w, bend) for f, t, w, bend in tongues]

import ifrit_limbs                                                              # (after the line above, which the fall's and the kneeling strips' files read up to)
ifrit_limbs.CLOTH_N = '1111111ff'; ifrit_limbs.CLOTH_F = '111111fff'; ifrit_limbs.TATTERS = []      # the kit lays only the cloth's base tone and shade; the dashes and hems are typed per picture
# ---------------------------------------------------------------- 1: the crouch
# The cloth of pictures 1 to 4 (the hub, 2026-12-25: the same cloth as picture 5, dashes and hem only, nothing else moved). Typed per picture and per
# thigh, in this grid: (x, y, length, tone). q = 9e4539 where the light falls, f = 45293f in the folds, 1 = 6e2727 flecks inside the shade.
LEAP_CLOTH = {
    1: [(46, 76, 2, 'q'), (42, 78, 3, 'q'), (49, 78, 2, 'f'), (38, 80, 2, 'q'), (45, 80, 2, 'q'), (51, 81, 2, 'f'), (35, 82, 2, 'q'), (41, 82, 3, 'q'), (47, 83, 2, 'f'), (37, 84, 2, 'f'), (43, 84, 2, 'q'), (50, 84, 2, 'q'),
        (34, 86, 2, 'q'), (39, 86, 3, 'q'), (45, 87, 2, 'f'), (35, 88, 2, 'q'), (40, 89, 2, 'q'), (35, 90, 2, 'q'), (52, 87, 2, '1'), (46, 90, 2, '1'), (38, 92, 2, '1'),                                              # the near thigh
        (60, 76, 2, 'q'), (64, 77, 2, 'f'), (58, 78, 2, 'q'), (66, 78, 3, 'q'), (61, 80, 3, 'q'), (70, 80, 2, 'q'), (57, 81, 2, 'f'), (66, 82, 2, 'f'), (72, 82, 3, 'q'), (62, 83, 2, 'q'), (68, 84, 2, 'q'), (74, 84, 2, 'q'),
        (64, 85, 2, 'f'), (70, 86, 3, 'q'), (75, 87, 2, 'f'), (72, 88, 2, 'q'), (74, 89, 2, 'q'), (62, 88, 2, '1'), (66, 90, 2, '1'), (72, 92, 2, '1')],                                                                # the far thigh
    2: [(48, 52, 2, 'q'), (44, 54, 3, 'q'), (51, 54, 2, 'f'), (41, 56, 2, 'q'), (47, 56, 2, 'q'), (53, 57, 2, 'f'), (38, 58, 3, 'q'), (45, 58, 2, 'f'), (50, 59, 2, 'q'), (36, 60, 2, 'q'), (42, 60, 3, 'q'), (48, 61, 2, 'f'),
        (35, 62, 2, 'f'), (40, 62, 2, 'q'), (45, 63, 2, 'q'), (36, 64, 3, 'q'), (42, 65, 2, 'f'), (37, 66, 2, 'q'), (41, 67, 2, 'q'), (37, 68, 2, 'q'), (50, 64, 2, '1'), (45, 67, 2, '1'), (38, 70, 2, '1'),
        (61, 64, 2, 'q'), (66, 64, 3, 'q'), (63, 66, 2, 'f'), (68, 66, 2, 'q'), (64, 68, 3, 'q'), (70, 68, 2, 'f'), (66, 70, 2, 'q'), (70, 71, 2, 'q'), (67, 72, 2, 'f'), (69, 73, 3, 'q'), (68, 75, 2, 'q'),
        (74, 66, 1, '1'), (76, 70, 1, '1'), (76, 74, 1, '1')],
    3: [(46, 70, 2, 'q'), (42, 72, 3, 'q'), (49, 72, 2, 'f'), (38, 74, 2, 'q'), (45, 74, 3, 'q'), (52, 75, 2, 'f'), (35, 76, 2, 'q'), (41, 76, 2, 'f'), (47, 77, 2, 'q'), (33, 78, 3, 'q'), (39, 78, 2, 'q'), (45, 79, 2, 'f'),
        (35, 80, 2, 'f'), (40, 80, 3, 'q'), (36, 82, 2, 'q'), (41, 83, 2, 'q'), (36, 84, 2, 'q'), (50, 81, 2, '1'), (44, 84, 2, '1'), (38, 87, 2, '1'),
        (56, 82, 2, 'q'), (60, 83, 3, 'q'), (57, 85, 2, 'f'), (61, 86, 2, 'q'), (56, 87, 3, 'q'), (60, 89, 2, 'f'), (57, 90, 2, 'q'), (62, 91, 1, 'q'), (65, 84, 1, '1'), (66, 88, 1, '1'), (65, 93, 1, '1')],
    4: [(65, 60, 2, 'q'), (61, 62, 3, 'q'), (68, 62, 2, 'f'), (57, 64, 2, 'q'), (64, 64, 3, 'q'), (71, 65, 2, 'f'), (53, 66, 2, 'q'), (60, 66, 2, 'f'), (66, 67, 2, 'q'), (52, 68, 3, 'q'), (58, 68, 2, 'q'), (64, 69, 2, 'f'),
        (54, 70, 2, 'f'), (59, 70, 3, 'q'), (54, 72, 2, 'q'), (59, 73, 2, 'q'), (54, 74, 2, 'q'), (68, 72, 2, '1'), (62, 75, 2, '1'), (56, 77, 2, '1'),
        (78, 72, 2, 'q'), (83, 72, 3, 'q'), (80, 74, 2, 'f'), (85, 74, 2, 'q'), (80, 76, 3, 'q'), (86, 76, 2, 'f'), (82, 78, 2, 'q'), (86, 79, 2, 'q'), (83, 80, 2, 'f'), (85, 81, 2, 'q'), (90, 74, 1, '1'), (92, 78, 1, '1'), (92, 82, 1, '1')]}
LEAP_HEM = {1: [(28, 86, 'f'), (28, 89, 'f'), (29, 92, 'f'), (82, 86, 'f'), (82, 89, 'f'), (81, 92, 'f')], 2: [(30, 64, 'f'), (30, 68, 'f'), (31, 70, 'f'), (71, 78, 'f'), (74, 78, 'f'), (78, 76, 'f')],
            3: [(29, 80, 'f'), (29, 85, 'f'), (30, 87, 'f'), (59, 97, 'f'), (60, 97, 'f'), (63, 97, 'f'), (56, 96, 'f')], 4: [(47, 70, 'f'), (47, 73, 'f'), (48, 76, 'f'), (86, 86, 'f'), (90, 86, 'f'), (93, 84, 'f')]}
G = new(); body(G, 8, 28, drop=3)
leg(G, (48, 82), (31, 89), (32, 103), FOOT_L, (25, 102)); leg(G, (62, 82), (79, 89), (78, 103), FOOT_R, (72, 102), far=True)      # a real squat: thighs outward, shins upright, feet flat
arm(G, (31, 59), (16, 54), (24, 71)); stamp(G, 19, 71, FIST)                                                        # elbows back and up, fists by the hips
arm(G, (74, 59), (89, 54), (83, 71)); stamp(G, 79, 71, FIST)
outline(G)
F = set(); tongue(F, (22, 73), (19, 59), 7, 1); tongue(F, (25, 73), (26, 63), 5, -1); tongue(F, (19, 73), (14, 66), 4); fire(G, F, False)   # the small flame on his right fist
stamp(G, 19, 72, FIST[1:]); outline(G)
dots(G, [(22, 98), (16, 94), (88, 99), (94, 95), (50, 108), (60, 106)], '6'); dots(G, [(20, 92), (90, 91), (10, 100), (100, 102)], '4')
write(G, 1, 'Ifrit blazing leap 1 of 5: the crouch')
# ---------------------------------------------------------------- 2: going up
LEAN2 = [(3, -17), (7, -16), (11, -15), (15, -14), (19, -13), (23, -12), (27, -11), (31, -10), (35, -9), (39, -8), (43, -7), (47, -6), (51, -5), (55, -4), (59, -3), (63, -2), (67, -1)]
G = new(); leg(G, (64, 58), (75, 75), (86, 85), POINT, (83, 85), far=True)                                           # the far leg pushed out behind, toes last off the ground
body(G, 14, 4, LEAN2, tilt=1)
arm(G, (70, 35), (83, 44), (95, 57)); stamp(G, 91, 57, FIST)                                                        # the other arm back
arm(G, (27, 35), (11, 32), (15, 15)); stamp(G, 9, 8, FIST)                                                          # his right fist raised, elbow out
outline(G)
leg(G, (50, 58), (33, 68), (36, 83), HANG, (27, 83))                                                                # the near knee up in front, the shin hanging from it, the foot under the knee
outline(G)
F = set()                                                                                                           # the plume off the pushing leg and foot
for foot, tip, w, bend in shifted((((74, 82), (92, 90), 8, 2), ((78, 88), (104, 96), 11, -2), ((82, 94), (111, 106), 14, 2), ((86, 99), (108, 111), 13, -2), ((88, 103), (96, 111), 10, 1), ((90, 100), (111, 92), 8, 2),
                           ((80, 98), (86, 111), 8, -1), ((70, 78), (82, 82), 5, 1), ((84, 92), (100, 84), 6, 2)), -2, -8): tongue(F, foot, tip, w, bend)
fire(G, F)
F = set(); tongue(F, (13, 9), (10, 0), 7, 1); tongue(F, (16, 9), (18, 1), 5, -1); tongue(F, (10, 9), (5, 3), 4, 1); fire(G, F, False); stamp(G, 9, 9, FIST[1:])
outline(G)
write(G, 2, 'Ifrit blazing leap 2 of 5: going up')
# ---------------------------------------------------------------- 3: the high point
LEAN3 = [(5, 11), (11, 10), (17, 9), (23, 8), (29, 7), (35, 6), (41, 5), (47, 4), (53, 3), (59, 2), (65, 1)]
G = new(); leg(G, (62, 76), (60, 94), (74, 99), flip(HANG), (71, 98), far=True)                                      # the far leg: knee down, shin folded back
body(G, 6, 22, LEAN3, tilt=-2)
arm(G, (35, 53), (24, 41), (33, 25))                                                                               # the same arm cocked beside his head, elbow out, as far as it reaches
arm(G, (78, 53), (91, 62), (96, 79)); stamp(G, 91, 79, FIST)                                                        # the other arm swept back: his chest stays free under the ball
outline(G)
leg(G, (48, 76), (32, 84), (43, 94), flip(HANG), (40, 93))                                                          # the near knee up and forward, the shin folded back and down
outline(G)
F = set(); tongue(F, (39, 18), (53, 14), 26); tongue(F, (43, 16), (49, 20), 24)                                     # the ball of flame, 26 px, and its tongues licking backward
for foot, tip, w, bend in shifted((((72, 8), (92, 0), 10, 2), ((76, 14), (100, 10), 11, -2), ((74, 22), (98, 26), 9, 2), ((66, 4), (78, 0), 7, 1), ((70, 26), (86, 36), 7, -2), ((80, 18), (108, 20), 6, 2),
                           ((58, 6), (52, 0), 6, -1), ((54, 22), (46, 26), 5, 1)), -21, 2): tongue(F, foot, tip, w, bend)
fire(G, F, True, True); outline(G)
stamp(G, 29, 20, FIST); outline(G)
write(G, 3, 'Ifrit blazing leap 3 of 5: the high point, the ball of flame cocked by his head')
# ---------------------------------------------------------------- 4: down
LEAN4 = [(y, -int((72 - y) * 0.47)) for y in range(1, 72, 2)]
G = new(); leg(G, (81, 66), (90, 83), (104, 88), flip(HANG), (100, 88), far=True)                                    # the back leg bent behind: thigh down, shin level, foot hanging
body(G, 34, 12, LEAN4, drop=5, tilt=3)
arm(G, (81, 43), (94, 52), (103, 68)); stamp(G, 98, 68, FIST)                                                       # the other arm swings back
outline(G)
leg(G, (67, 66), (50, 73), (48, 88), HANG, (39, 88))                                                                # the near leg: thigh forward, shin down, the foot reaching for the ground
outline(G)
arm(G, (38, 43), (27, 55), (16, 69), over=True)                                                                    # the flaming fist swung over and down in front
outline(G)
F = set()                                                                                                           # the arc of fire behind the fist, from over his head down to it
ARC = [(92, 16), (78, 7), (62, 3), (46, 4), (32, 9), (20, 19), (12, 33), (9, 48), (10, 64)]
for (p, q), w in zip(zip(ARC, ARC[1:]), (5, 9, 13, 16, 18, 17, 14, 11)): tongue(F, p, q, w); tongue(F, q, p, w)
for foot, tip, w, bend in (((70, 4), (88, 0), 7, 1), ((52, 3), (68, -6), 8, 1), ((36, 6), (50, -6), 9, 2), ((24, 14), (32, -2), 9, 2), ((14, 26), (16, 8), 9, 2), ((9, 40), (2, 22), 8, 2), ((8, 54), (0, 40), 7, 1),
                           ((86, 12), (104, 12), 6, -1), ((96, 18), (110, 26), 5, 1), ((44, 10), (56, 16), 6, -1), ((26, 22), (36, 28), 6, -1), ((16, 38), (24, 44), 5, -1)): tongue(F, foot, tip, w, bend)
fire(G, F, True, True)
F = set(); tongue(F, (14, 72), (9, 60), 9, 1); tongue(F, (18, 72), (21, 62), 6, -1); tongue(F, (11, 74), (4, 68), 5, 1); fire(G, F, False, True)
stamp(G, 11, 70, FIST_DOWN); outline(G)
write(G, 4, 'Ifrit blazing leap 4 of 5: down, the fist swung over with an arc of fire')
# ---------------------------------------------------------------- 5: the landing
# The cloth here is the one typed for his fall on one knee (the hub, 2026-12-25: the same cloth on leap 5's thigh): the kit lays only the base tone
# and the shade; the short level dashes (q in the light, f in the folds, 1 flecks in the shade) and the folds at the hip are these, in this grid.
LEAP5_CLOTH = [(46, 86, 2, 'q'), (43, 87, 2, 'f'), (49, 87, 2, 'q'), (45, 88, 3, 'q'), (51, 89, 2, 'f'), (47, 90, 2, 'q'), (54, 90, 2, 'q'), (44, 91, 2, 'f'), (50, 91, 3, 'q'), (46, 92, 2, 'q'), (53, 92, 1, 'f'), (48, 93, 2, 'f'), (43, 93, 2, 'q'), (52, 94, 2, 'q'), (46, 94, 2, 'f'), (49, 95, 3, 'q'), (55, 95, 1, 'f'), (47, 96, 2, 'f'), (52, 96, 2, 'q'), (50, 97, 2, 'q'), (42, 96, 2, '1'), (46, 98, 2, '1'), (40, 97, 1, '1'), (38, 88, 2, 'q'), (40, 90, 2, 'q'), (37, 92, 2, 'f'), (39, 94, 2, 'q'), (36, 89, 1, 'f'), (58, 88, 1, 'f'), (59, 89, 1, 'f'), (60, 90, 1, 'f'), (57, 92, 1, 'f'), (58, 93, 1, 'f'), (59, 94, 1, 'f'), (73, 97, 2, 'q'), (74, 99, 1, 'q'), (72, 100, 2, '1'), (75, 101, 1, '1')]
LEAP5_HEM = [(28, 87, 'f'), (27, 87, 'k'), (28, 90, 'f'), (27, 90, 'k'), (28, 91, 'f'), (27, 91, 'k'), (29, 89, 'k')]                                                                  # the hem's tatters over the raised knee: single typed cells
G = new(); leg(G, (63, 92), (80, 100), (94, 98), POINT, (92, 98), far=True)                                          # the far leg set back, its knee by the ground, toes dug in
body(G, 10, 38, [(12, -5), (24, -4), (34, -3), (46, -2), (58, -1)], drop=3, tilt=2)
arm(G, (73, 69), (88, 63), (97, 48)); stamp(G, 92, 40, FIST)                                                        # the other arm thrown back
outline(G)
leg(G, (49, 92), (31, 88), (32, 103), FOOT_L, (25, 102))                                                            # the near foot flat, the knee up
outline(G)
for x, y, m, c in LEAP5_CLOTH:
    for i in range(m):
        if G[y][x + i] in '1fq': G[y][x + i] = c
for x, y, c in LEAP5_HEM: G[y][x] = c
arm(G, (30, 69), (19, 81), (17, 99), over=True)                                                                    # the weight on the fist
outline(G)
F = set()                                                                                                           # the ring of flame: it bursts from the fist and runs out both ways along the ground
for foot, tip, w, bend in (((18, 106), (4, 68), 11, 3), ((20, 106), (26, 62), 11, -3), ((14, 107), (0, 82), 10, 2), ((24, 107), (42, 78), 10, -2), ((10, 108), (0, 96), 8, 1), ((34, 108), (54, 90), 9, -1),
                           ((17, 104), (14, 74), 8, 0), ((44, 109), (58, 92), 8, -1), ((54, 109), (66, 95), 7, -1), ((64, 109), (76, 94), 8, -1), ((74, 109), (86, 96), 7, -1), ((84, 109), (96, 95), 8, -1),
                           ((94, 109), (104, 97), 7, -1), ((102, 109), (111, 99), 6, -1), ((6, 109), (0, 103), 5, 0)): tongue(F, foot, tip, w, bend)
for x in range(0, 112):                                                                                             # the ring itself: four rows thick by the fist, three a little further out, two at the edges
    for y in range(107 if 4 <= x <= 44 else 108 if x <= 70 else 109, 111): F.add((x, y))
fire(G, F, True, True)
stamp(G, 12, 100, FIST_DOWN); outline(G)
dots(G, [(8, 78), (30, 70), (44, 82), (2, 84), (96, 94)], '6'); dots(G, [(16, 72), (36, 78), (108, 98)], '4')      # no sparks on the cloth
write(G, 5, 'Ifrit blazing leap 5 of 5: the landing, the weight on the fist and the ring of flame')
print('thigh, shin and upper arm, forearm:', LENGTHS)
