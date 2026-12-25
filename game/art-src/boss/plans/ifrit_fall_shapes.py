"""SHAPE CHECK, not finished art: the Ifrit's fall (six pictures, 96x96) with his own legs, as flat shapes.
Run from podcast-studio: python game/art-src/boss/plans/ifrit_fall_shapes.py OUT_FOLDER   (writes ifrit_fall_shape_1..6.txt)
The game's fall strip let his legs shrink to stubs while the body sank. Here his feet stay on the ground and his legs
fold: in 2 the knees give way, in 3 he takes half a step outward, in 4 he sinks between his knees and in 5 and 6 he
sits on his haunches, the belly between the knees. Head, chest, belly and arms are the fall's own pictures, untouched;
only everything from the waist down is new. His arms hang in front of his thighs.
HIS SHEET (his standing picture): hips at x 40 and 54, thigh 18 to 20, shin 13 to 15, his own grey feet; baggy cloth
from the waist over each thigh. Kept here: as a thigh lifts and turns toward us its cloth lifts with it, one broad
round shape with its hem across the knee; the bare shin stands upright under it, 8 to 10 rows of it showing, on his
own foot; the knees stand over or a little outside the feet. Between the legs only a low shadowed fold, never a point.
Typed per picture: the cloth of his left leg as rows (first column, last column or J = joined to the other leg), the
fold, his left shin, and how far each foot has stepped out. His right leg is the left one mirrored (x -> 94 - x; the
right shin 2 px less, because that arm hangs closer in)."""
import os, sys
from PIL import Image
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
LEG = {}
for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
    l = l.strip()
    if len(l) > 2 and l[1] == '=' and l[2] == '#': LEG.setdefault(l[0], l[2:].lower())
REV = {}
for k, v in LEG.items(): REV.setdefault(v, k)
def grid(path, n):
    im = Image.open(os.path.join(ROOT, path)).convert('RGBA').crop((n * 96, 0, n * 96 + 96, 96))
    return [['.' if im.getpixel((x, y))[3] == 0 else REV.get('#%02x%02x%02x' % im.getpixel((x, y))[:3], 'L') for x in range(96)] for y in range(96)]
IDLE = grid('web/game-art/boss/ifrit/idle.png', 0)
J = 'J'
# per picture: the waist's first row; how far each foot has stepped out; the left cloth; the rows where the middle lies in shadow; the fold below
FALL = {
    2: dict(waist=67, step=(0, 0), back=1, shade=(0, 0), shin=(79, 85, 33, 40), fold={73: (47, 47), 74: (46, 48), 75: (46, 48)},
            cloth={67: (37, J), 68: (35, J), 69: (33, J), 70: (32, J), 71: (31, J), 72: (30, J), 73: (29, 46), 74: (28, 45), 75: (28, 45), 76: (28, 44),
                   77: (29, 43), 78: (30, 42), 79: (32, 40)}),
    3: dict(waist=67, step=(6, 4), back=2, shade=(0, 0), shin=(78, 85, 28, 35), fold={72: (47, 47), 73: (46, 48), 74: (45, 49)},
            cloth={67: (37, J), 68: (35, J), 69: (33, J), 70: (31, J), 71: (29, J), 72: (27, 46), 73: (26, 45), 74: (25, 44), 75: (24, 42), 76: (24, 40),
                   77: (25, 39), 78: (27, 37)}),
    4: dict(waist=74, step=(6, 4), back=2, shade=(74, 77), shin=(77, 85, 28, 35), fold={78: (42, 52)},
            cloth={65: (29, 34), 66: (27, 36), 67: (26, 37), 68: (25, 38), 69: (24, 38), 70: (24, 38), 71: (24, 38), 72: (24, 38), 73: (24, 38), 74: (24, J),
                   75: (25, J), 76: (26, J), 77: (36, J)}),
    5: dict(waist=78, step=(6, 4), back=2, shade=(78, 79), shin=(78, 85, 28, 35), fold={80: (42, 52)},
            cloth={66: (29, 34), 67: (27, 36), 68: (26, 37), 69: (25, 38), 70: (24, 38), 71: (24, 38), 72: (24, 38), 73: (24, 38), 74: (24, 38), 75: (24, 38),
                   76: (25, 38), 77: (26, 38), 78: (36, J), 79: (38, J)}),
}
FALL[6] = FALL[5]
def build(n):
    G = grid('web/game-art/boss/ifrit/faint.png', n - 1)
    if n == 1: return G
    f = FALL[n]; arm = lambda x, y: x <= 28 or x >= (62 if n == 2 and y < 89 else 63)
    for y in range(f['waist'], 96):                                               # the old cloth, stubs and feet go
        for x in range(28 if y < 82 else 29, 66 if (n == 2 and y >= 89) else 96):
            if not arm(x, y) or (n == 2 and y >= 89 and x < 66): G[y][x] = '.'
    new = {}
    y0, y1, x0, x1 = f['shin']
    for y in range(y0, y1 + 1):                                                   # his shins, upright under the knees
        for x in range(x0, x1 + 1): new[(x, y)] = 'G'; new[(94 - x - f['back'], y)] = 'G'
    for side in (0, 1):                                                           # his own feet (and ankles) from his standing picture, stepped out
        for y in range(86, 94):
            for x in (range(27, 48) if side == 0 else range(48, 65)):
                if IDLE[y][x] != '.': new[(x + (-f['step'][0] if side == 0 else f['step'][1]), y)] = IDLE[y][x]
    for y, (a, b) in f['fold'].items():
        for x in range(a, b + 1): new[(x, y)] = 'f'
    for y, (a, b) in f['cloth'].items():
        for x in range(a, (47 if b == J else b) + 1):
            tone = 'f' if (b == J and f['shade'][0] <= y <= f['shade'][1] and x >= 39) else '1'
            new[(x, y)] = tone; new[(94 - x, y)] = tone
    cloth = {q for q, c in new.items() if c in '1f'}
    for (x, y), c in new.items():
        if arm(x, y) and G[y][x] != '.': continue                                 # his arms and hands hang in front
        G[y][x] = c
    for (x, y) in cloth:                                                          # a dark line where the cloth lies on his belly or over a shin
        if G[y][x] not in '1f': continue
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + a, y + b)
            if q not in cloth and 0 <= q[1] < 96 and G[q[1]][q[0]] not in '.O' and not arm(*q): G[y][x] = 'O'
    for x, y in [(x, y) for y in range(96) for x in range(96) if G[y][x] == '.' and any((x + a, y + b) in new and G[y + b][x + a] != '.' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + b < 96 and 0 <= x + a < 96)]:
        G[y][x] = 'O'
    return G
for n in range(1, 7):
    G = build(n); used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'ifrit_fall_shape_%d.txt' % n), 'w', newline='\n').write('\n'.join(['# Ifrit, fall %d, shape check of the legs (flat)' % n, 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(n, len(used), 'colours')
