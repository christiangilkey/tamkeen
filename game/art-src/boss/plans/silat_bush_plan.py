"""The Si'lat's bush coming apart, second version: silat_bush_burst_1..6.txt, **80 x 64**, once. Ground row 60, middle
x 40. Run from podcast-studio: python game/art-src/boss/plans/silat_bush_plan.py
The copy was a bush all along. Picture 1 stands where a creature stood: about 60 px wide and 54 tall, with a hint of
the creature she copied (a head with two leafy points at the left, a notch behind it, the back as one round arch,
three stubby feet), in leaves over woven twigs: a bush pretending to be an animal. It
cracks, splits in three with the twigs showing, flies apart, falls, and leaves a small pile of twigs.
Typed: the clump's outline (its spans for every 2 rows), every leaf's kind, place and tone, the cracks, the thick twigs
with a lit upper edge, where each twig is in each picture, the sparks. Leaf shapes: the middle and small ones from
silat_fx_plan.py, the large ones from silat_whirl_plan.py."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'silat_fx_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1. the whirl')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
src = open(os.path.join(HERE, 'silat_whirl_plan.py')).read(); a = src.index('LEAF.update({'); exec(src[a:src.index('})', a) + 2])
W, H = 80, 64
TW_H = ['......OO..........', '.....OXxO.........', '..OOOOXxOOOOOOOO..', '.OXXXXXXXXXXxXXXO.', 'OxxxxxwxxxxxxxxwxO', '.OwwwwwwwwwOOwwwO.', '..OOOOOOOOO..OOO..']
TW_U = ['..........OOO.', '.........OXXxO', '........OXXxwO', '.......OXXxwO.', '..OOO.OXXxwO..', '.OXXxOXXxwO...', '.OxXXXXxwO....', '..OxXXxwO.....', '..OXXxwO......', '.OXXxwO.......', 'OXXxwO........',
        'OXxwO.........', 'OxwO..........', '.OO...........']
TW_N = ['.OOO........', 'OXXxO.......', 'OxXXxO......', '.OxXXxO.....', '..OxXXxO....', '...OxXXxO...', '....OxXXxO..', '.....OxXxwO.', '......OxxwwO', '.......OwwwO', '........OOO.']
TW_Y = ['OOO......OOO', 'OXxO....OXxO', 'OxXxO..OXxwO', '.OxXxOOXxwO.', '..OxXXXxwO..', '...OXXxwO...', '...OXXxwO...', '...OXXxwO...', '...OXxwwO...', '...OxwwwO...', '....OOOO....']
# The clump, for every 2 rows from row 6: a head with two leafy points at the left, a notch behind it, the back as one
# round arch, and three stubby feet with gaps where the ground shows.
CLUMP = [[(17, 19), (27, 29)], [(16, 21), (26, 31)], [(15, 22), (25, 32)], [(14, 23), (24, 33)], [(13, 34), (47, 57)], [(12, 34), (44, 61)], [(11, 34), (42, 64)], [(10, 33), (41, 66)],      # rows 6-21
         [(10, 33), (40, 68)], [(10, 34), (40, 69)], [(10, 70)], [(11, 71)], [(11, 71)], [(12, 71)], [(12, 70)], [(12, 70)], [(13, 69)], [(13, 68)], [(12, 67)], [(12, 66)], [(12, 64)],      # 22-47
         [(13, 63)], [(13, 61)], [(13, 26), (32, 46), (51, 60)], [(14, 25), (33, 45), (52, 59)], [(14, 24), (34, 44), (53, 59)], [(15, 24), (34, 44), (53, 58)]]                              # 48-59
FEET = [(16, 23), (35, 43), (54, 57)]                                                                                                                                    # row 60
B1 = [('LV', 14, 2, 'n'), ('LV', 25, 1, 'p'),                                                                                                                          # the two leafy points
      ('LH', 4, 18, 'n'), ('LU', 12, 12, 'n'), ('H', 20, 16, 'f'), ('LU', 22, 20, 'n'), ('LH', 6, 28, 'n'), ('U', 18, 26, 'p'), ('N', 26, 28, 'f'), ('LH', 8, 38, 'n'), ('LU', 20, 34, 'n'), ('E', 6, 46, 'f'),
      ('LH', 44, 10, 'n'), ('LU', 52, 8, 'p'), ('LF', 58, 14, 'n'), ('LH', 30, 27, 'n'), ('LU', 42, 20, 'n'), ('LF', 60, 22, 'n'), ('N', 50, 22, 'f'), ('LH', 30, 34, 'p'), ('LU', 40, 30, 'n'),
      ('LU', 50, 32, 'n'), ('LF', 62, 32, 'n'), ('N', 34, 40, 'f'), ('LH', 44, 40, 'n'), ('LU', 56, 40, 'n'), ('LF', 58, 46, 'n'),
      ('LH', 10, 46, 'n'), ('LU', 24, 44, 'n'), ('N', 30, 48, 'f'), ('LH', 36, 48, 'p'), ('LU', 46, 48, 'n'), ('H', 12, 54, 'n'), ('LH', 34, 54, 'n'), ('H', 52, 55, 'n'), ('E', 14, 59, 'n'),
      ('E', 36, 59, 'f'), ('s', 56, 57, 'n'), ('U', 18, 50, 'n'), ('G', 4, 34, 'n'), ('U', 66, 26, 'n'), ('N', 40, 13, 'f'), ('U', 30, 8, 'n')]
FILL = [('LH', 16, 30, 'f'), ('LU', 30, 38, 'f'), ('LH', 46, 26, 'f'), ('LU', 58, 28, 'f'), ('LH', 18, 42, 'f'), ('LU', 38, 38, 'f'), ('LH', 48, 44, 'f'), ('LU', 14, 20, 'f'), ('LH', 46, 16, 'f'),
        ('N', 24, 36, 'f'), ('N', 54, 36, 'f'), ('E', 42, 52, 'f'), ('E', 20, 56, 'f')]                                                                               # dark leaves over the largest dark patches
CRACKS = [[(37, 26), (36, 32), (39, 38), (37, 45), (39, 52)], [(11, 41), (20, 42), (29, 40), (37, 42)], [(39, 30), (50, 32), (60, 29), (69, 31)]]
B3 = [('LF', 0, 12, 'n'), ('LU', 6, 0, 'n'), ('N', 20, 4, 'f'), ('LU', 32, 0, 'p'), ('N', 46, 3, 'f'), ('LU', 58, 2, 'n'), ('LH', 66, 10, 'n'), ('G', 2, 28, 'n'), ('LU', 12, 18, 'n'), ('N', 26, 16, 'f'),
      ('LU', 52, 18, 'n'), ('LH', 64, 24, 'n'), ('U', 72, 34, 'p'), ('LF', 0, 42, 'n'), ('U', 10, 36, 'n'), ('N', 16, 46, 'f'), ('LU', 60, 38, 'n'), ('H', 66, 50, 'f'), ('E', 28, 10, 'n'), ('s', 44, 14, 'n'), ('LV', 38, 4, 'n')]
B4 = [('LF', 0, 30, 'n'), ('LU', 4, 14, 'n'), ('N', 18, 16, 'f'), ('LU', 30, 8, 'p'), ('N', 48, 12, 'f'), ('LU', 62, 12, 'n'), ('LH', 66, 28, 'n'), ('G', 2, 48, 'n'), ('LU', 12, 34, 'n'), ('LU', 56, 32, 'n'),
      ('H', 66, 46, 'f'), ('E', 8, 56, 'n'), ('E', 60, 57, 'n'), ('s', 38, 22, 'n'), ('LV', 24, 26, 'n')]
B5 = [('LU', 4, 30, 'n'), ('N', 18, 36, 'f'), ('LU', 60, 28, 'n'), ('LH', 64, 44, 'n'), ('E', 6, 57, 'n'), ('E', 58, 57, 'f'), ('s', 36, 30, 'p'), ('LF', 2, 46, 'n')]
B6 = [('E', 8, 57, 'n'), ('E', 56, 57, 'f'), ('s', 50, 54, 'n'), ('LH', 62, 54, 'n'), ('E', 16, 58, 'f')]
PILE = [(TW_N, 40, 49), (TW_Y, 24, 49), (TW_H, 26, 54), (TW_H, 38, 54)]
def twigs(G, places):
    for shape, x, y in places: stamp(G, x, y, shape)
def line(G, pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x, y = int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n)))
            if G[y][x] != '.': G[y][x] = c
def clump():
    G = new(W, H); twigs(G, [(TW_U, 58, 4), (TW_N, 2, 30)]); mass(G, [s for s in CLUMP for _ in (0, 1)] + [FEET], 6, 3); leaves(G, FILL); leaves(G, B1); outline(G)
    return G
for n in range(1, 7):
    G = new(W, H)
    if n == 1:
        G = clump()
        for pts in CRACKS: line(G, pts, 'O')
        sparks(G, [(72, 14), (4, 10), (74, 44)])
    if n == 2:                                                                  # split in three along the cracks: the head comes off at the notch, the rest parts; the woven twigs show between
        C = clump(); twigs(G, [(TW_U, 36, 12), (TW_N, 24, 18), (TW_Y, 33, 28), (TW_H, 30, 46)])
        for y in range(H):
            for x in range(W):
                if C[y][x] == '.': continue
                dx, dy = (-4, -5) if x < 38 - (y % 3 == 0) and y < 41 + (x % 5 > 2) else (-5, 2) if x < 38 else (6, 1)      # the head comes off at the notch
                if 0 <= x + dx < W and 0 <= y + dy < 62: G[y + dy][x + dx] = C[y][x]
        outline(G); sparks(G, [(40, 6), (76, 24), (3, 26)])
    if n == 3: twigs(G, [(TW_U, 30, 20), (TW_N, 44, 26), (TW_Y, 18, 28), (TW_H, 34, 40)]); leaves(G, B3); sparks(G, [(40, 18), (58, 32), (24, 42)])
    if n == 4: twigs(G, [(TW_U, 34, 32), (TW_N, 44, 40), (TW_Y, 18, 42), (TW_H, 28, 50)]); leaves(G, B4)
    if n == 5: twigs(G, PILE); leaves(G, B5)
    if n == 6: twigs(G, PILE); leaves(G, B6)
    write(G, 'silat_bush_burst_%d' % n, "Si'lat's bush coming apart %d of 6 (80x64, ground row 60, middle x 40)" % n)
    if n == 1:
        xs = [x for y in range(H) for x in range(W) if G[y][x] != '.']; ys = [y for y in range(H) for x in range(W) if G[y][x] != '.']
        print('picture 1 covers x %d-%d, rows %d-%d' % (min(xs), max(xs), min(ys), max(ys)))
print('written')
