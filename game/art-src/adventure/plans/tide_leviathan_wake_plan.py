"""Tide leviathan: the foam at his waterline (wake: 128x32, 4 pictures, loops) and the splash (96x64, 6, once).
Modelled on the bay's own foam (tide_foam): thin broken lines and single drops in white, c7dcd0 and 8ff8e2. No
cotton balls, nothing solid: the water and his body show through everywhere.
  wake    as wide as his 128 px pictures. Row 14 is his waterline (his row 90): the main broken foam line lies on
          it, shorter lines under it get sparser to row 24, and a few drops hang above. From one picture to the next
          each line slides a typed distance left or right (he travels left, so most slide right) and wraps round.
  splash  the water he throws up when he bursts out or lands; the water's surface is row 60, the middle x 48.
          Thin jets (typed as three points each, drawn as one-pixel broken lines) fan up and out, break into drops
          at their tips and fall; a broken ring of foam opens on the surface under them.
Typed by hand. Writes tide_leviathan_wake_1..4.txt and tide_leviathan_splash_1..6.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'W': '#ffffff', 'R': '#c7dcd0', 'M': '#8ff8e2', 'L': '#8fd3ff'}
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
def line(G, pts, tone, pattern):
    """A thin line through typed points; `pattern` says which of its pixels are drawn (1) or left out (0). Its lower
    half is two pixels wide (a pale-teal pixel beside it), so a jet is thicker at the root and thins to its tip."""
    total = sum(max(abs(x1 - x0), abs(y1 - y0)) for (x0, y0), (x1, y1) in zip(pts, pts[1:])); k = 0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + (1 if (x1, y1) == pts[-1] else 0)):
            x = int(round(x0 + (x1 - x0) * i / float(n))); y = int(round(y0 + (y1 - y0) * i / float(n)))
            if pattern[k % len(pattern)] == '1' and 0 <= x < 96 and 0 <= y < 64:
                G[y][x] = tone
                if k * 2 < total and x + 1 < 96 and G[y][x + 1] == '.': G[y][x + 1] = 'M' if tone == 'W' else 'L'
            k += 1
# Each picture: jets (three points from the surface up, tone, pattern), drops (row, column, tone), the ring's dashes (row, column, typed line).
SPLASH = {
    1: ([([(44, 60), (43, 55), (42, 51)], 'W', '11110'), ([(48, 60), (48, 53), (48, 47)], 'W', '11101'), ([(52, 60), (53, 55), (55, 51)], 'R', '11110'), ([(40, 60), (38, 57), (36, 55)], 'R', '1110'),
         ([(56, 60), (58, 57), (60, 55)], 'R', '1101')],
        [(45, 48, 'M'), (49, 41, 'W'), (52, 34, 'L')],
        [(60, 40, 'WWW.WW'), (60, 50, 'WWWW'), (61, 44, 'MMM.MM'), (62, 47, 'RR')]),
    2: ([([(42, 60), (39, 48), (35, 38)], 'W', '111101'), ([(46, 60), (45, 45), (43, 32)], 'W', '111011'), ([(50, 60), (51, 44), (53, 30)], 'W', '111101'), ([(54, 60), (57, 48), (61, 38)], 'R', '11101'),
         ([(38, 60), (33, 52), (27, 46)], 'R', '11101'), ([(58, 60), (63, 52), (69, 46)], 'R', '11011'), ([(34, 60), (29, 56), (24, 54)], 'M', '1110')],
        [(34, 33, 'W'), (28, 42, 'M'), (26, 54, 'W'), (35, 63, 'L'), (43, 24, 'M'), (44, 71, 'R'), (40, 25, 'L'), (23, 47, 'W')],
        [(60, 30, 'WW.WWW'), (60, 40, 'WWWW.W'), (60, 50, 'WWW'), (60, 56, 'WW.WW'), (61, 34, 'MMMM'), (61, 46, 'MM.MMM'), (61, 58, 'MM'), (62, 38, 'RR'), (62, 52, 'RRR')]),
    3: ([([(40, 60), (35, 42), (29, 27)], 'W', '1110110'), ([(45, 60), (43, 38), (40, 18)], 'W', '1111011'), ([(50, 60), (52, 36), (55, 14)], 'W', '1110111'), ([(55, 60), (60, 42), (66, 26)], 'R', '1110110'),
         ([(35, 60), (27, 48), (19, 38)], 'R', '111010'), ([(60, 60), (68, 48), (77, 38)], 'R', '110110'), ([(30, 60), (22, 54), (14, 50)], 'M', '11100'), ([(65, 60), (73, 54), (82, 50)], 'M', '11010')],
        [(22, 27, 'W'), (12, 39, 'W'), (9, 56, 'M'), (20, 68, 'W'), (32, 17, 'L'), (33, 79, 'R'), (15, 47, 'L'), (45, 12, 'M'), (46, 84, 'M'), (26, 60, 'L'), (18, 33, 'R'), (28, 22, 'M')],
        [(60, 20, 'WWW.WW'), (60, 30, 'WW'), (60, 36, 'WWWW.WW'), (60, 48, 'WW.W'), (60, 56, 'WWWW'), (60, 64, 'WW.WWW'), (60, 73, 'WW'), (61, 24, 'MMM'), (61, 40, 'MM.MM'),
         (61, 52, 'MMMM'), (61, 68, 'MMM'), (62, 28, 'RR.R'), (62, 44, 'RRR'), (62, 60, 'RR'), (63, 34, 'M'), (63, 55, 'MM')]),
    4: ([([(36, 44), (32, 33), (28, 24)], 'W', '11100'), ([(42, 40), (41, 27), (39, 16)], 'W', '110100'), ([(52, 38), (54, 24), (56, 13)], 'R', '110010'), ([(60, 44), (64, 34), (68, 26)], 'R', '11100'),
         ([(26, 50), (21, 44), (16, 40)], 'R', '1100'), ([(70, 50), (76, 44), (82, 40)], 'M', '1100'), ([(18, 57), (13, 54), (9, 53)], 'M', '110')],
        [(26, 23, 'W'), (14, 36, 'W'), (10, 57, 'M'), (22, 72, 'W'), (36, 13, 'L'), (38, 84, 'R'), (47, 8, 'M'), (48, 89, 'M'), (30, 62, 'L'), (20, 30, 'R'), (44, 46, 'W'), (50, 54, 'L'),
         (33, 26, 'M'), (41, 70, 'W'), (53, 30, 'R'), (55, 66, 'M')],
        [(60, 12, 'WW.W'), (60, 20, 'WWW'), (60, 28, 'WW'), (60, 40, 'W.WW'), (60, 52, 'WW'), (60, 64, 'WWW'), (60, 72, 'W.WW'), (60, 80, 'WW'), (61, 16, 'MM'), (61, 34, 'MMM'),
         (61, 46, 'MM'), (61, 58, 'M.MM'), (61, 76, 'MMM'), (62, 24, 'RR'), (62, 68, 'RR'), (62, 44, 'R')]),
    5: ([], [(40, 20, 'W'), (34, 30, 'M'), (50, 12, 'L'), (53, 6, 'M'), (44, 40, 'W'), (48, 58, 'L'), (38, 68, 'W'), (52, 78, 'R'), (55, 88, 'M'), (46, 74, 'M'), (56, 24, 'R'), (57, 62, 'W'),
             (42, 50, 'R'), (58, 36, 'L')],
        [(60, 6, 'WW'), (60, 14, 'W.W'), (60, 24, 'WW'), (60, 44, 'W'), (60, 58, 'WW'), (60, 70, 'W.W'), (60, 80, 'WW'), (60, 88, 'W'), (61, 10, 'M'), (61, 30, 'MM'), (61, 52, 'M'),
         (61, 64, 'MM'), (61, 84, 'M'), (62, 18, 'R'), (62, 76, 'R')]),
    6: ([], [(52, 22, 'M'), (56, 10, 'L'), (55, 52, 'R'), (57, 72, 'M'), (58, 86, 'L'), (54, 38, 'W')],
        [(60, 3, 'W'), (60, 16, 'WW'), (60, 34, 'W'), (60, 60, 'W'), (60, 78, 'WW'), (60, 91, 'W'), (61, 8, 'M'), (61, 46, 'M'), (61, 70, 'M'), (61, 86, 'M'), (62, 26, 'R'), (62, 66, 'R')])}
for n, (jets, drops, ring) in SPLASH.items():
    G = [['.'] * 96 for _ in range(64)]
    for y, x, s in ring:
        for i, c in enumerate(s):
            if c != '.' and 0 <= x + i < 96: G[y][x + i] = c
    for pts, tone, pattern in jets: line(G, pts, tone, pattern)
    for y, x, c in drops:                                                       # a drop: one bright pixel with a paler one under it
        G[y][x] = c
        if y + 1 < 60 and G[y + 1][x] == '.': G[y + 1][x] = 'M' if c == 'W' else 'L' if c == 'M' else 'R'
    write(G, 'tide_leviathan_splash_%d.txt' % n, 'Tide leviathan splash %d of 6 (96x64, once; the surface is row 60, the middle x 48)' % n)
