"""OUTLINE SKETCH, not finished art: the Ifrit's blazing leap, 112 x 112, 5 pictures (once, 0.4 s). Feet line row 106,
middle x 56, as his flare-up. Run from podcast-studio: python game/art-src/boss/plans/ifrit_leap_shapes.py OUT_FOLDER
His head, horns, burning shoulders, chest and loincloth are his own finished picture (idle, picture 1) moved up or down
by a typed amount; the arms and legs are flat typed shapes for now (joints and thickness), the fire flat typed tongues.
  1 the crouch: sunk low, knees wide, elbows back and up, fists by the hips, sparks at his feet: "he's about to jump"
  2 up in a streak of fire: body stretched, arms pinned back, legs together, a wide column of fire behind and beside
    his legs from the ground, tallest at its edges
  3 the high point: knees tucked, arms thrown wide and up, the crown of flame trailing below him
  4 down, both feet first: legs straight, soles down, arms up, the shoulder fire streaming up above him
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
def upper(G, uy, ux=8):
    """His own head, horns, shoulders, chest and loincloth (idle rows 0-72), without the arms: moved to (ux, uy)."""
    for y in range(73):
        for x in range(96):
            c = IDLE[y][x]
            if c == '.' or (x <= 29 and y >= 34) or (x >= 66 and 27 <= y <= 40) or (x >= 76 and y <= 40): continue
            if ok(x + ux, y + uy): G[y + uy][x + ux] = c
def limb(G, pts, widths):
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: cells.add((x, y))
    for x, y in cells:
        if G[y][x] == '.': G[y][x] = 'L' if (x - 1, y - 1) not in cells else 'g' if (x + 1, y + 1) not in cells else 'G'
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
# 2 up in a streak of fire
G = new(); upper(G, 2)
limb(G, [(51, 72), (53, 84), (54, 96)], [9, 8, 6]); limb(G, [(61, 72), (59, 84), (58, 96)], [9, 8, 6])
for x, y in ((53, 98), (59, 98)): G[y][x] = 'G'; G[y + 1][x] = 'G'; G[y + 2][x] = 'g'
limb(G, [(31, 34), (26, 48), (30, 62)], [10, 8, 7]); limb(G, [(79, 34), (86, 48), (82, 62)], [10, 8, 7]); fists(G, [(30, 64), (82, 64)])
outline(G)
# the streak: a wide column of fire behind and beside his legs, tallest at its two edges, low under his feet (nothing rises between his legs)
fire(G, 34, [104, 98, 92, 96, 88, 82, 86, 78, 74, 80, 84, 90, 96, 100, 103, 101, 104, 102, 104, 103, 101, 104, 102, 103, 104, 101, 103, 100, 97, 92, 86, 82, 76, 72, 78, 84, 80, 88, 94, 90, 97, 101, 105], 106)
fire(G, 22, [70, 64, 60, 66, 72, 68, 76], 80); fire(G, 84, [74, 68, 62, 66, 60, 68, 74], 80)
write(G, 2)
# 3 the high point
G = new(); upper(G, 0)
limb(G, [(50, 70), (38, 80), (48, 90)], [9, 8, 7]); limb(G, [(62, 70), (74, 80), (64, 90)], [9, 8, 7]); feet(G, [(49, 92), (63, 92)])
limb(G, [(31, 32), (16, 26), (10, 10)], [10, 8, 7]); limb(G, [(79, 32), (96, 26), (102, 10)], [10, 8, 7]); fists(G, [(9, 8), (103, 8)])
outline(G)
fire(G, 26, [108, 104, 100, 103, 98, 101, 105, 102, 97, 100, 104, 101, 96, 99, 103, 100, 104, 102, 98, 101, 105, 103, 99, 102, 106, 104, 100, 97, 101, 104, 102, 98, 101, 105, 103, 99, 96, 100,
             103, 101, 105, 102, 98, 100, 104, 101, 97, 100, 103, 99, 102, 105, 101, 98, 102, 105, 103, 100, 104, 108], 110)
write(G, 3)
# 4 down, both feet first
G = new(); upper(G, 10)
limb(G, [(50, 80), (48, 92), (47, 103)], [9, 8, 7]); limb(G, [(62, 80), (64, 92), (65, 103)], [9, 8, 7]); feet(G, [(46, 105), (66, 105)])
limb(G, [(31, 42), (20, 30), (24, 14)], [10, 8, 7]); limb(G, [(79, 42), (92, 30), (88, 14)], [10, 8, 7]); fists(G, [(24, 12), (88, 12)])
outline(G)
fire(G, 28, [20, 12, 6, 10, 2, 0, 4, 9, 3, 7, 12, 8, 14, 18], 26); fire(G, 70, [18, 12, 8, 13, 6, 2, 0, 5, 1, 7, 3, 9, 14, 20], 26)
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
