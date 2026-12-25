"""The Si'lat's whirl of leaves, second version: silat_leaves_1..8.txt, **96 x 80**, once (0.8 s). Ground row 77, middle
x 48. In pictures 4 and 5 it is solid over 66 x 64 px (x 15-80, rows 13-76), so a 64 px creature is hidden completely.
Run from podcast-studio: python game/art-src/boss/plans/silat_whirl_plan.py
A funnel that turns: a foot, a waist a third of the way up, a wide ragged top that leans left in 4 and right in 5.
Leaves in three sizes: large ones in front (typed here), the middle ones and the small ones from silat_fx_plan.py, dark
slivers behind. The front leaves sit on four bands that rise to the right; the slivers and the dark stripes behind fall
to the right. Two broad pale wind bands wrap the front. Typed: every leaf shape, every leaf's place (BANDS, BETWEEN,
BEHIND, the loose ones), the funnel's outline row by row for 4 and 5, the wind bands corner to corner and their gaps,
how far each picture has climbed, and the lean."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'silat_fx_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1. the whirl')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
LEG['p'] = '#c7dcd0'
W, H = 96, 80
LEAF.update({
    'LH': ['.........OOOO.', '......OOOdeeO.', '...OOOddeedcO.', '.OOdddeeccbO..', 'OdccccccbbOO..', '.OObbbaaOO....', '...OOOOO......'],                                    # large, a shallow rise to the right
    'LU': ['.......OOOO', '......OdeeO', '.....OdeecO', '....OdeedcO', '...OdeedcbO', '..OddedcbO.', '.OdcdccbO..', 'OdccccbO...', 'OccbbbO....', 'ObbaOO.....', '.OOO.......'],   # large, climbing steeply
    'LV': ['...O...', '..OdO..', '..OeO..', '.OdecO.', '.OdecO.', 'OddecbO', 'OddecbO', 'OdcecbO', 'OdcecbO', '.OccbO.', '.OcbbO.', '.ObbaO.', '..OaO..', '...O...'],          # large, upright: going round the edge
    'LF': ['.OOOO.........', '.OeedOOO......', '.OcdeeddOOO...', '..ObcceedddOO.', '..OObbccccccdO', '....OOaabbbOO.', '......OOOOO...'],                                    # large, falling to the right
    'SL': ['OO......', 'OabOO...', '.OObbOO.', '...OabaO', '.....OOO']})                                                                                                       # a dark sliver, falling to the right
# The four front bands, lowest first: each leaf's kind and place when the funnel stands straight.
BANDS = [[('LH', 12, 68), ('LH', 26, 66), ('LH', 40, 64), ('LU', 54, 58), ('LU', 66, 52), ('LV', 78, 44)],
         [('LH', 9, 52), ('LH', 23, 50), ('LH', 37, 48), ('LU', 51, 42), ('LU', 63, 36), ('LV', 77, 28)],
         [('LH', 6, 36), ('LH', 20, 34), ('LH', 34, 32), ('LU', 48, 26), ('LU', 62, 20), ('LV', 76, 12)],
         [('LH', 2, 20), ('LH', 16, 18), ('LH', 30, 16), ('LU', 44, 10), ('LU', 58, 4), ('U', 72, 2)]]
BETWEEN = [[('H', 18, 72), ('E', 34, 73), ('U', 48, 68), ('H', 60, 66), ('U', 72, 60)],
           [('H', 16, 60), ('U', 30, 57), ('H', 44, 56), ('U', 58, 49), ('U', 70, 44)],
           [('H', 13, 44), ('U', 27, 41), ('H', 41, 40), ('U', 55, 33), ('U', 68, 28)],
           [('H', 10, 28), ('U', 24, 25), ('H', 38, 24), ('U', 52, 17), ('U', 66, 12)]]
BEHIND = [('SL', 22, 60), ('SL', 46, 52), ('SL', 62, 62), ('SL', 30, 42), ('SL', 56, 44), ('SL', 72, 36), ('SL', 18, 26), ('SL', 40, 28), ('SL', 66, 26), ('SL', 28, 10), ('SL', 50, 8),
          ('N', 36, 60), ('N', 14, 46), ('N', 64, 44), ('N', 46, 36), ('N', 24, 18), ('N', 58, 26), ('N', 74, 58), ('N', 8, 30), ('N', 38, 6), ('N', 70, 6)]
FOOT5 = [('LH', 18, 70), ('LH', 34, 69), ('LU', 50, 64), ('LU', 64, 58), ('H', 8, 66), ('U', 74, 66)]          # the band that has come up from the ground by picture 5
TOP4 = [('U', 2, 6), ('LU', 85, 20), ('H', 86, 40), ('G', 0, 44), ('s', 90, 8), ('N', 14, 0), ('LU', 22, 0), ('U', 42, 1), ('LV', 62, 0)]      # loose leaves flung off the top
FILL4 = [('U', 76, 14), ('H', 73, 24), ('N', 68, 8), ('U', 78, 30), ('E', 68, 18), ('U', 58, 9), ('U', 76, 62), ('H', 70, 70), ('N', 76, 46)]      # where the lean leaves the body bare
FILL5 = [('U', 12, 14), ('N', 18, 24), ('H', 12, 34), ('U', 14, 46), ('U', 22, 8), ('E', 30, 12), ('H', 13, 58), ('N', 16, 66), ('U', 40, 10)]
TOP5 = [('LU', 84, 0), ('H', 86, 14), ('U', 88, 30), ('G', 0, 28), ('G', 2, 56), ('s', 6, 10), ('LU', 44, 0), ('U', 62, 0), ('LV', 28, 1)]
FUNNEL4 = [[(10, 16), (30, 40)], [(6, 22), (26, 48), (60, 66)], [(3, 54), (58, 72)], [(2, 78)], [(1, 81)], [(2, 82)], [(1, 83)], [(3, 84)], [(2, 85)], [(4, 84)], [(5, 85)], [(6, 84)], [(7, 84)],     # rows 4-29
           [(8, 83)], [(9, 84)], [(10, 83)], [(11, 82)], [(12, 83)], [(12, 82)], [(13, 82)], [(14, 81)], [(13, 82)], [(14, 81)], [(15, 81)], [(14, 80)], [(15, 81)], [(14, 80)], [(15, 81)],   # 30-59
           [(14, 81)], [(13, 82)], [(14, 82)], [(13, 83)], [(12, 82)], [(13, 83)], [(12, 83)], [(13, 82)], [(14, 81)]]                                                                        # 60-77
FUNNEL5 = [[(56, 66), (80, 86)], [(30, 36), (48, 70), (74, 90)], [(24, 38), (42, 93)], [(18, 94)], [(14, 95)], [(13, 94)], [(12, 95)], [(11, 93)], [(10, 94)], [(11, 92)], [(10, 91)], [(11, 90)],
           [(11, 89)], [(12, 88)], [(11, 87)], [(12, 86)], [(13, 85)], [(12, 84)], [(13, 84)], [(13, 83)], [(14, 82)], [(13, 83)], [(14, 82)], [(14, 81)], [(15, 82)], [(14, 81)], [(15, 82)],
           [(14, 81)], [(14, 82)], [(13, 83)], [(13, 82)], [(12, 83)], [(13, 84)], [(12, 83)], [(12, 84)], [(13, 83)], [(14, 82)]]
WIND = [([(6, 64), (20, 67), (36, 66), (52, 62), (68, 54), (84, 44), (90, 38)], [(28, 33), (58, 62)]),             # (corner to corner, the gaps as x ranges)
        ([(1, 32), (14, 35), (30, 34), (46, 30), (62, 23), (78, 14), (88, 6)], [(20, 26), (50, 55), (70, 73)])]
def body(G, rows, phase):
    """The funnel's dark body: its spans for every 2 rows from row 4, typed; dark stripes that fall to the right."""
    for j, spans in enumerate(rows):
        for q in range(2):
            y = 4 + j * 2 + q
            if y > 76: continue
            for a, b in spans:
                for x in range(a, b + 1): G[y][x] = 'b' if ((2 * y - x + phase) // 7) % 4 == 0 else 'aak'[((2 * y - x + phase) // 7) % 3]
def put(G, places, tone, lean=0, up=0, low=99, high=-99):
    """Typed leaves at their typed places; `up` = how far the whirl has climbed, `lean` = how far the top leans (px at the top)."""
    for kind, x, y in places:
        y2 = y - up
        if not (high <= y2 <= low): continue
        x2 = x + lean * max(0, 44 - y2) // 40
        if 0 <= x2 and x2 + len(LEAF[kind][0]) <= W and y2 >= 0 and y2 + len(LEAF[kind]) <= 78: stamp(G, x2, y2, LEAF[kind], TONE[tone])
def wind(G, which, dy, lean=0):
    for k in which:
        pts, gaps = WIND[k]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for x in range(x0, x1):
                if any(a <= x <= b for a, b in gaps): continue
                y = int(round(y0 + (y1 - y0) * (x - x0) / float(x1 - x0))) + dy; x2 = x + lean * max(0, 44 - y) // 40
                near = min([abs(x - a) for a, b in gaps] + [abs(x - b) for a, b in gaps] + [x - pts[0][0], pts[-1][0] - x])
                for q, c in ((-1, 'p'), (0, 'W' if x % 11 < 3 else 'p'), (1, 'e')) if near > 2 else ((0, 'p'),):       # 3 px broad, thinning to 1 px at its ends
                    if 0 <= x2 < W and 0 <= y + q < 77: G[y + q][x2] = c
def flat(*lists): return [p for l in lists for p in l]
L7 = [('LF', 2, 30, 'n'), ('U', 14, 44, 'n'), ('E', 8, 66, 'f'), ('N', 22, 30, 'f'), ('LF', 30, 48, 'p'), ('E', 26, 68, 'n'), ('LV', 42, 50, 'n'), ('N', 48, 32, 'f'), ('U', 54, 60, 'n'), ('LF', 62, 44, 'n'),
      ('E', 66, 70, 'f'), ('U', 74, 34, 'n'), ('H', 82, 58, 'n'), ('s', 90, 46, 'n'), ('E', 16, 74, 'n'), ('E', 50, 74, 'n'), ('s', 38, 72, 'n'), ('LH', 70, 22, 'n'), ('U', 8, 20, 'f')]
L8 = [('E', 6, 74, 'n'), ('E', 24, 74, 'f'), ('LH', 40, 70, 'n'), ('E', 62, 74, 'n'), ('H', 78, 71, 'f'), ('s', 14, 62, 'n'), ('s', 56, 60, 'n'), ('s', 34, 66, 'p'), ('U', 86, 56, 'n')]
for n in range(1, 9):
    G = new(W, H)
    if n == 1:                                                                   # the first band leaves the ground
        put(G, BEHIND, 'f', low=76, high=58); put(G, BETWEEN[0], 'n'); put(G, BANDS[0], 'n', low=76, high=56); sparks(G, [(30, 56), (60, 48)])
    if n == 2:                                                                   # two bands up
        put(G, BEHIND, 'f', high=40); put(G, flat(BETWEEN[0], BETWEEN[1]), 'n'); put(G, flat(BANDS[0], BANDS[1]), 'n'); wind(G, (0,), 0); put(G, [BANDS[0][2], BANDS[1][4]], 'p'); sparks(G, [(20, 36), (70, 20)])
    if n == 3:                                                                   # three bands and the fourth starting: fast
        put(G, BEHIND, 'f', high=12); put(G, flat(*BETWEEN), 'n', high=20); put(G, flat(BANDS[0], BANDS[1], BANDS[2]), 'n'); put(G, BANDS[3][:3], 'n'); wind(G, (0, 1), 0)
        put(G, [BANDS[0][1], BANDS[1][3], BANDS[2][0]], 'p'); sparks(G, [(40, 4), (88, 30)])
    if n == 4:                                                                   # everything covered; the top leans left
        body(G, FUNNEL4, 0); put(G, BEHIND, 'f', -8); put(G, FILL4, 'f'); put(G, flat(*BETWEEN), 'n', -8); wind(G, (0, 1), 0, -8); put(G, flat(*BANDS), 'n', -8)
        put(G, [BANDS[0][2], BANDS[1][0], BANDS[2][3], BANDS[3][1], BANDS[1][4]], 'p', -8); put(G, TOP4, 'n'); sparks(G, [(92, 4), (2, 60), (90, 62)])
    if n == 5:                                                                   # the bands have climbed 8 px, a new one is up from the ground; the top leans right
        body(G, FUNNEL5, 5); put(G, BEHIND, 'f', 8, 8); put(G, FILL5, 'f'); put(G, flat(*BETWEEN), 'n', 8, 8); put(G, [('H', 22, 73), ('U', 40, 68), ('H', 56, 70)], 'n'); wind(G, (0, 1), -8, 8)
        put(G, flat(*BANDS), 'n', 8, 8); put(G, FOOT5, 'n'); put(G, [BANDS[0][4], BANDS[1][1], BANDS[2][2], BANDS[3][4], FOOT5[1]], 'p', 8, 8); put(G, TOP5, 'n'); sparks(G, [(4, 6), (92, 50), (4, 70)])
    if n == 6:                                                                   # it bursts outward from the top; the foot thins
        burst = lambda places: [(k, x + (x - 44) * (60 - min(y, 60)) // 90, y - 10 - (40 - min(y, 40)) // 6) for i, (k, x, y) in enumerate(places) if i % 4 != 1]
        put(G, burst(BEHIND), 'f'); put(G, burst(flat(*BETWEEN)), 'n'); wind(G, (1,), -14, 8); put(G, burst(flat(*BANDS)), 'n'); put(G, burst(TOP5), 'p'); sparks(G, [(48, 10), (10, 30), (86, 26)])
    if n == 7: leaves(G, L7)
    if n == 8: leaves(G, L8)
    wide = [[c for c in r] for r in G]; outline(G)
    for y in range(78, 80):
        for x in range(W): G[y][x] = '.'
    write(G, 'silat_leaves_%d' % n, "Si'lat whirl of leaves %d of 8 (96x80, ground row 77, middle x 48)" % n)
    if n in (4, 5): print('leaves %d: empty pixels inside x 15-80, rows 13-76:' % n, sum(G[y][x] == '.' for y in range(13, 77) for x in range(15, 81)))
