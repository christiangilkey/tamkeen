"""Tide leviathan: the foam at his waterline (wake: 128x32, 4 pictures, loops) and the splash (96x64, 6, once).
Modelled on the bay's own foam (tide_foam): thin broken lines and single drops in white, c7dcd0 and 8ff8e2. No
cotton balls, nothing solid: the water and his body show through everywhere.
  wake    as wide as his 128 px pictures. Row 14 is his waterline (his row 90): the main broken foam line lies on
          it, shorter lines under it get sparser to row 24, and a few drops hang above. From one picture to the next
          each line slides a typed distance left or right (he travels left, so most slide right) and wraps round.
  splash  the water he throws up when he bursts out or lands; the water's surface is row 60, the middle x 48.
          1 a low mound with three short jets   2, 3 a low, uneven crown of water (8ff8e2 and 30e1b9, white along
          its top, holes in it) with five to seven jets growing out of it: bent outward, unequal, thick at the foot,
          breaking into drops only near the top   4 the crown collapses into a ring on the surface and the drops
          fall   5, 6 the last drops and a widening broken line of foam.
Typed by hand. Writes tide_leviathan_wake_1..4.txt and tide_leviathan_splash_1..6.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'W': '#ffffff', 'R': '#c7dcd0', 'M': '#8ff8e2', 'L': '#8fd3ff', 'E': '#30e1b9'}
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(name, sum(c != '.' for r in G for c in r), 'px')

# ---------------------------------------------------------------- the wake
# The lines of picture 1: row: [(first column, the line as typed)]
WAKE = {12: [(6, 'RR'), (31, 'R.RR'), (58, 'RRR'), (83, 'RR.R'), (109, 'RR')],
        14: [(0, 'WWWWW'), (8, 'WWW.WW'), (18, 'WWWWWWW'), (29, 'WW'), (35, 'WWWW.WWW'), (47, 'WWWWW'), (56, 'WWW'), (62, 'WWWWWW.W'), (74, 'WWWW'), (82, 'WW.WWWW'),
             (93, 'WWWWW'), (102, 'WWW'), (108, 'WWWWWW'), (118, 'WW.WWW')],
        15: [(2, 'MMM'), (11, 'MMMM'), (22, 'MM'), (30, 'MMMMM'), (41, 'MMM'), (50, 'MM.MM'), (60, 'MMMM'), (70, 'MM'), (77, 'MMMMM'), (88, 'MMM'), (96, 'MMMM'), (106, 'MM'),
             (113, 'MMMM'), (123, 'MMM')],
        17: [(5, 'RRRR'), (17, 'RR'), (26, 'RRR.R'), (40, 'RRR'), (52, 'RR'), (61, 'RRRR'), (73, 'RR.RR'), (86, 'RRR'), (97, 'RR'), (105, 'RRRR'), (117, 'RRR')],
        19: [(12, 'MM'), (33, 'MMM'), (47, 'M.M'), (68, 'MMM'), (81, 'MM'), (101, 'MMM'), (121, 'MM')],
        21: [(3, 'RR'), (24, 'R'), (44, 'RRR'), (64, 'RR'), (90, 'R.R'), (110, 'RR')],
        24: [(16, 'M'), (37, 'MM'), (56, 'M'), (78, 'MM'), (99, 'M'), (119, 'MM')]}
SLIDE = {12: 3, 14: 2, 15: -1, 17: 3, 19: 1, 21: 4, 24: -2}                       # px a picture; minus = left
DROPS = {1: [(9, 22, 'W'), (7, 60, 'L'), (10, 97, 'W'), (5, 41, 'M'), (8, 118, 'L')],
         2: [(8, 24, 'W'), (9, 61, 'L'), (7, 99, 'W'), (10, 79, 'M'), (6, 8, 'L')],
         3: [(10, 26, 'L'), (6, 63, 'W'), (9, 44, 'M'), (8, 102, 'W'), (5, 120, 'L')],
         4: [(7, 14, 'W'), (10, 65, 'L'), (8, 85, 'W'), (6, 105, 'M'), (9, 123, 'L')]}   # (row, column, tone): single drops above the line
for n in (1, 2, 3, 4):
    G = [['.'] * 128 for _ in range(32)]
    for y, lines in WAKE.items():
        for x0, s in lines:
            if (x0 + n) % 4 == 0 and len(s) > 3: s = s[:-2]                       # some lines are shorter in some pictures, so it flickers
            for i, c in enumerate(s):
                if c != '.': G[y][(x0 + i + SLIDE[y] * (n - 1)) % 128] = c
    for y, x, c in DROPS[n]: G[y][x] = c
    write(G, 'tide_leviathan_wake_%d.txt' % n, 'Tide leviathan wake %d of 4 (128x32, loops; row 14 is his waterline, row 90 of his pictures)' % n)

# ---------------------------------------------------------------- the splash
def jet(G, pts, broken=0.72):
    """A jet of water through three typed points (foot, bend, tip), bent outward. Three pixels thick at the foot, two in
    the middle, one at the top; past `broken` of its length it breaks into drops."""
    (x0, y0), (x1, y1), (x2, y2) = pts
    n = 3 * max(abs(x2 - x0), abs(y2 - y0)); seen = []
    for k in range(n + 1):
        t = k / float(n)
        x = int(round((1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2)); y = int(round((1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2))
        if (x, y) not in seen: seen.append((x, y))
    side = (0, 1) if abs(x2 - x0) > abs(y2 - y0) else (1, 0)                    # thicker downward if it flies sideways, else to the right
    for k, (x, y) in enumerate(seen):
        t = k / float(len(seen))
        if t > broken and k % 3 == 1: continue
        if t > 0.9 and k % 2 == 0: continue
        for w, c in enumerate('WME'[:3 if t < 0.3 else 2 if t < 0.62 else 1]):
            xx, yy = x + side[0] * w, y + side[1] * w
            if 0 <= xx < 96 and 0 <= yy < 60: G[yy][xx] = c
def crown(G, tops, holes):
    """The body of water at the foot: for every second column its top row (it stands on the surface, row 60).
    White along the top, 8ff8e2 under it, 30e1b9 inside; `holes` are typed gaps."""
    xs = sorted(tops)
    for x0 in xs:
        for x in (x0, x0 + 1):
            t = tops[x0] + (1 if x > x0 and tops.get(x0 + 2, 60) > tops[x0] else 0)
            for y in range(t, 60):
                G[y][x] = 'W' if y == t else 'M' if y <= t + 2 or y == 59 else 'E'
    for x, y in holes: G[y][x] = '.'
# Each picture: the crown's tops, its holes, the jets (foot, bend, tip), single drops (row, column, tone), the foam ring (row, column, typed line).
SPLASH = {
    1: ({40: 58, 42: 56, 44: 54, 46: 53, 48: 52, 50: 53, 52: 54, 54: 56, 56: 58}, [(47, 56), (48, 57), (52, 57)],
        [[(45, 54), (44, 50), (42, 46)], [(48, 52), (48, 46), (49, 41)], [(52, 54), (54, 50), (57, 47)]],
        [(43, 41, 'M'), (38, 50, 'W'), (44, 59, 'L')],
        [(60, 36, 'WWW.WW'), (60, 54, 'WW.WWW'), (61, 40, 'MMM.MM'), (61, 52, 'MMM'), (62, 46, 'RR.R')]),
    2: ({30: 58, 32: 55, 34: 52, 36: 54, 38: 49, 40: 47, 42: 51, 44: 49, 46: 52, 48: 50, 50: 53, 52: 48, 54: 50, 56: 47, 58: 51, 60: 54, 62: 53, 64: 57, 66: 58},
        [(36, 56), (36, 57), (36, 58), (42, 53), (42, 54), (42, 55), (43, 55), (47, 54), (47, 55), (47, 56), (47, 57), (50, 55), (50, 56), (51, 56), (55, 52), (55, 53), (55, 54),
         (59, 55), (59, 56), (59, 57), (39, 52), (40, 57), (53, 57), (33, 57), (63, 57)],
        [[(39, 49), (37, 38), (28, 34)], [(44, 49), (43, 34), (38, 26)], [(52, 48), (53, 32), (58, 22)], [(56, 47), (61, 36), (70, 34)], [(33, 53), (28, 44), (19, 47)],
         [(62, 53), (68, 45), (77, 49)]],
        [(30, 26, 'W'), (22, 36, 'M'), (21, 60, 'W'), (30, 72, 'L'), (50, 16, 'M'), (52, 80, 'L'), (17, 56, 'L'), (38, 20, 'W')],
        [(60, 22, 'WW.WWW'), (60, 68, 'WWW.WW'), (61, 26, 'MMMM'), (61, 44, 'MM.MMM'), (61, 60, 'MMM'), (62, 34, 'RR'), (62, 52, 'RRR'), (62, 72, 'R')]),
    3: ({28: 58, 30: 54, 32: 50, 34: 52, 36: 46, 38: 44, 40: 49, 42: 47, 44: 51, 46: 48, 48: 53, 50: 49, 52: 52, 54: 46, 56: 48, 58: 44, 60: 47, 62: 52, 64: 50, 66: 55, 68: 58},
        [(34, 55), (34, 56), (34, 57), (34, 58), (40, 51), (40, 52), (40, 53), (40, 54), (41, 54), (45, 53), (45, 54), (45, 55), (45, 56), (45, 57), (51, 51), (51, 52), (51, 53),
         (52, 54), (52, 55), (57, 50), (57, 51), (57, 52), (57, 53), (57, 54), (63, 54), (63, 55), (63, 56), (63, 57), (37, 49), (37, 50), (48, 56), (48, 57), (60, 57), (31, 57),
         (54, 49), (43, 49), (66, 58), (38, 57), (55, 57)],
        [[(37, 46), (34, 26), (18, 22)], [(42, 47), (41, 22), (33, 10)], [(50, 49), (50, 34), (48, 22)], [(55, 46), (57, 20), (66, 5)], [(59, 44), (64, 28), (78, 24)],
         [(31, 52), (26, 40), (10, 42)], [(65, 52), (72, 40), (87, 44)]],
        [(18, 12, 'W'), (8, 30, 'W'), (2, 60, 'M'), (20, 82, 'W'), (36, 4, 'L'), (40, 90, 'L'), (47, 6, 'M'), (48, 92, 'M'), (14, 22, 'L'), (30, 86, 'M'), (5, 44, 'R')],
        [(60, 14, 'WWW.WW'), (60, 22, 'WW'), (60, 70, 'WW.W'), (60, 76, 'WWWW'), (61, 18, 'MMM'), (61, 36, 'MM.MM'), (61, 50, 'MMMM'), (61, 66, 'MMM'), (62, 26, 'RR.R'),
         (62, 44, 'RRR'), (62, 58, 'RR'), (62, 74, 'R'), (63, 34, 'M'), (63, 55, 'MM')]),
    4: ({}, [], [],
        [(22, 22, 'W'), (10, 34, 'W'), (8, 55, 'M'), (20, 70, 'W'), (34, 12, 'L'), (36, 84, 'R'), (46, 7, 'M'), (48, 90, 'M'), (30, 62, 'L'), (18, 28, 'R'), (40, 44, 'W'), (46, 53, 'L'),
         (31, 24, 'M'), (38, 72, 'W'), (50, 30, 'R'), (51, 66, 'M'), (26, 40, 'W'), (15, 48, 'L'), (28, 52, 'M'), (43, 18, 'W'), (44, 78, 'W')],
        # the crown has collapsed into a ring on the surface: its far side a thin broken line, its near side thicker, lumps of the crown still sinking
        [(53, 34, 'WW.WWW..WW.WWWW..WWW.WW.WW'), (54, 28, 'WWWW'), (54, 62, 'WWW'), (55, 22, 'WMMW'), (55, 67, 'WMMW'), (56, 18, 'WMEM'), (56, 71, 'MEMW'), (57, 16, 'WME'), (57, 75, 'EMW'),
         (58, 17, 'WMEEM.MMW'), (58, 68, 'WMM.MEEMW'), (59, 20, 'WWMEEEMMW.WWMMEMMWW.WMMEEEMMWW.WWMEEMMW.WMMEEEMWW'), (54, 40, 'WW'), (55, 39, 'WMMW.W'), (56, 38, 'WMEEMW'),
         (54, 51, 'W.WW'), (55, 50, 'WMMMW'), (56, 49, 'WMEEMMW'), (60, 14, 'WWW.WW'), (60, 26, 'MMMEEMM.MMEEEMMM.MMEEMMM.MEEEMMM.MMEEMM'), (60, 76, 'WW.WWW'), (61, 20, 'MMM'),
         (61, 34, 'MM.MMM.MMMM.MM.MMM'), (61, 66, 'MMM.MM'), (62, 28, 'RR.R'), (62, 44, 'RRR'), (62, 58, 'RR'), (62, 72, 'R.R')]),
    5: ({}, [], [],
        [(40, 20, 'W'), (34, 30, 'M'), (50, 12, 'L'), (53, 6, 'M'), (44, 40, 'W'), (48, 58, 'L'), (38, 68, 'W'), (52, 78, 'R'), (55, 88, 'M'), (46, 74, 'M'), (56, 24, 'R'), (57, 62, 'W'),
         (42, 50, 'R'), (58, 36, 'L')],
        [(60, 6, 'WW'), (60, 14, 'W.W'), (60, 24, 'WW'), (60, 44, 'W'), (60, 58, 'WW'), (60, 70, 'W.W'), (60, 80, 'WW'), (60, 88, 'W'), (61, 10, 'M'), (61, 30, 'MM'), (61, 52, 'M'),
         (61, 64, 'MM'), (61, 84, 'M'), (62, 18, 'R'), (62, 76, 'R')]),
    6: ({}, [], [], [(52, 22, 'M'), (56, 10, 'L'), (55, 52, 'R'), (57, 72, 'M'), (58, 86, 'L'), (54, 38, 'W')],
        [(60, 3, 'W'), (60, 16, 'WW'), (60, 34, 'W'), (60, 60, 'W'), (60, 78, 'WW'), (60, 91, 'W'), (61, 8, 'M'), (61, 46, 'M'), (61, 70, 'M'), (61, 86, 'M'), (62, 26, 'R'), (62, 66, 'R')])}
for n, (tops, holes, jets, drops, ring) in SPLASH.items():
    G = [['.'] * 96 for _ in range(64)]
    crown(G, tops, holes)
    for pts in jets: jet(G, pts)
    for y, x, s in ring:
        for i, c in enumerate(s):
            if c != '.' and 0 <= x + i < 96: G[y][x + i] = c
    for y, x, c in drops:                                                       # a drop: one bright pixel with a paler one under it
        if G[y][x] != '.': continue
        G[y][x] = c
        if y + 1 < 60 and G[y + 1][x] == '.': G[y + 1][x] = 'M' if c == 'W' else 'L' if c == 'M' else 'R'
    write(G, 'tide_leviathan_splash_%d.txt' % n, 'Tide leviathan splash %d of 6 (96x64, once; the surface is row 60, the middle x 48)' % n)
