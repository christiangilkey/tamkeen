# Lays lower_plan.py out and takes it through Aseprite (one call at a time): <id>.png, <id>_fill.png, and for the ink pool the
# two _anim sheets.   python .../lower_paint.py OUTDIR [ASEPRITE_EXE]      (from podcast-studio; no exe: a preview only)
import os, subprocess, sys
from PIL import Image
import kit, lower_plan as P
T = 'web/game-art/battle/terrain/'
C = lambda l: kit.hx(kit.PAL[l])
key = lambda c: '%02x%02x%02x' % c[:3]
op = lambda n: Image.open(T + n + '.png').convert('RGBA')
def lay(im, ox, x, y, rows):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.': im.putpixel((ox + (x + i) % 16, (y + j) % 16), C(c))
def recolour(im, swap):
    o = Image.new('RGBA', im.size)
    for y in range(im.height):
        for x in range(im.width):
            c = im.getpixel((x, y))
            if c[3]: o.putpixel((x, y), C(swap[key(c)]))
    return o
def lower(g):
    G = P.LOWER[g]; fill = recolour(op(G['base'] + '_fill').crop((0, 0, 64, 16)), G['swap'])
    for k, ms in enumerate(G['marks']):
        for x, y, rows in ms: lay(fill, 16 * k, x, y, rows)
    return {g: recolour(op(G['base']), G['swap']), g + '_fill': fill}
def middle(v, f):
    im = Image.new('RGBA', (16, 16), C('0')); lay(im, 0, 0, 0, P.POOL[v])
    for k, x, y, rows, ph in P.SHINE:
        if k == v: lay(im, 0, x + P.SWAY[(f + ph) % 4], y, rows)
    if v == P.BUBBLE_TILE: lay(im, 0, *P.BUBBLE_AT, P.BUBBLE[f])
    return im
def pool():
    src = op('shallows_anim'); an = Image.new('RGBA', (256, 64)); fa = Image.new('RGBA', (64, 64))
    for f in range(4):
        mid = middle(0, f)
        for v in range(4): fa.paste(middle(v, f), (16 * f, 16 * v))
        s = src.crop((64 * f, 0, 64 * f + 64, 64))
        for y in range(64):
            for x in range(64):
                c = s.getpixel((x, y)); h = key(c)
                if not c[3]: continue
                near = any(y % 16 + d <= 15 and s.getpixel((x, y + d))[3] == 0 for d in range(1, P.POOL_NEAR + 1))
                an.putpixel((64 * f + x, y), C(P.POOL_SHORE[h]) if h in P.POOL_SHORE else C(P.POOL_FOAM[h]) if h in P.POOL_FOAM and near else mid.getpixel((x % 16, y % 16)))
    still = Image.new('RGBA', (64, 16))
    for v in range(4): still.paste(middle(v, 0), (16 * v, 0))
    return {'ink_pool_anim': an, 'ink_pool': an.crop((0, 0, 64, 64)), 'ink_pool_fill_anim': fa, 'ink_pool_fill': still}
if __name__ == '__main__':
    out = {**lower('dungeon_lower_floor'), **lower('archive_lower_floor'), **pool()}
    for n, im in out.items():
        pic = os.path.join(sys.argv[1], n + '.png'); im.save(pic)
        off = {'%02x%02x%02x' % c[:3] for k, c in im.getcolors(9999) if c[3]} - kit.R64
        if len(sys.argv) < 3: print(n, im.size, 'off palette', off); continue
        ase = 'game/art-src/adventure/' + n + '.aseprite'; ex = os.path.join(sys.argv[1], 'export_' + n + '.png'); q = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        subprocess.run([sys.argv[2], '-b', pic, '--save-as', ase], **q); subprocess.run([sys.argv[2], '-b', ase, '--save-as', ex], **q)
        got = Image.open(ex).convert('RGBA'); bad = -1
        if got.size == im.size: bad = sum(got.getpixel((x, y)) != im.getpixel((x, y)) and got.getpixel((x, y))[3] + im.getpixel((x, y))[3] > 0 for y in range(im.height) for x in range(im.width))
        print(n, got.size, 'pixels off the plan', bad, 'off palette', off)
        if bad == 0 and not off: got.save(T + n + '.png')
