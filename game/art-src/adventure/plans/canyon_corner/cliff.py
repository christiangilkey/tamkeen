# The canyon cliff face, second pass: a sheer face, mostly mid red, the way the original high cliff's face is mostly
# its mid grey. Everything here is hand-typed (layers, steps, ledges, cracks, slabs, notches); the code only paints it:
# a layer's top row a step lighter, a dark crack under it, a slab's lit left edge and dark right seam (the original
# cliff's columns), the original high fill's grain one step up or down on the plain rock, darkness only in cracks,
# under ledges and at the foot. 208 px long (13 tiles) so no repeat shows along a wall.
from PIL import Image
T = 'web/game-art/battle/terrain/'
RAMP = ['#2e222f', '#45293f', '#6e2727', '#7a3045', '#9e4539', '#b33831', '#cd683d', '#e6904e', '#fbb954', '#fca790', '#fdcbb0']
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
W, FH = 208, 48
# layers from the top: (nominal first row, body tone). Clearly different heights: thick, thin, thin, thick, thin, foot.
LAYERS = [(0, 5), (13, 6), (16, 4), (20, 5), (34, 4), (38, 4)]
# segments along the face (width, then how far each layer boundary 1-5 steps down (+) or up (-) there)
SEGS = [(23, (0, 0, 0, 0, 0)), (31, (2, 1, -1, 1, 0)), (17, (-1, 0, 1, 2, 1)), (28, (1, 3, 0, -1, -1)),
        (36, (3, 0, -2, 2, 1)), (19, (0, -1, 1, 0, 2)), (30, (-2, 2, 2, -1, 0)), (24, (1, 0, -1, 1, -1))]
# the two boundaries that are real breaks in the rock (a dark crack under the layer); the others are faint bedding
BREAKS = (1, 4)
# slabs between the tall cracks: how much darker (-) or lighter (+) each one stands, left to right
SLAB_TONE = [0, -1, 0, 1, 0, -1, 0, 0, -1, 1, 0, -1, 0, 0, 1, -1, 0, 0, -1, 0, 1, 0]
# ledges that stick out: (x0, x1, boundary): its lip lit two steps, a shadow of two rows under it
LEDGES = [(38, 61, 3), (131, 149, 1), (176, 197, 4)]
# tall cracks and slab edges through several layers: (x, first row, last row); they jog a pixel at each layer they cross
CRACKS = [(7, 0, 44), (19, 9, 46), (31, 0, 40), (44, 3, 46), (58, 0, 33), (66, 14, 46), (81, 0, 46), (95, 5, 41),
          (103, 0, 46), (117, 11, 46), (128, 0, 38), (142, 0, 46), (151, 17, 46), (163, 0, 44), (177, 2, 46),
          (186, 0, 30), (198, 8, 46)]
# short joints inside one layer: per layer, x positions
JOINTS = [[], [37, 112, 170], [], [], [87, 156], [25, 134]]
# chunks broken out of the top edge: (x0, x1, depth in rows); the wall's top shows through, with its lit rim lower
NOTCHES = [(12, 16, 2), (37, 41, 1), (71, 78, 3), (100, 103, 1), (119, 124, 2), (151, 154, 1), (169, 176, 2), (194, 197, 1)]
GRAIN_STEP = {'#342a3c': -2, '#463a4e': -1, '#5a4c60': -1, '#8a7a86': 1, '#a8989e': 2}
_hf = Image.open(T + 'high_fill.png').convert('RGBA')
def grain(x, y): return GRAIN_STEP.get('#%02x%02x%02x' % _hf.getpixel(((x + 64 * (y // 16)) % 192, y % 16))[:3], 0)
def seg_at(x):
    s = 0
    for w, offs in SEGS:
        if x < s + w: return offs
        s += w
    return SEGS[-1][1]
def seg_index(x):
    s = 0
    for k, (w, offs) in enumerate(SEGS):
        if x < s + w: return k
        s += w
    return len(SEGS) - 1
def notch_at(x):
    for x0, x1, d in NOTCHES:
        if x0 <= x <= x1: return d - (1 if x in (x0, x1) and d > 1 else 0)   # rounded ends
    return 0
def starts(x):
    offs = seg_at(x)
    return [LAYERS[0][0]] + [LAYERS[i][0] + offs[i - 1] for i in range(1, len(LAYERS))] + [FH]
# the columns: the seams between them, hand-typed (x, first row, last row). Uneven widths, 4 to 19 px. Most run the
# whole face; some stop, so two columns merge below or above.
SEAMS = [(0, 0, 47), (11, 0, 47), (17, 6, 47), (29, 0, 41), (36, 0, 47), (52, 0, 47), (57, 12, 47), (70, 0, 47),
         (79, 0, 33), (88, 0, 47), (99, 0, 47), (104, 18, 47), (118, 0, 47), (131, 0, 47), (137, 4, 30), (150, 0, 47),
         (163, 0, 47), (168, 15, 47), (181, 0, 47), (193, 0, 47), (199, 0, 26)]
def column_at(x, t):
    """The column (left seam, right seam) holding x at row t: the nearest seams that reach row t."""
    live = [sx for sx, y0, y1 in SEAMS if y0 <= t <= y1] + [W]
    left = max(sx for sx in live if sx <= x)
    right = min(sx for sx in live if sx > x)
    return left, right
def face():
    im = Image.new('RGBA', (W, FH)); tone = {}
    for x in range(W):
        st = starts(x); top = notch_at(x)
        for li in range(len(LAYERS)):
            body = LAYERS[li][1]
            for t in range(max(st[li], top), st[li + 1]):
                l, r = column_at(x, t)
                u = (x - l) / max(1, r - l - 1)
                k = SEAMS.index(next(sm for sm in SEAMS if sm[0] == l)) if l in [sm[0] for sm in SEAMS] else 0
                b = body + SLAB_TONE[k % len(SLAB_TONE)]
                if x == l: i = 1 if 0 < t < FH - 1 else 2                       # the seam
                elif u < 0.2: i = b + 1                                          # the column's lit left side
                elif u > 0.86: i = b - 2                                         # deep shade next to the seam
                elif u > 0.66: i = b - 1
                else: i = b + grain(x, t)
                out = seg_index(x) % 2 == 0                                    # here the lower layer steps out
                if t == st[li] and li in BREAKS and x != l: i = b + 1 if out else 2           # a lit lip, or overhang shadow
                elif t == st[li] + 1 and li in BREAKS and x != l and not out: i = b - 1
                elif t == st[li + 1] - 1 and li + 1 in BREAKS and x != l: i = 2  # the crack under it
                elif t == st[li] and li > 0 and x != l and (x // 2) % 3 == 0: i = max(i, b)   # faint bedding
                if t >= FH - 4: i = min(i, (3, 3, 2, 1)[t - (FH - 4)])            # the foot
                if t == FH - 1: i = 0
                tone[(x, t)] = i
    for x0, x1, bnd in LEDGES:                                                  # ledges: lip lit, shadow under
        for x in range(x0, x1 + 1):
            r = starts(x)[bnd]
            end = x in (x0, x1)
            b = LAYERS[bnd][1]
            for t, i in ((r - 1, 2), (r, b + 2 if not end else b + 1), (r + 1, b + 1 if not end else b), (r + 2, 1), (r + 3, 2)):
                if (x, t) in tone: tone[(x, t)] = i
            if ((x + r) % 2 == 0 or end) and (x, r + 4) in tone: tone[(x, r + 4)] = 3
    for (x, t), i in tone.items(): im.putpixel((x, t), hx(RAMP[max(0, min(10, i))]) + (255,))
    return im
def rim_row(x):
    """The row (within the face) where the wall's lit top rim runs at column x: just above the face's top."""
    return notch_at(x) - 1

# ---------- spires: hand-typed rows ((left, right) for each row, lumps and a pinched, broken side), their column seams
# (x, first row, last row), layer rows (row, tone), the break under the cap, and a see-through shadow (row, x0, x1) ----------
TALL = dict(rows=[(14, 18), (11, 21), (9, 23), (8, 25), (7, 26), (7, 26), (8, 25), (10, 24), (13, 21), (13, 20),
                  (12, 20), (12, 19), (11, 19), (11, 20), (10, 21), (9, 21), (9, 21), (10, 20), (10, 19), (10, 17),
                  (10, 17), (9, 18), (9, 20), (8, 22), (7, 22), (7, 23), (7, 22), (8, 22), (8, 21), (7, 22), (6, 23),
                  (6, 24), (5, 24), (5, 24), (5, 25), (6, 25), (5, 25), (4, 26), (4, 27), (4, 27), (3, 27), (3, 28),
                  (3, 28), (2, 28), (2, 29), (2, 29), (1, 29), (1, 30), (0, 30), (0, 31), (0, 31)],
            seams=[(15, 9, 50), (21, 23, 50), (10, 25, 50), (26, 37, 50), (5, 41, 50)],
            layers=[(0, 5), (8, 4), (14, 6), (17, 5), (28, 4), (36, 5), (44, 4)], cap=7,
            shadow=[(47, 24, 34), (48, 26, 36), (49, 28, 37), (50, 30, 37), (51, 6, 36), (52, 10, 33)])
SHORT = dict(rows=[(9, 13), (6, 16), (5, 18), (4, 19), (5, 19), (7, 17), (8, 15), (8, 15), (7, 15), (7, 16), (6, 17),
                   (6, 17), (7, 17), (6, 18), (5, 18), (5, 19), (4, 19), (4, 20), (3, 20), (3, 21), (2, 21), (2, 22),
                   (1, 22), (1, 23)],
             seams=[(11, 8, 23), (6, 14, 23), (17, 16, 23)],
             layers=[(0, 5), (6, 4), (10, 6), (13, 5), (19, 4)], cap=5,
             shadow=[(21, 18, 26), (22, 20, 27), (23, 22, 27), (24, 4, 26), (25, 8, 23)])
def spire(spec, w):
    rows = spec['rows']; h = len(rows) + 4
    im = Image.new('RGBA', (w + 8, h))
    for j, (xl, xr) in enumerate(rows):
        body = spec['layers'][0][1]; lit_row = False
        for r, b in spec['layers']:
            if j >= r: body = b
            if j == r: lit_row = True
        live = [xl] + [sx + (j // 6) % 2 for sx, y0, y1 in spec['seams'] if y0 <= j <= y1 and xl < sx < xr] + [xr + 1]
        for x in range(xl, xr + 1):
            l = max(v for v in live if v <= x); r = min(v for v in live if v > x)
            u = (x - l) / max(1, r - l - 1)
            side = (x - xl) / max(1, xr - xl)                       # the whole spire's turn away from the light
            b = body - (1 if side > 0.7 else 0)
            if x == l and x != xl: i = b - 2                         # a seam
            elif x == xl and side < 0.5: i = b + 2                   # the lit left edge
            elif u < 0.25 and side < 0.75: i = b + 1                 # a column's lit left side
            elif u > 0.8 or side > 0.9: i = b - 1
            else: i = b + grain(x * 3, j)
            if lit_row and side < 0.6 and x != l: i = max(i, b + 1)
            if j == spec['cap']: i = 2 if side < 0.85 else 1         # the break under the cap
            if j == len(rows) - 1: i = 1
            im.putpixel((x, j), hx(RAMP[max(0, min(10, i))]) + (255,))
    out = im.copy()
    for y in range(h):
        for x in range(w + 8):
            if im.getpixel((x, y))[3]: continue
            if any(0 <= x + dx < w + 8 and 0 <= y + dy < h and im.getpixel((x + dx, y + dy))[3]
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.putpixel((x, y), hx(RAMP[0]) + (255,))
    for y, x0, x1 in spec['shadow']:                                 # its see-through shadow, as the original props'
        for x in range(x0, x1 + 1):
            if 0 <= y < h and x < w + 8 and not out.getpixel((x, y))[3]: out.putpixel((x, y), hx(RAMP[0]) + (110,))
    return out

# ---------- third pass: the wall built from the spire's rock. Big masses first (2 to 4 tiles wide, each a bulge lit on
# its left and falling into shade on its right), deep wavering clefts between them, then the spire's short broken
# flutes inside, two or three bands that sag and break across the masses, a rim with rounded shoulders, an uneven
# foot, and one or two real ledges. All hand-typed below; the code paints it. ----------
MASSES = [(44, 5), (34, 4), (58, 5), (36, 4), (36, 5)]           # (width, body tone), left to right, 208 in all
CLEFT_ROWS = {78: (0, 31), 172: (6, 47)}                         # clefts that stop: the masses merge below / above
WOB = [0, 0, 1, 1, 1, 0, 0, -1, -1, 0, 0, 0, 1, 0, 0, -1, -1, -1, 0, 0]   # how a cleft or flute wavers, row by row
FLUTES = [(9, 3, 5), (14, 12, 6), (22, 5, 4), (30, 18, 6), (17, 28, 5), (35, 9, 5), (26, 36, 4), (8, 38, 5),
          (52, 4, 6), (60, 15, 5), (67, 26, 6), (55, 36, 4), (72, 8, 4),
          (86, 2, 5), (95, 11, 6), (104, 4, 4), (112, 19, 5), (121, 9, 6), (99, 30, 5), (127, 33, 4), (90, 40, 4),
          (117, 41, 4), (131, 15, 5),
          (143, 5, 6), (151, 16, 5), (160, 27, 4), (147, 37, 5), (165, 9, 4),
          (179, 3, 5), (188, 13, 6), (196, 24, 5), (183, 34, 4), (202, 8, 4)]
BANDS3 = [(13, 3, -1, 3, [(60, 70), (150, 156)]), (24, 2, 1, 2, [(0, 6), (100, 118), (190, 199)]),
          (35, 3, -1, 2, [(40, 52), (130, 140)])]                # (row, rows, tone step, sag, where it breaks)
LEDGES3 = [(90, 120, 21)]
# the ledge's rows from 3 above its row: (indent at the left, indent at the right, tone)
LEDGE_ROWS = [(5, 4, 'l'), (2, 2, 'L'), (1, 1, 'L'), (0, 0, 'l'), (0, 1, 'm'), (1, 1, 'e'), (2, 2, 's'), (3, 4, 'd'), (6, 7, 'd')]                                         # (x0, x1, row): a real ledge with its shadow
def mass_at(x):
    s = 0
    for k, (w, b) in enumerate(MASSES):
        if x < s + w: return k, s, w, b
        s += w
    return len(MASSES) - 1, s - MASSES[-1][0], MASSES[-1][0], MASSES[-1][1]
def cleft_x(base, t, k): return base + WOB[(t + 7 * k) % len(WOB)]
def face3():
    im = Image.new('RGBA', (W, FH)); tone = {}
    edges = [0]
    for w, b in MASSES: edges.append(edges[-1] + w)
    for x in range(W):
        k, s, w, body = mass_at(x)
        u = (x - s) / (w - 1)
        top = 2 if u < 0.05 or u > 0.95 else 1 if u < 0.1 or u > 0.9 else 0            # rounded shoulders
        top = max(top, notch_at(x))
        foot = FH - 1 - (1 if u < 0.08 or u > 0.92 else 0) - (1 if 0.3 < u < 0.42 else 0)   # an uneven foot
        for t in range(top, foot + 1):
            i = body + grain(x, t)
            if u < 0.14: i = body + 1                                    # the mass's lit left side
            elif u > 0.86: i = body - 2                                  # its right side falling into shade
            elif u > 0.62: i = body - 1 + (1 if grain(x, t) > 0 else 0)
            for row, n, step, sag, gaps in BANDS3:                       # bands that sag across the mass
                r0 = row + round(sag * 4 * u * (1 - u))
                if r0 <= t < r0 + n and not any(a <= x <= b for a, b in gaps) and 0.04 < u < 0.96:
                    i = i + step if t > r0 or step < 0 else i + step
            if t >= foot - 3: i = min(i, (3, 2, 2, 1)[t - (foot - 3)])  # the foot
            if t == top and u >= 0.14: i = max(i, body)                 # the shoulder catches a little light
            tone[(x, t)] = i
    def setv(x, t, i):
        if (x, t) in tone: tone[(x, t)] = max(0, min(10, i))
    for f, (x, y0, n) in enumerate(FLUTES):                              # the spire's short broken flutes
        k, s, w, body = mass_at(x)
        for t in range(y0, y0 + n):
            xx = x + WOB[(t + 3 * f) % len(WOB)]
            setv(xx, t, body - 2); setv(xx + 1, t, body + 1)
    for k, e in enumerate(edges[1:-1], 1):                               # deep clefts between the masses
        y0, y1 = CLEFT_ROWS.get(e, (0, FH - 1))
        for t in range(y0, y1 + 1):
            x = cleft_x(e, t, k)
            end = t in (y0, y1) and (y0, y1) != (0, FH - 1)
            setv(x - 1, t, 2 if not end else 3); setv(x, t, 1 if not end else 2)
            if not end: setv(x + 1, t, 1 if t % 4 else 2); setv(x - 2, t, 3)
    for x0, x1, row in LEDGES3:                                          # a real ledge: lit shelf, front edge, shadow
        for x in range(x0, x1 + 1):
            end = 2 if x in (x0, x1) else 1 if x in (x0 + 1, x1 - 1) else 0
            if end == 2: continue
            k, s, w, body = mass_at(x)
            for t, i in ((row - 1, body + 2 - end), (row, body + 1), (row + 1, 1), (row + 2, 2), (row + 3, 2 if x % 2 else 3)):
                setv(x, t, i)
    for (x, t), i in tone.items(): im.putpixel((x, t), hx(RAMP[max(0, min(10, i))]) + (255,))
    return im
def rim_row3(x):
    k, s, w, body = mass_at(x); u = (x - s) / (w - 1)
    top = 2 if u < 0.05 or u > 0.95 else 1 if u < 0.1 or u > 0.9 else 0
    return max(top, notch_at(x)) - 1

# ---------- pass 3b: the masses' sides drift and lean (hand-typed keypoints, row: shift), and each mass is a stack of
# lumps: its lit left side widens where a lump bulges forward and narrows where it falls back. ----------
CLEFT_DRIFT = {44: [(0, 0), (9, 3), (17, 2), (25, -3), (33, -4), (41, -1), (47, 1)],
               78: [(0, 0), (8, -2), (16, -4), (24, -2), (31, 1)],
               136: [(0, 2), (7, 0), (15, -3), (22, -1), (30, 4), (38, 5), (47, 2)],
               172: [(6, 0), (14, 3), (22, 5), (30, 2), (39, -2), (47, -3)]}
# per mass: lit width and shade width down the face (row: px); a lump's top is where the lit width jumps up
LIT = [[(0, 4), (8, 2), (9, 7), (19, 3), (20, 8), (33, 3), (34, 6), (47, 3)],
       [(0, 3), (11, 1), (12, 6), (26, 2), (27, 5), (47, 2)],
       [(0, 5), (7, 3), (8, 9), (22, 4), (23, 8), (37, 4), (38, 7), (47, 3)],
       [(0, 2), (12, 2), (13, 6), (24, 2), (25, 7), (47, 2)],
       [(0, 4), (10, 2), (11, 7), (29, 3), (30, 6), (47, 3)]]
SHADE = [[(0, 6), (12, 9), (24, 5), (36, 10), (47, 7)], [(0, 8), (14, 5), (28, 9), (47, 6)],
         [(0, 7), (10, 11), (21, 6), (34, 12), (47, 8)], [(0, 9), (16, 6), (30, 10), (47, 7)],
         [(0, 6), (13, 10), (27, 7), (47, 9)]]
def lerp(keys, t):
    for (r0, v0), (r1, v1) in zip(keys, keys[1:]):
        if r0 <= t <= r1: return v0 + (v1 - v0) * (t - r0) / max(1, r1 - r0)
    return keys[0][1] if t < keys[0][0] else keys[-1][1]
def edges_at(t):
    xs = [0]
    for w, b in MASSES: xs.append(xs[-1] + w)
    out = [0]
    for k, e in enumerate(xs[1:-1], 1):
        y0, y1 = CLEFT_ROWS.get(e, (0, FH - 1))
        if not (y0 <= t <= y1): out.append(None); continue
        out.append(e + round(lerp(CLEFT_DRIFT.get(e, [(0, 0)]), t)) + WOB[(t + 7 * k) % len(WOB)])
    out.append(W)
    return out
def mass_row(x, t):
    """(mass index, left, right, body) at x on row t, after the drifting clefts; a stopped cleft merges two masses."""
    es = edges_at(t)
    live = [(k, e) for k, e in enumerate(es) if e is not None]
    for (k0, a), (k1, b) in zip(live, live[1:]):
        if a <= x < b: return k0, a, b, MASSES[min(k0, len(MASSES) - 1)][1]
    k0, a = live[-2]; return k0, a, W, MASSES[min(k0, len(MASSES) - 1)][1]
def face3b():
    im = Image.new('RGBA', (W, FH)); tone = {}
    for x in range(W):
        k0, s0, w0, b0 = mass_at(x); u0 = (x - s0) / (w0 - 1)
        top = 2 if u0 < 0.05 or u0 > 0.95 else 1 if u0 < 0.1 or u0 > 0.9 else 0
        top = max(top, notch_at(x))
        foot = FH - 1 - (1 if u0 < 0.08 or u0 > 0.92 else 0) - (1 if 0.3 < u0 < 0.42 else 0)
        for t in range(top, foot + 1):
            k, a, b, body = mass_row(x, t)
            km = min(k, len(MASSES) - 1)
            lit = lerp(LIT[km], t); sh = lerp(SHADE[km], t)
            d_l, d_r = x - a, b - 1 - x
            g = grain(x, t)
            if d_l == 0 and a > 0: i = 1                                  # the cleft
            elif d_l == 1 and a > 0: i = 2
            elif d_r == 0 and b < W: i = 1
            elif d_l < lit: i = body + 1 + (1 if d_l < 2 or (d_l < 4 and g > 0) else 0)   # the lump's lit side
            elif d_r < 2: i = body - 2
            elif d_r < sh: i = body - 1 + (1 if g > 0 else 0)             # falling into shade
            else: i = body + g
            for row, n, step, sag, gaps in BANDS3:
                uu = (x - a) / max(1, b - a - 1)
                r0 = row + round(sag * 4 * uu * (1 - uu))
                if r0 <= t < r0 + n and not any(p <= x <= q for p, q in gaps) and d_l > 1 and d_r > 0:
                    i = max(i + step, 4) if step < 0 and i >= 4 else i + step if step > 0 else i
            if t >= foot - 3: i = min(i, (3, 2, 2, 1)[t - (foot - 3)])
            tone[(x, t)] = i
    def setv(x, t, i):
        if (x, t) in tone: tone[(x, t)] = max(0, min(10, i))
    for f, (x, y0, n) in enumerate(FLUTES):
        for t in range(y0, y0 + n):
            xx = x + WOB[(t + 3 * f) % len(WOB)]
            k, a, b, body = mass_row(xx, t)
            if xx - a > 2 and b - xx > 2: setv(xx, t, body - 2); setv(xx + 1, t, body + 1)
    for x0, x1, row in LEDGES3:                    # a shelf sticking out: its lit top seen from above, rounded ends,
        for rr, (p, q, i_of) in enumerate(LEDGE_ROWS):  # a dark front edge, and its shadow on the rock under it
            for x in range(x0 + p, x1 - q + 1):
                k, a, b, body = mass_row(x, row)
                i = {'L': body + 2, 'l': body + 1, 'm': body, 'e': 1, 's': 2, 'd': 2 if (x + rr) % 2 else 3}[i_of]
                setv(x, row - 3 + rr, i)
    for (x, t), i in tone.items(): im.putpixel((x, t), hx(RAMP[max(0, min(10, i))]) + (255,))
    return im
