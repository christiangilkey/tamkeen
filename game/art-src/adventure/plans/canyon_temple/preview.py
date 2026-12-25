# Preview only: lays the temple's pieces out as two terraces (the lower wall three tiles tall, the upper one two, set back), beside the approved red cliff, and
# an original grassy corner next to it. Run from podcast-studio: python .../canyon_temple/preview.py PIECESDIR OUT.png
import importlib.util, os, sys
from PIL import Image
W, H = 34, 29
COURT = (3, 16, 34, 27)     # x0 y0 x1 y1, in tiles
# the map's own proportions (web/js/game/advcanyon.js PLAN.temple): 23 tiles wide, the upper terrace 15, the stair and
# the shrine in the middle. x0, x1, the back edge's row, the row its face begins on
LOWER, UPPER = (6, 29, 1, 14), (10, 25, 3, 10)
STAIR, SHRINE, SHRINE_FOOT = 15, 14, 9
# which variant stands where along each face (top row, foot row); the special ones only once or twice
FACES = {14: ([0, 0, 0, 2, 0, 1, 0, 0] + [0] * 7 + [0, 3, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 3, 0] + [0] * 7 + [0, 0, 0, 0, 2, 0],
              [0, 0, 0, 0, 3, 1, 0, 0] + [0] * 7 + [0, 0, 0, 2, 0, 0]),
         10: ([0] * 9 + [0, 1, 0, 0], [0, 3] + [0] * 7 + [0, 1, 0, 0])}
GONE = {(3, 16), (3, 17), (4, 16), (3, 25), (3, 26), (4, 26), (5, 26), (11, 26), (12, 26), (13, 26), (22, 26), (23, 26), (32, 26), (33, 26),
        (33, 25), (33, 16), (32, 16), (33, 17)}      # a few flags lost from the court's rim
# what stands and lies about: piece, look, x, y (tiles, the piece's top left), mirrored
FLAT = [('decal_court_carving', 0, 16, 20), ('decal_court_carving', 1, 17, 20), ('decal_court_carving', 2, 13, 24), ('decal_court_carving', 2, 14, 24),
        ('decal_court_carving', 3, 23, 19)]
THINGS = [('prop_fallen_block', 0, 7.6, 11.4, 0), ('prop_broken_column', 1, 25.7, 8, 0), ('prop_fallen_block', 1, 22, 7.7, 0),
          ('prop_lamp_bowl', 1, 13, 16.5, 0), ('prop_lamp_bowl', 2, 20, 16.5, 0), ('prop_fallen_block', 1, 8.3, 16.8, 0), ('prop_fallen_block', 0, 9.4, 17.3, 1),
          ('prop_broken_column', 0, 25, 16.6, 0), ('prop_carved_post', 0, 11, 19, 0), ('prop_carved_post', 1, 22, 19, 0),
          ('prop_fallen_block', 1, 5.4, 20.5, 1), ('prop_carved_post', 2, 11, 23, 0), ('prop_carved_post', 0, 22, 23, 0), ('prop_fallen_block', 0, 24.2, 24.2, 0),
          ('monument_plinth', 1, 26.5, 21, 0), ('prop_broken_column', 1, 6, 23.5, 0)]
SIZES = {'prop_fallen_block': 16, 'prop_carved_post': 16, 'prop_lamp_bowl': 16, 'prop_broken_column': 32, 'monument_plinth': 64}
CLIFFS = 'web/game-art/adventure/cliffs'
def module(name, path):
    sys.path.insert(0, os.path.dirname(path))
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def temple_scene(d):
    tall = module('tall_preview', 'game/art-src/adventure/plans/canyon_tall/preview.py')   # the tall wall's own rules
    g = lambda n: Image.open(os.path.join(d, n + '.png')).convert('RGBA')
    m = [r * 5 + '.' * (W - 3) for r in 'TTTTTFFF'] + ['.' * (W + 2)] * (H - 8)      # (it runs on past the left edge)
    c = tall.compose(m, tall.load(CLIFFS)).crop((32, 0, 32 + W * 16, H * 16))
    put = lambda im, x, y: c.alpha_composite(im, (x * 16, y * 16))
    cut = lambda im, v: im.crop((v * 16, 0, v * 16 + 16, 16))
    cs, cf = g('court_flags'), g('court_flags_fill')
    x0, y0, x1, y1 = COURT
    on = lambda x, y: x0 <= x < x1 and y0 <= y < y1 and (x, y) not in GONE      # (a few flags lost from its rim)
    lay = Image.new('RGBA', ((W + 1) * 16, (H + 1) * 16))
    for cy in range(H + 1):
        for cx in range(W + 1):
            k = on(cx - 1, cy - 1) + 2 * on(cx, cy - 1) + 4 * on(cx - 1, cy) + 8 * on(cx, cy)
            if not k: continue
            v = [0, 1, 2, 0, 3, 1, 0, 2, 1, 0, 3, 0, 1][(cx * 5 + cy * 8) % 13]
            t = cut(cf, v) if k == 15 else cs.crop(((k % 4) * 16, (k // 4) * 16, (k % 4) * 16 + 16, (k // 4) * 16 + 16))
            lay.alpha_composite(t, (cx * 16, cy * 16))
    c.alpha_composite(lay.crop((8, 8, 8 + W * 16, 8 + H * 16)))
    ground = c.copy()
    top, rw, re = g('temple_top'), g('temple_rim_w'), g('temple_rim_e')
    for x0, x1, ry, fy in (LOWER, UPPER):
        rows = ('top', 'mid', 'foot') if len(FACES[fy]) == 3 else ('top', 'foot')
        half = lambda im, y: im.crop((0, (y % 2) * 16, 16, (y % 2) * 16 + 16))
        for y in range(ry, fy):
            put(half(rw, y), x0, y); put(half(re, y), x1 - 1, y); put(g('temple_shadow_e'), x1, y)
            for x in range(x0 + 1, x1 - 1): put(cut(top, [0, 1, 3, 0, 1, 0, 2, 3, 1, 0, 0, 1, 3][(x * 6 + y * 5 + x * y) % 13]), x, y)
        for x in range(x0 + 1, x1 - 1):
            put(cut(g('temple_rim_n'), x % 2), x, ry)
            for k, n in enumerate(rows): put(cut(g('temple_face_' + n), FACES[fy][k][x - x0 - 1]), x, fy + k)
        for x, n in ((x0, 'corner_nw'), (x1 - 1, 'corner_ne')):      # (the ground shows at a rounded corner)
            c.paste(ground.crop((x * 16, ry * 16, x * 16 + 16, ry * 16 + 16)), (x * 16, ry * 16)); put(g('temple_' + n), x, ry)
        for x in range(x0, x1):
            if not STAIR <= x < STAIR + 4: put(g("temple_shadow_s"), x, fy + len(rows))
        for k, n in enumerate(rows):
            put(g('temple_face_%s_end_w' % n), x0, fy + k); put(g('temple_face_%s_end_e' % n), x1 - 1, fy + k)
            put(g('temple_shadow_e').crop((0, 0, 5, 16)), x1, fy + k); put(g('temple_stair_s_' + n), STAIR, fy + k)
        ground = c.copy()
    put(g('temple_ramp_w'), LOWER[0], LOWER[2] + 4); put(g('temple_ramp_e'), LOWER[1] - 1, LOWER[2] + 4)
    put(g('temple_top_spiral'), 26, 12)
    c.alpha_composite(g('prop_temple_shrine'), (SHRINE * 16, SHRINE_FOOT * 16 - 80))
    c.alpha_composite(g('temple_door_fog').crop((0, 0, 32, 32)), (SHRINE * 16 + 32, SHRINE_FOOT * 16 - 37))
    for n, v, x, y in FLAT: put(cut(g(n), v), x, y)
    for n, v, x, y, flip in THINGS:
        w, im = SIZES[n], g(n); im = im.crop((v * w, 0, v * w + w, im.height))
        c.alpha_composite(im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im, (int(x * 16), int(y * 16)))
    return c
def original_scene():
    tp = module('terrain_preview', 'game/art-src/terrain/preview.py')
    rows = ["........."] * 6 + ["..DDD....", ".DDDD....", ".DDD.....", "DDDD.....", "DDD...WW.", "DD...WWWW", "....WWWWW", "....WWWWW",
            ".....WWWW", ".......WW", ".........", "........."]
    rows += ["........."] * (H - len(rows))
    im = tp.render([[{'D': 'dirt', 'W': 'shallows'}.get(q) for q in r] for r in rows], 'grass', ())
    for n, x, y in (('tree', 84, 30), ('rock_big', 14, 34), ('boulder', 74, 128), ('bush', 30, 232)):
        im.alpha_composite(Image.open('web/game-art/battle/terrain/prop_%s.png' % n).convert('RGBA'), (x, y))
    return im
if __name__ == '__main__':
    a, b = temple_scene(sys.argv[1]), original_scene()
    out = Image.new('RGBA', (a.width + 8 + b.width, a.height), (46, 34, 47, 255))
    out.paste(a, (0, 0)); out.paste(b, (a.width + 8, 0))
    out.save(sys.argv[2]); out.resize((out.width * 3, out.height * 3), 0).save(sys.argv[2].replace('.png', '_x3.png'))
