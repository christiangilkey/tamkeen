"""The axolotl, standing 1, second drawing in the 64 colours (64 x 64, faces right, lowest outline on row 60).
Run from podcast-studio: python game/art-src-16bit/creatures/axolotl/axolotl_r64_v2_plan.py   (writes axolotl_r64_v2_1.txt)
The owner on the first one (2026-12-25): the body is right now, but the head 'doesn't have the same feel as the
original one'. So this keeps today's creature: the raised front paw, the slim body, the thin tail, the fan of gills,
and its head: a smooth round skull, highest just before the gills, sloping down to a short blunt snout; a small gold
eye with a dark front corner under a short brow; the far eye peeking over the snout; one long mouth line from the
snout back under the eye, hooking up into the cheek (his sly smile); a pale line under the jaw.
Colours (the hub's pick): eaaded on the back, the head and the lit side of each leg; ed8099 as the middle tone;
cf657f in the shade under the belly and where a leg joins; a24b6f only for the lines where one part lies on another.
Gills f04f78 with c32454 veins and ed8099 on their lit edges; the pale gill on his back eaaded with fdcbb0.
This file reads no picture. Every part is typed: its edge row by row (rows are today's rows; the canvas is 7 lower),
the tone runs of the body, each leg as a small grid, the head's tones, the eye, the mouth, each gill's veins."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W = H = 64; OFF = 7
C = {'O': '#2e222f', 'W': '#ffffff', 'e': '#f9c22b', 'l': '#eaaded', 'b': '#ed8099', 's': '#cf657f', 'D': '#a24b6f', 'g': '#f04f78', 'G': '#c32454', 'k': '#fdcbb0'}
G = [['.'] * W for _ in range(H)]
def put(x, y, c):
    if 0 <= x < W and 0 <= y + OFF < H: G[y + OFF][x] = c
def runs(d):
    for y, rr in d.items():
        for a, b, c in rr:
            for x in range(a, b + 1): put(x, y, c)
def grid(x0, y0, rows):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.': put(x0 + i, y0 + j, c)
def line(pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] or pts):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): put(int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n))), c)
def span(d):
    out = set()
    for y, rr in d.items():
        for a, b in (rr if isinstance(rr, list) else [rr]): out |= {(x, y) for x in range(a, b + 1)}
    return out
def gill(d, base, lit, veins, vein):
    """One gill: its typed outline filled with the base tone, the lit tone on every edge that faces up or left, its veins as typed lines."""
    cells = span(d)
    for x, y in cells: put(x, y, lit if ((x - 1, y) not in cells or (x, y - 1) not in cells) else base)
    for v in veins:
        for (x0, y0), (x1, y1) in zip(v, v[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(n + 1):
                q = (int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n))))
                if q in cells: put(q[0], q[1], vein)

# ---- the two small gills on the far side ----
gill({6: (46, 47), 7: (45, 48), 8: (45, 49), 9: (46, 49), 10: (45, 48), 11: (46, 49), 12: (46, 48), 13: (46, 49), 14: (47, 49), 15: (47, 48)}, 'g', 'b', [[(47, 7), (47, 15)]], 'G')
gill({6: (56, 57), 7: (55, 58), 8: (55, 58), 9: (54, 57), 10: (55, 57), 11: (54, 56), 12: (54, 57), 13: (55, 56), 14: (54, 56), 15: (52, 56)}, 'g', 'b', [[(57, 7), (55, 11), (55, 15)]], 'G')
# ---- the far hind leg (a broad thigh behind the belly, a slim shin, three toes) and the raised front leg, both in shade ----
grid(27, 45, ['.sssss.', 'sssssss', '.sssss.', '..sss..', 'sssssss', 'sOssOss'])
grid(48, 33, ['.bbb.....', 'bbbbb....', 'sbbbbb...', 'sbbbbbb..', '.sbbbbb..', '.sbbbbb..', '..sbbbb..', '..sbbbs..', '...sbbs..', '...sbbs..', '...sbbs..', '..sbbbbs.', '.sbbbbbbs', '.bObbObbs'])
# ---- the tail: thin and tapering, its pale fin edge on the outer side ----
runs({22: [(4, 4, 'l'), (5, 5, 'b')], 23: [(4, 4, 'l'), (5, 5, 'b')], 24: [(3, 3, 'k'), (4, 4, 'l'), (5, 5, 'b')], 25: [(3, 3, 'k'), (4, 4, 'l'), (5, 5, 'b')],
      26: [(2, 2, 'k'), (3, 3, 'l'), (4, 4, 'b'), (5, 5, 's')], 27: [(2, 2, 'k'), (3, 3, 'l'), (4, 4, 'b'), (5, 5, 's')], 28: [(2, 2, 'k'), (3, 3, 'l'), (4, 4, 'b'), (5, 5, 's')],
      29: [(2, 2, 'k'), (3, 4, 'l'), (5, 5, 'b'), (6, 6, 's')], 30: [(2, 2, 'k'), (3, 4, 'l'), (5, 5, 'b'), (6, 6, 's')], 31: [(2, 2, 'k'), (3, 4, 'l'), (5, 6, 'b'), (7, 7, 's')],
      32: [(2, 2, 'k'), (3, 5, 'l'), (6, 7, 'b'), (8, 8, 's')], 33: [(2, 2, 'k'), (3, 6, 'l'), (7, 8, 'b'), (9, 9, 's')], 34: [(2, 2, 'k'), (3, 7, 'l'), (8, 10, 'b'), (11, 11, 's')]})
# ---- the body: the light lies on the back as one arch, thickest in the middle; the middle tone under it; the belly's shade follows the belly; one pale line under it ----
runs({30: [(40, 43, 's'), (44, 47, 'b')], 31: [(40, 43, 's'), (44, 47, 'b')], 32: [(37, 39, 'b'), (40, 42, 's'), (43, 47, 'b')], 33: [(30, 35, 'l'), (36, 39, 'b'), (40, 41, 's'), (42, 47, 'b')],
      34: [(21, 35, 'l'), (36, 48, 'b')], 35: [(2, 2, 'k'), (3, 3, 'b'), (4, 34, 'l'), (35, 48, 'b')],
      36: [(2, 2, 'k'), (3, 4, 'b'), (5, 32, 'l'), (33, 49, 'b')], 37: [(2, 2, 'k'), (3, 7, 'b'), (8, 28, 'l'), (29, 49, 'b')],
      38: [(3, 3, 'k'), (4, 11, 'b'), (12, 22, 'l'), (23, 49, 'b')], 39: [(3, 3, 'k'), (4, 5, 's'), (6, 46, 'b'), (47, 49, 's')],
      40: [(4, 4, 'k'), (5, 8, 's'), (9, 42, 'b'), (43, 49, 's')], 41: [(5, 5, 'k'), (6, 12, 's'), (13, 34, 'b'), (35, 48, 's')],
      42: [(6, 6, 'k'), (7, 18, 's'), (19, 28, 'b'), (29, 47, 's')], 43: [(7, 8, 'l'), (9, 46, 's')], 44: [(8, 10, 'l'), (11, 44, 's')], 45: [(10, 43, 'l')]})
# ---- the neck, under the head and in its shadow ----
runs({26: [(42, 56, 's')], 27: [(42, 54, 's')], 28: [(43, 52, 's')], 29: [(41, 50, 's')]})
# ---- the gill fan behind the head: one pointing back, the root, the tall one. Each is a stalk with rounded lobes, so its edge goes in and out;
# ---- a vein runs up the stalk and one into every lobe ----
BACK = {10: (25, 26), 11: (24, 27), 12: [(23, 27), (29, 30)], 13: (24, 31), 14: [(23, 31), (33, 33)], 15: (24, 34), 16: (25, 35), 17: (27, 35), 18: (29, 35), 19: (32, 35)}
ROOT = {18: (31, 44), 19: (32, 43), 20: (32, 41), 21: (33, 41), 22: (33, 41), 23: (34, 41), 24: (33, 41), 25: (30, 41), 26: (28, 41), 27: (27, 42), 28: (26, 43), 29: (26, 42), 30: (27, 39), 31: (28, 38), 32: (30, 36)}
TALL = {2: (37, 37), 3: (36, 37), 4: (35, 38), 5: (33, 38), 6: (32, 39), 7: (34, 38), 8: (33, 40), 9: (32, 41), 10: (34, 40), 11: (33, 42), 12: (33, 43), 13: (35, 42), 14: (34, 44), 15: (34, 45),
        16: (36, 44), 17: (35, 45), 18: (35, 45), 19: (36, 44), 20: (35, 43), 21: (35, 42), 22: (35, 42)}
gill(BACK, 'g', 'b', [[(25, 12), (30, 15), (35, 18)], [(26, 11), (27, 13)], [(29, 13), (30, 15)], [(33, 15), (33, 17)], [(25, 15), (28, 15)]], 'G')
gill(ROOT, 'g', 'g', [[(40, 27), (30, 31)], [(40, 25), (32, 27)], [(40, 23), (35, 21)], [(38, 29), (33, 30)]], 'G')
gill(TALL, 'g', 'b', [[(37, 3), (37, 9), (39, 15), (41, 22)], [(36, 7), (33, 5)], [(37, 10), (33, 8)], [(38, 13), (34, 11)], [(39, 16), (35, 14)], [(40, 19), (36, 17)],
                      [(38, 7), (39, 6)], [(38, 10), (41, 9)], [(39, 13), (43, 12)], [(40, 16), (44, 15)]], 'G')
for y in range(17, 23): put(TALL[y][0], y, 'g')                                    # no lit edge where the tall one runs into the root
# the pale gill sweeping down the back, with the shadow it throws on him
PALE = {22: (28, 29), 23: (27, 30), 24: [(23, 23), (27, 31)], 25: [(22, 24), (26, 31)], 26: (22, 31), 27: (21, 30), 28: [(17, 18), (21, 29)], 29: (17, 28), 30: (16, 27), 31: (16, 23), 32: (16, 19)}
gill(PALE, 'l', 'k', [[(18, 30), (24, 28), (29, 25)], [(23, 26), (25, 27)], [(19, 31), (21, 30)]], 'b')
line([(20, 33), (24, 32), (28, 31)], 'D'); line([(28, 31), (29, 30)], 'D')
# ---- the head ----
runs({16: [(48, 55, 'l')], 17: [(46, 57, 'l')], 18: [(45, 58, 'l'), (59, 59, 'b')], 19: [(43, 59, 'l'), (60, 60, 'b')], 20: [(42, 59, 'l'), (60, 61, 'b')],
      21: [(42, 43, 'b'), (44, 57, 'l'), (58, 62, 'b')], 22: [(42, 45, 'b'), (46, 55, 'l'), (56, 62, 'b')], 23: [(42, 43, 's'), (44, 62, 'b')],
      24: [(42, 45, 's'), (46, 58, 'b'), (59, 62, 's')], 25: [(42, 47, 's'), (48, 56, 'b'), (57, 61, 's')], 26: [(42, 59, 's')], 27: [(43, 57, 's')], 28: [(44, 54, 's')]})
for x, y in [(62, 24), (61, 25), (60, 25), (59, 26), (58, 26), (57, 27), (56, 27), (55, 27), (54, 28), (53, 28), (52, 28), (51, 28), (50, 28), (49, 28), (48, 28)]: put(x, y, 'l')     # the pale line under the jaw
line([(61, 22), (60, 23), (59, 23), (58, 24), (57, 24), (56, 25), (54, 25), (53, 26), (51, 26), (50, 27), (47, 27), (46, 26), (45, 25), (45, 24)], 'D')                     # the mouth, hooking up into the cheek
line([(61, 23), (60, 24), (59, 24), (58, 25), (57, 25), (56, 26), (54, 26)], 'D')                                                                              # pressed harder at the front: his smirk
grid(48, 18, ['.OO..', 'OeeOO', '.OeOO'])                                         # the eye: small and gold, the pupil and the dark front corner, under a short brow
grid(58, 19, ['.O', 'eO'])                                                        # the far eye, peeking over the snout
put(52, 17, 'W'); put(53, 17, 'W'); put(54, 17, 'W')                              # one highlight on the forehead, clear of the brow
line([(41, 20), (41, 26)], 'D'); put(42, 27, 'D'); put(43, 28, 'D')               # where the cheek lies on the gills
# ---- the two near legs: a broad thigh or shoulder growing out of the body, a slim lower leg, three toes ----
grid(15, 37, ['...lllll...', '..lllllbb..', '.llllbbbbb.', '.lllbbbbbbs', '.llbbbbbbss', '.llbbbbbsss', '.lbbbbbbsss', '..bbbbbsss.', '..bbbbsss..', '...bbbss...', '...lbbs....',
              '...lbbs....', '..lbbs.....', '.llbbbs....', 'lbbbbbbbs..', 'lbObbObbs..'])
grid(38, 36, ['...llll..', '..llllbb.', '.lllbbbbb', '.llbbbbbs', '.llbbbbbs', '.lbbbbbss', '.lbbbbbss', '..bbbbss.', '..bbbbss.', '..lbbss..', '..lbbs...', '..lbbs...', '..lbbs...',
              '..lbbs...', '.llbbbs..', 'lbbbbbbbs', 'lbObbObbs'])
line([(26, 40), (26, 43)], 'D'); put(25, 44, 'D'); put(24, 45, 'D'); line([(38, 39), (38, 44)], 'D'); line([(47, 39), (47, 42)], 'D'); line([(47, 33), (48, 35)], 'D')
# ---- he is wet: four short strokes of gloss, each on a top that faces the light ----
runs({34: [(24, 26, 'W')], 36: [(9, 12, 'W')], 38: [(19, 20, 'W')], 37: [(41, 42, 'W')]})
# ---- the outline ----
for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(0 <= x + a < W and 0 <= y + b < H and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: G[y][x] = 'O'
used = sorted({c for r in G for c in r if c != '.'})
open(os.path.join(HERE, 'axolotl_r64_v2_1.txt'), 'w', newline='\n').write('\n'.join(['# The axolotl, standing 1, second drawing in the 64 colours (64x64, faces right)', 'SIZE 64 64'] + ['%s=%s' % (c, C[c]) for c in used] + [''.join(r) for r in G]) + '\n')
cells = [(x, y) for y in range(H) for x in range(W) if G[y][x] != '.']; print('x', min(x for x, y in cells), max(x for x, y in cells), 'rows', min(y for x, y in cells), max(y for x, y in cells), len(used), 'colours')
