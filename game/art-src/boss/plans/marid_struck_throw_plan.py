"""The Marid struck by his own bolt (marid_struck_1..4.txt, once, 0.45 s) and throwing a rod (marid_throw_1..5.txt, once).
96 x 96, he faces left, the lamp where it always stands. Run from podcast-studio: python game/art-src/boss/plans/marid_struck_throw_plan.py
Each picture starts from one of his finished pictures (web/game-art/boss/marid/idle.png, attack.png) without the attack's
own lights, so his face, sash and lamp are his own, pixel for pixel. Typed here by hand:
  LEAN      how far each band of rows of his body is pushed sideways (he leans in, back, or throws himself forward)
  ARMS      his right arm in its new poses: shoulder, biceps, elbow, forearm, wrist as typed places with a typed thickness
            at each, lit from the top left, the gold bracelet on the wrist as in his standing picture
  HANDS     typed shapes: a fist round an upright pole, a fist round a level pole, a big clenched fist, an open hand
  HAIR      every stiff hair as its root, its tip and its width; singed tips dark
  THE ROD   the level's own iron rod (as in marid_rod_plan.py) upright; typed anew lying level for the wind-back
  bolts, sparks, steam, the lamp's lid: typed corner points and pixels
All places are in the frame's own coordinates unless a line says "standing coordinates" (his standing picture, idle 1);
OFF is how far his body sits from there in the picture a pose starts from.
  struck 1 lit white-blue, every hair on end, fingers splayed, bolts over him, the lamp knocked aside, its lid jumping clear
         2 rigid, in his own colours, the bolts elsewhere, the lamp knocked the other way
         3 it runs off him: hair half down, last sparks
         4 furious: leaning in on the player, a big fist shaking, brows down, hair singed and crooked, steam off it
  throw  1 he bends to a rod standing beside him and grips it just under its ball   2 heaves it up out of its foot
         3 THE WARNING (held): leaning back, the rod level over his head like a spear, crackling at its ball, the arm
           cocked behind it, the other hand aiming   4 thrown: his body flung forward over the lamp, the arm stretched
           out at the target in front of his hair, hand open (the rod is in the air: the code's flying rod, from about
           (22, 9))   5 he settles, hand back on the hip"""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', '1': '#323353', '2': '#484a77', '3': '#4d65b4', '4': '#4d9be6', '5': '#8fd3ff', 'a': '#0b5e65', 'b': '#0b8a8f', 'c': '#0eaf9b', 'd': '#30e1b9', 'e': '#8ff8e2',
       'm': '#45293f', 'n': '#6b3e75', 'k': '#905ea9', 'p': '#a884f3', 'r': '#eaaded', 'q': '#f79617', 'y': '#f9c22b', 'Y': '#fbff86', 'w': '#c7dcd0', 'W': '#ffffff', 's': '#831c5d',
       't': '#c32454', 'u': '#f04f78', 'g': '#9e4539', 'h': '#cd683d', 'i': '#7f708a', 'j': '#3e3546', 'l': '#9babb2', 'x': '#625565', 'z': '#966c6c'}
INV = {tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)): k for k, v in LEG.items()}
INV[(0x45, 0x29, 0x3f)] = 'm'
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
def frame(name, f):
    im = Image.open(os.path.join(ROOT, 'web', 'game-art', 'boss', 'marid', name + '.png')).convert('RGBA').crop((f * 96, 0, f * 96 + 96, 96))
    return [['.' if im.getpixel((x, y))[3] == 0 else INV[im.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
OFF = {('idle', 0): (0, 0), ('attack', 0): (3, -2), ('attack', 2): (-2, 5), ('attack', 3): (-3, 10), ('attack', 5): (-1, 2)}
ok = lambda x, y: 0 <= x < 96 and 0 <= y < 96
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(HERE, name + '.txt'), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, len(used), 'colours')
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
def clear(G, x0, y0, x1, y1):
    for y in range(max(0, y0), min(96, y1 + 1)):
        for x in range(max(0, x0), min(96, x1 + 1)): G[y][x] = '.'
def run(G, pts, tone, wide=1):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            x = int(round(x0 + (x1 - x0) * i / float(n))); y = int(round(y0 + (y1 - y0) * i / float(n)))
            for w in range(wide):
                if ok(x + w, y): G[y][x + w] = tone
def dots(G, pts, tone):
    for x, y in pts:
        if ok(x, y): G[y][x] = tone
def stamp(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and ok(x + i, y + j): G[y + j][x + i] = c
def start(src, erase_fx=None):
    """One of his finished pictures, without the attack's own lights (the small loose pieces round him)."""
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
def lean(G, bands):
    """His body pushed sideways: bands = (last row, how far), from the top down. The lamp (rows 72 and below, left) stays."""
    def by(y):
        for last, d in bands:
            if y <= last: return d
        return 0
    for y in range(72):
        d = by(y)
        if not d: continue
        row = G[y][:]; G[y] = ['.'] * 96
        for x in range(96):
            if row[x] != '.' and ok(x + d, y): G[y][x + d] = row[x]
    return by
def no_right_arm(G, dx, dy):
    """His right arm (hand on the hip) below the shoulder is taken out, to be typed in a new pose. Standing coordinates."""
    for y in range(96):
        for x in range(96):
            u, v = x - dx, y - dy
            if (u >= 80 and 43 <= v <= 52) or (u >= 72 and 53 <= v <= 56) or (u >= 71 and v == 57) or (u >= 66 and 58 <= v <= 61): G[y][x] = '.'
    tidy(G, (66 + dx, 43 + dy, 95, 61 + dy))
def arm(G, joints, widths, front=False):
    """A real arm: typed places from the shoulder to the wrist, a typed thickness at each. Lit from the top left: a
    light edge and highlight on top, three tones across, a dark underside; the gold bracelet just above the wrist."""
    cells = {}
    total = sum(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1) for a, b in zip(joints, joints[1:])); done = 0
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(joints, joints[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0; along = (done + i) / float(total)
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: cells[(x, y)] = max(cells.get((x, y), 0), along)
        done += n
    sx, sy = joints[0]
    for (x, y), along in cells.items():
        up = 0
        while (x - up - 1, y - up - 1) in cells and up < 4: up += 1
        down = 0
        while (x + down + 1, y + down + 1) in cells and down < 4: down += 1
        if 0.84 <= along <= 0.93: c = 'Y' if up == 0 else 'q' if down == 0 else 'y'               # the bracelet
        elif up == 0: c = '5' if (0.12 < along < 0.4 or 0.55 < along < 0.8) else '4'
        elif up <= 2: c = '5' if (up == 1 and 0.2 < along < 0.32) else '4'
        elif down == 0: c = '1'
        elif down <= 2: c = '2'
        else: c = '3'
        if c == '3' and 0.44 < along < 0.5: c = '2'                                              # the crease of the elbow
        G[y][x] = c
    if front:                                                                                   # where it crosses his body, its own outline
        for (x, y) in list(cells):
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = (x + a, y + b)
                if p not in cells and ok(*p) and (p[0] - sx) ** 2 + (p[1] - sy) ** 2 > 36 and G[p[1]][p[0]] != '.': G[p[1]][p[0]] = 'O'
def spike(G, root, tip, w, singed=False):
    """One stiff hair: a typed root, a typed tip, how wide it is at the root. Light on its left, dark on its right."""
    (x0, y0), (x1, y1) = root, tip; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = max(0.5, w * (1 - t) / 2.0)
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3 and G[y][x] in '.O':
                    c = 'e' if x < cx - r * 0.4 else 'b' if x > cx + r * 0.5 else 'd' if t > 0.25 else 'c'
                    G[y][x] = ('a' if t > 0.75 else 'b' if c != 'e' else 'c') if singed and t > 0.5 else c
def hair_up(G, dx, dy, spikes, singed=False):
    """The swept tips of his mane are taken out and stiff spikes typed in their place. Standing coordinates."""
    for y in range(96):
        for x in range(96):
            u, v = x - dx, y - dy
            if u >= 63 and v <= 23 and G[y][x] in 'abcde': G[y][x] = '.'
    tidy(G, (60 + dx, 0, 95, 25 + dy))
    for (bx, by), (tx, ty), w in spikes: spike(G, (bx + dx, by + dy), (tx + dx, ty + dy), w, singed)
def lamp(G, sx, lid=0):
    """The lamp knocked sideways by sx; its lid (rows 72-80, columns 17-33) jumping up by `lid`, a spark under it."""
    cells = [(x, y, G[y][x]) for y in range(72, 96) for x in range(0, 51) if G[y][x] != '.' and (y >= 76 or x < 30)]
    for x, y, c in cells: G[y][x] = '.'
    for x, y, c in cells:
        up = lid if (y <= 80 and 17 <= x <= 33) else 0
        if ok(x + sx, y - up): G[y - up][x + sx] = c
    if lid:
        for x in range(18 + sx, 33 + sx): G[80][x] = 'O'
        dots(G, [(22 + sx, 79), (25 + sx, 77), (28 + sx, 78)], 'Y'); dots(G, [(24 + sx, 78), (26 + sx, 79)], 'W'); dots(G, [(20 + sx, 77), (30 + sx, 76)], 'y')
def bolts(G, lines, forks=()):
    for pts in lines: run(G, pts, 'Y'); run(G, pts[1:3], 'W')
    for pts in forks: run(G, pts, 'Y')

# ---------------------------------------------------------------- typed hands
FIST_UP = ['..OOOOOOO..', '.O5544443O.', 'O554444332O', 'O211111122O', 'O544443332O', 'O211111122O', 'O444433322O', 'O211111112O', '.O4433221O.', '..OOOOOOO..']      # round an upright pole
FIST_LEVEL = ['..OOOOOOOO..', '.O54154143O.', 'O55414414332', 'O54414414322', 'O44414314322', 'O4433333322O', '.O33322222O.', '..O222211O..', '...OOOOOO...']          # round a level pole
FIST_BIG = ['...OOO.OOO.OO...', '..O554O544O43O..', '.O5544O443O433O.', 'O5544O4443O4332O', 'O544O4443O44332O', 'O44O44433O43322O', 'O4444433OO333221', 'O44443333333221O',
            '.O4433333322211O', '.O333332222211O.', '..OO3322221OO...', '....OOOOOOO.....']                                                                            # clenched, shaking
OPEN = ['......OOO..........', '....OO544O....OOO..', '..OO5544OO...O544O.', '.O5544OO44OOO5443O.', '..OOOO44444444433O.', 'OOOOOOO4444444333O.', 'O5544444444443333O.',
        'OOOOOOO4444433332O.', '..OOOO4O44433322O..', '.O5544OO3333222O...', '..OOOOO4333222O....', '...O444433222O.....', '....OOOOOOOOO......']     # open, fingers at the target

# ---------------------------------------------------------------- the rod
LEVEL_ROD = ['................', '................', '........0.......', '.......050......', '.......050......', '.......0480.....', '.......0480.....', '.......0480.....',
             '......00400.....', '.....0CBb20.....', '....0BCBbb20....', '....0BBbb210....', '....0bbb2210....', '.....022110.....', '......00000.....', '.......0480.....',
             '.......0480.....', '......0480......', '......0480......', '......0m80......', '......0480......', '......0480......', '......0480......', '......0m80......',
             '......0m80......', '......0480......', '......0480......', '.....0544800....', '.....0438880....', '......04800.....', '......0480......', '......0480......',
             '......0480......', '......0480......', '......0m80......', '......0480......', '......0480......', '......0480......', '.....00480......', '....0664800.....',
             '...066554430....', '..06655444330...', '..05544433320...', '..00333222100...', '.0665540265430..', '.05544302544320.', '.04433202333210.', '..0000000000000.']
SAME = dict(zip('0485 63mCBb21', 'OijlXwxz54321'.replace('X', ' ')))          # the level's letters for the same colours in his own legend
ROD = [''.join(SAME.get(c, c) for c in r) for r in LEVEL_ROD]
ROD_END = ['......OijO......', '......OijO......', '.......OjO......', '.......OO.......']
# lying level, its point to the left: typed column by column (how many columns, then the six rows of that column)
COLS = [(1, '..O...'), (4, '.OliO.'), (1, '.OijO.'), (1, '.OOOO.'), (1, 'O5443O'), (2, 'O4433O'), (1, 'O4332O'), (1, 'O3221O'), (1, '.OOOO.'), (8, '.OijO.'), (2, 'OlijjO'), (6, '.OijO.'),
        (1, '.OzjO.'), (7, '.OijO.'), (1, '.OzjO.'), (4, '.OijO.'), (1, '.OjjO.'), (1, '..OO..')]
def rod_level(G, x, y, drop):
    """The rod lying level from (x, y), its point `drop` rows lower than its end."""
    cols = [c for n, c in COLS for _ in range(n)]
    for i, col in enumerate(cols):
        d = int(round(drop * (1 - i / float(len(cols) - 1))))
        for j, c in enumerate(col):
            if c != '.' and ok(x + i, y + j + d): G[y + j + d][x + i] = c
    return len(cols)

SPIKES_FULL = [((46, 7), (43, -7), 4), ((52, 7), (52, -11), 5), ((58, 7), (61, -10), 5), ((63, 9), (71, -6), 5), ((65, 13), (79, 1), 5), ((66, 17), (82, 11), 4), ((65, 21), (79, 23), 4)]
SPIKES_FULL2 = [((46, 7), (44, -8), 4), ((52, 7), (51, -10), 5), ((58, 7), (62, -11), 5), ((63, 9), (72, -4), 5), ((65, 13), (80, 3), 5), ((66, 17), (81, 13), 4), ((65, 21), (78, 25), 4)]
SPIKES_HALF = [((52, 7), (53, -1), 5), ((58, 7), (62, -2), 5), ((63, 9), (72, 1), 5), ((65, 13), (77, 8), 5), ((66, 17), (79, 15), 4), ((65, 21), (77, 22), 4)]
SPIKES_SINGED = [((58, 7), (63, 1), 4), ((63, 9), (71, 5), 5), ((64, 9), (68, 0), 3), ((65, 13), (77, 12), 5), ((66, 17), (76, 20), 4), ((66, 14), (74, 7), 3), ((65, 21), (74, 25), 4)]
FLASH = dict(zip('12345abcde', '2345Wbcdee'))

# ---------------------------------------------------------------- struck
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
for y in range(96):
    for x in range(96):
        if G[y][x] in FLASH and not (y >= 76 and x < 51): G[y][x] = FLASH[G[y][x]]
hair_up(G, dx, dy, SPIKES_FULL); outline(G); lamp(G, -2, 4)
bolts(G, ([(36, 44), (42, 50), (39, 56), (47, 61), (44, 68)], [(60, 40), (66, 46), (62, 52), (70, 58)], [(20, 48), (26, 52), (24, 57), (31, 60)], [(84, 44), (88, 52), (85, 58), (90, 64)],
          [(30, 20), (26, 14), (31, 9), (27, 3)], [(49, 72), (45, 78), (50, 83)], [(8, 30), (4, 25), (8, 21)], [(66, 24), (72, 30), (69, 36)]),
      ([(42, 50), (47, 49)], [(66, 46), (71, 44)], [(26, 14), (22, 12)], [(88, 52), (92, 50)]))
write(G, 'marid_struck_1', 'Marid struck by his own bolt, 1 of 4 (96x96)')
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
hair_up(G, dx, dy, SPIKES_FULL2); outline(G); lamp(G, 2, 1)
bolts(G, ([(50, 42), (44, 48), (49, 54), (43, 60)], [(70, 38), (74, 46), (69, 52), (75, 60), (71, 66)], [(10, 34), (14, 40), (11, 46), (16, 52)], [(40, 22), (34, 26), (38, 32)],
          [(86, 40), (91, 47), (87, 55)], [(46, 74), (50, 80), (46, 85)], [(58, 14), (62, 20), (58, 26)], [(26, 54), (32, 57), (29, 62)]),
      ([(44, 48), (39, 47)], [(74, 46), (79, 48)], [(14, 40), (18, 38)]))
write(G, 'marid_struck_2', 'Marid struck by his own bolt, 2 of 4 (96x96)')
G, dx, dy = start(('attack', 5), (0, 0, 22, 14))
hair_up(G, dx, dy, SPIKES_HALF); outline(G)
bolts(G, ([(58, 44), (62, 49), (59, 54)], [(24, 44), (28, 48), (26, 52)], [(76, 4), (80, 2), (83, 4)], [(84, 14), (87, 11), (90, 13)], [(44, 66), (47, 70), (45, 74)]))
write(G, 'marid_struck_3', 'Marid struck by his own bolt, 3 of 4 (96x96)')
G, dx, dy = start(('attack', 0), (12, 2, 31, 13))
clear(G, 12, 14, 31, 30); tidy(G, (12, 14, 31, 30)); stamp(G, 15, 19, FIST_BIG)               # the open hand goes; a big fist on the same wrist
for y in range(96):                                                                           # brows down: the eye a slit
    s = ''.join(G[y]); i = s.find('1yYY1')
    if i >= 0: G[y][i + 1:i + 4] = list('111')
hair_up(G, dx, dy, SPIKES_SINGED, True)
lean(G, [(20, -4), (32, -3), (42, -2), (52, -1)]); outline(G)
for pts in ([(9, 22), (7, 26)], [(30, 16), (32, 19)], [(11, 16), (14, 14)], [(24, 13), (27, 14)]): run(G, pts, 'W')     # the fist shaking
for pts, tone in (([(70, 4), (71, 3), (71, 2), (70, 1), (70, 0)], 'w'), ([(76, 12), (77, 11), (78, 10), (78, 9), (77, 8), (77, 7), (78, 6), (79, 5), (79, 4)], 'w'),
                  ([(82, 22), (83, 21), (84, 20), (84, 19), (83, 18), (83, 17), (84, 16), (85, 15)], 'w')): dots(G, pts, tone); dots(G, pts[-2:], 'l')
write(G, 'marid_struck_4', 'Marid struck by his own bolt, 4 of 4: furious (96x96)')

# ---------------------------------------------------------------- the throw
G, dx, dy = start(('idle', 0))
no_right_arm(G, dx, dy)
by = lean(G, [(22, 3), (34, 2), (46, 1)])
arm(G, [(85, 41), (83, 48), (80, 57), (83, 62), (86, 66)], [12, 13, 9, 10, 8]); outline(G)
stamp(G, 80, 48, ROD); stamp(G, 82, 63, FIST_UP)
write(G, 'marid_throw_1', 'Marid throw 1 of 5: grips a rod under its ball (96x96; the rod stands at x 80-95, ground row 95)')
G, dx, dy = start(('attack', 2), (0, 0, 21, 22))
no_right_arm(G, dx, dy)
stamp(G, 81, 0, ROD[2:38]); stamp(G, 81, 36, ROD_END)
dots(G, [(86, 42), (91, 44), (88, 47), (92, 50), (87, 52), (90, 56)], 'x'); dots(G, [(89, 43), (86, 49)], 'j')        # earth falling from its end
arm(G, [(82, 46), (88, 42), (92, 36), (92, 30), (90, 25)], [12, 13, 9, 10, 8]); outline(G); stamp(G, 84, 16, FIST_UP)
write(G, 'marid_throw_2', 'Marid throw 2 of 5: heaves it up (96x96)')
G, dx, dy = start(('attack', 3), (0, 0, 22, 19))
no_right_arm(G, dx, dy)
by = lean(G, [(30, 3), (44, 2), (56, 1)])
arm(G, [(83, 50), (89, 43), (92, 34), (85, 22), (76, 11)], [12, 13, 9, 10, 8]); outline(G)
n = rod_level(G, 40, 1, 4); stamp(G, 66, 0, FIST_LEVEL)
bolts(G, ([(47, 7), (44, 2), (46, 0)], [(49, 7), (53, 3), (52, 0)], [(46, 9), (41, 6), (38, 8)], [(46, 11), (42, 14), (39, 12)], [(50, 11), (54, 14), (57, 13)], [(51, 8), (55, 6)]))
dots(G, [(47, 8), (48, 8), (48, 9), (47, 9)], 'W'); dots(G, [(36, 4), (58, 2), (37, 13)], 'Y')
write(G, 'marid_throw_3', 'Marid throw 3 of 5: THE WARNING, wound back (96x96)')
G, dx, dy = start(('attack', 3), (0, 0, 22, 19))
no_right_arm(G, dx, dy)
by = lean(G, [(30, -5), (40, -4), (50, -3), (58, -2), (64, -1)]); outline(G)
arm(G, [(78, 50), (69, 39), (58, 30), (47, 20), (39, 13)], [12, 13, 9, 10, 8], True); stamp(G, 21, 3, OPEN)
for pts in ([(92, 26), (88, 16), (80, 8), (68, 3)], [(94, 36), (93, 28)], [(86, 10), (76, 4)]): run(G, pts, 'W')         # the sweep of the arm
for pts in ([(17, 6), (9, 5)], [(16, 10), (6, 10)], [(18, 14), (11, 15)]): run(G, pts, 'W')                           # where the rod left his hand
write(G, 'marid_throw_4', 'Marid throw 4 of 5: thrown (96x96; the flying rod starts at about (22, 9))')
G, dx, dy = start(('attack', 5), (0, 0, 22, 14))
write(G, 'marid_throw_5', 'Marid throw 5 of 5: settles (96x96)')
