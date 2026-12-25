# The sample picture: the great watchtower on heather beside an original scene.   python scene.py REPO ARTDIR OUT.png [big]
import sys
from PIL import Image, ImageDraw, ImageFont
REPO, ART, OUT = sys.argv[1:4]
T = REPO + '/web/game-art/battle/terrain/'
def load(n):
    import os
    p = ART + '/' + n + '.png'
    return Image.open(p if os.path.exists(p) else T + n + '.png').convert('RGBA')
MAP = [                       # h heather, d dirt, w water, . grass
    '.hhhhhhhh.........dd....',
    'hhhhhhhhhh........dd....',
    'hhhhhhhhhhh.......dd....',
    'hhhhhhhhhhh......ddd....',
    'hhhhhhhhhhh.....ddd.....',
    'hhhhhhhhhh......dd...www',
    '.hhhhhhhhh.....ddd..wwww',
    '.hhhhhhhh.....ddd..wwwww',
    '..hhhhhh......dd...wwwww',
    '...hhhh......ddd....wwww',
    '.............dd......www',
    '............ddd.........',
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
layer('h', 'heather', 1, lambda x, y: (x * 5 + y * 3 + (x * y) // 2) % 4)
things = [('prop_great_watchtower', 88, 128), ('prop_tree', 230, 88), ('prop_tree_birch', 344, 70), ('prop_bush', 262, 104), ('prop_rock_big', 208, 176),
          ('prop_well', 300, 116)]
for n, x, b in sorted(things, key=lambda t: t[2]):
    im = load(n); o.alpha_composite(im, (x - im.width // 2, b - im.height))
big = o.resize((o.width * 3, o.height * 3), 0)
pic = Image.new('RGBA', (big.width, big.height + 118), (24, 22, 30, 255)); pic.paste(big, (0, 78))
d = ImageDraw.Draw(pic)
F = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), s)
d.text((20, 14), 'Stormwatch tarn: the great watchtower on heather', font=F(36), fill='white')
d.text((20, big.height + 84), 'NEW: tower and heather', font=F(22), fill='#f9c22b')
d.text((big.width - 20, big.height + 84), 'ORIGINAL: grass, dirt, water, trees, well, rock', font=F(22), fill='#c7dcd0', anchor='ra')
pic.convert('RGB').save(OUT); print(pic.size)
