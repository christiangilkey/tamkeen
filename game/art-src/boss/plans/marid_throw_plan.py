"""The Marid throwing a rod: marid_throw_1..5.txt, **128 x 96** (wider than his 96 px pictures: his arm's length and the
spear need the room). His own pictures sit 16 columns in: the lamp at x 19-64, his spot at (64, 90) where the 96 px
pictures have (48, 90). Run from podcast-studio: python game/art-src/boss/plans/marid_throw_plan.py
Each picture starts from one of his finished pictures, so face, sash, lamp and left arm are his own, pixel for pixel
(helpers from marid_struck_throw_plan.py). Typed here:
  THE RIGHT ARM, new in every picture, built like his left: a round shoulder cap over the upper arm, biceps and triceps as
      two planes with a crease between, a clear narrowing at the elbow with a dark notch inside the bend, a forearm that
      swells and thins to the wrist, the gold bracelet. Typed: the five places (shoulder, biceps, elbow, forearm, wrist),
      the thickness at each (11, 13, 8, 10, 6), and the tone of every plane (PLANES): light 4d9be6 with some 8fd3ff,
      middle 4d65b4, shade 484a77, cut on the slant so they sit as facets and not as stripes along the arm.
  THE ROD, a long spear in every picture: upright with its ball and point above his fist and pole and foot below (1),
      slanted at arm's length with pole showing on both sides of the fist (2), level over his shoulder with pole behind
      the fist too (3). Upright it is the level's own rod; slanted and level it is typed here.
  his lean in every picture (bands of rows pushed sideways), the fists, the open hand, sparks and sweep lines.
  1 he bends to a rod standing beside him and grips it at the middle, arm out to the side
  2 heaves it up at arm's length, slanted, earth falling from its end
  3 THE WARNING (held): leaning back, the spear level over his shoulder, crackling at its ball, the elbow up and back
  4 thrown: his body flung forward over the lamp, the shoulder rolled forward over his jaw, the forearm at the target,
    hand open; the rod is the code's flying rod from about (22, 45)
  5 he settles, hand back on the hip (his own picture)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'marid_struck_throw_plan.py')).read()
exec(src[src.index('import os'):src.index('SPIKES_FULL = ')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
W = 128
ok = lambda x, y: 0 <= x < W and 0 <= y < 96
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(HERE, name + '.txt'), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE %d 96' % W] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, len(used), 'colours')
def wide(src, erase_fx=None, no_shoulder=False):
    """His finished picture set 16 columns into the 128 px frame, the right arm below the shoulder taken out."""
    G, dx, dy = start(src, erase_fx); no_right_arm(G, dx, dy)
    if no_shoulder:                                                             # picture 4: the shoulder itself comes forward, so it goes from here
        for y in range(96):
            for x in range(96):
                if x - dx >= 79 and 33 <= y - dy <= 42: G[y][x] = '.'
        tidy(G, (76 + dx, 33 + dy, 95, 43 + dy))
    return [['.'] * 16 + r + ['.'] * 16 for r in G], dx, dy
def lean(G, bands):
    def by(y):
        for last, d in bands:
            if y <= last: return d
        return 0
    for y in range(72):
        d = by(y)
        if not d: continue
        row = G[y][:]; G[y] = ['.'] * W
        for x in range(W):
            if row[x] != '.' and ok(x + d, y): G[y][x + d] = row[x]
def outline(G):
    for x, y in [(x, y) for y in range(96) for x in range(W) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'

# The tone of every plane of the arm. Each row: (from, to along that part of the arm, lit side, shade side); the cut
# between two planes runs on the slant. Lit side = the side turned to the top left.
PLANES = {'upper': [(0.0, 0.38, '4', '3'), (0.38, 0.72, '5', '3'), (0.72, 1.01, '4', '2')],
          'fore': [(0.0, 0.3, '5', '3'), (0.3, 0.62, '4', '3'), (0.62, 1.01, '4', '2')]}
def arm(G, S, B, E, F, Wr, widths=(11, 13, 8, 10, 6), front=False):
    pts = [S, B, E, F, Wr]; cells = {}
    seglen = [max(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5, 1.0) for a, b in zip(pts, pts[1:])]
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        ux, uy = (x1 - x0) / seglen[k], (y1 - y0) / seglen[k]; nx, ny = -uy, ux
        if nx + ny > 0: nx, ny = -nx, -ny                                       # the normal that points to the top left
        n = int(seglen[k] * 2) + 1
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (widths[k] + (widths[k + 1] - widths[k]) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    d2 = (x - cx) ** 2 + (y - cy) ** 2
                    if ok(x, y) and d2 <= r * r and ((x, y) not in cells or d2 < cells[(x, y)][0]):
                        part = 'upper' if k < 2 else 'fore'
                        u = ((seglen[0] if k == 1 else 0) + seglen[k] * t) / (seglen[0] + seglen[1]) if k < 2 else ((seglen[2] if k == 3 else 0) + seglen[k] * t) / (seglen[2] + seglen[3])
                        cells[(x, y)] = (d2, part, u, ((x - cx) * nx + (y - cy) * ny) / r)
    for (x, y), (d2, part, u, s) in cells.items():
        v = u + 0.16 * s                                                        # the slanted cut
        lit, shade = next((a, b) for lo, hi, a, b in PLANES[part] if lo <= max(0.0, min(1.0, v)) < hi)
        c = lit if s > 0.02 else shade
        if c == '5' and s < 0.4: c = '4'                                        # the highlight only on the plane's crown
        if part == 'upper' and abs(s) < 0.13 and 0.25 < u < 0.92: c = '2'       # the crease between biceps and triceps
        if s < -0.72: c = '2' if c != '2' else '1'                              # the underside's dark edge
        if part == 'fore' and 0.72 <= u <= 0.9: c = 'Y' if s > 0.35 else 'q' if s < -0.4 else 'y'     # the bracelet
        G[y][x] = c
    r = widths[0] / 2.0 + 0.4                                                   # the shoulder cap, round, over the upper arm
    for y in range(int(S[1] - r - 2), int(S[1] + r + 3)):
        for x in range(int(S[0] - r - 2), int(S[0] + r + 3)):
            d = ((x - S[0]) ** 2 + (y - S[1]) ** 2) ** 0.5
            if not ok(x, y): continue
            if d <= r:
                a = (x - S[0]) + (y - S[1])
                G[y][x] = '5' if a < -r * 1.05 else '4' if a < -r * 0.1 else '3' if a < r * 0.9 else '2'; cells[(x, y)] = (0, 'cap', 0, 0)
            elif d <= r + 1.2 and (x, y) in cells and cells[(x, y)][1] == 'upper': G[y][x] = '2'     # its shadow on the arm
    ix, iy = (S[0] - E[0]) + (Wr[0] - E[0]), (S[1] - E[1]) + (Wr[1] - E[1]); m = max((ix * ix + iy * iy) ** 0.5, 1.0); ix, iy = ix / m, iy / m
    for k, c in ((widths[2] / 2.0 - 0.3, 'O'), (widths[2] / 2.0 - 1.3, 'O'), (widths[2] / 2.0 - 2.3, '1')):     # the dark notch inside the bend of the elbow
        x, y = int(round(E[0] + ix * k)), int(round(E[1] + iy * k))
        if (x, y) in cells: G[y][x] = c
    if front:                                                                   # where it crosses his body, its own outline
        for (x, y) in list(cells):
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = (x + a, y + b)
                if p not in cells and ok(*p) and G[p[1]][p[0]] != '.': G[p[1]][p[0]] = 'O'
def rod_slant(G, tail, tip):
    """The rod held slanted: typed end and point. Pole light on its upper left, dark on the other side; its ball a little
    behind the point; a collar a third of the way up."""
    (x0, y0), (x1, y1) = tail, tip; n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2); cells = {}
    for i in range(n + 1):
        t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t
        x, y = int(round(cx)), int(round(cy))
        if t > 0.9: cells[(x, y)] = 'l'                                          # the point
        else:
            cells[(x, y)] = 'l' if 0.33 < t < 0.37 else 'z' if abs(t - 0.6) < 0.015 else 'i'
            cells.setdefault((x + 1, y), 'j')
    for (x, y), c in cells.items():
        if ok(x, y): G[y][x] = c
    for (x, y) in cells:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if ok(x + a, y + b) and (x + a, y + b) not in cells and G[y + b][x + a] == '.': G[y + b][x + a] = 'O'
    bx, by = int(round(x0 + (x1 - x0) * 0.8)), int(round(y0 + (y1 - y0) * 0.8))
    stamp(G, bx - 3, by - 3, ['..OOOO..', '.O5443O.', 'O54433O.', 'O443322O', 'O433221O', '.O3221O.', '..OOOO..'])
COLS_LONG = COLS[:-2] + [(8, '.OijO.'), (1, '.OjjO.'), (1, '..OO..')]         # the level rod with four more columns of pole behind the hand

# ---------------------------------------------------------------- 1: grips it at the middle
G, dx, dy = wide(('idle', 0))
lean(G, [(22, 3), (34, 2), (46, 1)])
arm(G, (101, 40), (106, 47), (110, 56), (112, 62), (113, 69)); outline(G)
stamp(G, 106, 48, ROD); stamp(G, 108, 69, FIST_UP)
write(G, 'marid_throw_1', 'Marid throw 1 of 5: grips a rod at its middle (128x96; the rod stands at x 106-121, ground row 95)')
# ---------------------------------------------------------------- 2: heaved up at arm's length, slanted
G, dx, dy = wide(('attack', 2), (0, 0, 21, 22))
rod_slant(G, (126, 39), (104, 1))
dots(G, [(124, 43), (121, 46), (126, 48), (123, 52), (119, 50), (125, 56)], 'x'); dots(G, [(122, 42), (126, 45)], 'j')   # earth falling from its end
arm(G, (98, 45), (104, 41), (110, 36), (113, 30), (115, 25)); outline(G); stamp(G, 110, 16, FIST_UP)
write(G, 'marid_throw_2', 'Marid throw 2 of 5: heaves it up (128x96)')
# ---------------------------------------------------------------- 3: the warning
G, dx, dy = wide(('attack', 3), (0, 0, 22, 19))
lean(G, [(30, 3), (44, 2), (56, 1)])
arm(G, (98, 50), (105, 42), (111, 33), (104, 24), (93, 13)); outline(G)
COLS[:] = COLS_LONG; rod_level(G, 62, 3, 3); stamp(G, 84, 2, FIST_LEVEL)
bolts(G, ([(71, 7), (68, 2), (70, 0)], [(73, 7), (77, 3), (76, 0)], [(70, 9), (65, 6), (62, 8)], [(70, 11), (66, 14), (63, 12)], [(74, 11), (78, 14), (81, 13)], [(75, 8), (79, 6)]))
dots(G, [(71, 8), (72, 8), (72, 9), (71, 9)], 'W'); dots(G, [(60, 4), (82, 2), (61, 13)], 'Y')
write(G, 'marid_throw_3', 'Marid throw 3 of 5: THE WARNING, wound back (128x96)')
# ---------------------------------------------------------------- 4: thrown
# He springs up and forward out of the wind-back: this starts from the attack picture in which his left hand is up by his
# face, so the thrown arm has the space in front of his chest to itself.
G, dx, dy = wide(('attack', 0), (12, 2, 31, 13), True)
lean(G, [(30, -5), (40, -4), (50, -3), (58, -2), (64, -1)]); outline(G)
arm(G, (66, 35), (60, 38), (54, 41), (48, 43), (41, 45), front=True); stamp(G, 23, 39, OPEN)
for pts in ([(110, 8), (104, 18), (94, 26), (80, 31)], [(116, 20), (110, 30), (100, 36)], [(102, 6), (94, 15)]): run(G, pts, 'W')     # the sweep of the arm
for pts in ([(19, 41), (10, 40)], [(18, 45), (7, 45)], [(20, 49), (12, 50)]): run(G, pts, 'W')                                # where the rod left his hand
write(G, 'marid_throw_4', 'Marid throw 4 of 5: thrown (128x96; the flying rod starts at about (22, 45))')
# ---------------------------------------------------------------- 5: settles (his own picture)
G, dx, dy = start(('attack', 5), (0, 0, 22, 14))
G = [['.'] * 16 + r + ['.'] * 16 for r in G]
write(G, 'marid_throw_5', 'Marid throw 5 of 5: settles (128x96)')
