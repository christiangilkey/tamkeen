# Lays the sheets out by the game's dual grid (terrain README) beside an original grass, dirt, water and tree scene.
# Run from podcast-studio: python game/art-src/adventure/plans/red_cave/preview.py SHEETDIR OUT.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
T = 'web/game-art/battle/terrain/'; D = sys.argv[1]
def load(n):
    p = os.path.join(D, n + '.png')
    return Image.open(p if os.path.exists(p) else T + n + '.png').convert('RGBA')
def scene(rows, legend, order, props):
    H, W = len(rows), len(rows[0])
    im = Image.new('RGBA', (W * 16, H * 16), (0, 0, 0, 255))
    at = lambda c, r: legend[rows[min(H - 1, max(0, r))][min(W - 1, max(0, c))]]
    for t in order:
        sheet, fill = load(t), load(t + '_fill')
        for cy in range(H + 1):
            for cx in range(W + 1):
                m = sum(b for b, (dc, dr) in zip((1, 2, 4, 8), ((-1, -1), (0, -1), (-1, 0), (0, 0))) if t in at(cx + dc, cy + dr))
                if not m: continue
                n = min(4, fill.width // 16); v = [0, 2, 1, 2, 3, 0, 2][(cx * 3 + cy * 5) % 7] % n
                tile = fill.crop((v * 16, 0, v * 16 + 16, 16)) if m == 15 else sheet.crop((m % 4 * 16, m // 4 * 16, m % 4 * 16 + 16, m // 4 * 16 + 16))
                layer = Image.new('RGBA', im.size); layer.paste(tile, (cx * 16 - 8, cy * 16 - 8)); im = Image.alpha_composite(im, layer)
    for n, look, w, cx, by in sorted(props, key=lambda p: p[4]):          # bottom centre in px
        s = load(n).crop((look * w, 0, look * w + w, load(n).height))
        layer = Image.new('RGBA', im.size); layer.paste(s, (cx - w // 2, by - s.height)); im = Image.alpha_composite(im, layer)
    return im
CAVE = ['##############', '##############', '##############', '####......####', '###........###', '###.........##', '###...........', '####..........',
        '###...........', '###......##...', '##.......##...', '##............', '###...........']
ORIG = ['gggggggggggggg', 'gggggggggggggg', 'gggggggggddggg', 'gggggggggdddgg', 'gggggggggddggg', 'ggggggggdddggg', 'gggggggddddggg', 'gggddddddgggww',
        'ddddddddggwwww', 'dddddggggwwwww', 'ggggggggwwwwww', 'gggggggwwwwwww', 'gggggggwwwwwww']
def cave():
    return scene(CAVE, {'#': ('red_cave_floor', 'red_cave_wall'), '.': ('red_cave_floor',)}, ['red_cave_floor', 'red_cave_wall'],
                 [('prop_red_stalagmite', 0, 16, 88, 104), ('prop_red_stalagmite', 1, 16, 168, 124), ('prop_red_stalagmite', 2, 16, 64, 170)])
def orig():
    return scene(ORIG, {'g': ('dirt', 'grass'), 'd': ('dirt',), 'w': ('dirt', 'grass', 'shallows')}, ['dirt', 'grass', 'shallows'], [('prop_tree', 0, 48, 52, 88)])
if __name__ == '__main__':
    a, b = cave(), orig(); s = 3
    f = lambda n, z: ImageFont.truetype('C:/Windows/Fonts/' + n, z)
    w, h = a.width * s, a.height * s
    im = Image.new('RGB', (w * 2 + 120, h + 210), '#f6efe3'); d = ImageDraw.Draw(im)
    d.text((40, 26), 'Inside a canyon cave: wall and floor', font=f('segoeuib.ttf', 50), fill='#2e222f')
    d.text((40, 96), 'Same 3x scale. Full daylight here; the game darkens the cave.', font=f('segoeui.ttf', 28), fill='#625565')
    for i, (p, t) in enumerate(((a, 'New: cave rock, cave floor, stalagmites'), (b, 'Original: grass, dirt, water, tree'))):
        x = 40 + i * (w + 40); im.paste(p.resize((w, h), 0).convert('RGB'), (x, 145)); d.text((x, 150 + h), t, font=f('segoeuib.ttf', 30), fill='#2e222f')
    im.save(sys.argv[2])
