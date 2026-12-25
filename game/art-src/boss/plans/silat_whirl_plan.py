"""The Si'lat's whirl of leaves, third version: silat_leaves_1..8.txt, **96 x 80**, once (0.8 s). Ground row 77, middle
x 48. Run from podcast-studio: python game/art-src/boss/plans/silat_whirl_plan.py
A true funnel with no solid body (the code does not draw the creature during pictures 4 and 5): a foot about 20 px
wide, a waist of about 32, a ragged top of 80 to 88, bent like a tail of smoke, to the left in 4 and to the right in 5.
Leaves in three sizes: large ones in front (typed here), the middle and small ones from silat_fx_plan.py, dark slivers
behind. The front leaves sit on four bands that rise to the right; the slivers fall to the right. Two broad pale wind
bands wrap the front. Typed: every leaf shape; every leaf's place as it would sit in a straight column (BANDS, BETWEEN,
BEHIND, CORE, the loose ones); the funnel's half width and its middle line at seven heights for each picture (FUNNEL,
BENT); the wind bands corner to corner and their gaps; how far each picture has climbed. The script squeezes the typed
places toward the middle line by the typed width, and leaves out a leaf that would land on the one before it."""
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
CORE = [('SL', 28, 66), ('SL', 52, 68), ('SL', 38, 54), ('SL', 64, 52), ('SL', 24, 50), ('SL', 44, 40), ('SL', 60, 34), ('SL', 26, 34), ('SL', 34, 20), ('SL', 56, 16), ('SL', 12, 12), ('SL', 74, 22),
        ('E', 30, 62), ('E', 50, 58), ('E', 40, 46), ('E', 22, 40), ('E', 62, 40), ('E', 46, 22), ('E', 20, 22), ('E', 70, 14), ('s', 44, 72), ('s', 34, 70), ('s', 54, 74), ('s', 40, 62), ('s', 48, 52)]   # the dense middle
FOOT5 = [('LH', 18, 70), ('LH', 34, 69), ('LU', 50, 64), ('LU', 64, 58), ('H', 8, 66), ('U', 74, 66)]          # the band that has come up from the ground by picture 5
TOP4 = [('LU', 0, 8), ('LH', 4, 26), ('G', 0, 40), ('LU', 82, 10), ('H', 84, 30), ('s', 90, 4), ('N', 10, 0), ('LF', 70, 0), ('U', 86, 46), ('G', 8, 56)]      # loose large leaves flung outward
TOP5 = [('LU', 84, 2), ('LH', 80, 22), ('H', 86, 40), ('LF', 2, 12), ('G', 0, 30), ('s', 4, 4), ('U', 78, 0), ('LU', 14, 0), ('G', 6, 48), ('U', 84, 56)]
ROWS = [4, 16, 28, 40, 52, 64, 76]
FUNNEL = [43, 41, 34, 24, 16, 12, 10]                                            # half width at those rows: top 86, waist 32, foot 20
GATHER = [43, 43, 40, 34, 28, 24, 22]                                            # picture 3: already drawing in
BENT = {3: [46, 46, 47, 48, 48, 48, 48], 4: [30, 33, 38, 43, 47, 49, 48], 5: [66, 63, 58, 53, 49, 47, 48]}   # the middle line at those rows
WIND = [([(6, 64), (20, 67), (36, 66), (52, 62), (68, 54), (84, 44), (90, 38)], [(28, 33), (58, 62)]),             # (corner to corner, the gaps as x ranges)
        ([(1, 32), (14, 35), (30, 34), (46, 30), (62, 23), (78, 14), (88, 6)], [(20, 26), (50, 55), (70, 73)])]
def at(table, y):
    y = max(4, min(76, y)); k = min(5, (y - 4) // 12); t = (y - ROWS[k]) / 12.0
    return table[k] + (table[k + 1] - table[k]) * t
def squeeze(x, y, shape):
    """Where a place typed for the straight column lands in the funnel (shape = (widths, middle line) or None)."""
    if not shape: return x
    return int(round(at(shape[1], y) + (x - 45) * at(shape[0], y) / 43.0))
def put(G, places, tone, shape=None, up=0, low=99, high=-99, gap=0):
    last = {}
    for kind, x, y in places:
        y2 = y - up
        if not (high <= y2 <= low): continue
        w = len(LEAF[kind][0]); x2 = squeeze(x + w // 2, y2 + len(LEAF[kind]) // 2, shape) - w // 2
        if gap and any(abs(x2 - px) < gap and abs(y2 - py) < 7 for px, py in last): continue     # it would land on the one before
        last[(x2, y2)] = 1
        if 0 <= x2 and x2 + w <= W and y2 >= 0 and y2 + len(LEAF[kind]) <= 78: stamp(G, x2, y2, LEAF[kind], TONE[tone])
def wind(G, which, dy, shape=None):
    for k in which:
        pts, gaps = WIND[k]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for x in range(x0, x1):
                if any(a <= x <= b for a, b in gaps): continue
                y = int(round(y0 + (y1 - y0) * (x - x0) / float(x1 - x0))) + dy; x2 = squeeze(x, y, shape)
                near = min([abs(x - a) for a, b in gaps] + [abs(x - b) for a, b in gaps] + [x - pts[0][0], pts[-1][0] - x])
                for q, c in ((-1, 'p'), (0, 'W' if x % 11 < 3 and not shape else 'p'), (1, 'e' if not shape else 'p')) if near > 2 else ((0, 'p'),):       # 3 px broad, thinning to 1 px at its ends
                    if 0 <= x2 < W and 0 <= y + q < 77: G[y + q][x2] = c
def flat(*lists): return [p for l in lists for p in l]
L7 = [('LF', 2, 30, 'n'), ('U', 14, 44, 'n'), ('E', 8, 66, 'f'), ('N', 22, 30, 'f'), ('LF', 30, 48, 'p'), ('E', 26, 68, 'n'), ('LV', 42, 50, 'n'), ('N', 48, 32, 'f'), ('U', 54, 60, 'n'), ('LF', 62, 44, 'n'),
      ('E', 66, 70, 'f'), ('U', 74, 34, 'n'), ('H', 82, 58, 'n'), ('s', 90, 46, 'n'), ('E', 16, 74, 'n'), ('E', 50, 74, 'n'), ('s', 38, 72, 'n'), ('LH', 70, 22, 'n'), ('U', 8, 20, 'f')]
L8 = [('E', 6, 74, 'n'), ('E', 24, 74, 'f'), ('LH', 40, 70, 'n'), ('E', 62, 74, 'n'), ('H', 78, 71, 'f'), ('s', 14, 62, 'n'), ('s', 56, 60, 'n'), ('s', 34, 66, 'p'), ('U', 86, 56, 'n')]
DROP = {('H', 18, 72), ('H', 60, 66), ('SL', 52, 68), ('E', 30, 62), ('N', 36, 60)}        # taken out of the lower third of 4 and 5, so single leaves can be read there
FOOTWIND = {0: [(39, 65), (44, 68), (50, 68), (56, 65), (60, 60)], 8: [(40, 58), (45, 61), (51, 61), (57, 58), (61, 53)]}   # the lower wind stroke in 4 and in 5: one short clean curve, typed where it is
def funnel(G, shape, up, extra, loose, pale):
    keep = lambda places: [q for q in places if q not in DROP]
    put(G, keep(BEHIND), 'f', shape, up); put(G, keep(CORE), 'f', shape, up); put(G, keep(flat(*BETWEEN)), 'n', shape, up, gap=6); wind(G, (1,), -up, shape)
    put(G, flat(*BANDS) + extra, 'n', shape, up, gap=8); put(G, pale, 'p', shape, up); put(G, loose, 'n')
    for (x0, y0), (x1, y1) in zip(FOOTWIND[up], FOOTWIND[up][1:]):
        for i in range(max(abs(x1 - x0), abs(y1 - y0)) + 1):
            t = i / float(max(abs(x1 - x0), abs(y1 - y0))); x, y = int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)); G[y][x] = 'p'; G[y + 1][x] = 'p'
for n in range(1, 9):
    G = new(W, H)
    if n == 1:                                                                   # the first band leaves the ground
        put(G, BEHIND, 'f', low=76, high=58); put(G, BETWEEN[0], 'n'); put(G, BANDS[0], 'n', low=76, high=56); sparks(G, [(30, 56), (60, 48)])
    if n == 2:                                                                   # two bands up
        put(G, BEHIND, 'f', high=40); put(G, flat(BETWEEN[0], BETWEEN[1]), 'n'); put(G, flat(BANDS[0], BANDS[1]), 'n'); wind(G, (0,), 0); put(G, [BANDS[0][2], BANDS[1][4]], 'p'); sparks(G, [(20, 36), (70, 20)])
    if n == 3:                                                                   # three bands and the fourth starting, already drawing in toward the middle
        S = (GATHER, BENT[3])
        put(G, BEHIND, 'f', S, high=12); put(G, CORE, 'f', S, high=30); put(G, flat(*BETWEEN), 'n', S, high=20, gap=6); wind(G, (0, 1), 0, S)
        put(G, flat(BANDS[0], BANDS[1], BANDS[2], BANDS[3][:3]), 'n', S, gap=8); put(G, [BANDS[0][1], BANDS[1][3], BANDS[2][0]], 'p', S); sparks(G, [(40, 4), (88, 30)])
    if n == 4: funnel(G, (FUNNEL, BENT[4]), 0, [], TOP4, [BANDS[0][2], BANDS[1][0], BANDS[2][3], BANDS[3][1], BANDS[1][4]]); sparks(G, [(92, 4), (2, 60), (90, 62)])
    if n == 5: funnel(G, (FUNNEL, BENT[5]), 8, [(k, x, y + 8) for k, x, y in FOOT5], TOP5, [BANDS[0][4], BANDS[1][1], BANDS[2][2], BANDS[3][4]]); sparks(G, [(4, 6), (92, 50), (4, 70)])
    if n == 6:                                                                   # it bursts outward from the top; the foot thins
        burst = lambda places: [(k, x + (x - 44) * (60 - min(y, 60)) // 90, y - 10 - (40 - min(y, 40)) // 6) for i, (k, x, y) in enumerate(places) if i % 4 != 1]
        S = (GATHER, BENT[3])
        put(G, burst(BEHIND), 'f', S); put(G, burst(flat(*BETWEEN)), 'n', S); wind(G, (1,), -14, S); put(G, burst(flat(*BANDS)), 'n', S); put(G, burst(TOP5), 'p'); sparks(G, [(48, 10), (10, 30), (86, 26)])
    if n == 7: leaves(G, L7)
    if n == 8: leaves(G, L8)
    outline(G)
    for y in range(78, 80):
        for x in range(W): G[y][x] = '.'
    write(G, 'silat_leaves_%d' % n, "Si'lat whirl of leaves %d of 8 (96x80, ground row 77, middle x 48)" % n)
    if n in (3, 4, 5):
        def width(y):
            xs = [x for x in range(W) if G[y][x] != '.']
            return (xs[-1] - xs[0] + 1) if xs else 0
        print('leaves %d: width at rows 74, 52, 12:' % n, width(74), width(52), width(12))
