# Preview only: lays the temple's pieces on a test corner beside the approved red cliff, and an original grassy corner
# next to it. Run from podcast-studio: python .../canyon_temple/preview.py PIECESDIR OUT.png
import importlib.util, os, sys
from PIL import Image
W, H = 18, 14
COURT = (6, 4, 18, 11)      # x0 y0 x1 y1, in tiles
CLIFFS = 'web/game-art/adventure/cliffs'
def module(name, path):
    sys.path.insert(0, os.path.dirname(path))
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def temple_scene(d):
    tall = module('tall_preview', 'game/art-src/adventure/plans/canyon_tall/preview.py')   # the tall wall's own rules
    g = lambda n: Image.open(os.path.join(d, n + '.png')).convert('RGBA')
    m = [r * 6 + '.' * (W - 4) for r in 'TTFFF'] + ['.' * (W + 2)] * (H - 5)      # (it runs on past the left edge)
    c = tall.compose(m, tall.load(CLIFFS)).crop((32, 0, 32 + W * 16, H * 16))
    cs, cf = g('court_flags'), g('court_flags_fill')
    x0, y0, x1, y1 = COURT
    on = lambda x, y: x0 <= x and y0 <= y < y1
    lay = Image.new('RGBA', ((W + 1) * 16, (H + 1) * 16))
    for cy in range(H + 1):
        for cx in range(W + 1):
            k = on(cx - 1, cy - 1) + 2 * on(cx, cy - 1) + 4 * on(cx - 1, cy) + 8 * on(cx, cy)
            if not k: continue
            v = [0, 2, 0, 1, 0, 2, 3, 0, 1, 0, 2][(cx * 5 + cy * 3) % 11]
            t = cf.crop((v * 16, 0, v * 16 + 16, 16)) if k == 15 else cs.crop(((k % 4) * 16, (k // 4) * 16, (k % 4) * 16 + 16, (k // 4) * 16 + 16))
            lay.alpha_composite(t, (cx * 16, cy * 16))
    c.alpha_composite(lay.crop((8, 8, 8 + W * 16, 8 + H * 16)))
    top, face, rim = g('temple_top'), g('temple_face'), g('temple_rim_w')
    for y in range(4):
        c.alpha_composite(rim.crop((0, (y % 2) * 16, 16, (y % 2) * 16 + 16)), (7 * 16, y * 16))
        for x in range(8, W):
            v = [0, 1, 0, 2, 1, 0, 3, 0, 1, 0, 0][(x * 3 + y * 5) % 11]
            c.alpha_composite(top.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    c.alpha_composite(g('temple_face_end_w'), (112, 64))
    for x, v in ((8, 0), (9, 2), (16, 3), (17, 1)): c.alpha_composite(face.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, 64))
    c.alpha_composite(g('temple_stair_side_w'), (160, 64)); c.alpha_composite(g('temple_stair_s'), (176, 64))
    c.alpha_composite(g('temple_stair_side_e'), (240, 64))
    for x in (7, 8, 9, 10, 15, 16, 17): c.alpha_composite(g('temple_shadow_s'), (x * 16, 80))
    c.alpha_composite(g('prop_carved_post').crop((0, 0, 16, 32)), (8 * 16, 7 * 16))
    return c
def original_scene():
    tp = module('terrain_preview', 'game/art-src/terrain/preview.py')
    rows = ["..........", "..........", "..........", "..........", "..DDD.....", ".DDDD.....", ".DDD......", "DDDD......", "DDD...WW..",
            "DD...WWWWW", "....WWWWWW", "....WWWWWW", ".....WWWWW", ".......WWW"]
    im = tp.render([[{'D': 'dirt', 'W': 'shallows'}.get(q) for q in r] for r in rows], 'grass', ())
    for n, x, y in (('tree', 88, 20), ('boulder', 74, 100), ('bush', 20, 34)):
        im.alpha_composite(Image.open('web/game-art/battle/terrain/prop_%s.png' % n).convert('RGBA'), (x, y))
    return im
if __name__ == '__main__':
    a, b = temple_scene(sys.argv[1]), original_scene()
    out = Image.new('RGBA', (a.width + 8 + b.width, a.height), (46, 34, 47, 255))
    out.paste(a, (0, 0)); out.paste(b, (a.width + 8, 0))
    out.save(sys.argv[2]); out.resize((out.width * 3, out.height * 3), 0).save(sys.argv[2].replace('.png', '_x3.png'))
