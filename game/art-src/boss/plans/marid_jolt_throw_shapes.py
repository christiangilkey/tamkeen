"""POSE SKETCH, not finished art: the Marid struck by his own bolt (4 pictures) and throwing a rod (5), 96 x 96.
Run: python marid_jolt_throw_shapes.py OUT_FOLDER   (from podcast-studio; writes marid_pose_<name>.txt there)
Each picture starts from one of his finished pictures (web/game-art/boss/marid/idle.png, attack.png), so his face,
sash and lamp are his own, pixel for pixel. Typed here, as flat shapes for now: the hair on end, the right arm in its
new poses, a fist, the rod in his hand, the bolts and sparks. All typed places are in the standing picture's own
coordinates (idle, picture 1); OFF is how far his body sits from there in the picture a pose starts from.
  jolt   1 struck: lit white-blue, every hair on end, fingers splayed, bolts over him, the lamp knocked aside, its lid up
         2 rigid: the same in his own colours, the bolts elsewhere, the lamp knocked the other way
         3 it runs off him: hair half down, last sparks
         4 furious: up again, the fist shaking by his face
  throw  1 his right hand closes round a rod standing beside him   2 he heaves it up out of its foot, straight up
         3 THE WARNING: the rod level over his head like a spear, the arm cocked behind it, the other hand aiming
         4 thrown: the arm flung forward over his head, hand open (the rod is in the air: the code's flying rod)
         5 he settles, hand back on the hip"""
import os, sys
from PIL import Image
OUT = sys.argv[1]
LEG = {'O': '#2e222f', '1': '#323353', '2': '#484a77', '3': '#4d65b4', '4': '#4d9be6', '5': '#8fd3ff', 'a': '#0b5e65', 'b': '#0b8a8f', 'c': '#0eaf9b', 'd': '#30e1b9', 'e': '#8ff8e2',
       'm': '#45293f', 'n': '#6b3e75', 'k': '#905ea9', 'p': '#a884f3', 'r': '#eaaded', 'q': '#f79617', 'y': '#f9c22b', 'Y': '#fbff86', 'w': '#c7dcd0', 'W': '#ffffff', 's': '#831c5d',
       't': '#c32454', 'u': '#f04f78', 'g': '#9e4539', 'h': '#cd683d', 'i': '#7f708a', 'j': '#3e3546', 'l': '#9babb2', 'x': '#625565'}
INV = {tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)): k for k, v in LEG.items()}
def frame(name, f):
    im = Image.open('web/game-art/boss/marid/%s.png' % name).convert('RGBA').crop((f * 96, 0, f * 96 + 96, 96))
    return [['.' if im.getpixel((x, y))[3] == 0 else INV[im.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
OFF = {('idle', 0): (0, 0), ('attack', 0): (3, -2), ('attack', 2): (-2, 5), ('attack', 3): (-3, 10), ('attack', 5): (-1, 2)}
ok = lambda x, y: 0 <= x < 96 and 0 <= y < 96
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'marid_pose_%s.txt' % name), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
def tidy(G, box):
    """After a part is taken out: outline pixels left with nothing to outline go too."""
    x0, y0, x1, y1 = box
    for _ in range(3):
        for y in range(max(0, y0 - 2), min(96, y1 + 3)):
            for x in range(max(0, x0 - 2), min(96, x1 + 3)):
                if G[y][x] == 'O' and not any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a in (-1, 0, 1) for b in (-1, 0, 1)): G[y][x] = '.'
def outline(G):
    for x, y in [(x, y) for y in range(96) for x in range(96) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
def clear(G, x0, y0, x1, y1, only=None):
    for y in range(max(0, y0), min(96, y1 + 1)):
        for x in range(max(0, x0), min(96, x1 + 1)):
            if only is None or G[y][x] in only: G[y][x] = '.'
def run(G, pts, tone, wide=1):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            x = int(round(x0 + (x1 - x0) * i / float(n))); y = int(round(y0 + (y1 - y0) * i / float(n)))
            for w in range(wide):
                if ok(x + w, y): G[y][x + w] = tone
def limb(G, pts, widths, behind=False):
    """A flat arm for the sketch: typed joints and how thick it is at each. Lit above, dark below."""
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: cells.add((x, y))
    for x, y in cells:
        if behind and G[y][x] != '.': continue
        up = sum((x - a, y - a) in cells for a in (1, 2)); down = sum((x + a, y + a) in cells for a in (1, 2))
        G[y][x] = '4' if up < 2 else '2' if down < 2 else '3'
def spike(G, base, tip, w):
    """One stiff hair: a typed root, a typed tip, how wide it is at the root."""
    (x0, y0), (x1, y1) = base, tip; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = max(0.5, w * (1 - t) / 2.0)
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3 and G[y][x] in '.O':
                    G[y][x] = 'e' if x < cx - r * 0.4 else 'b' if x > cx + r * 0.5 else 'd'
def stamp(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and ok(x + i, y + j): G[y + j][x + i] = c
def rod(G, tail, tip, crumbs=False):
    """The rod in his hand, flat: pole, ball a little behind its point."""
    (x0, y0), (x1, y1) = tail, tip; n = max(abs(x1 - x0), abs(y1 - y0)); steep = abs(y1 - y0) > abs(x1 - x0)
    for i in range(n + 1):
        t = i / float(n); x = int(round(x0 + (x1 - x0) * t)); y = int(round(y0 + (y1 - y0) * t))
        for w, c in enumerate('lj' if t < 0.93 else 'l'):
            xx, yy = (x + w, y) if steep else (x, y + w)
            if ok(xx, yy): G[yy][xx] = c
    bx, by = int(round(x0 + (x1 - x0) * 0.8)), int(round(y0 + (y1 - y0) * 0.8))
    stamp(G, bx - 2, by - 2, ['.444.', '45443', '44433', '44332', '.332.'])
    if crumbs:
        for a, b in ((-2, 2), (2, 4), (-1, 6), (3, 8)):
            if ok(x0 + a, y0 + b): G[y0 + b][x0 + a] = 'x'
def start(src, erase_fx=None):
    """One of his finished pictures, without the attack's own light effects (the small loose pieces round him)."""
    G = frame(*src); dx, dy = OFF[src]
    if erase_fx: clear(G, *erase_fx)
    seen = set()
    for y in range(96):
        for x in range(96):
            if G[y][x] == '.' or (x, y) in seen: continue
            part, todo = [], [(x, y)]; seen.add((x, y))
            while todo:
                a, b = todo.pop(); part.append((a, b))
                for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1), (a + 1, b + 1), (a - 1, b - 1), (a + 1, b - 1), (a - 1, b + 1)):
                    if ok(c, d) and G[d][c] != '.' and (c, d) not in seen: seen.add((c, d)); todo.append((c, d))
            if len(part) < 150:
                for a, b in part: G[b][a] = '.'
    return G, dx, dy
def no_right_arm(G, dx, dy):
    """His right arm (hand on the hip) below the shoulder is taken out, to be typed in a new pose."""
    for y in range(96):
        for x in range(96):
            u, v = x - dx, y - dy
            if (u >= 80 and 43 <= v <= 52) or (u >= 72 and 53 <= v <= 56) or (u >= 71 and v == 57) or (u >= 66 and 58 <= v <= 61): G[y][x] = '.'
    tidy(G, (66 + dx, 43 + dy, 95, 61 + dy))
def hair_up(G, dx, dy, spikes):
    """The swept tips of his mane are taken out and stiff spikes typed in their place."""
    for y in range(96):
        for x in range(96):
            u, v = x - dx, y - dy
            if u >= 63 and v <= 23 and G[y][x] in 'abcde': G[y][x] = '.'
    tidy(G, (60 + dx, 0, 95, 25 + dy))
    for (bx, by), (tx, ty), w in spikes: spike(G, (bx + dx, by + dy), (tx + dx, ty + dy), w)
def lamp(G, sx, lid):
    """The lamp knocked sideways by sx; its lid lifted by `lid`."""
    cells = [(x, y, G[y][x]) for y in range(72, 96) for x in range(0, 51) if G[y][x] != '.' and (y >= 76 or x < 30)]
    for x, y, c in cells: G[y][x] = '.'
    for x, y, c in cells:
        up = lid if (y <= 79 and 17 <= x <= 33) else 0
        if ok(x + sx, y - up): G[y - up][x + sx] = c
    if lid:
        for x in range(20 + sx, 31 + sx): G[79][x] = 'O'; G[78][x] = 'g' if x % 3 else 'O'
SPIKES_FULL = [((46, 7), (43, -7), 4), ((52, 7), (52, -11), 5), ((58, 7), (61, -10), 5), ((63, 9), (71, -6), 5), ((65, 13), (79, 1), 5), ((66, 17), (82, 11), 4), ((65, 21), (79, 23), 4)]
SPIKES_FULL2 = [((46, 7), (44, -8), 4), ((52, 7), (51, -10), 5), ((58, 7), (62, -11), 5), ((63, 9), (72, -4), 5), ((65, 13), (80, 3), 5), ((66, 17), (81, 13), 4), ((65, 21), (78, 25), 4)]
SPIKES_HALF = [((52, 7), (53, -1), 5), ((58, 7), (62, -2), 5), ((63, 9), (72, 1), 5), ((65, 13), (77, 8), 5), ((66, 17), (79, 15), 4), ((65, 21), (77, 22), 4)]
FLASH = dict(zip('12345abcde', '2345Wbcdee'))
FIST = ['..OOOOO..', '.O44443O.', 'O4544433O', 'O4443332O', 'O4333322O', '.O33222O.', '..OOOOO..']
FIST_BIG = ['...OOOOOOO..', '..O4445443O.', '.O45544O443O', 'O455444O4433', 'O4444433O332', 'O444333322OO', '.O3333222O..', '..O33222O...', '...OOOOO....']

# ---------------------------------------------------------------- the jolt
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
for y in range(96):
    for x in range(96):
        if G[y][x] in FLASH and not (y >= 76 and x < 51): G[y][x] = FLASH[G[y][x]]
hair_up(G, dx, dy, SPIKES_FULL); outline(G); lamp(G, -2, 2)
for pts in ([(36, 44), (42, 50), (39, 56), (47, 61), (44, 68)], [(60, 40), (66, 46), (62, 52), (70, 58)], [(20, 48), (26, 52), (24, 57), (31, 60)], [(84, 44), (88, 52), (85, 58), (90, 64)],
            [(30, 20), (26, 14), (31, 9), (27, 3)], [(49, 72), (45, 78), (50, 83)]): run(G, pts, 'Y'); run(G, pts[1:3], 'W')
write(G, 'jolt_1', 'Marid struck 1 of 4 (pose sketch)')
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
hair_up(G, dx, dy, SPIKES_FULL2); outline(G); lamp(G, 2, 0)
for pts in ([(50, 42), (44, 48), (49, 54), (43, 60)], [(70, 38), (74, 46), (69, 52), (75, 60), (71, 66)], [(10, 34), (14, 40), (11, 46), (16, 52)], [(40, 22), (34, 26), (38, 32)],
            [(86, 40), (91, 47), (87, 55)], [(46, 74), (50, 80), (46, 85)]): run(G, pts, 'Y'); run(G, pts[1:3], 'W')
write(G, 'jolt_2', 'Marid struck 2 of 4 (pose sketch)')
G, dx, dy = start(('attack', 5), (0, 0, 22, 14))
hair_up(G, dx, dy, SPIKES_HALF); outline(G)
for pts in ([(58, 44), (62, 49), (59, 54)], [(24, 44), (28, 48), (26, 52)], [(76, 4), (80, 2)], [(84, 14), (87, 11)]): run(G, pts, 'Y')
write(G, 'jolt_3', 'Marid struck 3 of 4 (pose sketch)')
G, dx, dy = start(('attack', 0), (12, 2, 31, 13))
clear(G, 12, 14, 31, 30)                                                      # the open hand goes; a fist on the same wrist
tidy(G, (12, 14, 31, 30)); stamp(G, 18, 22, FIST_BIG); outline(G)
for pts in ([(14, 24), (12, 27)], [(33, 22), (32, 25)], [(16, 19), (19, 17)], [(28, 18), (31, 20)]): run(G, pts, 'W')     # the fist shaking
for pts in ([(80, 6), (84, 3)], [(86, 18), (90, 16)]): run(G, pts, 'Y')
write(G, 'jolt_4', 'Marid struck 4 of 4: furious (pose sketch)')

# ---------------------------------------------------------------- the throw
ROD = ['................', '................', '........O.......', '.......OlO......', '.......OlO......', '.......OijO.....', '.......OijO.....', '.......OijO.....', '......OOiOO.....',
       '.....O5432O.....', '....O454332O....', '....O443321O....', '....O333221O....', '.....O2211O.....', '......OOOOO.....'] + ['.......OijO.....'] * 2 + ['......OijO......'] * 21 + \
      ['.....OOijO......', '....OwwijOO.....', '...OwwlliixO....', '..OwwlliiixxO...', '..OlliiixxxjO...', '..OOxxxjjj1OO...', '.Owwlli.jwlixO..', '.OlliixOjliixjO.', '.OiixxjOjxxxj1O.',
       '..OOOOOOOOOOOOO.']
G, dx, dy = start(('idle', 0))
no_right_arm(G, dx, dy)
limb(G, [(84, 41), (80, 58), (87, 71)], [9, 8, 6]); outline(G); stamp(G, 80, 48, ROD); stamp(G, 83, 67, FIST)
write(G, 'throw_1', 'Marid throw 1 of 5: grips a rod (pose sketch)')
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
no_right_arm(G, dx, dy); rod(G, (89, 52), (89, 4), True)
limb(G, [(82, 46), (92, 38), (90, 26)], [9, 8, 6]); stamp(G, 85, 22, FIST); outline(G)
write(G, 'throw_2', 'Marid throw 2 of 5: heaves it up (pose sketch)')
G, dx, dy = start(('attack', 3), (0, 0, 22, 19))
no_right_arm(G, dx, dy); rod(G, (88, 6), (36, 10))
limb(G, [(81, 51), (91, 32), (76, 10)], [9, 8, 6]); stamp(G, 70, 5, FIST); outline(G)
for pts in ([(46, 9), (42, 3), (45, 0)], [(47, 9), (52, 4), (50, 1)], [(45, 10), (39, 5)], [(46, 11), (41, 14), (38, 12)], [(48, 11), (53, 14)]): run(G, pts, 'Y')
write(G, 'throw_3', 'Marid throw 3 of 5: THE WARNING, wound back (pose sketch)')
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
no_right_arm(G, dx, dy)
limb(G, [(82, 46), (74, 22), (52, 8)], [9, 8, 6], True); stamp(G, 43, 3, ['..OOOOOOO', '.O4444443', 'O55444433', '.O4443332', '..O33322O', '...OOOOO.']); outline(G)
for pts in ([(88, 14), (80, 6), (66, 2)], [(92, 22), (88, 12)], [(38, 6), (30, 6)], [(36, 10), (26, 11)], [(37, 2), (31, 1)]): run(G, pts, 'W')
write(G, 'throw_4', 'Marid throw 4 of 5: thrown (pose sketch; the rod is the flying rod, from about (40, 6))')
G, dx, dy = start(('attack', 5), (0, 0, 22, 14))
write(G, 'throw_5', 'Marid throw 5 of 5: settles (pose sketch)')
print('written')
