# Preview only: the pieces the temple scene does not show. Left: a wall three tiles tall with its stair. Right: a
# cross-shaped terrace, for the four inner corners.
#   python .../canyon_temple/check.py PIECESDIR OUT.png
import os, sys
from PIL import Image
d, T = sys.argv[1], 'web/game-art/battle/terrain/'
g = lambda n: Image.open(os.path.join(d, 'temple_' + n + '.png')).convert('RGBA')
fl = Image.open(T + 'red_earth_fill.png').convert('RGBA')
c = Image.new('RGBA', (28 * 16, 10 * 16))
for y in range(10):
    for x in range(28): c.paste(fl.crop((((x * 7 + y * 3) % 4) * 16, 0, ((x * 7 + y * 3) % 4) * 16 + 16, 16)), (x * 16, y * 16))
put = lambda im, x, y: c.alpha_composite(im, (x * 16, y * 16))
cut = lambda im, v, y=0: im.crop((v * 16, y * 16, v * 16 + 16, y * 16 + 16))
def edge(n, x, y): put(cut(g(n), 0, y % 2), x, y)
# left: columns 1-11, floor rows 1-4, wall rows 5-7
put(g('corner_nw'), 1, 1); put(g('corner_ne'), 11, 1)
for x in range(2, 11): put(cut(g('rim_n'), x % 2), x, 1)
for y in range(2, 5):
    edge('rim_w', 1, y); edge('rim_e', 11, y)
    for x in range(2, 11): put(cut(g('top'), (x * 3 + y) % 4), x, y)
for k, row in enumerate(('top', 'mid', 'foot')):
    put(g('face_%s_end_w' % row), 1, 5 + k); put(g('face_%s_end_e' % row), 11, 5 + k)
    for x, v in zip(range(2, 11), (0, 1, 3, 0, 0, 0, 0, 2, 0)): put(cut(g('face_' + row), v), x, 5 + k)
    put(g('stair_s_' + row), 5, 5 + k)
# right: a cross-shaped terrace, so all four inner corners occur
SHAPE = {(x, y) for y in range(1, 3) for x in range(16, 24)} | {(x, y) for y in range(3, 6) for x in range(13, 27)} | {(x, y) for y in range(6, 8) for x in range(16, 24)}
on = lambda x, y: (x, y) in SHAPE
for x, y in sorted(SHAPE, key=lambda p: (p[1], p[0])):
    n, w, e, s = on(x, y - 1), on(x - 1, y), on(x + 1, y), on(x, y + 1)
    if not n and not w: put(g('corner_nw'), x, y)
    elif not n and not e: put(g('corner_ne'), x, y)
    elif not n: put(cut(g('rim_n'), x % 2), x, y)
    elif not w: edge('rim_w', x, y)
    elif not e: edge('rim_e', x, y)
    elif not on(x - 1, y - 1): put(g('inner_nw'), x, y)
    elif not on(x + 1, y - 1): put(g('inner_ne'), x, y)
    else: put(cut(g('top'), (x * 3 + y) % 4), x, y)
for x, y in SHAPE:      # walls two tiles tall below every south edge; beside a wall the side runs on as an inner corner
    if not on(x, y + 1):
        w, e = on(x - 1, y), on(x + 1, y)
        for k, r in enumerate(('top', 'foot')): put(g('face_%s_end_w' % r) if not w else g('face_%s_end_e' % r) if not e else cut(g('face_' + r), 0), x, y + 1 + k)
for x, n, r in ((16, 'inner_sw', 'rim_w'), (23, 'inner_se', 'rim_e')): put(g(n), x, 6); edge(r, x, 7)
c.resize((c.width * 3, c.height * 3), 0).save(sys.argv[2])
