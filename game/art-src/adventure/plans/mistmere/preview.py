# Puts the pieces on real ground at 3x beside the original grass, dirt, water and tree. OUT.png [plans]
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont
T = 'web/game-art/battle/terrain/'
def load(n, plan):
    if plan and n in plan: return plan[n]
    return Image.open(T + n + '.png').convert('RGBA')
MAP = '''
gggggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggggg
ggggmmmmmmmmmggggggggggggggggggg
gggmmmmmmmmmmmmggggggggggddggggg
ggmmmmmmmmmmmmmmgggggggggddggggg
ggmmmmmmmmmmmmmmggggggggdddggggg
ggmmmmmmmmmmmmmmmgggggggddgggggg
gmmmmmmmmmmmmmmmmggggggdddgggggg
gmmmmmmmmmmmmmmmmgggggdddggwwggg
gmmmmmmmmmmmmmmmmmggddddgwwwwwgg
ggmmmmbbbbbbbbbbbbbdddddgwwwwwgg
gggmmmbmmmmmmmmmmggddddggwwwwwgg
gggmmmbmmmmmmmmmgggggdddggwwwggg
ggggggbmmmmmmggggggggggddggggggg
ggggggbggggggggggggggggddggggggg
gggggggggggggggggggggggggggggggg'''.strip().split('\n')
def hash4(x, y):                      # stands in for the game's stable hash
    h = (x * 374761393 + y * 668265263 + 97) & 0xffffffff; h = ((h ^ h >> 13) * 1274126177) & 0xffffffff
    return (h ^ h >> 16) & 3
def scene(plan, S=3):
    W, H = len(MAP[0]), len(MAP)
    im = Image.new('RGBA', (W * 16, H * 16))
    at = lambda x, y: MAP[min(max(y, 0), H - 1)][min(max(x, 0), W - 1)]
    for code, name, under in [('g', 'grass', None), ('m', 'marsh', 'mb'), ('d', 'dirt', None), ('w', 'shallows', None), ('b', 'boardwalk', None)]:
        sh, fl = load(name, plan), load(name + '_fill', plan)
        for cy in range(H + 1):
            for cx in range(W + 1):
                k = 0
                for bit, dx, dy in ((1, -1, -1), (2, 0, -1), (4, -1, 0), (8, 0, 0)):
                    c = at(cx + dx, cy + dy)
                    if code == 'g' or c == code or (under and c in under and not (c == 'b' and (cx > 16 or cy > 12))): k |= bit
                if not k: continue
                t = fl.crop(((v := hash4(cx, cy) if name != 'dirt' else hash4(cx, cy) + 4 * (cx // 5 % 2)) * 16, 0, v * 16 + 16, 16)) if k == 15 \
                    else sh.crop((k % 4 * 16, k // 4 * 16, k % 4 * 16 + 16, k // 4 * 16 + 16))
                px, py = cx * 16 - 8, cy * 16 - 8
                sx, sy = max(0, -px), max(0, -py)
                if px + 16 > im.width or py + 16 > im.height: t = t.crop((0, 0, min(16, im.width - px), min(16, im.height - py)))
                im.alpha_composite(t.crop((sx, sy, t.width, t.height)), (px + sx, py + sy))
    for n, x, y in [('prop_stone_ring', 5 * 16 - 8, 9 * 16 + 4), ('prop_rock_big', 20 * 16, 4 * 16), ('prop_tree', 28 * 16 + 4, 6 * 16)]:
        p = load(n, plan)
        im.alpha_composite(p, (x, y - p.height))
    return im.resize((im.width * S, im.height * S), 0)
def titled(im):
    c = Image.new('RGBA', (im.width, im.height + 130), (255, 255, 255, 255)); c.paste(im, (0, 130)); d = ImageDraw.Draw(c)
    f = lambda s: ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', s)
    d.text((24, 14), 'Mistmere sample: the stone ring, marsh and boardwalk', font=f(46), fill=(20, 20, 20))
    d.text((24, 80), 'NEW: left half. Ring and boards typed by hand; marsh ground is the old mud recoloured', font=f(20), fill=(20, 20, 20)); d.text((960, 80), 'ORIGINAL: right half (grass, dirt, water, tree, rock)', font=f(20), fill=(20, 20, 20))
    return c
if __name__ == '__main__':
    plan = None
    if 'plans' in sys.argv:
        import mistmere; plan = {n.split('/')[-1]: v[0] for n, v in mistmere.build().items()}
    titled(scene(plan)).convert('RGB').save(sys.argv[1])
