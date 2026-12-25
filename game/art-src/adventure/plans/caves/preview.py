# Lays the cave grounds and props out the way the game does (dual grid), beside the original grass, dirt, water and
# tree. Preview only.   python game/art-src/adventure/plans/caves/preview.py ARTDIR OUT.png [scale]
import os, sys
from PIL import Image
T = 'web/game-art/battle/terrain/'
def load(n, art):
    p = os.path.join(art, n + '.png')
    return Image.open(p if os.path.exists(p) else T + n + '.png').convert('RGBA')
def lay(rows, base, key, art):
    """rows: map letters; key: letter -> ground, drawn in the key's order over the base."""
    H, W = len(rows), len(rows[0]); big = Image.new('RGBA', ((W + 1) * 16, (H + 1) * 16))
    at = lambda x, y: rows[min(max(y, 0), H - 1)][min(max(x, 0), W - 1)]
    bf = load(base + '_fill', art)
    for cy in range(H + 1):
        for cx in range(W + 1):
            v = (cx * 7 + cy * 13 + cx * cy) % 4; big.alpha_composite(bf.crop((v * 16, 0, v * 16 + 16, 16)), (cx * 16, cy * 16))
    for ch, g in key.items():
        sh, fl = load(g, art), load(g + '_fill', art)
        for cy in range(H + 1):
            for cx in range(W + 1):
                m = sum(b for b, (x, y) in ((1, (cx - 1, cy - 1)), (2, (cx, cy - 1)), (4, (cx - 1, cy)), (8, (cx, cy))) if at(x, y) == ch)
                if not m: continue
                v = 0 if g == 'shallows' else (cx * 5 + cy * 3 + cx * cy) % 4
                t = fl.crop((v * 16, 0, v * 16 + 16, 16)) if m == 15 else sh.crop((m % 4 * 16, m // 4 * 16, m % 4 * 16 + 16, m // 4 * 16 + 16))
                big.alpha_composite(t, (cx * 16, cy * 16))
    return big.crop((8, 8, 8 + W * 16, 8 + H * 16))
def put(im, name, cx, foot, art, cell=None):
    p = load(name, art)
    if cell: p = p.crop(cell)
    im.alpha_composite(p, (cx - p.width // 2, foot - p.height))
CAVE = ["...............",
        "...............",
        "...............",
        "...cccccc......",
        "..cccccccccc...",
        ".cccccccccccc..",
        ".ccccccccccccc.",
        ".ccccccccccccc.",
        "..ccccccccccc..",
        "...cccccccccc..",
        ".......ccccc...",
        "...............",
        "..............."]
GREEN = ["............",
         "............",
         "........ddd.",
         ".......ddddd",
         "......dddddd",
         ".....ddddd..",
         "....ddddd...",
         "...ddddd....",
         "..dddd..www.",
         ".dddd..wwwww",
         "ddddd.wwwwww",
         "ddd...wwwwww",
         "dd.....wwwww"]
def scenes(art):
    g = lay(GREEN, 'grass', {'d': 'dirt', 'w': 'shallows'}, art)
    put(g, 'prop_tree', 42, 92, art); put(g, 'prop_rock_big', 100, 62, art)
    put(g, 'prop_bush', 150, 118, art)
    c = lay(CAVE, 'cave_floor', {'c': 'crystal_floor'}, art)
    put(c, 'prop_geode_chamber', 112, 124, art)
    put(c, 'prop_geode', 40, 150, art, (0, 0, 32, 32)); put(c, 'prop_geode', 190, 158, art, (32, 0, 64, 32))
    return g, c
if __name__ == '__main__':
    g, c = scenes(sys.argv[1]); s = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    im = Image.new('RGBA', (g.width + c.width + 4, g.height), (0, 0, 0, 255)); im.paste(g, (0, 0)); im.paste(c, (g.width + 4, 0))
    im.resize((im.width * s, im.height * s), 0).save(sys.argv[2])
