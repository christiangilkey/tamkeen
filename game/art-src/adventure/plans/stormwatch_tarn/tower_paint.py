# Turns tower_plan.py into layer PNGs (shadow, tower, belfry, bell, roof, growth) and a flat picture.
#   python tower_paint.py REPO OUTDIR
import os, sys, math
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tower_plan as P
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
REPO, OUT = sys.argv[1], sys.argv[2]
STEP = {'#342a3c': -1, '#463a4e': -1, '#8a7a86': 1, '#a8989e': 1}          # the original high ground's grain
_hf = Image.open(os.path.join(REPO, 'web/game-art/battle/terrain/high_fill.png')).convert('RGBA')
grain = lambda x, y: STEP.get('#%02x%02x%02x' % _hf.getpixel((x % 192, y % 16))[:3], 0)
def interp(keys, y, k):
    if y <= keys[0][0]: return keys[0][k]
    for a, b in zip(keys, keys[1:]):
        if a[0] <= y <= b[0]: return a[k] + (b[k] - a[k]) * (y - a[0]) / (b[0] - a[0])
    return keys[-1][k]
def light(u, table=P.ROUND):
    t = table[0][1]
    for a, v in table:
        if u >= a: t = v
    return t
clampi = lambda i, n: max(0, min(n, int(math.floor(i + .5))))
class Layer(dict):
    def tone(s, x, y, ramp, i): s[(x, y)] = hx(ramp[clampi(i, len(ramp) - 1)])
def masonry(L, x, y, x0, x1, courses, seed=0, sag=P.SAG, dark=0):
    """one pixel of a round stone wall between x0 and x1"""
    u = (x - (x0 + x1) / 2) / ((x1 - x0) / 2 + .01)
    v = y - round(sag * (1 - u * u))
    k = 0
    for j, c in enumerate(courses):
        if v >= c[0]: k = j
    c = courses[k]; end = courses[k + 1][0] if k + 1 < len(courses) else 999
    t = light(u) + dark
    s = sum(1 for q in c[1] if u >= q)
    t += c[2][s]
    jx = [round((x0 + x1) / 2 + q * (x1 - x0) / 2) for q in c[1]]
    if v == end - 1: i = t - 2                                       # the gap under a course
    elif x in jx: i = t - 1.6
    elif v == c[0] and (x * 3 + k) % 11 > 1: i = t + .9              # a stone's lit top
    elif x - 1 in jx and v < end - 2: i = t + .6                       # and its lit west side
    else: i = t + .8 * grain(x + 17 * seed, y)
    L.tone(x, y, P.STONE, max(1, i))
def tower():
    L = Layer()
    for y in range(47, 109):
        w = round(interp(P.SHAFT, y, 1)) - P.NIBBLE_W.get(y, 0); e = round(interp(P.SHAFT, y, 2)) - P.NIBBLE_E.get(y, 0)
        full_w, full_e = round(interp(P.SHAFT, y, 1)), round(interp(P.SHAFT, y, 2))
        for x in range(P.CX - w, P.CX + e + 1):
            u = (x - P.CX) / full_e
            if y > 105 + 2.6 * (1 - u * u): continue                   # the round foot
            masonry(L, x, y, P.CX - full_w, P.CX + full_e, P.COURSES)
            if y >= 104 and u > -.5: L[(x, y)] = hx(P.STONE[2 if u < .3 else 1])
            if y <= 50 + round(P.SAG * (1 - u * u)): L.tone(x, y, P.STONE, max(1, light(u) - 2))   # shade under the ring
    for y, a, b in P.HOLE:
        for x in range(a, b + 1):
            if (x, y) in L: L.tone(x, y, P.STONE, 0)
    for x, y, i in P.RUBBLE:
        if (x, y) in L: L.tone(x, y, P.STONE, i)
    for x in range(29, 36):
        if (x, 62) in L: L.tone(x, 62, P.STONE, 4)
    y0, xs = P.CRACK
    for k, x in enumerate(xs):
        L.tone(x, y0 + k, P.STONE, 1); 
        if k % 3 and (x - 1, y0 + k) in L: L.tone(x - 1, y0 + k, P.STONE, 4)
    for y, a, b in P.SLIT:
        for x in range(a, b + 1): L.tone(x, y, P.STONE, 0 if x < b else 2)
    for x in range(13, 19): L.tone(x, 78, P.STONE, 6 if x < 17 else 5); L.tone(x, 79, P.STONE, 2)
    for y in range(68, 78): L.tone(13, y, P.STONE, 5 if y % 4 else 3); L.tone(18, y, P.STONE, 4 if y % 4 != 2 else 2)
    for x in range(14, 18): L.tone(x, 67, P.STONE, 5)
    for y, a, b in P.DOOR:
        for x in range(a, b + 1):
            if (x, y) not in L: continue
            i = 0 if y < 100 else 1
            if x == b: i = 3 if y % 5 else 2                          # the lit inner jamb
            L.tone(x, y, P.STONE, i)
    for k, (x, y) in enumerate(P.ARCH):
        L.tone(x, y, P.STONE, 6 if x < 21 else 5 if x < 25 else 4)
        L.tone(x, y + 1, P.STONE, (5 if x < 21 else 4 if x < 25 else 3) - (2 if k % 3 == 1 else 0))
    for y in range(90, 107):
        L.tone(16, y, P.STONE, 5 if y % 5 else 2); L.tone(15, y, P.STONE, 4 if y % 5 else 2)
        L.tone(27, y, P.STONE, 4 if y % 5 != 2 else 1); L.tone(28, y, P.STONE, 3 if y % 5 != 2 else 1)
    for n, (y, a, b) in enumerate([(102, 18, 25), (105, 17, 26)]):        # worn steps inside
        for x in range(a, b + 1): L.tone(x, y, P.STONE, 5 - (x > 21) - (x > 24)); L.tone(x, y + 1, P.STONE, 3 - (x > 22)); L.tone(x, y + 2, P.STONE, 2 - (x > 22))
    return L
def belfry():
    L = Layer(); B = P.BELFRY
    pc = [(y, [-.8, .8], [(0, .5, 0), (0, -.4, .3), (0, .2, -.3), (0, .4, 0)][k]) for k, y in enumerate(P.PIER_COURSES)]
    x0, x1 = P.CX - B['west'], P.CX + B['east']
    for y in range(B['y0'], B['y1'] + 2):
        for x in range(x0, x1 + 1): masonry(L, x, y, x0, x1, pc, 3, 2)
    for y, a, b in P.OPENING:
        for x in range(a, b + 1):
            L.tone(x, y, P.STONE, 0 if y < 29 or x < a + 2 else 1)
        L.tone(a - 1, y, P.STONE, 5 if y % 5 else 3); L.tone(a, y, P.STONE, 0)
        L.tone(b, y, P.STONE, 4 if y % 5 != 3 else 2); L.tone(b + 1, y, P.STONE, 3)
    for x, y, n in P.INSIDE:
        for k in range(n): L.tone(x + k, y, P.STONE, 2)
    R = P.RING
    for x in range(P.CX - R['west'], P.CX + R['east'] + 1):
        u = (x - P.CX) / R['west']; s = round(P.SAG * (1 - u * u)); t = light(u)
        for y in range(R['y0'], R['y1'] + 1):
            if x - P.CX > P.RING_GONE.get(y, 99): continue
            j = y - R['y0']; joint = (x * 1 + 3) % 8 == 0
            i = [t + 1.6, t + 1, t, t - .4, t - 1.4, t - 2][j]
            if joint and j: i = t - 1.8
            elif j in (1, 2, 3): i += .8 * grain(x + 40, y)
            L.tone(x, y + s, P.STONE, max(1, i))
    for x in range(P.CX - 17, P.CX + 18):                                # dark between the corbels
        u = (x - P.CX) / R['west']; s = round(P.SAG * (1 - u * u))
        for k in range(3): L.tone(x, R['y1'] + 1 + k + s, P.STONE, 1 if k < 2 else max(1, light(u) - 2))
    for c in P.CORBELS:
        for dx in range(3):
            x = P.CX + c + dx - 1; u = (x - P.CX) / R['west']; s = round(P.SAG * (1 - u * u))
            for k in range(3 if dx < 2 else 2): L.tone(x, R['y1'] + 1 + k + s, P.STONE, max(1, light(u) + (.6 if dx == 0 else -.4) - (k == 2)))
    return L
def bell():
    L = Layer(); b = P.BEAM
    for x in range(b['x0'] + 2, b['x1'] - 1):
        for k, i in enumerate([4, 3, 1]): L.tone(x, b['y'] + k + 1, P.WOOD, i - (x > 24 and k < 2) - (x % 7 == 3 and k == 1))
    X, Y = P.BELL_AT
    for j, r in enumerate(P.BELL):
        for i, c in enumerate(r):
            if c == 'x': L[(X + i, Y + j)] = hx('#2e222f')
            elif c != '.': L.tone(X + i, Y + j, P.BRASS, int(c))
    return L
def roof():
    L = Layer()
    for x in range(1, 47):
        for y in range(4, 29):
            # the bow: rows hang lower in the middle, more so towards the eaves
            yy = y
            for _ in range(2):
                a, b = interp(P.ROOF, min(yy, 23), 1), interp(P.ROOF, min(yy, 23), 2)
                u = max(-1, min(1, (x - (a + b) / 2) / ((b - a) / 2 + .01)))
                yy = y - round(P.ROOF_SAG * (y - 4) / 23 * (1 - u * u))
            if yy > 23.4 or yy < 4.6: continue
            a, b = interp(P.ROOF, yy, 1), interp(P.ROOF, yy, 2)
            if not (a - .5 <= x <= b + .5): continue
            gone = P.GONE.get(y)
            if gone is not None and x >= gone:
                if x <= P.FAR.get(y, 0): L.tone(x, y, P.WOOD, 0)
                continue
            r, f = divmod(yy - 5, P.SLATE_H); r = int(r)
            wide = 4; c, g = divmod((x - 22 + (r % 2) * 2 + 40), wide); c -= 5
            t = light(u, P.ROOF_ROUND) + P.ODD_SLATES.get((r, int(c)), 0) * .9
            if f < 1: i = t + .9
            elif f >= 2: i = t - 1.1 - (g == wide - 1)
            else: i = t - (1.2 if g == wide - 1 else 0)
            if yy > 22.6: i = t - 1.8                                  # the eaves' thick edge
            L.tone(x, y, P.SLATE, max(1, i))
    for (xa, ya), (xb, yb) in P.RAFTERS:
        for y in range(ya, yb + 1):
            x = round(xa + (xb - xa) * (y - ya) / (yb - ya))
            if P.GONE.get(y, 0) <= x:
                L.tone(x, y, P.WOOD, 4 if y % 6 else 3); L.tone(x + 1, y, P.WOOD, 2)
    for y, x1 in ((15, 31), (19, 35)):                                   # the battens
        for x in range(P.GONE[y], x1 + 1): L.tone(x, y, P.WOOD, 3); 
    return L
def growth():
    L = Layer()
    for x, y, rows in P.MOSS:
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.': L[(x + i, y + j)] = hx(P.G[c])
    return L
def foot():
    L = Layer()
    for x, y, rows in P.BLOCKS:
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.': L.tone(x + i, y + j, P.STONE, int(c))
    for x, y, rows in P.SPRIGS:
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.': L[(x + i, y + j)] = hx(P.HE[c])
    return L
def put(L, clip=None):
    im = Image.new('RGBA', (P.W, P.H))
    for (x, y), c in L.items():
        if 0 <= x < P.W and 0 <= y < P.H and (clip is None or (x, y) in clip): im.putpixel((x, y), c)
    return im
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    T, B, L, R, G, F = tower(), belfry(), bell(), roof(), growth(), foot()
    solid = set(T) | set(B) | set(L) | set(R)
    rod = Layer({p: hx('#7f708a') for p in P.ROD})
    allp = solid | set(F) | set(rod)
    O = Layer()
    for x, y in allp:
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + d[0], y + d[1])
            if q not in allp and q not in set(P.ROD): O[q] = hx('#2e222f')
    S = Layer()
    for y, a, b in P.SHADOW:
        for x in range(a, b + 1): S[(x, y)] = hx('#2e222f')[:3] + (110,)
    for c in list(O):
        S.pop(c, None)
    layers = [('shadow', put(S)), ('outline', put(O)), ('tower', put(T)), ('belfry', put(B)), ('bell', put(L)), ('roof', put(R)),
              ('rod', put(rod)), ('moss', put(G, solid)), ('foot', put(F))]
    flat = Image.new('RGBA', (P.W, P.H))
    for n, im in layers:
        im.save(os.path.join(OUT, 'gwt_%s.png' % n))
        if n != 'shadow': flat.alpha_composite(im)
    base = layers[0][1].copy()
    base.paste(flat, (0, 0), flat)
    base.save(os.path.join(OUT, 'prop_great_watchtower_plan.png'))
    k = 7
    bg = Image.new('RGBA', (P.W * 2 + 8, P.H), (58, 132, 67, 255)); bg.alpha_composite(base, (0, 0))
    ref = Image.open(os.path.join(REPO, 'web/game-art/battle/terrain/prop_tree.png')).convert('RGBA'); bg.alpha_composite(ref, (54, 48))
    bg.resize((bg.width * k, bg.height * k), 0).save(os.path.join(OUT, 'look.png'))
