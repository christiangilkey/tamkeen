"""The Si'lat's crest while she knows your attack: silat_crest_1..4.txt, 48 x 32, loops. Ground row 30; the cane breaks
out of the ground at x 41 and arches to the left, toward the player (she faces left).
Run from podcast-studio: python game/art-src/boss/plans/silat_crest_plan.py
A bramble: one thick bent cane with four hooked thorns of unequal height standing along its back, all hooking the same way, like claws
ready to snap; the cane's own end is the last claw. In the look of her sprouts: purple body, her teal below the white
tips. Nothing is mirrored and there is no ring. In the loop the cane sways 1 to 2 px and one hook after another tightens.
Typed: the cane's six joints and its thickness at each (CANE), how far each joint sways in each picture (SWAY), every
hook open and tightened (HOOKS), where each sits on the cane and in which picture it tightens, the broken ground."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'silat_fx_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1. the whirl')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
CANE = [(41, 30), (39, 22), (34, 16), (26, 13), (18, 12), (10, 15), (4, 21)]; THICK = [6, 5, 5, 4, 4, 3, 1]
SWAY = {1: [(0, 0)] * 7, 2: [(0, 0), (0, 0), (0, 0), (-1, 0), (-1, 0), (-1, 0), (-1, 0)], 3: [(0, 0), (0, 0), (-1, 0), (-1, 0), (-2, 1), (-2, 1), (-2, 1)],
        4: [(0, 0), (0, 0), (0, 0), (-1, 0), (-1, 1), (-1, 0), (-1, 0)]}
# Each thorn stands on the cane's back with a broad foot and hooks over to the left at its point (open, tightened).
BIG = (['.OOO......', 'OWWTO.....', 'OWOTLO....', '.O.OLLO...', '...OLMLO..', '....OLMPO.', '....OLMMPO', '...OLMMPPO', '...OLMMPPO'],
       ['..OOO.....', '.OTTLO....', 'OWOOLLO...', 'OWO.OLMO..', '.O..OLMPO.', '....OLMMPO', '....OLMMPO', '...OLMMPPO', '...OLMMPPO'])
MID = (['.OOO....', 'OWWTO...', 'OWOLLO..', '.O.OLMO.', '...OLMPO', '..OLMMPO', '..OLMPPO'], ['..OOO...', '.OTTLO..', 'OWOOLMO.', 'OWO.OMPO', '.O.OLMPO', '..OLMMPO', '..OLMPPO'])
SMALL = (['.OO...', 'OWTO..', 'OOLLO.', '..OLMO', '.OLMPO'], ['..OO..', '.OTLO.', 'OWOLMO', '.O.OMO', '.OLMPO'])
HOOKS = [(MID, 2, (39, 16), 1), (BIG, 3, (32, 10), 2), (SMALL, 4, (22, 10), 3), (MID, 4, (15, 10), 4)]        # (shape, the joint it rides on, where its foot's right end is, the picture in which it tightens)
for n in range(1, 5):
    G = new(48, 32); pts = [(x + a, y + b) for (x, y), (a, b) in zip(CANE, SWAY[n])]; cells = {}
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        L = max(((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5, 1.0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
        if nx + ny > 0: nx, ny = -nx, -ny
        for i in range(int(L * 2) + 2):
            t = i / float(int(L * 2) + 1); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (THICK[k] + (THICK[k + 1] - THICK[k]) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    d2 = (x - cx) ** 2 + (y - cy) ** 2
                    if 0 <= x < 48 and 0 <= y < 31 and d2 <= max(r * r, 0.3) and ((x, y) not in cells or d2 < cells[(x, y)][0]): cells[(x, y)] = (d2, k, t, ((x - cx) * nx + (y - cy) * ny) / max(r, 0.5))
    for (x, y), (d2, k, t, s) in cells.items():
        G[y][x] = 'W' if k == 5 and t > 0.72 else 'T' if k == 5 and t > 0.45 else 'L' if s > 0.55 and k in (1, 2, 3, 4) else 'M' if s > 0.1 else 'P'       # the cane's end is the last claw
    for kx, ky in ((40, 26), (36, 19), (29, 14), (12, 13)):                       # knots
        if G[ky][kx] != '.': G[ky][kx] = 'L'; G[ky + 1][kx] = 'P'
    for shape, joint, (x, y), turn in HOOKS:
        a, b = SWAY[n][joint]; bits = shape[1 if n == turn else 0]
        stamp(G, x + a - len(bits[0]) + 1, y + b - len(bits) + 1, bits)
    outline(G)
    stamp(G, 31, 30, ['.OOOwxOOOOOOOxOOO', '...OO....OO...O..']); stamp(G, 34, 28, ['Ox', '.O']); stamp(G, 45, 28, ['xO', 'O.'])        # the broken ground and two clods
    write(G, 'silat_crest_%d' % n, "Si'lat bramble crest %d of 4 (48x32, ground row 30, the cane rises at x 41 and arches left)" % n)
print('written')
