# One temple room by the dual grid, roughly as the game lights it (advlight.js AMBIENT.inside), with a creature for scale.
# Run from podcast-studio: python game/art-src/adventure/plans/temple_inside/preview_dark.py SHEETDIR OUT.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
def load(n):
    for p in (os.path.join(D, n + '.png'), 'web/game-art/battle/terrain/%s.png' % n, 'web/game-art/adventure/things/%s.png' % n):
        if os.path.exists(p): return Image.open(p).convert('RGBA')
ROOM = ['################'] * 5 + ['##............##'] * 9 + ['#######..#######'] + ['################']
def lay(im, t, solid):
    sheet, fill = load(t), load(t + '_fill'); H, W = len(ROOM), len(ROOM[0])
    at = lambda c, r: solid(ROOM[min(H - 1, max(0, r))][min(W - 1, max(0, c))])
    for cy in range(H + 1):
        for cx in range(W + 1):
            m = sum(b for b, (dc, dr) in zip((1, 2, 4, 8), ((-1, -1), (0, -1), (-1, 0), (0, 0))) if at(cx + dc, cy + dr))
            if not m: continue
            v = [0, 1, 0, 2, 3, 1, 2, 0, 3, 2, 1][(cx * 3 + cy * 7) % 11]
            tile = fill.crop((v * 16, 0, v * 16 + 16, 16)) if m == 15 else sheet.crop((m % 4 * 16, m // 4 * 16, m % 4 * 16 + 16, m // 4 * 16 + 16))
            im = put(im, tile, cx * 16 - 8, cy * 16 - 8)
    return im
def put(im, s, x, y):
    l = Image.new('RGBA', im.size); l.paste(s, (x, y)); return Image.alpha_composite(im, l)
def cell(n, w, k=0, h=None, row=0):
    s = load(n); h = h or s.height; return s.crop((k * w, row * h, k * w + w, row * h + h))
def room():
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 255))
    im = lay(im, 'temple_floor', lambda c: True); im = lay(im, 'temple_wall', lambda c: c == '#')
    for x in (52, 188): im = put(im, cell('ornament_temple_torch', 16, x // 60), x, 64)
    im = put(im, cell('sealed_door', 48, 2), 128, 36)
    for k, x, y in ((0, 36, 84), (1, 188, 176), (2, 96, 176), (3, 128, 160)): im = put(im, cell('decal_floor_dust', 16, k), x, y)
    im = put(im, cell('floor_plate', 16, 0), 176, 192); im = put(im, cell('floor_plate', 16, 1), 200, 192)
    im = put(im, load('temple_exit'), 112, 218)
    cat = Image.open('web/game-art/creature/beast/fawn/idle.png').convert('RGBA').crop((0, 0, 52, 63)); cat = cat.resize((35, 42), 0)
    # (what stands, by its foot: picture, middle x, foot y)
    for s, x, by in sorted(((cell('seal_stone', 16, 0, 32, 1), 60, 134), (cell('seal_stone', 16, 1, 32, 1), 184, 124), (cell('seal_stone', 16, 2, 32, 0), 60, 172), (cell('seal_stone', 16, 3, 32, 0), 184, 160),
                            (cell('prop_temple_brazier', 16, 0), 44, 216), (cell('prop_temple_brazier', 16, 2), 212, 118), (load('push_block'), 192 - 32, 208), (cell('prop_temple_jar', 16, 0), 38, 98),
                            (cell('prop_temple_jar', 16, 1), 50, 101), (cell('prop_temple_jar', 16, 2), 206, 170), (load('prop_temple_bench'), 80, 216), (cat, 126, 172), (load('order_slab'), 96, 95)), key=lambda p: p[2]):
        im = put(im, s, x - s.width // 2, by - s.height)
    return im
LIGHTS = ((60, 72, 62, .75), (196, 72, 62, .75), (44, 196, 66, .75), (212, 98, 60, .7), (126, 160, 60, .35), (128, 236, 56, .7), (60, 114, 26, .5), (184, 104, 26, .5), (149, 66, 30, .5))
def dark(im):
    o = im.convert('RGB'); px = o.load(); amb = (184, 162, 146)
    for y in range(o.height):
        for x in range(o.width):
            k = 0
            for cx, cy, r, a in LIGHTS:
                q = ((x - cx) ** 2 + ((y - cy) * 1.1) ** 2) ** .5 / r
                if q < 1: k = max(k, a * (1 - q * q))
            px[x, y] = tuple(int(c * (m + (255 - m) * k) / 255) for c, m in zip(px[x, y], amb))
    return o
if __name__ == '__main__':
    f = lambda n, z: ImageFont.truetype('C:/Windows/Fonts/' + n, z)
    im = room(); box = (9, 14, 247, 252); dk = dark(im).crop(box); im = im.crop(box).convert('RGB')
    W = Image.new('RGB', (1540, 930), '#f6efe3'); d = ImageDraw.Draw(W)
    d.text((40, 22), 'Inside the stepped temple, darkened as in the game', font=f('segoeuib.ttf', 46), fill='#2e222f')
    d.text((40, 84), 'One phone screen at 3x, creature at phone size. A mock-up: the lighting is a close guess, and the pieces are gathered in one room.', font=f('segoeui.ttf', 24), fill='#625565')
    for i, (p, t) in enumerate(((dk, 'In the dark room'), (im, 'The art in full daylight'))):
        W.paste(p.resize((714, 714), 0), (40 + i * 746, 135)); d.text((40 + i * 746, 858), t, font=f('segoeuib.ttf', 30), fill='#2e222f')
    W.save(sys.argv[2])
