# The finished cave room by the dual grid, then roughly as the game lights it (advlight.js AMBIENT.inside, [184, 162, 146]
# multiplied over the scene, with a soft pool of light round the creature, the exit and the roof's shaft).
# Run from podcast-studio: python game/art-src/adventure/plans/red_cave/preview_dark.py SHEETDIR OUTDIR
import os, sys
from PIL import Image, ImageDraw, ImageFont
import preview as V
OUT = sys.argv[2]; T = 16
ROOM = ['################', '################', '################', '#######....#####', '####........####', '###..........###', '###...........##', '###...........##',
        '####..........##', '####.........###', '####........####', '#####......#####', '######....######', '#######..#######', '################']
def thing(n, folder):
    p = os.path.join(sys.argv[1], n + '.png')
    return Image.open(p if os.path.exists(p) else 'web/game-art/adventure/%s/%s.png' % (folder, n)).convert('RGBA')
def put(im, s, x, y):
    l = Image.new('RGBA', im.size); l.paste(s, (x, y)); return Image.alpha_composite(im, l)
def room():
    leg = {'#': ('red_cave_floor', 'red_cave_wall'), '.': ('red_cave_floor',)}
    im = V.scene(ROOM, leg, ['red_cave_floor', 'red_cave_wall'], [])
    m, d, e, mp = thing('wall_marks', 'things'), V.load('decal_cave_stones'), thing('cave_exit', 'things'), thing('old_map', 'things')
    for k, x, y in ((1, 112, 40), (2, 64, 56)): im = put(im, m.crop((k * 32, 0, k * 32 + 32, 16)), x, y)
    for k, x, y in ((0, 60, 118), (1, 196, 96), (2, 92, 150), (3, 160, 158)): im = put(im, d.crop((k * 16, 0, k * 16 + 16, 16)), x, y)
    im = put(im, e, 112, 194)
    im = put(im, mp.crop((0, 0, 32, 32)), 92, 76)
    for n, k, w, x, by in sorted((('prop_old_camp', 0, 32, 76, 104), ('prop_cave_rubble', 0, 32, 188, 132), ('prop_red_stalagmite', 0, 16, 204, 88), ('prop_red_stalagmite', 1, 16, 76, 150),
                                  ('prop_red_stalagmite', 2, 16, 180, 160), ('prop_cave_rubble', 1, 32, 108, 176), ('prop_cave_roots', 0, 16, 168, 74), ('prop_cave_roots', 1, 16, 56, 94)), key=lambda p: p[4]):
        s = V.load(n); im = put(im, s.crop((k * w, 0, k * w + w, s.height)), x - w // 2, by - s.height)
    return put(im, thing('roof_light', 'fx').crop((0, 0, 32, 48)), 134, 72)
def dark(im):
    o = im.convert('RGB'); px = o.load(); amb = (184, 162, 146)
    for y in range(o.height):
        for x in range(o.width):
            k = 0
            for cx, cy, r, a in ((128, 130, 74, .5), (128, 214, 60, .8), (150, 112, 40, .6)):
                q = ((x - cx) ** 2 + ((y - cy) * 1.2) ** 2) ** .5 / r
                if q < 1: k = max(k, a * (1 - q * q))
            px[x, y] = tuple(int(c * min(1, (m + (255 - m) * k) / 255)) for c, m in zip(px[x, y], amb))
    return o
if __name__ == '__main__':
    im = room(); f = lambda n, z: ImageFont.truetype('C:/Windows/Fonts/' + n, z)
    im = im.crop((9, 2, 247, 240)); full = room(); dk = dark(full).crop((9, 2, 247, 240))
    W = Image.new('RGB', (1540, 930), '#f6efe3'); d = ImageDraw.Draw(W)
    d.text((40, 22), 'The canyon cave, darkened as in the game', font=f('segoeuib.ttf', 46), fill='#2e222f')
    d.text((40, 84), 'One phone screen, 238 x 238 px of the world at 3x. A mock-up: the lighting is a close guess.', font=f('segoeui.ttf', 26), fill='#625565')
    for i, (p, t) in enumerate(((dk, 'In the dark room'), (im.convert('RGB'), 'The art in full daylight'))):
        W.paste(p.resize((714, 714), 0), (40 + i * 746, 135)); d.text((40 + i * 746, 858), t, font=f('segoeuib.ttf', 30), fill='#2e222f')
    W.save(os.path.join(OUT, 'canyon-cave-dark-room.png'))
