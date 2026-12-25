"""OUTLINES, not finished art: the tide leviathan's character sheet, and his leap and his stranded pictures as flat
shapes drawn to that sheet. Run from podcast-studio:
python game/art-src/adventure/plans/tide_leviathan_sheet_shapes.py OUT_FOLDER
THE SHEET, measured from his swim and dive pictures (the real leviathan):
  a long slender serpent. Head 32 long and 18 high, carried level. Body 270 long behind the head, so about 300 in all,
  plus the tail fluke. Thickness back to belly: 24 at the neck for the first 70, 15 in the middle, 11 through the
  last third, 7 near the tail. Pale belly on the inside of every bend, back outside; a purple spike every 12 px along
  the back while the body is 6 px or more; two gold horns and a purple fin on the head; two pairs of small blue
  legs, 11 long, a quarter and two thirds of the way down the body; a purple fluke of two lobes.
Every pose below is that one body: PROFILE is typed once and laid along each pose's typed middle line, so a thickness
cannot differ from picture to picture.
  LEAP, 192 x 128, water on row 120, 4 pictures: one high arch from right to left, head first and tail last; part of
  the body is still under water in the first and the last picture. Legs tucked along the belly.
  STRANDED, 192 x 96, sand on row 88: right way up, belly down, chin on the ground, the body in three loose loops that
  get smaller toward the tail, the small legs paddling in the air under the loops, the fluke raised to slap.
Typed: the profile; the head, horns and fin as outlines; each pose's middle line; where the head points; each leg."""
import os, sys, math
OUT = sys.argv[1]
LEG = {'D': '#2e222f', 'B': '#0b8a8f', 'E': '#30e1b9', 'Q': '#a884f3', 'N': '#905ea9', 'U': '#f9c22b', 'I': '#4d65b4', 'W': '#ffffff', 'R': '#c7dcd0', 'A': '#0b5e65'}
PROFILE = [(0, 20), (12, 24), (70, 24), (110, 18), (150, 13), (210, 11), (250, 7), (270, 4)]       # thickness at each distance behind the head
LENGTH = 270
HEAD = [(-4, -11), (8, -11), (17, -9), (20, -6), (30, -5), (34, -2), (34, 1), (30, 4), (22, 6), (17, 9), (8, 10), (-4, 11)]   # along the snout, toward the crown; 0 is where the neck joins: a jaw, a long snout, a brow
HORNS = [[(11, 9), (12, 17), (16, 9)], [(4, 9), (5, 15), (9, 10)]]
FIN = [(3, 9), (-3, 18), (-15, 17), (-12, 11), (-5, 8)]
def th(s):
    for (s0, t0), (s1, t1) in zip(PROFILE, PROFILE[1:]):
        if s0 <= s <= s1: return t0 + (t1 - t0) * (s - s0) / float(s1 - s0)
    return PROFILE[-1][1]
def inside(poly, u, v):
    c = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > v) != (y1 > v) and u < x0 + (x1 - x0) * (v - y0) / float(y1 - y0): c = not c
    return c
def draw(name, W, H, path, head_dir, legs, water=None, skip=0, note=''):
    """path: the middle line from the neck to the tail's end. skip: how much of the body's front is not on this path
    (already under water again). legs: (distance behind the head, turn in degrees from 'along the body toward the tail')."""
    G = {}; pts = []; s = skip
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L * 2))
        for i in range(n):
            if s + L * i / n <= LENGTH: pts.append((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, s + L * i / n, (x1 - x0) / L, (y1 - y0) / L))
        s += L
    body = {}
    for cx, cy, s, dx, dy in reversed(pts):                                      # from the tail forward: what is nearer the head lies in front
        r = th(s) / 2.0; nx, ny = dy, -dx
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d2 = (x - cx) ** 2 + (y - cy) ** 2
                if d2 <= r * r:
                    e = body.get((x, y))
                    if e is None or abs(e[0] - s) > 30 or d2 < e[1]: body[(x, y)] = (s, d2, ((x - cx) * nx + (y - cy) * ny) / max(r, 1.0))
    for (x, y), (s, d2, off) in body.items(): G[(x, y)] = 'E' if off < -0.3 else 'B'
    for (x, y), (s, d2, off) in body.items():                                   # a dark line where one loop lies in front of another
        if any((x + a, y + b) in body and body[(x + a, y + b)][0] < s - 30 for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): G[(x, y)] = 'D'
    def sweep(a, b, w0, w1, c, s_at=None):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1) * 2)
        for i in range(n + 1):
            t = i / float(n); cx = a[0] + (b[0] - a[0]) * t; cy = a[1] + (b[1] - a[1]) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if (x - cx) ** 2 + (y - cy) ** 2 <= max(r * r, 0.3) and ((x, y) not in body or (s_at is not None and body[(x, y)][0] > s_at + 30)): G[(x, y)] = c
    k = 0
    for cx, cy, s, dx, dy in pts:                                               # the spikes along the back
        if s >= 10 + 12 * k:
            k += 1; r = th(s) / 2.0
            if th(s) >= 6: sweep((cx + dy * (r - 1), cy - dx * (r - 1)), (cx + dy * (r + 4), cy - dx * (r + 4)), 5, 1, 'Q', s)
    for at, turn in legs:                                                       # the small legs, from the belly side
        q = min(pts, key=lambda p: abs(p[2] - at))
        if abs(q[2] - at) > 3: continue
        cx, cy, s, dx, dy = q; r = th(s) / 2.0; a = math.radians(turn); ex, ey = -dy * math.cos(a) + dx * math.sin(a), dx * math.cos(a) + dy * math.sin(a)
        bx, by = cx - dy * (r - 2), cy + dx * (r - 2)
        sweep((bx, by), (bx + ex * 9, by + ey * 9), 5, 4, 'I'); sweep((bx + ex * 9, by + ey * 9), (bx + ex * 13, by + ey * 13), 6, 5, 'I')
    if pts and pts[-1][2] >= LENGTH - 3:                                          # the fluke, two lobes
        cx, cy, s, dx, dy = pts[-1]
        for a in (-50, 50):
            a = math.radians(a); ex, ey = dx * math.cos(a) - dy * math.sin(a), dx * math.sin(a) + dy * math.cos(a)
            sweep((cx, cy), (cx + ex * 13, cy + ey * 13), 5, 2, 'N')
    if skip == 0 and head_dir:                                                    # the head, carried as typed
        ox, oy = path[0]; m = math.hypot(*head_dir); hx, hy = head_dir[0] / m, head_dir[1] / m; ux, uy = -hy, hx
        if ux * 0 + uy * 1 > 0 and head_dir[0] > 0: ux, uy = -ux, -uy
        for y in range(int(oy - 40), int(oy + 40)):
            for x in range(int(ox - 40), int(ox + 40)):
                u = (x - ox) * hx + (y - oy) * hy; v = (x - ox) * ux + (y - oy) * uy
                if inside(FIN, u, v): G[(x, y)] = 'N'
                if any(inside(h, u, v) for h in HORNS): G[(x, y)] = 'U'
                if inside(HEAD, u, v): G[(x, y)] = 'E' if v < -4 else 'B'
                if 12.5 <= u <= 16.5 and 2.5 <= v <= 6.5: G[(x, y)] = 'W' if u > 14.5 else 'D'
                if 10 <= u <= 34 and abs(v - (-3.5 + (u - 10) * 0.08)) <= 0.6 and inside(HEAD, u, v): G[(x, y)] = 'D'
    cells = {(x, y): c for (x, y), c in G.items() if 0 <= x < W and 0 <= y < H and (water is None or y < water)}
    grid = [['.'] * W for _ in range(H)]
    for (x, y), c in cells.items(): grid[y][x] = c
    for y in range(H):
        for x in range(W):
            if grid[y][x] == '.' and (water is None or y < water) and any((x + a, y + b) in cells for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): grid[y][x] = 'D'
    if water is not None:
        for x in range(W):
            if grid[water - 1][x] != '.' or (x % 9 in (0, 1, 2) ): grid[water][x] = 'W' if grid[water - 1][x] != '.' else 'R'
    used = sorted({c for r in grid for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# tide leviathan, outline: ' + name, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in grid]) + '\n')
    print(name, 'body shown from', round(pts[0][2]) if pts else '-', 'to', round(pts[-1][2]) if pts else '-', note)
# ---------------------------------------------------------------- the sheet: pulled straight, facing left
draw('leviathan_sheet', 336, 56, [(44, 30), (44 + LENGTH, 30)], (-1, 0), [(60, 10), (170, 10)])
# ---------------------------------------------------------------- the leap: one arch, right to left
ARCH = [(150, 220), (150, 150), (149, 120), (144, 95), (134, 65), (119, 40), (101, 25), (82, 21), (64, 27), (50, 43), (41, 67), (37, 95), (36, 120), (36, 150), (36, 300)]   # the line he travels: up out of the water at the right, over, and down into it at the left
def along(dist):
    """The travel line from `dist` back to its start: the head is at `dist`, the body follows behind it."""
    acc = 0.0; pts = [ARCH[0]]
    for a, b in zip(ARCH, ARCH[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if acc + L >= dist: t = (dist - acc) / L; pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); break
        pts.append(b); acc += L
    return pts[::-1]
TUCK = [(60, 72), (170, 72)]                                                    # legs tucked back along the belly
draw('leviathan_leap_1', 192, 128, along(176), (-0.35, -0.94), TUCK, water=120, note='head and neck shoot up')
draw('leviathan_leap_2', 192, 128, along(268), (-1, 0.15), TUCK, water=120, note='over the top')
draw('leviathan_leap_3', 192, 128, along(316), (-0.1, 1), TUCK, water=120, note='head down at the water, the body one whole arch')
draw('leviathan_leap_4', 192, 128, along(465), (0, 1), TUCK, water=120, note='head under, tail last')
# ---------------------------------------------------------------- stranded: belly down, three sagging loops on the sand
GROUND = 80
LOOPS = [(42, 68), (62, 68), (74, 60), (84, 48), (96, 42), (108, 46), (116, 58), (122, 69), (134, 72), (142, 66), (150, 56), (160, 53), (169, 58), (175, 68), (184, 74), (196, 74), (203, 69), (210, 64), (217, 66), (222, 73), (232, 76),
         (246, 76), (254, 71), (257, 62)]
draw('leviathan_stranded_1', 272, 88, LOOPS, (-1, 0), [(48, -35), (58, 30), (150, -30), (160, 35)], note='legs paddle in the air under the loops')
LOOPS2 = [(x, y + (3 if 74 <= x <= 116 else 0) + (-3 if 142 <= x <= 175 else 0) + (2 if 203 <= x <= 222 else 0)) for x, y in LOOPS[:-2]] + [(256, 76), (264, 77)]      # the loops sag and lift in turn; the fluke has slapped down
draw('leviathan_stranded_2', 272, 88, LOOPS2, (-1, 0), [(48, 30), (58, -35), (150, 35), (160, -30)], note='the other way; the fluke down')
