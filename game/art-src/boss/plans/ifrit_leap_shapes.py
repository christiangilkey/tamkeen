"""OUTLINE SKETCH, not finished art: the Ifrit's blazing leap, 112 x 112, 5 pictures (once, 0.4 s). Feet line row 106,
middle x 56, as his flare-up. Run from podcast-studio: python game/art-src/boss/plans/ifrit_leap_shapes.py OUT_FOLDER
His head, horns, burning shoulders, chest and loincloth are his own finished picture (idle, picture 1) moved up or down
by a typed amount; the arms and legs are flat typed shapes for now (joints and thickness), the fire flat typed tongues.
  1 the crouch: sunk low, knees wide, elbows back and up, fists by the hips, sparks at his feet: "he's about to jump"
  2 up, THE SPEAR: he drives upward leaning left (toward the player), the near knee pulled up to the belly, the far leg
    stretched out behind, his right fist raised with the flame, the other arm back; one broad plume trails from the leg
  3 the high point, THE BOW: both fists joined over his head, the body arched back, both knees bent back, the loincloth
    flying, the crown of flame flaring big behind head and shoulders; no fire on the ground
  4 down, FOLDED: the bow snaps; he folds forward, fists coming down in front, feet reaching for the ground one ahead of
    the other, the fire streaming up and back off his shoulders in one plume
  5 the landing: deep and wide, one fist on the ground, a low ring of flame running out both ways"""
import os, sys
from PIL import Image
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
LEG = {}
for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
    l = l.strip()
    if len(l) > 2 and l[1] == '=' and l[2] == '#': LEG.setdefault(l[0], l[2:].lower())
LEG['?'] = '#d5e04b'
REV = {}
for k, v in LEG.items(): REV.setdefault(v, k)
im = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/idle.png')).convert('RGBA').crop((0, 0, 96, 96))
IDLE = [['.' if im.getpixel((x, y))[3] == 0 else REV['#%02x%02x%02x' % im.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
S = 112
ok = lambda x, y: 0 <= x < S and 0 <= y < S
def upper(G, uy, ux=8, bands=None):
    """His own head, horns, shoulders, chest and loincloth (idle rows 0-72), without the arms: moved to (ux, uy).
    bands: the lean, typed as (last row, px sideways) from the top down; a band of rows is pushed sideways together."""
    def by(y):
        for last, d in bands or []:
            if y <= last: return d
        return 0
    for y in range(73):
        for x in range(96):
            c = IDLE[y][x]
            if c == '.' or (x <= 29 and y >= 34) or (x >= 66 and 27 <= y <= 40) or (x >= 76 and y <= 40): continue
            if ok(x + ux + by(y), y + uy): G[y + uy][x + ux + by(y)] = c
def plume(G, y0, rows, step=2):
    """A ragged body of fire: for every `step` rows from y0 its spans (from, to), typed; drawn only on empty pixels."""
    cells = set()
    for j, spans in enumerate(rows):
        for q in range(step):
            for a, b in spans:
                for x in range(a, b + 1):
                    if ok(x, y0 + j * step + q) and G[y0 + j * step + q][x] == '.': cells.add((x, y0 + j * step + q))
    for x, y in cells:
        d = min(k for k in range(1, 6) if any((x + a * k, y + b * k) not in cells for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) or k == 5)
        G[y][x] = '4' if d == 1 else '5' if d <= 3 else '6'
def limb(G, pts, widths, over=False):
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: cells.add((x, y))
    for x, y in cells:
        if G[y][x] == '.' or over: G[y][x] = 'L' if (x - 1, y - 1) not in cells else 'g' if (x + 1, y + 1) not in cells else 'G'
    if over:
        for x, y in cells:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + a, y + b) not in cells and ok(x + a, y + b) and G[y + b][x + a] != '.': G[y + b][x + a] = 'O'
def fire(G, x0, tops, base, only_empty=True):
    """Flat fire: for every column from x0 the row of its top; it stands on row `base`."""
    for i, t in enumerate(tops):
        for y in range(max(0, t), base + 1):
            x = x0 + i
            if ok(x, y) and (G[y][x] == '.' or not only_empty): G[y][x] = '4' if y - t < 2 else '5' if y - t < 5 else '6' if base - y > 1 else '7'
def outline(G):
    for x, y in [(x, y) for y in range(S) for x in range(S) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
def write(G, n):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'ifrit_leap_shape_%d.txt' % n), 'w', newline='\n').write('\n'.join(['# Ifrit blazing leap, outline sketch %d of 5' % n, 'SIZE 112 112'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
new = lambda: [['.'] * S for _ in range(S)]
FOOT = ['.GGGGGG.', 'LGGGGGGg', 'GGGGGGGg']
def feet(G, pts):
    for x, y in pts:
        for j, row in enumerate(FOOT):
            for i, c in enumerate(row):
                if c != '.' and ok(x - 4 + i, y - 2 + j) and G[y - 2 + j][x - 4 + i] == '.': G[y - 2 + j][x - 4 + i] = c
FIST = ['.LGG.', 'LGGGg', 'GGGGg', '.Ggg.']
def fists(G, pts):
    for x, y in pts:
        for j, row in enumerate(FIST):
            for i, c in enumerate(row):
                if c != '.' and ok(x - 2 + i, y - 2 + j): G[y - 2 + j][x - 2 + i] = c

# 1 the crouch
G = new(); upper(G, 28)
limb(G, [(48, 96), (34, 94), (39, 104)], [9, 8, 7]); limb(G, [(64, 96), (78, 94), (73, 104)], [9, 8, 7]); feet(G, [(38, 105), (74, 105)])
limb(G, [(31, 60), (17, 56), (25, 76)], [10, 8, 7]); limb(G, [(79, 60), (95, 56), (87, 76)], [10, 8, 7]); fists(G, [(26, 78), (86, 78)])
outline(G)
fire(G, 26, [104, 102, 105, 103], 106); fire(G, 82, [105, 102, 104, 103], 106); fire(G, 52, [104, 105, 102, 104, 105, 103], 106)
write(G, 1)
# 2 up: the spear
G = new(); upper(G, 2, 14, [(3, -17), (7, -16), (11, -15), (15, -14), (19, -13), (23, -12), (27, -11), (31, -10), (35, -9), (39, -8), (43, -7), (47, -6), (51, -5), (55, -4), (59, -3), (63, -2), (67, -1)])
limb(G, [(54, 72), (41, 63), (45, 79)], [9, 9, 7]); feet(G, [(44, 81)])                      # the near knee pulled up to the belly
limb(G, [(67, 73), (78, 87), (88, 100)], [9, 8, 6]); feet(G, [(90, 102)])                     # the far leg stretched out behind
limb(G, [(35, 33), (24, 25), (15, 14)], [10, 8, 7]); fists(G, [(14, 12)])                     # his right fist raised
limb(G, [(83, 33), (94, 45), (100, 58)], [10, 8, 7]); fists(G, [(101, 60)])                   # the other arm back
outline(G)
for y, row in enumerate(['..4..', '.454.', '.464.', '45654', '46764', '46764', '.565.']):   # his flame on the raised fist
    for i, c in enumerate(row):
        if c != '.': G[2 + y][12 + i] = c
plume(G, 74, [[(72, 78)], [(73, 82)], [(76, 84), (87, 89)], [(78, 90)], [(79, 93)], [(83, 94), (97, 99)], [(85, 99)], [(86, 103)], [(89, 102), (105, 107)], [(90, 107)], [(92, 110)], [(93, 108)],
              [(95, 111)], [(96, 111)], [(99, 111)], [(101, 109)], [(104, 111)], [(107, 110)]])
write(G, 2)
# 3 the high point: the bow
G = new(); upper(G, 18, 8, [(12, 8), (24, 5), (34, 1), (46, -3), (58, -4), (72, -1)])
for y, (a, b) in zip(range(78, 90), [(70, 78), (70, 82), (71, 86), (72, 90), (72, 93), (73, 95), (74, 96), (76, 95), (78, 93), (80, 90), (82, 88), (84, 86)]):   # the loincloth flying
    for x in range(a, b + 1):
        if G[y][x] == '.': G[y][x] = 'r'
limb(G, [(48, 90), (43, 101), (60, 107)], [9, 8, 7]); feet(G, [(63, 108)])                    # both knees bent back, one higher
limb(G, [(60, 90), (63, 99), (80, 97)], [9, 8, 7]); feet(G, [(83, 97)])
limb(G, [(40, 48), (38, 28), (60, 10)], [10, 8, 7]); limb(G, [(88, 48), (92, 28), (70, 10)], [10, 8, 7]); fists(G, [(62, 7), (67, 7)])   # both fists joined over his head
outline(G)
# the crown of flame, flaring behind head and shoulders and swept back
plume(G, 0, [[(66, 69), (84, 86)], [(64, 71), (82, 88)], [(60, 72), (80, 90), (100, 102)], [(42, 44), (57, 74), (78, 92), (98, 103)], [(39, 46), (54, 93), (97, 105)], [(37, 48), (51, 95), (97, 106)],
             [(34, 49), (51, 107)], [(32, 108)], [(29, 108)], [(27, 109)], [(24, 109)], [(22, 108)], [(20, 108)], [(19, 107)], [(18, 107)], [(17, 106)], [(17, 105)], [(18, 104)], [(19, 103)],
             [(21, 102)], [(23, 100)], [(25, 35), (88, 98)], [(27, 33), (90, 96)], [(28, 31), (92, 94)]])
write(G, 3)
# 4 down: folded
G = new(); upper(G, 14, 12, [(12, -16), (24, -13), (34, -9), (46, -5), (58, -2)])
limb(G, [(53, 86), (44, 95), (38, 104)], [9, 8, 7]); feet(G, [(36, 105)])                     # the front foot reaching ahead
limb(G, [(65, 86), (73, 96), (69, 106)], [9, 8, 7]); feet(G, [(68, 108)])                     # the other foot behind and lower
limb(G, [(34, 46), (22, 57), (14, 69)], [10, 8, 7]); fists(G, [(13, 71)])                     # fists coming down in front
outline(G)
limb(G, [(44, 58), (31, 69), (21, 78)], [9, 8, 7]); fists(G, [(20, 80)])                     # the far fist, below the near one
outline(G)
plume(G, 0, [[(100, 103)], [(96, 105), (108, 110)], [(92, 107)], [(88, 104), (107, 111)], [(84, 106)], [(79, 101), (104, 107)], [(76, 102)], [(71, 97), (100, 103)], [(68, 98)], [(63, 93), (96, 98)],
             [(60, 92)], [(55, 88)], [(52, 89)], [(49, 84)], [(47, 85)], [(45, 80)], [(46, 82)], [(48, 78)]])
write(G, 4)
# 5 the landing
G = new(); upper(G, 30)
limb(G, [(48, 98), (30, 96), (36, 104)], [9, 8, 7]); limb(G, [(64, 98), (82, 96), (76, 104)], [9, 8, 7]); feet(G, [(34, 105), (78, 105)])
limb(G, [(31, 62), (36, 82), (50, 102)], [10, 8, 7]); fists(G, [(51, 103)])
limb(G, [(79, 62), (97, 54), (103, 40)], [10, 8, 7]); fists(G, [(104, 38)])
outline(G)
fire(G, 0, [98, 94, 96, 92, 95, 97, 94, 98, 96, 99, 97, 100, 98, 101, 100, 102, 101, 103, 102, 104, 103, 104, 105, 104, 105, 105], 106)
fire(G, 86, [105, 105, 104, 105, 104, 103, 104, 102, 103, 101, 102, 100, 101, 98, 100, 97, 99, 96, 98, 94, 97, 95, 92, 96, 94, 98], 106)
write(G, 5)
print('written')
