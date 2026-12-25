"""The Si'lat's crest while she knows your attack, third version: silat_crest_1..4.txt, **48 x 40**, loops. Ground
row 38. Run from podcast-studio: python game/art-src/boss/plans/silat_crest_plan.py
A small thicket that stands in your way: three thin canes (3 px) out of the ground at x 7, 23 and 38, each bent
differently: a tangled tuft, wide at the bottom, with three unequal ends pointing three ways. The left cane crosses
the middle one low down, at a slant. The middle one is the tallest (34 px). No letter may be read in the outline. Straight sharp thorns like a rose's stand alternately on both sides of each cane, broad at the foot, pointed
at the tip. A cane ends in a thorn or in a pair of small leaves. A few small dark green leaves with a purple edge.
Her teal sits on six thorn tips; they light up one after another in the loop with a 3 px glint (white middle, teal arms): that is the "she knows this
attack" signal. The canes creak 1 px against each other. Not symmetrical; no ring, no arch, no upright cross.
Typed: each cane's joints (CANES) and how far each joint creaks in each picture (CREAK); every thorn (which cane, how
far along it, which side, how long, how much it leans toward the tip); the six bright tips and the picture in which
each lights; every leaf's shape and place; the broken ground."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'silat_fx_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1. the whirl')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
W, H = 48, 40
CANES = [[(6, 38), (11, 34), (17, 31), (23, 26), (27, 23), (30, 24), (31, 28)],   # left: climbs across the middle cane low down, arches, and dips its tip on the right
         [(23, 38), (22, 30), (19, 22), (17, 13), (18, 5)],                     # middle: leans left; the tallest
         [(40, 38), (38, 31), (39, 24), (41, 17), (44, 13), (46, 14), (46, 18)]]          # right: bends strongly outward, its tip hanging over
CREAK = {1: [(0,) * 7, (0,) * 5, (0,) * 7], 2: [(0, 0, 0, 0, 1, 1, 1), (0,) * 5, (0, 0, 0, -1, -1, -1, -1)], 3: [(0, 0, 0, 0, 1, 1, 1), (0, 0, -1, -1, -1), (0,) * 7],
         4: [(0,) * 7, (0, 0, -1, -1, -1), (0, 0, 0, -1, -1, -1, -1)]}                # px sideways for each joint
# (cane, how far along it 0-1, side +1/-1, length, lean toward the tip, bright tip number or 0)
THORNS = [(0, 0.12, 1, 4, 1, 0), (0, 0.26, -1, 5, 1, 1), (0, 0.4, 1, 4, 1, 0), (0, 0.55, -1, 4, 1, 0), (0, 0.7, 1, 5, 1, 4), (0, 0.86, -1, 3, 1, 0), (0, 1.0, 0, 4, 0, 0),
          (1, 0.1, -1, 4, 1, 0), (1, 0.22, 1, 4, 1, 0), (1, 0.36, -1, 5, 1, 2), (1, 0.5, 1, 4, 1, 0), (1, 0.64, -1, 4, 1, 0), (1, 0.78, 1, 5, 1, 5), (1, 0.9, -1, 3, 1, 0),
          (2, 0.14, 1, 4, 1, 0), (2, 0.3, -1, 4, 1, 0), (2, 0.46, 1, 5, 1, 3), (2, 0.62, -1, 4, 1, 0), (2, 0.8, 1, 4, 1, 6), (2, 1.0, 0, 4, 0, 0)]
LIGHTS = {1: (1, 5), 2: (2, 6), 3: (3,), 4: (4,)}                                # which bright tips are white in each picture
LEAFLET = {'a': ['.MM..', 'MbaM.', 'MaaaM', '.MaM.', '..M..'], 'b': ['..MM.', '.MabM', 'MaaaM', '.MaM.', '..M..'], 'c': ['.MMM.', 'MbaaM', '.MMM.']}       # small dark green leaves with a purple edge
LEAVES = [('a', 12, 1), ('b', 17, 0), ('c', 1, 32), ('a', 30, 31), ('b', 10, 22), ('c', 42, 30)]   # the first two are the pair that ends the middle cane (they ride on its tip)
def along(pts, f):
    seg = [max(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5, 1.0) for a, b in zip(pts, pts[1:])]; want = f * sum(seg); k = 0
    while k < len(seg) - 1 and want > seg[k]: want -= seg[k]; k += 1
    t = min(1.0, want / seg[k]); (x0, y0), (x1, y1) = pts[k], pts[k + 1]
    return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (x1 - x0) / seg[k], (y1 - y0) / seg[k]
for n in range(1, 5):
    G = new(W, H); canes = [[(x + d, y) for (x, y), d in zip(c, CREAK[n][i])] for i, c in enumerate(CANES)]
    glints = []
    for i in (2, 1, 0):                                                          # the right cane is behind, the left one in front
        cells = {}; pts = canes[i]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = max(((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5, 1.0); nx, ny = -(y1 - y0) / L, (x1 - x0) / L
            if nx + ny > 0: nx, ny = -nx, -ny
            for q in range(int(L * 2) + 2):
                t = q / float(int(L * 2) + 1); cx, cy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                for y in range(int(cy - 2), int(cy + 3)):
                    for x in range(int(cx - 2), int(cx + 3)):
                        if 0 <= x < W and 0 <= y < 39 and (x - cx) ** 2 + (y - cy) ** 2 <= 2.0: cells[(x, y)] = (x - cx) * nx + (y - cy) * ny
        thorn = {}
        for c, f, side, length, lean, tip in THORNS:
            if c != i: continue
            x, y, ux, uy = along(pts, f); dx, dy = (ux, uy) if side == 0 else (-uy * side + ux * lean * 0.5, ux * side + uy * lean * 0.5); m = (dx * dx + dy * dy) ** 0.5; dx, dy = dx / m, dy / m
            for q in range(length * 2 + 1):
                t = q / float(length * 2); cx, cy = x + dx * (1.2 + (length + 1) * t), y + dy * (1.2 + (length + 1) * t); r = 1.1 * (1 - t) ** 1.5 + 0.2
                last = t > 0.72
                if q == length * 2 and tip in LIGHTS[n]: glints.append((int(round(cx)), int(round(cy))))
                for yy in range(int(cy - 2), int(cy + 3)):
                    for xx in range(int(cx - 2), int(cx + 3)):
                        if 0 <= xx < W and 0 <= yy < 39 and (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r and (xx, yy) not in cells:
                            thorn[(xx, yy)] = ('W' if tip in LIGHTS[n] else 'T') if tip and last else 'T' if tip and tip in LIGHTS[n] and t > 0.45 else 'M' if (xx - cx) + (yy - cy) < 0.5 else 'P'
        ring = {(x + a, y + b) for (x, y) in list(cells) + list(thorn) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} - set(cells) - set(thorn)
        for x, y in ring:                                                        # each cane has its own dark line, so where two cross you can see which is in front
            if 0 <= x < W and 0 <= y < H: G[y][x] = 'O'
        for (x, y), s in cells.items(): G[y][x] = 'L' if s > 0.9 and (x + y) % 7 == 0 else 'M' if s > 0.3 else 'P'
        for (x, y), c in thorn.items(): G[y][x] = c
    for gx, gy in glints:                                                        # the signal: a 3 px glint on the lit thorn, white in the middle, teal arms
        for a, b, c in ((0, -1, 'T'), (-1, 0, 'T'), (1, 0, 'T'), (0, 1, 'T'), (0, 0, 'W')):
            if 0 <= gx + a < W and 0 <= gy + b < H: G[gy + b][gx + a] = c
    tipx = canes[1][-1][0] - CANES[1][-1][0]
    for k, (kind, x, y) in enumerate(LEAVES):
        ring = new(W, H); stamp(ring, x + (tipx if k < 2 else 0), y, LEAFLET[kind]); outline(ring)
        for yy in range(H):
            for xx in range(W):
                if ring[yy][xx] != '.' and (ring[yy][xx] != 'O' or G[yy][xx] == '.'): G[yy][xx] = ring[yy][xx]
    stamp(G, 1, 38, ['.OOOwxOOOO', '...OO.....']); stamp(G, 18, 38, ['.OOxOOOOwO.', '....OO.....']); stamp(G, 35, 38, ['.OOOOwOOxOO', '.....OO....'])      # the broken ground at each foot
    write(G, 'silat_crest_%d' % n, "Si'lat crest, a thicket of three canes, %d of 4 (48x40, ground row 38, feet at x 6, 23, 40)" % n)
print('written')
