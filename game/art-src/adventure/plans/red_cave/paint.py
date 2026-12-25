# Turns the typed plans (plan.py, things.py) into the sheets. Every shape, tone and mark is typed there.
# Run from podcast-studio: python game/art-src/adventure/plans/red_cave/paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P
import things as TH
T = 'web/game-art/battle/terrain/'
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
def key(px): return '#%02x%02x%02x' % px[:3]
high = Image.open(T + 'high_fill.png').convert('RGBA')

def top_px(x, y, k):
    return P.TOP_MAP.get(key(high.getpixel((k * 16 + x, y))), P.TOP_BASE)

def wall_tile(m):
    cls, depth, last = {}, {}, {}
    for x, (ts, lip, base) in P.SHAPES[m].items():
        for y in range(ts, 16):
            if y < lip: cls[(x, y)] = 'T'
            elif y <= base: cls[(x, y)] = 'F'; depth[(x, y)] = y - lip; last[(x, y)] = (y == base and base < 15)
    for y in range(16):                                     # uneven north-south sides
        if m == 5:
            n = 7 + P.SIDE_E[y]
            for x in range(16): cls.pop((x, y), None)
            for x in range(n + 1): cls[(x, y)] = 'T'
        if m == 10:
            n = 8 + P.SIDE_W[y]
            for x in range(16): cls.pop((x, y), None)
            for x in range(n, 16): cls[(x, y)] = 'T'
    im = Image.new('RGBA', (16, 16))
    def empty(x, y):                                        # off the tile counts as more of the same
        return 0 <= x < 16 and 0 <= y < 16 and (x, y) not in cls
    def run(x, y, dx, dy, n):
        for i in range(1, n + 1):
            if empty(x + dx * i, y + dy * i): return i - 1
        return None
    for (x, y), c in cls.items():
        if c == 'T':
            col = top_px(x, y, m % 4)
            n, w, e = run(x, y, 0, -1, 3), run(x, y, -1, 0, 3), run(x, y, 1, 0, 2)
            t = None
            if e is not None: t = P.EAST_RIM[e]
            if n is not None: t = P.NORTH_RIM[n] + (1 if n == 1 and x in P.NORTH_GLINT else 0) if t is None or n == 0 else t
            if w is not None and (n is None or w < n or (w == n and w > 0)): t = P.WEST_RIM[w]
            im.putpixel((x, y), hx(P.RAMP[t] if t is not None else col))
        else:
            d = depth[(x, y)]
            t = P.FACE[min(d, 10)]; band = None
            if d > 0: t += P.LUMPS[x]
            else: t = 7 if x in P.LIP_GLINT else 5 if x in P.LIP_WORN else 6
            for mx, md, mt in P.FACE_MARKS:
                if (mx, md) == (x, d): t = mt
            b = P.BAND_ROW[x]
            if x not in P.BAND_BREAK:
                if d == b: band = 'P' if x in P.BAND_PALE else 'p'
                elif d == b + 1 and x in P.BAND_THICK: t = 6
            if (d, x) in P.CRACKS: t = 1 if d > 4 else 3 if d else 5; band = None
            w, e = run(x, y, -1, 0, 3), run(x, y, 1, 0, 4)
            if e is not None:
                band = None; t = [0, 1, max(2, t - 2), max(2, t - 1)][e] if d > 0 or e == 0 else [0, 4, 5, 6][min(e, 3)]
            if w is not None:
                if w == 0: band = None; t = 0
                elif w <= 2 and band is None and d < 9: t = min(7, t + 1)
            if last[(x, y)]: t = 0; band = None
            col = P.BAND[band] if band else P.RAMP[max(0, min(8, t))]
            im.putpixel((x, y), hx(col))
    sh = {}
    for x in range(16):                                     # shadows on the floor
        for y in range(16):
            if (x, y) in cls: continue
            for i, a in enumerate(P.SHADOW_S):
                if cls.get((x, y - 1 - i)) == 'F' or cls.get((x - 1, y - 1 - i)) == 'F': sh[(x, y)] = max(sh.get((x, y), 0), a)
            for i, a in enumerate(P.SHADOW_E):
                if (x - 1 - i, y) in cls: sh[(x, y)] = max(sh.get((x, y), 0), a)
    for p, a in sh.items(): im.putpixel(p, hx(P.SHADOW, a))
    return im

def wall():
    s = Image.new('RGBA', (64, 64))
    for m in range(1, 15): s.paste(wall_tile(m), (m % 4 * 16, m // 4 * 16))
    s.paste(wall_fill().crop((0, 0, 16, 16)), (48, 48))
    return s
def wall_fill():
    s = Image.new('RGBA', (64, 16))
    for k, src in enumerate(P.FILLS):
        for x in range(16):
            for y in range(16): s.putpixel((k * 16 + x, y), hx(top_px(x, y, src)))
    return s

def floor_px(px, near): return P.FLOOR_MAP.get(key(px)) or near
def calm(im):                                               # the plan's unwanted clumps of olive and grey sink back into the base, tile by tile
    want = {hx(h)[:3]: n for h, n in P.FLOOR_CLUMP.items()}; seen = set()
    for y in range(im.height):
        for x in range(im.width):
            c = im.getpixel((x, y))
            if (x, y) in seen or not c[3] or c[:3] not in want: continue
            clump, todo = [], [(x, y)]; seen.add((x, y))
            while todo:
                a, b = todo.pop(); clump.append((a, b))
                for q in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if q not in seen and 0 <= q[0] < im.width and 0 <= q[1] < im.height and q[0] // 16 == x // 16 and q[1] // 16 == y // 16 and im.getpixel(q) == c:
                        seen.add(q); todo.append(q)
            if not want[c[:3]][0] <= len(clump) <= want[c[:3]][1]:
                for q in clump: im.putpixel(q, hx(P.FLOOR_BASE))
    return im
def floor():
    src = Image.open(T + 'dirt.png').convert('RGBA'); s = Image.new('RGBA', (64, 64))
    for x in range(64):
        for y in range(64):
            p = src.getpixel((x, y))
            if p[3]: s.putpixel((x, y), hx(floor_px(p, '#7a3045'), p[3]))
    s.paste(floor_fill().crop((0, 0, 16, 16)), (48, 48))
    return s
def floor_fill():
    src = Image.open(T + 'dirt_fill.png').convert('RGBA'); s = Image.new('RGBA', (64, 16))
    for x in range(64):
        for y in range(16): s.putpixel((x, y), hx(floor_px(src.getpixel((x, y)), '#6e2727')))
    s = calm(s)
    for t, x0, y0, rows in P.STONES:
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': s.putpixel((t * 16 + x0 + i, y0 + j), hx(P.STONE_KEY[ch]))
    return s
def stalagmite():
    s = Image.new('RGBA', (48, 32))
    for k, g in enumerate(P.STALAG):
        for y, (a, b) in P.PROP_SHADOW[k].items():
            for x in range(a, b + 1): s.putpixel((k * 16 + x, y), hx(P.SHADOW, 110))
        assert len(g) == 32, (k, len(g))
        for y, r in enumerate(g):
            assert len(r) == 16, (k, y, len(r))
            for x, ch in enumerate(r):
                if ch != '.': s.putpixel((k * 16 + x, y), hx(P.KEY[ch]))
    return s
def grid(rows):
    s = Image.new('RGBA', (len(rows[0]), len(rows)))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in TH.SOFT: s.putpixel((x, y), hx(*TH.SOFT[ch]))
            elif ch != '.': s.putpixel((x, y), hx(TH.KEY[ch]))
    return s
def strip(cells):
    def make():
        ims = [grid(c) for c in cells]; s = Image.new('RGBA', (sum(i.width for i in ims), ims[0].height)); x = 0
        for i in ims: s.paste(i, (x, 0)); x += i.width
        return s
    return make
def roof_light():
    s = Image.new('RGBA', (128, 48))
    for k, motes in enumerate(TH.MOTES):
        s.paste(grid(TH.ROOF), (k * 32, 0))
        for x, y, ch in motes: s.putpixel((k * 32 + x, y), hx(TH.KEY[ch]))
    return s
SHEETS = {'cave_exit': strip(TH.CAVE_EXIT), 'roof_light': roof_light, 'prop_cave_rubble': strip(TH.CAVE_RUBBLE), 'prop_old_camp': strip(TH.OLD_CAMP),
          'wall_marks': strip(TH.WALL_MARKS), 'prop_cave_roots': strip(TH.CAVE_ROOTS), 'decal_cave_stones': strip(TH.CAVE_STONES),
          'old_map': strip(TH.OLD_MAP), 'red_cave_wall': wall, 'red_cave_wall_fill': wall_fill, 'red_cave_floor': floor, 'red_cave_floor_fill': floor_fill,
          'prop_red_stalagmite': stalagmite}
def layers(im):                                             # the Aseprite layers: see-through shadow, then the drawing
    sh, art = Image.new('RGBA', im.size), Image.new('RGBA', im.size)
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3]: (art if p[3] == 255 else sh).putpixel((x, y), p)
    return sh, art
if __name__ == '__main__':
    os.makedirs(os.path.join(sys.argv[1], 'layers'), exist_ok=True)
    for n, f in SHEETS.items():
        im = f(); im.save(os.path.join(sys.argv[1], n + '.png')); sh, art = layers(im)
        art.save(os.path.join(sys.argv[1], 'layers', n + '_art.png'))
        if sh.getbbox(): sh.save(os.path.join(sys.argv[1], 'layers', n + '_shadow.png'))
    lay = os.path.join(sys.argv[1], 'layers')               # the roof's light: the shaft, and the dust of each frame
    grid(TH.ROOF).save(os.path.join(lay, 'roof_light_shaft.png'))
    for k, motes in enumerate(TH.MOTES):
        s = Image.new('RGBA', (32, 48))
        for x, y, ch in motes: s.putpixel((x, y), hx(TH.KEY[ch]))
        s.save(os.path.join(lay, 'roof_light_dust%d.png' % (k + 1)))
