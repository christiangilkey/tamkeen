# Pictures to look at (previews only, nothing here is game art). Run from podcast-studio:
#   python .../preview.py day|night|sheet OUT.png [plans]      (plans: straight from the typed plans, before Aseprite)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont
T, A = 'web/game-art/battle/terrain/', 'web/game-art/adventure/'
PLAN = {}
def load(n):
    if n in PLAN: return PLAN[n]
    for d in (T, A + 'things/', A + 'fx/'):
        if os.path.exists(d + n + '.png'): return Image.open(d + n + '.png').convert('RGBA')
    raise FileNotFoundError(n)
# g grass, m marsh, M marsh's wetter patches, d dirt, w water; b boardwalk east-west, B north-south
MAP = '''
gggggggggggggggggggggggggggggggg
gggmmmmmmmmmmmmmgggggggggggggggg
ggmmmmmmmmmmMMMmmgggggggggdddggg
ggmmMMmmmmmmMMMmmmggggggggddgggg
gmmmMMmmmmmmmmmmmmgggggggdddgggg
gmmmmmmmmmmmmmmmmmggggggdddggggg
gmmmmmmmmmmmmmmmmmgggggddddggggg
gmmmmmmmmmmmmmMMmmmgggggddgggwgg
gmmmmmmmmmmmmMMMmmmggggdddggwwwg
gmMMmmmmmmmmmmmmmmmggddddggwwwww
gmMMmmmbbbbbbbbbbbbbbdddggwwwwww
gmmmmmmBmmmmmmmmmmmggdddggwwwwww
gmmmmmmBmmmmMMMmmmggggdddggwwwww
ggmmMMmBmmmmMMMmmggggggddggwwwgg
gggmMMmBmmmmmmmmgggggggdddgggggg
gggggggBgggggggggggggggggddggggg'''.strip().split('\n')
def hash4(x, y):                      # stands in for the game's stable hash
    h = (x * 374761393 + y * 668265263 + 97) & 0xffffffff; h = ((h ^ h >> 13) * 1274126177) & 0xffffffff
    return (h ^ h >> 16) & 3
def ground():
    W, H = len(MAP[0]), len(MAP); im = Image.new('RGBA', (W * 16, H * 16))
    at = lambda x, y: MAP[min(max(y, 0), H - 1)][min(max(x, 0), W - 1)]
    def under(c, x, y):               # what lies under the walk: marsh, unless it has run onto the grass
        return 'g' if x > 18 or y > 14 else 'm'
    for codes, name in [('g', 'grass'), ('mM', 'marsh'), ('d', 'dirt'), ('w', 'shallows'), ('bB', 'boardwalk'), ('B', 'boardwalk_v')]:
        sh, fl = load(name), load(name + '_fill')
        for cy in range(H + 1):
            for cx in range(W + 1):
                k, wet = 0, 0
                for bit, dx, dy in ((1, -1, -1), (2, 0, -1), (4, -1, 0), (8, 0, 0)):
                    c = at(cx + dx, cy + dy); wet += c == 'M'
                    if name in ('grass', 'marsh') and c in 'bB': c = under(c, cx + dx, cy + dy)
                    if name == 'grass' or c in codes: k |= bit
                if not k: continue
                g = 4 if (name == 'marsh' and wet >= 2) else 4 * (cx // 5 % 2) if name == 'dirt' else 0
                v = (hash4(cx, cy) + g) * 16
                t = fl.crop((v, 0, v + 16, 16)) if k == 15 else sh.crop((k % 4 * 16, k // 4 * 16, k % 4 * 16 + 16, k // 4 * 16 + 16))
                px, py = cx * 16 - 8, cy * 16 - 8; sx, sy = max(0, -px), max(0, -py)
                t = t.crop((sx, sy, min(16, im.width - px), min(16, im.height - py))); im.alpha_composite(t, (px + sx, py + sy))
    return im
def cell(n, i, w): p = load(n); return p.crop((i * w, 0, i * w + w, p.height))
# (piece, frame, cell width, middle x, foot y)
STAND = [('prop_stone_ring', 0, 96, 96, 148), ('prop_broken_arch', 0, 48, 232, 88), ('prop_standing_stone', 0, 16, 40, 80), ('prop_standing_stone', 1, 16, 288, 150),
         ('prop_blue_caps', 0, 16, 200, 100), ('prop_blue_caps', 0, 16, 72, 212), ('prop_sunken_statue', 0, 16, 160, 218), ('prop_half_jar', 0, 16, 240, 214),
         ('hum_stone', 0, 16, 176, 72), ('drowned_waystone', 3, 32, 196, 226), ('prop_rock_big', 0, 32, 360, 60), ('prop_tree', 0, 48, 480, 110)]
LILY = [(0, 60, 180), (1, 180, 128), (2, 262, 190), (3, 24, 120), (0, 214, 44), (3, 140, 196)]
def scene(night=False, props=True):
    im = ground()
    if props:
        for i, x, y in LILY: im.alpha_composite(cell('decal_moon_lily', i, 16), (x - 8, y - 8))
    for n, i, w, x, y in sorted(STAND, key=lambda s: s[4]):
        if props or n in ('prop_stone_ring', 'prop_rock_big', 'prop_tree'): p = cell(n, i, w); im.alpha_composite(p, (x - w // 2, y - p.height))
    if night:
        amb = (80, 94, 142)                                  # lighting.js NIGHT
        r, g, b, a = im.split(); im = Image.merge('RGBA', [c.point(lambda v, k=k: round(v * k / 255)) for c, k in zip((r, g, b), amb)] + [a])
        # one fog bank the way advhazards-draw.js draws it: a soft pale oval, then the fog tile over it at 35%
        cx, cy, rx, ry = 228, 140, 56, 26; tile = load('fog_tile')
        for y in range(cy - ry, cy + ry):
            for x in range(cx - rx, cx + rx):
                r = (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 0.5
                if r >= 1: continue
                k = 0.82 - 0.22 * r / 0.7 if r < 0.7 else 0.6 * (1 - r) / 0.3
                p = im.getpixel((x, y)); fog = (199, 220, 208); p = [round(a + (b - a) * k) for a, b in zip(p, fog)]
                t = tile.getpixel((x % 64, y % 64))
                if t[3]: p = [round(a + (b - a) * 0.35) for a, b in zip(p, t)]
                im.putpixel((x, y), tuple(p) + (255,))
        for i, (x, y) in enumerate([(130, 44), (262, 112), (52, 150), (222, 184), (90, 190)]): im.alpha_composite(cell('wisps', i % 4, 16), (x, y))
    return im
def font(s): return ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', s)
def titled(im, title, notes=()):
    c = Image.new('RGBA', (im.width, im.height + 130), (255, 255, 255, 255)); c.paste(im, (0, 130)); d = ImageDraw.Draw(c)
    d.text((24, 14), title, font=font(44), fill=(20, 20, 20))
    for x, t in notes: d.text((x, 82), t, font=font(20), fill=(20, 20, 20))
    return c
def sheet(S=5):
    ROWS = [[('prop_stone_ring', 'stone_ring'), ('prop_broken_arch', 'broken_arch'), ('prop_standing_stone', 'standing_stone: plain, lit')],
            [('hum_stone', 'hum_stone: quiet, humming, humming, lit'), ('drowned_waystone', 'drowned_waystone: sunk, rising, rising, standing')],
            [('prop_sunken_statue', 'sunken_statue'), ('prop_half_jar', 'half_jar'), ('prop_blue_caps', 'blue_caps'), ('wisps', 'wisps: 4 frames'), ('decal_moon_lily', 'moon_lily: 4 looks')],
            [('boardwalk', 'boardwalk'), ('boardwalk_v', 'boardwalk_v'), ('fog_tile', 'fog_tile')],
            [('marsh', 'marsh (old mud recoloured)'), ('marsh_fill', 'marsh_fill: 8 tiles (old mud recoloured, marks typed)')]]
    MINW = 330; out = Image.new('RGBA', (1400, 2300), (55, 78, 74, 255)); d = ImageDraw.Draw(out); y = 20
    for row in ROWS:
        x, h = 24, 0
        for n, label in row:
            p = load(n)
            if n == 'marsh': g = Image.new('RGBA', p.size, (42, 106, 60, 255)); g.alpha_composite(p); p = g
            d.text((x, y), label, font=font(20), fill=(255, 255, 255))
            out.alpha_composite(p.resize((p.width * S, p.height * S), 0), (x, y + 32))
            x += int(max(p.width * S, d.textlength(label, font=font(20)))) + 36; h = max(h, p.height * S)
        y += h + 62
    return out.crop((0, 0, 1400, int(y)))
if __name__ == '__main__':
    kind, path = sys.argv[1:3]
    if 'plans' in sys.argv:
        import mistmere; PLAN.update({n.split('/')[-1]: v[0] for n, v in mistmere.build().items()})
    big = lambda im: im.resize((im.width * 3, im.height * 3), 0)
    notes = [(24, 'NEW: left. Marsh ground is the old mud recoloured; the rest is typed by hand'), (960, 'ORIGINAL: right (grass, dirt, water, tree, rock)')]
    if kind == 'day': titled(big(scene(props='props' in sys.argv)), 'Mistmere: stone ring, marsh and boardwalk', notes).convert('RGB').save(path)
    elif kind == 'night': titled(big(scene(True)), 'Mistmere at night (a rough idea of the game\'s night light)', notes).convert('RGB').save(path)
    else: titled(sheet(), 'Mistmere: every new piece so far', [(24, 'All typed by hand, except the marsh ground: the old mud recoloured, with typed marks')]).convert('RGB').save(path)
