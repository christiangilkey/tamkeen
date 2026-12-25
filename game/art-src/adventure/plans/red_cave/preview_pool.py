# The seep pool in the cave's darkness, with a creature wading and the game's attack marks beside it. A mock-up.
# Run from podcast-studio: python game/art-src/adventure/plans/red_cave/preview_pool.py SHEETDIR OUT.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
import preview as V, preview_dark as D
ROOM = ['################', '################', '################', '#######....#####', '####........####', '###..~~~.....###', '###.~~~~~.....##', '###.~~~~~~....##',
        '###..~~~~~....##', '###...~~~....###', '####........####', '#####......#####', '######....######', '#######..#######', '################']
def frame(f):
    load = V.load
    def at(n):                                              # the pool's picture for this frame
        if n == 'seep_pool': return load(n + '_anim').crop((f * 64, 0, f * 64 + 64, 64))
        if n == 'seep_pool_fill':
            a = load(n + '_anim'); s = Image.new('RGBA', (64, 16))
            for k in range(4): s.paste(a.crop((f * 16, k * 16, f * 16 + 16, k * 16 + 16)), (k * 16, 0))
            return s
        return load(n)
    V.load = at
    im = V.scene(ROOM, {'#': ('red_cave_floor', 'red_cave_wall'), '.': ('red_cave_floor',), '~': ('red_cave_floor', 'seep_pool')}, ['red_cave_floor', 'seep_pool', 'red_cave_wall'], [])
    V.load = load
    return im
def dress(im):
    for n, k, w, x, by in (('prop_red_stalagmite', 0, 16, 204, 100), ('prop_red_stalagmite', 1, 16, 70, 174), ('prop_cave_rubble', 0, 32, 176, 88)):
        s = V.load(n); im = D.put(im, s.crop((k * w, 0, k * w + w, s.height)), x - w // 2, by - s.height)
    c = Image.open('web/game-art/creature/beast/fawn/idle.png').convert('RGBA').crop((0, 0, 52, 63)).resize((35, 42), 0)
    sh = Image.new('RGBA', im.size); ImageDraw.Draw(sh).ellipse((90, 137, 116, 145), fill=(46, 34, 47, 110))
    return D.put(Image.alpha_composite(im, sh), c, 85, 101)
def marks(im):                                              # adventure-draw.js: the arming ring; red as a rule, white where adv.redGround (Cibola)
    o = im.convert('RGBA'); l = Image.new('RGBA', o.size); d = ImageDraw.Draw(l)
    for x, y, r, c in ((152, 122, 17, (232, 59, 59)), (190, 150, 17, (255, 255, 255))):
        d.ellipse((x - r, y - r, x + r, y + r), fill=c + (50,), outline=c + (220,)); d.ellipse((x - r + 5, y - r + 5, x + r - 5, y + r - 5), outline=c + (204,))
    return Image.alpha_composite(o, l).convert('RGB')
if __name__ == '__main__':
    f = lambda n, z: ImageFont.truetype('C:/Windows/Fonts/' + n, z); box = (9, 2, 247, 240)
    W = Image.new('RGB', (1540, 1240), '#f6efe3'); d = ImageDraw.Draw(W)
    d.text((40, 22), "The cave's seep pool, dark as in the game", font=f('segoeuib.ttf', 46), fill='#2e222f')
    d.text((40, 84), 'One phone screen at 3x. You can wade through it: the pale bed shows. A mock-up, the lighting is a close guess.', font=f('segoeui.ttf', 26), fill='#625565')
    im = dress(frame(0))
    for i, (p, t) in enumerate(((marks(D.dark(im)), 'In the dark, with a red and a white attack mark'), (im.convert('RGB'), 'The art in full daylight'))):
        W.paste(p.crop(box).resize((714, 714), 0), (40 + i * 746, 135)); d.text((40 + i * 746, 856), t, font=f('segoeuib.ttf', 30), fill='#2e222f')
    for k in range(4): W.paste(D.dark(frame(k)).crop((58, 76, 170, 166)).resize((336, 270), 0), (40 + k * 375, 915))
    d.text((40, 1190), 'Its four pictures: a drop falls, the ring widens and fades', font=f('segoeuib.ttf', 30), fill='#2e222f')
    W.save(sys.argv[2])
