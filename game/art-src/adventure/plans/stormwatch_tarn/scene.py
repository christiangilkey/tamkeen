# The contact sheet: the tarn's pieces on heather beside an original scene.   python scene.py REPO ARTDIR OUT.png
import sys
from PIL import Image, ImageDraw, ImageFont
REPO, ART, OUT = sys.argv[1:4]
T = REPO + '/web/game-art/battle/terrain/'
def load(n):
    import os
    p = ART + '/' + n + '.png'
    return Image.open(p if os.path.exists(p) else T + n + '.png').convert('RGBA')
MAP = [                       # h heather, d dirt, w water, . grass
    'hhhhhhhhhhhhhhhhhh...dd....',
    'hhhhhhhhhhhhhhhhhh...dd....',
    'hhhhhhhhhhhhhhhhhhh..dd....',
    'hhhhhhhhhhhhhhhhhhh..dd....',
    'hhhhhhhhhhhhhhhhhh..ddd....',
    'hhhhhhhhhhhhhhhhhh.ddd.....',
    'hhhhhhhhhhhhhhhhhh.dd...www',
    'hhhhhhhhhhhhhhhhh.ddd..wwww',
    'hhhhhhhhhhhhhhhhh.dd..wwwww',
    'hhhhhhhhhhhhhhhh.ddd...wwww',
    'hhhhhhhhhhhhhhh..dd.....www',
    '.hhhhhhhhhhhhh..ddd........',
    '..hhhhhhhhhhh...dd.........',
    '....hhhhhhh....ddd.........',
]
W, H = len(MAP[0]), len(MAP)
at = lambda x, y: MAP[min(H - 1, max(0, y))][min(W - 1, max(0, x))]
o = Image.new('RGBA', (W * 16, H * 16))
def layer(ch, name, groups, idx):
    s, f = load(name), load(name + '_fill')
    for cy in range(H + 1):
        for cx in range(W + 1):
            m = sum(b for b, (dx, dy) in zip((1, 2, 4, 8), ((-1, -1), (0, -1), (-1, 0), (0, 0))) if ch is None or at(cx + dx, cy + dy) == ch)
            if not m: continue
            k = idx(cx, cy)
            t = f.crop((k * 16, 0, k * 16 + 16, 16)) if m == 15 else s.crop((m % 4 * 16, m // 4 * 16, m % 4 * 16 + 16, m // 4 * 16 + 16))
            big = Image.new('RGBA', o.size); big.paste(t, (cx * 16 - 8, cy * 16 - 8)); o.alpha_composite(big)
layer(None, 'grass', 4, lambda x, y: (x * 7 + y * 5 + x * y) % 4 + (4 if (x // 5 + y // 4) % 3 == 1 else 0))
layer('d', 'dirt', 2, lambda x, y: (x * 3 + y * 5) % 4)
layer('w', 'shallows', 1, lambda x, y: (x + y) % 4)
def pick(x, y):                      # an even spread of the four fill tiles, as a hash gives
    h = (x * 374761393 + y * 668265263) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) >> 3) % 4
layer('h', 'heather', 1, pick)
ring = load('decal_heather_ring')
for k, x, y in ((0, 150, 140), (1, 88, 196), (2, 184, 172), (3, 20, 158)): o.alpha_composite(ring.crop((k * 16, 0, k * 16 + 16, 16)), (x, y))
rod = Image.open(REPO + '/web/game-art/adventure/things/iron_rod.png').convert('RGBA')
foe = lambda n: Image.open(REPO + '/web/game-art/adventure/foes/%s/idle.png' % n).convert('RGBA').crop((0, 0, 32, 32))
cell = lambda im, k, w: im.crop((k * w, 0, k * w + w, im.height))
ruin, bell = load('prop_watchtower_ruin'), load('prop_tower_bell')
things = [(load('prop_great_watchtower'), 44, 124), (cell(ruin, 0, 32), 112, 82), (cell(ruin, 1, 32), 196, 88), (load('prop_bent_pine'), 256, 80),
          (load('prop_cairn'), 156, 84), (cell(bell, 0, 16), 100, 132), (cell(bell, 1, 16), 124, 136), (load('prop_carved_slate'), 146, 134),
          (cell(rod, 0, 16), 180, 146), (cell(rod, 1, 16), 236, 142), (foe('inkling'), 60, 170), (foe('lily_leaper'), 134, 186),
          (load('prop_tree'), 400, 92), (load('prop_well'), 338, 160), (load('prop_rock_big'), 300, 204), (load('prop_bush'), 372, 200)]
for im, x, b in sorted(things, key=lambda t: t[2]): o.alpha_composite(im, (x - im.width // 2, b - im.height))
big = o.resize((o.width * 3, o.height * 3), 0)
F = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), s)
row = [(cell(ruin, 0, 32), 'ruin 1'), (cell(ruin, 1, 32), 'ruin 2'), (load('prop_bent_pine'), 'bent pine'), (load('prop_cairn'), 'cairn'),
       (cell(bell, 0, 16), 'bell'), (cell(bell, 1, 16), 'ringing'), (load('prop_carved_slate'), 'carved slate'), (cell(rod, 0, 16), 'iron rod'),
       (cell(rod, 1, 16), 'charged'), (cell(ring, 0, 16), 'trodden ring')]
strip = Image.new('RGBA', (big.width, 316), (42, 90, 62, 255)); d = ImageDraw.Draw(strip); x = 14
for im, t in row:
    im = im.resize((im.width * 4, im.height * 4), 0); w = max(im.width, d.textlength(t, font=F(18)))
    strip.alpha_composite(im, (int(x + (w - im.width) / 2), 272 - im.height)); d.text((x + w / 2, 280), t, font=F(18), fill='white', anchor='ma'); x += w + 27
pic = Image.new('RGBA', (big.width, big.height + 118 + strip.height), (24, 22, 30, 255)); pic.paste(big, (0, 78)); pic.paste(strip, (0, 78 + big.height))
d = ImageDraw.Draw(pic); y = pic.height - 34
d.text((20, 14), 'Stormwatch tarn: props on the calmer heather', font=F(36), fill='white')
d.text((20, y), 'NEW: everything on the heather (not the two creatures)', font=F(20), fill='#f9c22b')
d.text((pic.width - 20, y), 'ORIGINAL: grass, dirt, water, tree, well, rock, bush', font=F(20), fill='#c7dcd0', anchor='ra')
pic.convert('RGB').save(OUT); print(pic.size, 'row ends at', x)
