# Cibola canyon corner, first pass (preview for Chris). Hand-typed plans expanded here:
# - the wall face: a 64 x 48 block of 16 hand-typed rock columns (width, where each band breaks, cracks, a notch),
#   drawn by the original cliff's own rules (terrain.py High.rim): lit left edge, dark seam on the right, a crack
#   across with a lit lip under it, the darkest line at the foot, a lit rim along the top's edge;
# - the wall top: the original high fill recoloured a step lighter; props: the originals recoloured by hand maps;
# - the hoodoo, the scree and the stones: hand-typed grids and lists.
import sys
from PIL import Image
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # run from podcast-studio
from floor import floor
import cliff
T = 'web/game-art/battle/terrain/'
def hx(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
# red rock ramp, dark to light
RAMP = ['#2e222f', '#45293f', '#6e2727', '#7a3045', '#9e4539', '#b33831', '#cd683d', '#e6904e', '#fbb954', '#fca790', '#fdcbb0']
# the face: six layers of rock, hand-typed. Each layer: where it starts, its colours (body, lit, seam as ramp indexes).
# Each boundary between layers is a hand-typed jagged profile (rows down from the layer's start, one digit per column),
# so the ledges break and step instead of running straight. A few joints cross each layer; in places a layer takes the
# colour of the one above or below, so the bands are broken, never stripes.
LAYERS = [(1, (9, 10, 7)), (8, (8, 9, 6)), (15, (7, 8, 5)), (23, (6, 7, 4)), (31, (5, 6, 3)), (39, (3, 4, 1))]
PROFILES = [None,
 "0011122211000001111000122221100011110000012222111000111100011221",
 "1110000112221100001111110000122211110000011222100011110000122111",
 "0000111122110000001222211100001111000122211000011111000012211000",
 "2211100001111220000111110000222110000111000112222100000111120000",
 "0011110000111000011111000001111000011100001111100000111100001110"]
JOINTS = [[11, 34, 52], [6, 27, 45, 60], [18, 39, 55], [9, 30, 47], [14, 36, 58], [5, 24, 41, 57]]
BORROW = [(1, 30, 41, -1), (3, 50, 62, -1), (4, 0, 9, -1), (2, 3, 12, 1), (5, 44, 53, -1)]
FH = 48
FLECKS = [(3,4,1),(13,11,-1),(15,3,1),(19,18,-1),(24,26,1),(27,10,-1),(31,19,1),(33,34,-1),(37,5,1),(40,27,-1),
          (43,13,1),(46,35,-1),(49,6,1),(53,20,-1),(55,29,1),(58,12,-1),(61,36,1),(63,19,-1),(7,36,-1),(12,42,1),
          (20,41,-1),(26,44,1),(34,40,-1),(42,43,1),(47,42,-1),(53,44,1),(57,32,-1),(16,25,1),(36,18,1),(50,37,-1),
          (22,5,-1),(44,4,1),(9,20,1),(60,27,1),(2,33,1),(29,44,-1)]
# the grain: the original high fill's own hand-placed texture, read as steps from its body tone (#706070)
GRAIN_STEP = {'#342a3c': -2, '#463a4e': -1, '#5a4c60': -1, '#8a7a86': 1, '#a8989e': 2}
_hf = Image.open(T + 'high_fill.png').convert('RGBA')
def grain(x, y):
    return GRAIN_STEP.get('#%02x%02x%02x' % _hf.getpixel(((x + 64 * (y // 16)) % 192, y % 16))[:3], 0)
def face_block():
    W = 64; im = Image.new('RGBA', (W, FH))
    fl = {(fx, ft): d for fx, ft, d in FLECKS}
    for x in range(W):
        starts = [LAYERS[0][0]] + [LAYERS[i][0] + int(PROFILES[i][x]) for i in range(1, len(LAYERS))] + [FH - 1]
        for li in range(len(LAYERS)):
            colr = LAYERS[li][1]
            for L, x0, x1, d in BORROW:
                if L == li and x0 <= x <= x1: colr = LAYERS[li + d][1]
            body, lit, seam = colr
            a, b = starts[li], starts[li + 1] - 1
            stepL = li and x > 0 and int(PROFILES[li][x - 1]) > int(PROFILES[li][x])   # the ledge steps up here
            for t in range(a, b + 1):
                i = body
                if t == a: i = lit
                elif t == b: i = seam - 1
                elif t == b - 1: i = seam
                for j in JOINTS[li]:
                    jx = j + (t - a) // 3          # joints lean a little
                    if x == jx and a < t < b - 1: i = seam
                    elif x == jx - 1 and a < t < b - 1: i = lit
                if stepL and t <= a + 1: i = lit
                d = fl.get((x, t))
                if d and a < t < b - 1: i = max(1, min(10, i + d))
                elif i == body and a < t < b - 1: i = max(1, min(10, i + grain(x, t)))
                im.putpixel((x, t), hx(RAMP[i]) + (255,))
        im.putpixel((x, 0), hx(RAMP[1]) + (255,))
        im.putpixel((x, FH - 1), hx(RAMP[0]) + (255,))
    return im
def side_strip(h, light=False):
    """A wall's east side, 5 px: the bands seen on edge, in shade, the outer column darker."""
    blk = cliff.face(); im = Image.new('RGBA', (5, h))
    for t in range(h):
        for k in range(5):
            src = blk.getpixel((k + 60, min(t, FH - 1)))[:3]
            i = RAMP.index('#%02x%02x%02x' % src)
            i = max(1, i - (2 if k < 4 else 3)) if t < h - 1 else 0
            if k == 0 and 0 < t < h - 1: i = max(1, i - 1)
            im.putpixel((k, t), hx(RAMP[i]) + (255,))
    return im
TOPMAP = {'#342a3c': '#9e4539', '#463a4e': '#9e4539', '#5a4c60': '#b33831', '#706070': '#cd683d', '#8a7a86': '#e6904e',
          '#a8989e': '#e6904e', '#33602e': '#9e4539', '#4a7c34': '#676633', '#24442a': '#9e4539', '#3a8443': '#b33831', '#7db756': '#a2a947'}
def recolour(im, m):
    out = im.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            p = px[x, y]
            if p[3]:
                h = '#%02x%02x%02x' % p[:3]
                if h in m: px[x, y] = hx(m[h]) + (p[3],)
    return out
def top_area(w, h):
    f = recolour(Image.open(T + 'high_fill.png').convert('RGBA'), TOPMAP)
    im = Image.new('RGBA', (w, h))
    for y in range(0, h, 16):
        for x in range(0, w, 16): im.paste(f.crop((((x // 16 * 5 + y // 16 * 3) % 12) * 16, 0, ((x // 16 * 5 + y // 16 * 3) % 12) * 16 + 16, 16)), (x, y))
    return im
def wall(canvas, x0, y0, w, top_h, east_end=True, rim_from=0, phase=0):
    """A wall: its top (seen from above) from y0, the face under it (cliff.face, from column phase), a thin lit rim
    along the top's south edge that drops into each chunk broken out of it."""
    canvas.alpha_composite(top_area(w, top_h + 4), (x0, y0))
    blk = cliff.face3b()
    strip = Image.new('RGBA', (w, FH))
    for x in range(w): strip.paste(blk.crop(((phase + x) % cliff.W, 0, (phase + x) % cliff.W + 1, FH)), (x, 0))
    canvas.alpha_composite(strip, (x0, y0 + top_h))
    for x in range(w):
        r = y0 + top_h + cliff.rim_row3((phase + x) % cliff.W)
        canvas.putpixel((x0 + x, r), hx(RAMP[8] if (x * 7) % 5 else RAMP[7]) + (255,))
        if cliff.rim_row3((phase + x) % cliff.W) > -1: canvas.putpixel((x0 + x, y0 + top_h - 1), hx(RAMP[6]) + (255,))
    if east_end:
        for y in range(y0 + rim_from, y0 + top_h - 1):   # the top's east edge in shade, as the original (dE 1 and 2)
            canvas.putpixel((x0 + w - 1, y), hx(RAMP[4]) + (255,)); canvas.putpixel((x0 + w - 2, y), hx(RAMP[5]) + (255,))
        canvas.putpixel((x0 + w - 1, y0 + top_h - 1), hx(RAMP[4]) + (255,))   # a rounded corner, not a square one
def shadow(canvas, x0, y0, w, h, alpha=(110, 90, 70, 55, 40, 28, 18, 10)):
    sh = Image.new('RGBA', canvas.size)
    for y in range(h):
        a = alpha[min(y, len(alpha) - 1)]
        for x in range(w):
            if (x + y) % 2 == 0 or y < 3: sh.putpixel((x0 + x, y0 + y), hx('#45293f') + (a,))
    canvas.alpha_composite(sh)

# ---------- props: the originals recoloured by hand maps, with hand-typed touches ----------
SHADOW = {'#140a26': '#2e222f'}
RED = {'#120c18': '#2e222f', '#16111e': '#45293f', '#241c2c': '#45293f', '#342a3c': '#6e2727', '#463a4e': '#7a3045',
       '#5a4c60': '#9e4539', '#706070': '#b33831', '#8a7a86': '#cd683d', '#a8989e': '#e6904e', '#c8b8b4': '#fbb954',
       '#4a7c34': '#676633', '#6a9a40': '#a2a947', **SHADOW}
COTTONWOOD = {'#120c18': '#2e222f', '#0e2e2c': '#313638', '#144232': '#374e4a', '#1b5838': '#547e64', '#26703e': '#676633',
              '#348848': '#547e64', '#4aa252': '#676633', '#6ebc5e': '#92a984', '#9ed476': '#a2a947',
              '#1a1014': '#2e222f', '#2a1a1a': '#3e3546', '#3e2820': '#625565', '#563828': '#625565', '#6e4a30': '#966c6c',
              '#885e3a': '#ab947a', '#a2764a': '#b2ba90', **SHADOW}
TWISTED = {'#120c18': '#2e222f', '#1a2e28': '#313638', '#26422e': '#374e4a', '#345834': '#374e4a', '#476e3c': '#547e64',
           '#5e8648': '#676633', '#7a9e58': '#92a984', '#9ab66e': '#92a984', '#c0d090': '#b2ba90',
           '#1a1014': '#2e222f', '#2a1a1a': '#3e3546', '#3e2820': '#4c3e24', '#563828': '#694f62', '#6e4a30': '#966c6c',
           '#885e3a': '#966c6c', '#a2764a': '#ab947a', **SHADOW}
STRAW = {'#1e140e': '#2e222f', '#4a3a24': '#4c3e24', '#6e5a34': '#676633', '#94804a': '#a2a947', '#bca866': '#ab947a'}
RUBBLE = {'#433c4e': '#7a3045', '#847a86': '#cd683d', '#d0c8c4': '#fca790', '#e4dcd4': '#fdcbb0', '#d0c8c0': '#fca790',
          '#c8b098': '#e6904e', '#8e7866': '#9e4539', '#54463a': '#6e2727', '#aaa0a4': '#e6904e', '#605868': '#9e4539', **SHADOW}
def prop(name, m): return recolour(Image.open(T + name + '.png').convert('RGBA'), m)
def put(im, pts):
    for x, y, h in pts: im.putpixel((x, y), hx(h) + (255,))
    return im
def canyon_tree():
    import cottonwood; im = recolour(cottonwood.build(), COTTONWOOD)
    return im
def twisted_tree():
    im = prop('prop_tree_twisted', TWISTED)
    for y in range(24, 34):          # the smaller left crown is gone: half its limbs bare
        for x in range(0, 21): im.putpixel((x, y), (0, 0, 0, 0))
    O, B, L = '#2e222f', '#966c6c', '#ab947a'
    return put(im, [(7, 33, O), (8, 33, B), (6, 32, O), (5, 31, O), (5, 30, B), (4, 30, O), (3, 29, O), (2, 28, O), (2, 27, O),
                    (6, 31, L), (6, 30, O), (6, 29, O), (7, 28, O), (7, 27, O), (8, 26, O), (3, 28, L), (1, 26, O), (3, 26, O),
                    (9, 32, O), (10, 31, O), (11, 30, O), (11, 29, O), (12, 28, O), (10, 32, B)])
HOODOO = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hoodoo.txt')).read()
HK = {'O': '#2e222f', 'a': '#45293f', 'd': '#6e2727', 'D': '#7a3045', 'r': '#9e4539', 'R': '#b33831', 'o': '#cd683d',
      'Y': '#e6904e', 'y': '#fbb954', 'p': '#fca790', 'w': '#fdcbb0'}
def hoodoo():
    rows = [r for r in HOODOO.split(chr(10)) if r]; im = Image.new('RGBA', (16, 48))
    off = 48 - len(rows) - 1
    for j, r in enumerate(rows):
        assert len(r) == 16, (j, len(r))
        for i, ch in enumerate(r):
            if ch != '.': im.putpixel((i, off + j), hx(HK[ch]) + (255,))
    for i in range(3, 15):            # its see-through shadow, to the lower right
        if im.getpixel((i, 47))[3] == 0: im.putpixel((i, 47), hx('#2e222f') + (110,))
    return im
def boulder_big():
    im = prop('prop_rock_big', RED)   # a strata line across it, like the wall's layers (hand-placed)
    return put(im, [(6, 18, '#9e4539'), (7, 18, '#9e4539'), (8, 19, '#9e4539'), (9, 19, '#9e4539'), (10, 19, '#9e4539'),
                    (11, 20, '#9e4539'), (6, 17, '#fbb954'), (7, 17, '#fbb954'), (8, 18, '#fbb954'), (20, 22, '#9e4539'),
                    (21, 22, '#9e4539'), (22, 23, '#9e4539'), (23, 23, '#9e4539'), (20, 21, '#e6904e'), (21, 21, '#e6904e')])
def boulder():
    im = prop('prop_boulder', RED)
    return put(im, [(5, 8, '#9e4539'), (6, 8, '#9e4539'), (7, 9, '#9e4539'), (8, 9, '#9e4539'), (5, 7, '#fbb954'), (6, 7, '#fbb954')])
# scree at the foot of the walls: hand-typed small stones (x, y, look) laid over the face's last rows and the floor
SCREE = [(6, 108, 1), (41, 109, 0), (87, 107, 2), (139, 109, 1), (176, 108, 0), (214, 76, 2), (251, 77, 0), (283, 70, 1)]
STONES = [["..aaab..", ".aabbbbc", "aabbbbcc", "abbbbccs", ".bbcccs.", "..ccss.."], [".aab...", "aabbbc.", "abbbccs", ".bccss.", "..cs..."],
          ["...aab...", ".aaabbbc.", "aabbbbbcc", "abbbbbccs", "bbbbcccss", ".cccccss."]]
SK = {'a': '#fbb954', 'b': '#cd683d', 'c': '#9e4539', 's': '#6e2727'}
def scree(c, stones=None):
    for x, y, k in (stones or SCREE):
        for j, r in enumerate(STONES[k]):
            for i, ch in enumerate(r):
                if ch != '.': c.putpixel((x + i, y + j), hx(SK[ch]) + (255,))
        for i, ch in enumerate(STONES[k][-1]):                    # its outline under, and a shadow to the lower right
            if ch != '.': c.putpixel((x + i, y + len(STONES[k])), hx('#2e222f') + (255,))
        c.putpixel((x + len(STONES[k][0]), y + len(STONES[k]) - 1), hx('#45293f') + (255,))
def decal(c, name, m, i, x, y):
    d = recolour(Image.open(T + name + '.png').convert('RGBA'), m).crop((i * 16, 0, i * 16 + 16, 16)); c.alpha_composite(d, (x, y))

CLIFFMAP = {'#140a26': '#2e222f', '#16111e': '#45293f', '#241c2c': '#6e2727', '#342a3c': '#7a3045', '#463a4e': '#9e4539',
            '#5a4c60': '#b33831', '#706070': '#b33831', '#8a7a86': '#cd683d', '#a8989e': '#e6904e', '#c8b8b4': '#fbb954'}
def terraced_wall(canvas, x0, y0, w, top_h, east_end=True, rim_from=0):
    """Option B: three terraces, each the original high cliff's own south edge (rim, face, foot outline) recoloured,
    with a strip of the top between them, each terrace a few px further back than the one under it."""
    edge = recolour(Image.open(T + 'high.png').convert('RGBA'), CLIFFMAP)
    south = edge.crop((48, 0, 64, 10))          # tile 3: the top above, the face and its outline below
    canvas.alpha_composite(top_area(w, top_h + 48), (x0, y0))
    for k, (dy, shift) in enumerate([(top_h - 1, 0), (top_h + 15, 5), (top_h + 31, 11)]):
        for x in range(0, w, 16):
            canvas.alpha_composite(south.crop((0, 0, min(16, w - x), 10)), (x0 + x, y0 + dy))
    if east_end:
        for y in range(y0 + rim_from, y0 + top_h + 41):
            canvas.putpixel((x0 + w - 1, y), hx(RAMP[4]) + (255,)); canvas.putpixel((x0 + w - 2, y), hx(RAMP[5]) + (255,))
def build_b():
    c = floor()
    terraced_wall(c, 192, 0, 80, 32)
    shadow(c, 192, 80, 80, 10)
    terraced_wall(c, 0, 0, 192, 64, rim_from=32)
    shadow(c, 0, 112, 192, 12)
    return finish(c)
def build():
    c = floor()
    # wall A (front) and wall B (set back north), the shadows they throw, A's east side over B's inner corner
    wall(c, 192, 0, 80, 32, phase=128)
    shadow(c, 192, 80, 80, 10)
    shadow(c, 277, 0, 6, 80, (80, 60, 40, 25, 15, 8))
    wall(c, 0, 0, 192, 64, rim_from=32, phase=16)
    shadow(c, 0, 112, 192, 12)
    shadow(c, 197, 32, 7, 80, (90, 70, 50, 30, 18, 8, 4))
    return finish(c)
def finish(c):
    for i, (x, y) in enumerate([(20, 112), (84, 114), (150, 113), (212, 82), (250, 80)]): decal(c, 'decal_rubble', RUBBLE, i % 4, x, y)
    for i, (x, y) in enumerate([(120, 180), (190, 150), (60, 150), (270, 190), (300, 120)]): decal(c, 'decal_pebbles', RUBBLE, i % 4, x, y)
    scree(c)
    scree_after = [(270, 157, 0), (300, 156, 2), (311, 155, 1)]
    things = [(canyon_tree(), 22, 214), (twisted_tree(), 226, 204), (cliff.spire(cliff.TALL, 32), 282, 157), (cliff.spire(cliff.SHORT, 24), 262, 161), (boulder_big(), 118, 150),
              (boulder(), 206, 126), (prop('prop_bush_dry', STRAW), 168, 172), (prop('prop_bush_dry', STRAW), 60, 44),
              (prop('prop_bush_dry', STRAW).transpose(Image.FLIP_LEFT_RIGHT), 282, 200)]
    for im, x, bottom in sorted(things, key=lambda t: t[2]): c.alpha_composite(im, (x, bottom - im.height))
    scree(c, scree_after)      # rubble at the spires' feet, in front of them
    return c
if __name__ == '__main__':
    c = build_b() if len(sys.argv) > 2 and sys.argv[2] == 'b' else build()
    c.save(sys.argv[1]); c.resize((c.width * 3, c.height * 3), 0).save(sys.argv[1].replace('.png', '_x3.png'))
