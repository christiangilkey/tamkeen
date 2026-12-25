"""FORM CHECK, not finished art: the axolotl again, moved back to today's outline and character, typed new in the 64
colours (64 x 64, faces right, lowest outline on row 60). Run from podcast-studio:
python game/art-src-16bit/creatures/axolotl/axolotl_r64_form2.py OUT_FOLDER
What today's has and this keeps: the raised front paw, caught mid-step; a slim body, low at the rump and rising softly
to the shoulder; a thin tapering tail with a pale fin edge; soft bushy gills in one fan behind the head (a tall one,
one pointing back, a pale one sweeping down the back) with scalloped edges, and two small ones on the far side; a
small wedge of a head with a flat top, a blunt snout and the jaw line rising to it; a clean light pink with a pale
line under belly, jaw and tail. From the newer drawing only the clearer feet with three toes.
This file reads no picture: every edge below was typed while looking at today's, measured part by part (rows are
today's rows; the canvas is 7 rows lower). Big light and dark only.
Typed: every part's edge row by row; the gills' veins; each leg and foot; the eye, nostril and smile. Two colourings."""
import os, sys
OUT = sys.argv[1]
W = H = 64; OFF = 7
def span(d):
    out = set()
    for y, runs in d.items():
        for a, b in (runs if isinstance(runs, list) else [runs]): out |= {(x, y + OFF) for x in range(a, b + 1)}
    return out
def line(pts):
    out = set()
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        out |= {(int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n))) + OFF) for i in range(n + 1)}
    return out
TAIL = {22: (4, 5), 23: (4, 5), 24: (3, 5), 25: (3, 5), 26: (2, 5), 27: (2, 5), 28: (2, 5), 29: (2, 6), 30: (2, 6), 31: (2, 7), 32: (2, 8), 33: (2, 9), 34: (2, 11)}
BODY = {30: (40, 47), 31: (40, 47), 32: (37, 47), 33: (30, 47), 34: (21, 48), 35: (2, 48), 36: (2, 49), 37: (2, 49), 38: (3, 49), 39: (3, 49), 40: (4, 49), 41: (5, 48), 42: (6, 47), 43: (7, 46), 44: (8, 44), 45: (10, 43)}
NECK = {26: (42, 56), 27: (42, 54), 28: (43, 52), 29: (41, 50)}
HEAD = {16: (49, 57), 17: (47, 59), 18: (46, 60), 19: (44, 61), 20: (43, 62), 21: (42, 62), 22: (42, 62), 23: (42, 62), 24: (42, 62), 25: (42, 61), 26: (42, 59), 27: (43, 57), 28: (44, 54)}
G_TALL = {3: (36, 37), 4: (35, 38), 5: (33, 38), 6: (33, 39), 7: (34, 39), 8: (34, 40), 9: (33, 40), 10: (33, 41), 11: (34, 41), 12: (34, 42), 13: (33, 42), 14: (34, 43), 15: (35, 43), 16: (35, 44), 17: (34, 44), 18: (35, 45),
          19: (35, 44), 20: (35, 43), 21: (35, 42), 22: (35, 42)}
G_BACK = {11: (25, 26), 12: (24, 27), 13: [(24, 28), (30, 31)], 14: (24, 32), 15: (25, 33), 16: (24, 34), 17: (26, 35), 18: (29, 35), 19: (32, 35)}
G_ROOT = {18: (31, 44), 19: (32, 43), 20: (32, 41), 21: (33, 41), 22: (33, 41), 23: (34, 41), 24: (33, 41), 25: (30, 41), 26: (28, 41), 27: (27, 42), 28: (26, 43), 29: (26, 42), 30: (27, 39), 31: (28, 38), 32: (30, 36)}
G_PALE = {22: (28, 29), 23: (27, 30), 24: [(23, 23), (27, 31)], 25: [(22, 24), (26, 31)], 26: (22, 31), 27: (21, 30), 28: [(17, 18), (21, 29)], 29: (17, 28), 30: (16, 27), 31: (16, 23), 32: (16, 19)}       # the pale one sweeping down the back
G_FAR1 = {6: (46, 47), 7: (45, 48), 8: (45, 49), 9: (46, 49), 10: (45, 48), 11: (46, 49), 12: (46, 48), 13: (46, 49), 14: (47, 49), 15: (47, 48)}
G_FAR2 = {6: (56, 57), 7: (55, 58), 8: (55, 58), 9: (54, 57), 10: (55, 57), 11: (54, 56), 12: (54, 57), 13: (55, 56), 14: (54, 56), 15: (52, 56)}
VEINS = [[(36, 5), (37, 12), (39, 18), (41, 24)], [(26, 13), (31, 15), (36, 19), (40, 23)], [(34, 8), (36, 10)], [(40, 12), (38, 14)], [(34, 14), (37, 16)], [(43, 17), (41, 19)], [(29, 14), (31, 16)], [(34, 26), (40, 25)], [(31, 29), (38, 27)]]
PALE_VEINS = [[(18, 30), (24, 28), (29, 25)], [(23, 26), (25, 27)], [(19, 31), (21, 30)]]
THIGH_H = {38: (21, 25), 39: (20, 25), 40: (20, 25), 41: (20, 25), 42: (20, 25), 43: (20, 25), 44: (20, 24), 45: (19, 24), 46: (19, 23), 47: (19, 22), 48: (18, 21), 49: (18, 21)}       # near hind leg
THIGH_F = {37: (41, 45), 38: (40, 45), 39: (40, 45), 40: (40, 45), 41: (40, 45), 42: (40, 44), 43: (40, 44), 44: (40, 43), 45: (40, 43), 46: (40, 42), 47: (40, 42), 48: (40, 42), 49: (40, 42)}  # near front leg
FAR_HIND = {46: (28, 32), 47: (29, 32)}
RAISED = {35: (49, 52), 36: (49, 52), 37: (50, 53), 38: (50, 53), 39: (51, 53), 40: (51, 53), 41: (52, 54), 42: (52, 54), 43: (52, 54), 44: (52, 54)}      # the raised front leg, caught mid-step
FOOT = ['.bbbbbbb.', 'bbbbbbbbb', 'bbObbObbb']                         # three toes (from the newer drawing)
PAW = ['.bbbbb.', 'bbbbbbb', 'bObbObb']                                           # the raised paw, toes hanging
FAR_FOOT = ['sssssss', 'sOssOss']
def build(name, C):
    G = [['.'] * W for _ in range(H)]
    def fill(cells, c):
        for x, y in cells:
            if 0 <= x < W and 0 <= y < H: G[y][x] = c
    def stampf(x, y, rows, c):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': fill([(x + i, y + j + OFF)], 'O' if ch == 'O' else c)
    def bands(cells, top, low, light='l', base='b', shade='s'):
        cols = {}
        for x, y in cells: cols.setdefault(x, []).append(y)
        for x, y in cells:
            ys = cols[x]; h = max(ys) - min(ys) + 1
            fill([(x, y)], light if y < min(ys) + top else shade if y > max(ys) - max(1, int(h * low)) else base)
    def gill(d, base, lit, dark):
        cells = span(d)
        for x, y in cells: fill([(x, y)], lit if (x - 1, y) not in cells or (x, y - 1) not in cells else base)
    for d in (G_FAR1, G_FAR2): gill(d, 'G', 'g', 'G')
    fill(span(FAR_HIND), 's'); stampf(27, 48, FAR_FOOT, 's')
    fill(span(RAISED), 'b'); fill({(b, y + OFF) for y, (a, b) in RAISED.items()}, 's'); stampf(50, 44, PAW, 'b')
    bands(span(TAIL), 0, 0.0); bands(span(BODY), 3, 0.34); bands(span(NECK), 0, 0.5)
    for y, (a, b) in TAIL.items(): fill([(a, y + OFF)], 'w'); fill([(b, y + OFF)], 's')                     # the tail's pale fin edge on its outer side
    for x, y in line([(2, 35), (2, 37), (4, 40), (7, 43), (10, 45)]): fill([(x, y), (x + 1, y)], 'w')        # and round under the rump
    for x in range(11, 44): fill([(x, max(y for y in BODY if BODY[y][0] <= x <= BODY[y][1]) + OFF)], 'v')    # the pale line under the belly
    for x, y in line([(4, 25), (4, 33)]): fill([(x, y)], 'v')
    gill(G_BACK, 'g', 'h', 'G'); gill(G_ROOT, 'g', 'g', 'G'); gill(G_TALL, 'g', 'h', 'G')
    for v in VEINS: fill(line(v) & (span(G_TALL) | span(G_BACK) | span(G_ROOT)), 'G')
    gill(G_PALE, 'w', 'W', 'h')
    for v in PALE_VEINS: fill(line(v) & span(G_PALE), 'h')
    bands(span(HEAD), 3, 0.3)
    for x, y in line([(62, 22), (61, 24), (58, 26), (55, 27), (50, 29), (48, 29)]): fill([(x, y)], 'v')      # the pale line under the jaw
    for x, y in line([(62, 23), (59, 24), (56, 25), (53, 25)]): fill([(x, y)], 'D')                          # the smile
    fill([(49, 19 + OFF), (50, 19 + OFF), (49, 20 + OFF)], 'e'); fill([(48, 19 + OFF), (51, 19 + OFF), (50, 20 + OFF), (51, 18 + OFF), (48, 20 + OFF)], 'O'); fill([(59, 19 + OFF)], 'D')
    fill([(51, 17 + OFF), (56, 18 + OFF), (57, 18 + OFF)], 'W')
    for d, fx in ((THIGH_H, 15), (THIGH_F, 37)):
        cells = span(d); fill(cells, 'b'); fill({(a, y + OFF) for y, (a, b) in d.items()}, 'l'); fill({(b, y + OFF) for y, (a, b) in d.items()}, 's')
        stampf(fx, 50, FOOT, 'b')
    for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(0 <= x + a < W and 0 <= y + b < H and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: G[y][x] = 'O'
    for x, y in line([(26, 38), (26, 44)]) | line([(19, 39), (19, 44)]) | line([(46, 37), (46, 42)]) | line([(39, 38), (39, 44)]) | line([(48, 33), (49, 35)]) | line([(42, 20), (42, 25)]): G[y][x] = 'D'    # where a part lies on another
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# axolotl, form check ' + name, 'SIZE 64 64'] + ['%s=%s' % (c, C[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    cells = [(x, y) for y in range(H) for x in range(W) if G[y][x] != '.']; print(name, 'x', min(x for x, y in cells), max(x for x, y in cells), 'rows', min(y for x, y in cells), max(y for x, y in cells))
COMMON = {'O': '#2e222f', 'W': '#ffffff', 'e': '#f9c22b', 'v': '#a884f3'}
build('axolotl_form_a', dict(COMMON, l='#eaaded', b='#ed8099', s='#cf657f', D='#a24b6f', w='#eaaded', h='#f68181', g='#f04f78', G='#c32454'))     # A: pink body with a pale top, hot pink gills
build('axolotl_form_b', dict(COMMON, l='#eaaded', b='#eaaded', s='#ed8099', D='#a24b6f', w='#ffffff', h='#f68181', g='#ed8099', G='#cf657f'))     # B: light pink body, pink shade, pink gills
