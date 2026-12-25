# Lays the tall wall's sheets out on test maps, the way the game is meant to pick the pieces (see README.md), to check
# them: a long wall (longer than 13 tiles), outer and inner corners both ways, a one-tile pillar, a one-tile-high face,
# and the sample corner Chris picked, rebuilt from the tiles. Preview only. Run from podcast-studio:
#   python game/art-src/adventure/plans/canyon_tall/preview.py SHEETDIR OUTDIR
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'canyon_corner'))
import paint

TERR = 'web/game-art/battle/terrain/'
CHECK = ['..............................',
         '.TTTTTTTTTTTTTTTTTTTT.........',
         '.TTTTTTTTTTTTTTTTTTTT...T.....',
         '.FFFFFFFFFFFFFFFFFFFF...T.....',
         '.FFFFFFFFFFFFFFFFFFFF...F.....',
         '.FFFFFFFFFFFFFFFFFFFF...F.....',
         '..............................',
         '..............................',
         '.TTTTTTTTTTTTT................',
         '.TTTTTTTTTTTTT......TTTTTTTT..',
         '.TTTTTTTTFFFFF......TTTTTTTT..',
         '.TTTTTTTTFFFFF......FFFFTTTT..',
         '.FFFFFFFFFFFFF..........FFFF..',
         '.FFFFFFFF...............FFFF..',
         '.FFFFFFFF.....................',
         '..............................']
SCENE = ['TTTTTTTTTTTTTTTTT...', 'TTTTTTTTTTTTTTTTT...', 'TTTTTTTTTTTTFFFFF...', 'TTTTTTTTTTTTFFFFF...',
         'FFFFFFFFFFFFFFFFF...', 'FFFFFFFFFFFF........', 'FFFFFFFFFFFF........'] + ['.' * 20] * 7
ROW = {'top': 0, 'mid': 1, 'foot': 2}
PIECE = {p['name']: k for k, p in enumerate(paint.P.PIECES)}

def compose(m, sheets, edge_rock=False):
    face, ends, top, shs, she = sheets
    H, W = len(m), len(m[0])
    def k(x, y):
        if 0 <= x < W and 0 <= y < H: return m[y][x]
        return 'T' if edge_rock and (y < 0 or x < 0) else '.'
    def ftop(x, y):
        while k(x, y - 1) == 'F': y -= 1
        return y
    def side(x, y, dx):
        if edge_rock and not (0 <= x + dx < W): return 'same'
        n = k(x + dx, y)
        if n == '.': return 'open'
        if n == 'T': return 'inner'
        a, b = ftop(x + dx, y), ftop(x, y)
        return 'same' if a == b else 'inner' if a > b else 'open'
    c = Image.new('RGBA', (W * 16, H * 16))
    fl = Image.open(TERR + 'red_earth_fill.png').convert('RGBA')
    for y in range(H):
        for x in range(W):
            v = (x * 7 + y * 3) % 4
            c.alpha_composite(fl.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    for y in range(H):
        for x in range(W):
            t = k(x, y)
            if t == '.':
                if k(x, y - 1) == 'F': c.alpha_composite(shs, (x * 16, y * 16))
                if k(x - 1, y) in 'TF': c.alpha_composite(she, (x * 16, y * 16))
            elif t == 'F':
                up, down = k(x, y - 1) == 'F', k(x, y + 1) == 'F'
                rt = 'one' if not up and not down else 'top' if not up else 'foot' if not down else 'mid'
                w, e = side(x, y, -1), side(x, y, 1)
                name = 'pillar' if w == 'open' and e == 'open' else 'end_w' if w == 'open' else 'end_e' if e == 'open' \
                    else 'inner_w' if w == 'inner' else 'inner_e' if e == 'inner' else None
                def src(r):
                    if name: return ends.crop((PIECE[name] * 16, ROW[r] * 16, PIECE[name] * 16 + 16, ROW[r] * 16 + 16))
                    v = x % 13
                    return face.crop((v * 16, ROW[r] * 16, v * 16 + 16, ROW[r] * 16 + 16))
                if rt == 'one':      # one tile high: the top row's rows 0-9 over the foot's rows 10-15
                    tile = Image.new('RGBA', (16, 16)); tile.paste(src('top').crop((0, 0, 16, 10)), (0, 0))
                    tile.paste(src('foot').crop((0, 10, 16, 16)), (0, 10))
                else: tile = src(rt)
                c.alpha_composite(tile, (x * 16, y * 16))
            else:
                n = k(x, y - 1) == '.'
                w, e = k(x - 1, y) in '.F', k(x + 1, y) in '.F'
                if edge_rock and x == 0: w = False
                v = (x + y) % 2
                key = {(0, 0, 0): None, (1, 0, 0): 4 + v, (0, 1, 0): 6 + v, (0, 0, 1): 8 + v, (1, 1, 0): 10, (1, 0, 1): 11,
                       (0, 1, 1): 12, (1, 1, 1): 13}[(n, w, e)]
                if key is None: key = (x * 5 + y * 3) % 4
                tl = top.crop(((key % 4) * 16, (key // 4) * 16, (key % 4) * 16 + 16, (key // 4) * 16 + 16))
                c.alpha_composite(tl, (x * 16, y * 16))
                if not n and not w and k(x - 1, y - 1) == '.': c.alpha_composite(top.crop((32, 48, 48, 64)), (x * 16, y * 16))
                if not n and not e and k(x + 1, y - 1) == '.': c.alpha_composite(top.crop((48, 48, 64, 64)), (x * 16, y * 16))
    return c

def scene(sheets):
    import canyon_corner as cc
    import cliff
    c = cc.floor()
    w = compose(SCENE, sheets, edge_rock=True)
    c.alpha_composite(w)
    for i, (x, y) in enumerate([(120, 180), (190, 150), (60, 150), (270, 190), (300, 120)]):
        cc.decal(c, 'decal_pebbles', cc.RUBBLE, i % 4, x, y)
    things = [(cc.canyon_tree(), 22, 214), (cc.twisted_tree(), 226, 204), (cliff.spire(cliff.TALL, 32), 282, 157),
              (cliff.spire(cliff.SHORT, 24), 262, 161), (cc.boulder_big(), 118, 150), (cc.boulder(), 206, 126),
              (cc.prop('prop_bush_dry', cc.STRAW), 168, 172), (cc.prop('prop_bush_dry', cc.STRAW), 60, 44),
              (cc.prop('prop_bush_dry', cc.STRAW).transpose(Image.FLIP_LEFT_RIGHT), 282, 200)]
    for im, x, bottom in sorted(things, key=lambda t: t[2]): c.alpha_composite(im, (x, bottom - im.height))
    cc.scree(c, [(270, 157, 0), (300, 156, 2), (311, 155, 1)])
    return c

def load(d):
    o = lambda n: Image.open(os.path.join(d, 'canyon_tall_' + n + '.png')).convert('RGBA')
    return o('face'), o('face_ends'), o('top'), o('shadow_s'), o('shadow_e')
if __name__ == '__main__':
    sh = load(sys.argv[1]); out = sys.argv[2]
    ch = compose(CHECK, sh); ch.save(os.path.join(out, 'check.png'))
    ch.resize((ch.width * 3, ch.height * 3), 0).save(os.path.join(out, 'check_x3.png'))
    sc = scene(sh); sc.save(os.path.join(out, 'scene.png'))
    sc.resize((sc.width * 3, sc.height * 3), 0).save(os.path.join(out, 'scene_x3.png'))
