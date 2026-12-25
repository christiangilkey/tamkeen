"""Ifrit's fall, ON ONE KNEE: ifrit_fall_1..6.txt, 96 x 96, once. Replaces the old fall strip (faint.png), whose legs
shrank to stubs and whose arms stretched. Run from podcast-studio: python game/art-src/boss/plans/ifrit_fall_plan.py
The hub, 2026-12-25: the form passed (ifrit_fall_knee_shapes.py); this is the detail.
  1 stands: open claws, arms a little bent, the fire full
  2 the knees soften and turn inward, he staggers half a step, one shoulder lower
  3 the far knee gives way and the body tips to the right; the far hand reaches for the ground; the fire orange
  4 the knee meets the ground and the far hand catches him; dark orange
  5 kneeling: the near forearm across the raised knee, the hand hanging loose; the head sinks; the last tongues
  6 the same, slumped further, the head on the chest; only embers, the eyes nearly out
HIS SHEET (his standing picture): thigh 18 to 20, shin 13 to 15, upper arm 16, forearm 18, his own grey feet, open
clawed hands; cloth mottled in short dashes (6e2727 with 9e4539 flecks and 45293f shade), a ragged hem over the knee.
The leg build is his leap's landing: near foot flat with the knee up, far knee on the ground, the foot dug in behind.
The laying-out (ifrit_leap_plan.py, ifrit_limbs.py) sets lengths, joints and base tones only. Typed here per picture:
where the body sits, its lean (rows pushed sideways) and its tip (columns pushed down); every joint; the bowed head
of 5 and 6, new; how high the shoulder fire still stands and its tones; every dash, fold and tatter of the cloth;
the knees; the hands. In the 112 px grid used for laying out, his standing picture sits at (8, 16)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else HERE
src = open(os.path.join(HERE, 'ifrit_leap_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1: the crouch')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
LEG['q'] = '#9e4539'; LEG['f'] = '#45293f'; LEG['1'] = '#6e2727'
import ifrit_limbs
ifrit_limbs.CLOTH_N = '1111111ff'; ifrit_limbs.CLOTH_F = '111111fff'; ifrit_limbs.TATTERS = []      # the kit lays the cloth flat here: base tone and shade only; everything else on it is typed below
OPEN_DOWN = OPEN[::-1]                                                           # his open hand hanging, claws down
def hand(G, wrist, far=False):
    shape = [r[::-1] for r in OPEN_DOWN] if far else OPEN_DOWN
    stamp(G, wrist[0] - (5 if far else 7), wrist[1] - 1, shape)
FLAME = set()
def body2(G, ux, uy, bands=(), cols=(), head=None):
    """His own body at (ux, uy), as in the leap, and also tipped: cols = (last column, px down) from the left. The
    cells of the shoulder fire are remembered (FLAME) with their height above the shoulder. head = (drop, tilt) or None."""
    def by(y):
        for last, d in bands:
            if y <= last: return d
        return 0
    def cy(x):
        for last, d in cols:
            if x <= last: return d
        return 0
    ishead = lambda x, y: y <= 13 or (y <= 21 and 39 <= x <= 53)
    isarm = lambda x, y: (x <= 29 and y >= 34) or (x >= 66 and 27 <= y <= 40) or (x >= 76 and y <= 40) or (x >= 74 and y <= 21)
    FLAME.clear()
    for y in range(14, 59):
        for x in range(96):
            c = IDLE[y][x]
            if c == '.' or isarm(x, y) or (y <= 21 and ishead(x, y)): continue
            X, Y = x + ux + by(y), y + uy + cy(x)
            if not ok(X, Y): continue
            G[Y][X] = c
            if c in '34567' and y <= 27 and not 39 <= x <= 53:
                bottom = max(j for j in range(14, 28) if IDLE[j][x] in '34567'); FLAME.add((X, Y, bottom - y, bottom - min(j for j in range(14, 28) if IDLE[j][x] in '34567') + 1))
    if head:
        for y in range(22):
            for x in range(96):
                if IDLE[y][x] != '.' and ishead(x, y) and not isarm(x, y):
                    X, Y = x + ux + by(16), y + uy + head[0] + int(round((46 - x) * head[1] / 10.0)) + cy(46)
                    if ok(X, Y): G[Y][X] = IDLE[y][x]
DIM = {1: {}, 2: {}, 3: {'7': '6', '6': '5', '5': '4'}, 4: {'7': '4', '6': '4', '5': '3', '4': '3', '3': 'q'}, 5: {'7': '3', '6': '3', '5': 'q', '4': 'q', '3': '1'}, 6: {'7': 'q', '6': 'q', '5': '1', '4': '1', '3': 'f'}}
HIGH = {1: 1.0, 2: 1.0, 3: 0.85, 4: 0.6, 5: 0.34, 6: 0.18}                       # how much of each tongue's height still stands
TONGUES = {5: [((26, 48), (24, 42), 4, 1), ((35, 47), (36, 42), 3, -1), ((64, 47), (66, 41), 4, 1), ((73, 48), (76, 43), 3, -1)]}      # the last tongues of 5: foot, tip, thickness, bend (his 96 px frame)
EMBERS = {6: [(24, 49), (30, 48), (36, 48), (63, 48), (70, 48), (77, 49)]}        # the embers of 6, on the charred shoulders
def fire_dies(G, n):
    """The shoulder fire sinks (each column keeps its lower part, so the ragged top stays ragged), and every glowing
    tone in the picture, cracks, eyes and mouth too, goes one step down the list for this picture."""
    if HIGH[n] < 1:
        keep = set()
        for X, Y, up, tall in FLAME:
            if up < max(1.0, tall * HIGH[n]): keep.add((X, Y))
            elif G[Y][X] in '34567': G[Y][X] = '.'
        d = {}; layer = {p for p in keep if any((p[0] + a, p[1] + b) not in keep and G[p[1] + b][p[0] + a] in '.O' for a, b in ((1, 0), (-1, 0), (0, -1)))}; k = 1
        while layer:
            for p in layer: d[p] = k
            layer = {(p[0] + a, p[1] + b) for p in layer for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} & keep - set(d); k += 1
        for p in keep: G[p[1]][p[0]] = '3' if d.get(p, 9) == 1 else '4' if d.get(p, 9) <= 2 else '5' if d.get(p, 9) <= 4 else '6' if d.get(p, 9) <= 6 else '7'
        for x, y in [(x, y) for y in range(S) for x in range(S) if G[y][x] == 'O' and not any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: G[y][x] = '.'      # the old fire's outline goes with it
    F = set()
    for foot, tip, w, bend in TONGUES.get(n, ()): tongue(F, (foot[0] + 8, foot[1] + 16), (tip[0] + 8, tip[1] + 16), w, bend)
    for x, y in EMBERS.get(n, ()):
        if G[y + 16][x + 8] not in '.O': G[y + 16][x + 8] = '7'
    for y in range(S):
        for x in range(S):
            if G[y][x] in DIM[n]: G[y][x] = DIM[n][G[y][x]]
    F = {p for p in F if G[p[1]][p[0]] == '.'}                                   # the last tongues: red at the edge, orange inside, and a glowing root (gold over yellow) where each one stands
    for (x, y) in F: G[y][x] = '3' if any((x + a, y + b) not in F for a, b in ((1, 0), (-1, 0), (0, -1))) else '4'
    for foot, tip, w, bend in TONGUES.get(n, ()):
        fx, fy = foot[0] + 8, foot[1] + 16
        for x, y, c in ((fx, fy, '6'), (fx, fy - 1, '5'), (fx - 1, fy, '5'), (fx + 1, fy, '5')):
            if (x, y) in F: G[y][x] = c
# ---- his head bowed, for 5 and 6 (the hub, 2026-12-25: as wide as in 4, his own thick, curved, ringed horns, the face from a little above).
# ---- The horns are his sheet's, cell for cell. The face is typed new, 17 x 14 like his sheet's head: we look onto a longer forehead, the brow
# ---- is one heavy ridge, the ember eyes (E) sit low under it, the nose's ridge, and the mouth (M) with its four fangs is pushed down to the chin. ----
BOWED = ['....OOOOOOOOO....', '..OOGGLLLGGgkOO..', '.OGGLLLLGGGggkkO.', 'OGGLLLLGGGGggkkkO', 'OGLLLGGGGGgggkkkO', 'OGLLGGGGGggggkkkO', 'OGGGGGGggggkkkkkO', 'OkkkkkkGgkkkkkkkO', 'OGkEEkkGgkEEkkkkO',
         '.OGGgkGLGgkkkkkO.', '..OGggGGggkkkkO..', '..OwwkMMMkwwgO...', '...OkwkkkwkgO....', '....OOOOOOOO.....']
assert all(len(r) == 17 for r in BOWED), [len(r) for r in BOWED]
def bowed(G, cx, top, eye, mouth='1'):
    x0 = cx - 8
    for y in range(11):                                                          # his horns: rows 0 to 10 of his sheet, left of column 40 and right of column 53
        for x in range(20, 69):                                                  # (further right is his raised hand)
            c = IDLE[y][x]
            if c != '.' and ((x <= 40 or x >= 53) if y <= 8 else (x <= 39 or x >= 54)) and ok(x0 + x - 38, top + 1 + y - 9): G[top + 1 + y - 9][x0 + x - 38] = c
    for j, row in enumerate(BOWED):
        for i, c in enumerate(row):
            if c != '.' and ok(x0 + i, top + j): G[top + j][x0 + i] = eye if c == 'E' else mouth if c == 'M' else c
def save(G, n, note):
    outline(G)
    assert all(G[y][x] == '.' for y in range(S) for x in range(S) if not (8 <= x < 104 and 16 <= y < 112)), 'picture %d leaves his 96 px frame' % n
    rows = [''.join(G[y][8:104]) for y in range(16, 112)]; used = sorted({c for r in rows for c in r if c != '.'})
    open(os.path.join(OUT, 'ifrit_fall_%d.txt' % n), 'w', newline='\n').write('\n'.join(['# Ifrit fall on one knee %d of 6: %s' % (n, note), 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + rows) + '\n')
    print(n, note, LENGTHS[:], len(used), 'colours'); del LENGTHS[:]
# ---- the cloth, typed per picture in his 96 px frame. As on his sheet: short level dashes, 9e4539 (q) where the light falls and 45293f (f) in the folds,
# ---- a few 6e2727 (1) flecks inside the shade; two or three fold lines at the hip. Each dash: (x, y, length, tone) ----
KNEEL = [(44, 70, 2, 'q'), (41, 71, 2, 'f'), (47, 71, 2, 'q'), (43, 72, 3, 'q'), (49, 73, 2, 'f'), (45, 74, 2, 'q'), (52, 74, 2, 'q'), (42, 75, 2, 'f'), (48, 75, 3, 'q'), (44, 76, 2, 'q'), (51, 76, 1, 'f'), (46, 77, 2, 'f'),
         (41, 77, 2, 'q'), (50, 78, 2, 'q'), (44, 78, 2, 'f'), (47, 79, 3, 'q'), (53, 79, 1, 'f'), (45, 80, 2, 'f'), (50, 80, 2, 'q'), (48, 81, 2, 'q'), (40, 80, 2, '1'), (44, 82, 2, '1'), (38, 81, 1, '1'),
         (36, 72, 2, 'q'), (38, 74, 2, 'q'), (35, 76, 2, 'f'), (37, 78, 2, 'q'), (34, 73, 1, 'f'),                                                   # nearer the knee
         (56, 72, 1, 'f'), (57, 73, 1, 'f'), (58, 74, 1, 'f'), (55, 76, 1, 'f'), (56, 77, 1, 'f'), (57, 78, 1, 'f'),                                    # two folds where the thigh leaves the hip
         (71, 81, 2, 'q'), (72, 83, 1, 'q'), (70, 84, 2, '1'), (73, 85, 1, '1')]                                                                    # what shows of the far thigh
CLOTH = {2: [(36, 54, 2, 'q'), (41, 55, 3, 'q'), (38, 57, 2, 'f'), (34, 58, 2, 'q'), (42, 58, 1, 'f'), (37, 60, 3, 'q'), (43, 61, 2, 'f'), (35, 62, 1, 'f'), (39, 63, 2, 'q'), (36, 65, 2, 'q'), (41, 66, 3, 'f'), (37, 68, 2, 'q'),
             (43, 68, 1, 'q'), (35, 69, 2, 'f'), (40, 70, 3, 'q'), (38, 72, 2, 'f'), (42, 73, 2, 'q'), (47, 57, 1, '1'), (46, 62, 1, '1'), (47, 67, 1, '1'), (46, 71, 1, '1'),
             (35, 55, 1, 'f'), (36, 56, 1, 'f'), (37, 57, 1, 'f'), (40, 53, 1, 'f'), (41, 54, 1, 'f'),                                               # folds at the hip
             (50, 65, 2, 'q'), (54, 66, 1, 'f'), (51, 68, 2, 'f'), (53, 69, 2, 'q'), (50, 71, 1, 'f'), (52, 72, 3, 'q'), (58, 66, 1, '1'), (59, 70, 1, '1')],
         3: [(40, 61, 2, 'q'), (45, 62, 3, 'q'), (37, 63, 2, 'q'), (48, 64, 2, 'f'), (33, 64, 2, 'q'), (41, 65, 3, 'f'), (30, 66, 2, 'q'), (36, 66, 2, 'q'), (46, 66, 2, 'q'), (39, 67, 2, 'f'), (31, 68, 3, 'q'), (43, 68, 2, 'q'),
             (35, 69, 2, 'f'), (40, 70, 3, 'q'), (32, 70, 2, 'f'), (37, 71, 2, 'q'), (33, 72, 2, 'q'), (36, 73, 2, 'f'), (32, 74, 1, 'q'), (29, 70, 2, '1'), (34, 75, 2, '1'), (42, 73, 2, '1'), (46, 71, 1, '1'),
             (52, 64, 1, 'f'), (53, 65, 1, 'f'), (54, 66, 1, 'f'), (56, 63, 1, 'f'), (57, 64, 1, 'f'),                                               # folds at the hip
             (60, 72, 2, 'q'), (66, 72, 2, 'f'), (63, 73, 3, 'q'), (68, 74, 2, 'q'), (64, 75, 2, 'f'), (66, 76, 2, 'q'), (69, 75, 1, 'f'), (66, 78, 1, 'q'), (57, 74, 2, '1'), (60, 77, 1, '1'), (63, 80, 2, '1')],
         4: [(36, 67, 3, 'q'), (44, 68, 2, 'q'), (39, 69, 2, 'f'), (48, 69, 2, 'q'), (34, 70, 2, 'q'), (42, 70, 3, 'f'), (50, 71, 2, 'q'), (37, 71, 2, 'q'), (45, 72, 2, 'q'), (33, 72, 2, 'f'), (40, 73, 3, 'q'), (52, 73, 1, 'f'),
             (35, 74, 2, 'q'), (47, 74, 2, 'f'), (38, 75, 2, 'f'), (43, 75, 3, 'q'), (51, 75, 2, 'q'), (36, 76, 2, 'q'), (46, 76, 2, 'f'), (42, 77, 2, 'q'), (49, 77, 2, 'f'), (36, 78, 2, '1'), (44, 79, 2, '1'),
             (55, 69, 1, 'f'), (56, 70, 1, 'f'), (57, 71, 1, 'f'), (54, 73, 1, 'f'), (55, 74, 1, 'f'),                                               # folds at the hip
             (74, 80, 2, 'q'), (75, 82, 1, 'q'), (73, 83, 2, '1')],
         5: KNEEL, 6: KNEEL}
# ---- the raised knee, bare under the cloth: its cap catches the light; the hem ends raggedly on it, a little further along in one row than the next, with its shadow (k) on the skin ----
KNEE = [(68, 27, 'LGGgk'), (69, 26, 'LLGGgkk'), (70, 26, 'GLLGgk'), (71, 26, 'GLGgk'), (72, 26, 'GGGggkk'), (73, 26, 'GGggkk'), (74, 26, 'GGgkk'), (75, 26, 'Gggkkkk'), (76, 26, 'Ggkkkk')]
HEM = {2: [(37, 78, 'f'), (40, 79, 'f'), (41, 79, 'f'), (43, 78, 'f'), (53, 78, 'f'), (56, 79, 'f'), (57, 79, 'f'), (60, 78, 'f')],      # the hem's tatters over each knee
       3: [(25, 69, 'f'), (24, 70, 'f'), (25, 72, 'f'), (24, 73, 'f'), (26, 76, 'f'), (27, 77, 'f')]}
for n in (4, 5, 6): HEM[n] = [(x0 + i, y, c) for y, x0, row in KNEE for i, c in enumerate(row)]
HEM = {}
def cloth(G, n):
    for x, y, m, c in CLOTH.get(n, ()):                                           # a dash: where it starts, how long, its tone; it only lies on cloth
        for i in range(m):
            if G[y + 16][x + 8 + i] in '1fq': G[y + 16][x + 8 + i] = c
    for x, y, c in HEM.get(n, ()): G[y + 16][x + 8] = c                           # the hem's tatters, the knee under it, the folds' ends: single typed cells
# ---------------------------------------------------------------- 1: stands
G = new(); body2(G, 8, 16, head=(0, 0)); fire_dies(G, 1)
for y in range(59, 94):                                                          # he still stands: legs, cloth and feet are his sheet's own
    for x in range(30, 66):
        if IDLE[y][x] != '.': G[y + 16][x + 8] = IDLE[y][x]
arm(G, (74, 47), (81, 61), (78, 79)); hand(G, (78, 79), far=True); outline(G)
arm(G, (31, 47), (25, 62), (28, 79), over=True); hand(G, (28, 79)); save(G, 1, 'stands, open claws, the fire full')
# ---------------------------------------------------------------- 2: the knees soften, he staggers
G = new(); leg(G, (64, 76), (64, 91), (68, 103), FOOT_R, (62, 102), far=True); body2(G, 9, 21, [(20, 2), (40, 1)], [(28, -1), (62, 0), (95, 2)], head=(1, -2)); fire_dies(G, 2)
arm(G, (76, 54), (83, 68), (81, 86)); hand(G, (81, 86), far=True); outline(G)
leg(G, (48, 75), (47, 91), (44, 103), FOOT_L, (37, 102)); outline(G); cloth(G, 2)
arm(G, (33, 51), (22, 62), (17, 80), over=True); hand(G, (17, 80)); save(G, 2, 'the knees soften and turn inward, half a step, one shoulder lower')
# ---------------------------------------------------------------- 3: the far knee gives way
G = new(); leg(G, (66, 84), (78, 95), (93, 98), POINT, (91, 98), far=True); body2(G, 12, 28, [(20, 3), (40, 2), (52, 1)], [(28, -2), (46, -1), (62, 0), (78, 2), (95, 3)], head=(2, -3)); fire_dies(G, 3)
arm(G, (81, 62), (90, 75), (85, 92)); hand(G, (85, 92), far=True); outline(G)
leg(G, (52, 82), (36, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 3)
arm(G, (37, 57), (23, 66), (17, 83), over=True); hand(G, (17, 83)); save(G, 3, 'the far knee gives way, the body tips to the right')
# ---------------------------------------------------------------- 4: the knee meets the ground
G = new(); leg(G, (69, 91), (81, 100), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 36, [(12, 2), (30, 1)], [(28, -1), (62, 0), (95, 2)], head=(4, -2)); fire_dies(G, 4)
outline(G)
leg(G, (55, 90), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 4)
arm(G, (82, 69), (88, 84), (74, 96), over=True); hand(G, (74, 96), far=True); outline(G)
arm(G, (39, 66), (26, 75), (24, 93), over=True); hand(G, (24, 93)); save(G, 4, 'the knee meets the ground, the far hand catches him')
# ---------------------------------------------------------------- 5: kneeling, the head sinks
G = new(); leg(G, (69, 93), (81, 101), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 39, [(12, -3), (30, -2), (46, -1)]); fire_dies(G, 5); bowed(G, 59, 50, '4', '1')
outline(G)
leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 5)
arm(G, (79, 70), (87, 84), (73, 96), over=True); hand(G, (73, 96), far=True); outline(G)
arm(G, (36, 70), (28, 82), (45, 85), over=True); hand(G, (46, 86)); save(G, 5, 'kneeling, the forearm across the raised knee, the head sinks')
# ---------------------------------------------------------------- 6: slumped, embers
G = new(); leg(G, (69, 93), (81, 101), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 39, [(12, -5), (30, -3), (46, -1)]); fire_dies(G, 6); bowed(G, 58, 53, 'q', 'f')
outline(G)
leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 6)
arm(G, (78, 71), (87, 84), (73, 96), over=True); hand(G, (73, 96), far=True); outline(G)
arm(G, (35, 71), (28, 83), (45, 86), over=True); hand(G, (46, 87)); save(G, 6, 'slumped, the head on the chest, only embers')
