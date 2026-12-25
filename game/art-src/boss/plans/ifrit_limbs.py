"""The Ifrit's legs, built the same way in every strip (leap, put out, change, flare up). Not a picture by itself.
HIS SHEET, measured on his standing picture: hip under the cloth (row 54, x 40 and 54), thigh 18 to 20 long and 13
thick under the cloth, knee, shin 13 to 15 long and 9 to 10 thick with the calf, his own heavy grey foot (12 x 6).
A leg is typed as hip, knee and ankle; this file lays his own tones across it (light on the upper left), the dark fold
behind the knee, the cloth over the thigh from the hip to just above the knee with its ragged hem, and the foot.
The crouch (his fall, put out, change, flare up): feet stay where they stand; the knees stay over them while the hips
sink, so the thighs turn toward us and look shorter; the shins keep their length and lie in front of the thighs."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
SKIN_N, SKIN_F = 'GLLGggkkg', 'gGGggkkkk'                                       # across a leg, lit side first: the near one, the one in shade
CLOTH_N, CLOTH_F = '1q11F1fff', '111F1ffff'                                     # across the cloth: q a lighter streak, F a fold line (both broken along the thigh), f the shade
HANG = ['.....HHkk..', '....HHHHkk.', '...HvHHHkkk', '..HvHHHHkkk', '.HHHHHHkkk.', 'HHHOHHkkk..', 'HHHOHkkk...', 'HHOHkk.....', '.HH........']       # his foot in the air, toes hanging down to the left; the ankle joins at the top right
POINT = ['.HHkk....', 'HvHHkk...', 'HvHHHkk..', 'HHHHHkk..', '.HHHHHkk.', '.HHHHHkk.', '..HHHOHkk', '..HHHOHkk', '...HHOHkk', '....HHOkk', '.....Hkk.']       # toes pointing down and back; the ankle joins at the top left
flip = lambda shape: [r[::-1] for r in shape]
TATTERS = [(4, 4), (0, 2), (-4, 5)]                                             # the hem: across the thigh from its middle (px toward the light), how far past the cloth's end
LENGTHS = []
def own_feet():
    """His own two feet, read from his standing picture (he keeps them in every strip)."""
    leg = {}
    for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
        l = l.strip()
        if len(l) > 2 and l[1] == '=' and l[2] == '#': leg.setdefault(l[0], l[2:].lower())
    rev = {}
    for k, v in leg.items(): rev.setdefault(v, k)
    im = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/idle.png')).convert('RGBA').crop((0, 0, 96, 96))
    g = [['.' if im.getpixel((x, y))[3] == 0 else rev['#%02x%02x%02x' % im.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
    return [''.join(g[y][32:45]) for y in range(86, 94)], [''.join(g[y][49:61]) for y in range(86, 94)]
def make(W, H):
    ok = lambda x, y: 0 <= x < W and 0 <= y < H
    def tube(pts, ws):
        cells = {}; run = 0.0
        for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            L = max(((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5, 1.0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
            if nx + ny * 1.3 > 0: nx, ny = -nx, -ny                             # across, toward the light (up and left)
            n = int(L * 2) + 1
            for i in range(n + 1):
                t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (ws[k] + (ws[k + 1] - ws[k]) * t) / 2.0
                for y in range(int(cy - r - 1), int(cy + r + 2)):
                    for x in range(int(cx - r - 1), int(cx + r + 2)):
                        d2 = (x - cx) ** 2 + (y - cy) ** 2
                        if ok(x, y) and d2 <= r * r and ((x, y) not in cells or d2 < cells[(x, y)][0]): cells[(x, y)] = (d2, ((x - cx) * nx + (y - cy) * ny) / r, run + L * t)
            run += L
        return cells
    def leg(G, hip, knee, ankle, foot, at, far=False, over=True, cloth=0.8, shin_front=False):
        """One leg from the hip: thigh (13 thick at the hip, 10 at the knee), knee, shin with the calf (9, 10, 7), then the
        foot typed or his own, stamped at `at`. The cloth lies over the thigh from the hip to `cloth` of its length.
        shin_front: the leg is folded toward us, so the shin lies in front of the thigh and its cloth."""
        dist = lambda a, b: ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5
        LENGTHS.append((round(dist(hip, knee), 1), round(dist(knee, ankle), 1)))
        idx = lambda v: max(0, min(8, int((1 - v) * 4.5))); skin = SKIN_F if far else SKIN_N; paint = {}
        calf = (knee[0] + (ankle[0] - knee[0]) * 0.35, knee[1] + (ankle[1] - knee[1]) * 0.35)
        for q, (d2, v, run) in tube([hip, knee], [13, 10]).items(): paint[q] = skin[idx(v)]
        shin = {q: skin[idx(v)] for q, (d2, v, run) in tube([knee, calf, ankle], [9, 10, 7]).items()}
        if not shin_front: paint.update(shin)
        ix, iy = (hip[0] - knee[0]) + (ankle[0] - knee[0]), (hip[1] - knee[1]) + (ankle[1] - knee[1]); m = max((ix * ix + iy * iy) ** 0.5, 1.0)
        if not shin_front:
            for d in (4.2, 3.2, 2.2):                                            # the dark fold behind the knee
                q = (int(round(knee[0] + ix / m * d)), int(round(knee[1] + iy / m * d)))
                if q in paint: paint[q] = 'O' if d > 3 else 'k'
        end = (hip[0] + (knee[0] - hip[0]) * cloth, hip[1] + (knee[1] - hip[1]) * cloth); cl = tube([hip, end], [15, 13]); total = dist(hip, end); ct = CLOTH_F if far else CLOTH_N
        for q, (d2, v, run) in cl.items():
            c = ct[idx(v)]
            if c == 'q' and int(run) % 7 >= 4: c = '1'
            if c == 'F': c = 'f' if int(run) % 6 < 4 else '1'
            paint[q] = c
        ux, uy = (knee[0] - hip[0]) / max(dist(hip, knee), 1.0), (knee[1] - hip[1]) / max(dist(hip, knee), 1.0)
        for q in list(cl):                                                       # the hem: a dark edge at the cloth's end, and its shadow on the knee
            along = (q[0] - hip[0]) * ux + (q[1] - hip[1]) * uy
            if along > total + 1.5: paint[q] = 'f'
            nxt = (int(round(q[0] + ux * 1.5)), int(round(q[1] + uy * 1.5)))
            if nxt not in cl and paint.get(nxt, '.') in skin and along > total: paint[nxt] = 'k'
        nx, ny = -uy, ux
        if nx + ny * 1.3 > 0: nx, ny = -nx, -ny
        for off, n in TATTERS:                                                   # the ragged hem: three tatters hanging past the cloth's end, each its own length
            for k in range(n):
                for w in ((0, 1) if k < n - 1 else (0,)):
                    q = (int(round(end[0] + nx * (off + w) + ux * (1 + k))), int(round(end[1] + ny * (off + w) + uy * (1 + k))))
                    if ok(*q) and q in paint: paint[q] = 'f' if (k == n - 1 or far) else '1'
        if shin_front:                                                           # the shin in front: its own dark edge against the thigh and cloth behind it
            for (x, y) in shin:
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if (x + a, y + b) in paint and (x + a, y + b) not in shin: paint[(x + a, y + b)] = 'O'
            paint.update(shin)
        for j, row in enumerate(foot):
            for i, c in enumerate(row):
                if c != '.' and ok(at[0] + i, at[1] + j): paint[(at[0] + i, at[1] + j)] = c
        if over:
            for (x, y), c in paint.items():
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + a, y + b)
                    if ok(*q) and q not in paint and G[q[1]][q[0]] != '.' and not (c in '1qf' and G[q[1]][q[0]] in '1qf'): G[q[1]][q[0]] = 'O'      # cloth runs into cloth without a line
        for (x, y), c in paint.items():
            if over or G[y][x] == '.': G[y][x] = c
        return set(paint)
    return tube, leg
CROUCH = {1: (62, 59, 33, 60), 2: (70, 67, 31, 62), 3: (77, 74, 31, 62), 4: (81, 78, 31, 62)}     # for pictures 2 to 5 of his fall: hip row, the cloth's top row, the two knees' x
def crouch(G, leg, feet, level, dx=0, dy=0):
    """Give one of his sinking pictures its own legs. The stubs and blocks below the waist go; then both legs from
    the hips: knees on row 74 over his feet, shins down to his own feet where they stand in his standing picture.
    level: which picture of his fall the body comes from (1 to 4 = his fall's pictures 2 to 5). dx, dy: where his 96 px
    picture sits in G. Returns the cells the legs fill."""
    hip, top, kl, kr = CROUCH[level]
    for y in range(top + (8 if level <= 2 else 0), 94):
        for x in range(29, 62): G[y + dy][x + dx] = '.'
    a = leg(G, (40 + dx, hip + dy), (kl + dx, 74 + dy), (38 + dx, 87 + dy), feet[0], (32 + dx, 86 + dy), shin_front=True)
    b = leg(G, (54 + dx, hip + dy), (kr + dx, 74 + dy), (55 + dx, 87 + dy), feet[1], (49 + dx, 86 + dy), far=True, shin_front=True)
    return a | b
