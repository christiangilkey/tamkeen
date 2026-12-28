# A moor the size of a phone's screen (238 x 238 px of the world), every piece from the game files; the heather's tiles picked by
# the game's own fillIndex (FILLS.json, from battlemap.js).   python moor.py REPO ARTDIR FILLS.json OUT.png
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
REPO, ART, FILLS, OUT = sys.argv[1:5]
G = REPO + '/web/game-art/'
def load(n, d='battle/terrain/'):
    for p in (ART + '/' + n + '.png', ART + '/' + {'adventure/fx/': 'fx_', 'adventure/things/': 'thing_'}.get(d, '') + n + '.png', G + d + n + '.png'):
        if os.path.exists(p): return Image.open(p).convert('RGBA')
MAP = ['hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhssssshh', 'hhhhhhhhhssssshh', 'hhhhhhhhhhsssshh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh',
       'hhhhhhhhhhhhpphh', 'hhhhhhhhhhhppphh', 'hhhhhhhhhhhppphh', 'ghhhhhtttthhhhhh', 'gghhhttttttthhhh', 'ggghttttddtthhhh', 'ggggttttdddtthhg', 'ggggtttddddttggg']
H = W = 16; both = json.load(open(FILLS)); fills, wet = both['heather'], both['tarn']; o = Image.new('RGBA', (W * 16, H * 16))
at = lambda x, y: MAP[min(H - 1, max(0, y))][min(W - 1, max(0, x))]
def pick(x, y):
    h = (x * 374761393 + y * 668265263) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) >> 3) % 4
def ground(ch, name, idx=pick):
    s, f = load(name), load(name + '_fill')
    if name == 'tarn_shallows':                               # frame 1 of its four fill tiles, side by side
        a = load(name + '_fill_anim'); f = Image.new('RGBA', (64, 16)); [f.paste(a.crop((0, k * 16, 16, k * 16 + 16)), (k * 16, 0)) for k in range(4)]
    for cy in range(H + 1):
        for cx in range(W + 1):
            m = sum(b for b, (dx, dy) in zip((1, 2, 4, 8), ((-1, -1), (0, -1), (-1, 0), (0, 0))) if ch is None or at(cx + dx, cy + dy) in ch)
            if not m: continue
            k = idx(cx, cy); t = f.crop((k * 16, 0, k * 16 + 16, 16)) if m == 15 else s.crop((m % 4 * 16, m // 4 * 16, m % 4 * 16 + 16, m // 4 * 16 + 16))
            b = Image.new('RGBA', o.size); b.paste(t, (cx * 16 - 8, cy * 16 - 8)); o.alpha_composite(b)
ground(None, 'grass'); ground('hsptd', 'heather', lambda x, y: fills[y][x]); ground('p', 'peat'); ground('s', 'slate_shelf'); ground('td', 'tarn_shallows', lambda x, y: wet[y][x]); ground('d', 'deep_water')
cell = lambda im, k, w: im.crop((k * w, 0, k * w + w, im.height))
foe = lambda n: Image.open(G + 'adventure/foes/%s/idle.png' % n).convert('RGBA').crop((0, 0, 32, 32))
o.alpha_composite(cell(load('decal_heather_ring'), 0, 16), (30, 178))
o.alpha_composite(cell(load('strike_mark', 'adventure/fx/'), 1, 56), (100, 100))
things = [(load('prop_great_watchtower'), 58, 136), (cell(load('prop_watchtower_ruin'), 1, 32), 210, 78), (load('prop_bent_pine'), 134, 76), (load('prop_cairn'), 164, 86),
          (cell(load('prop_tower_bell'), 0, 16), 92, 146), (load('prop_carved_slate'), 34, 152), (cell(load('iron_rod', 'adventure/things/'), 1, 16), 160, 142),
          (cell(load('prop_watchtower_ruin'), 0, 32), 206, 206), (foe('inkling'), 186, 174), (foe('lily_leaper'), 98, 222)]
for im, x, b in sorted(things, key=lambda t: t[2]): o.alpha_composite(im, (x - im.width // 2, b - im.height))
m = load('mist', 'adventure/fx/').copy(); m.putalpha(m.getchannel('A').point(lambda v: int(v * .35)))      # (as strong as the game shows it)
for x, y in ((170, 150), (8, 20)): o.alpha_composite(m, (x, y))
o = o.crop((8, 8, 246, 246)); big = o.resize((238 * 4, 238 * 4), 0)
pic = Image.new('RGBA', (big.width, big.height + 116), (24, 22, 30, 255)); pic.paste(big, (0, 72)); d = ImageDraw.Draw(pic)
F = lambda s: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', s)
d.text((18, 12), 'Stormwatch tarn, one phone screen of the moor', font=F(34), fill='white')
d.text((18, big.height + 78), 'All new but the grass, the deep water and the two creatures. A test, not the running game.', font=F(20), fill='#f9c22b')
pic.convert('RGB').save(OUT); print(pic.size)
