# Lays flooded_floor_plan.py out as frames: OUTDIR/flooded_floor_f0..3.png (64x64 sheet), flooded_floor_fill_f0..3.png (64x16,
# the four middle tiles). No randomness.   python .../flooded_floor_paint.py OUTDIR      (from podcast-studio)
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import flooded_floor_plan as P
T = 'web/game-art/battle/terrain/'
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
SRC = Image.open(T + 'shallows_anim.png').convert('RGBA')
def middle(v, f):
    im = Image.new('RGBA', (16, 16))
    for y in range(16):
        for x in range(16): im.putpixel((x, y), hx(P.COL[P.TILES[v][y][x]]))
    for k, x, y, crest, ph in P.RIPPLES:
        if k != v: continue
        s = P.SWAY[(f + ph) % 4]
        for i, c in enumerate(crest): im.putpixel(((x + s + i) % 16, y), hx(P.COL[c]))
        for i in range(1, len(crest)): im.putpixel(((x + s + i) % 16, (y + 1) % 16), hx(P.COL['k']))
    if v == P.DRIP_TILE:
        for j, r in enumerate(P.DRIP[f]):
            for i, c in enumerate(r):
                if c != '.': im.putpixel((P.DRIP_AT[0] + i, P.DRIP_AT[1] + j), hx(P.COL[c]))
    return im
def sheet(f):
    im = Image.new('RGBA', (64, 64))
    src = SRC.crop((64 * f, 0, 64 * f + 64, 64))
    for m in range(1, 16):
        ox, oy = m % 4 * 16, m // 4 * 16
        mid = middle(0, f)
        for y in range(16):
            for x in range(16):
                c = src.getpixel((ox + x, oy + y))
                if c[3] == 0: continue
                h = '%02x%02x%02x' % c[:3]
                near = any(y + d <= 15 and src.getpixel((ox + x, oy + y + d))[3] == 0 for d in range(1, P.FOAM_NEAR + 1))
                if h in P.SHORE: q = hx(P.SHORE[h])
                elif h in P.FOAM and near: q = hx(P.FOAM[h])
                else: q = mid.getpixel((x, y))
                im.putpixel((ox + x, oy + y), q)
    return im
if __name__ == '__main__':
    for f in range(4):
        sheet(f).save(os.path.join(sys.argv[1], f'flooded_floor_f{f}.png'))
        s = Image.new('RGBA', (64, 16))
        for v in range(4): s.paste(middle(v, f), (v * 16, 0))
        s.save(os.path.join(sys.argv[1], f'flooded_floor_fill_f{f}.png'))
