# Turns heather_plan.py into heather.png and heather_fill.png.   python heather_paint.py REPO OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import heather_plan as P
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def near(c): return hx(P.TALL[min(P.TALL, key=lambda h: sum((a - b) ** 2 for a, b in zip(hx(h), c)))])
def tile(v):
    im = Image.new('RGBA', (16, 16))
    for y, r in enumerate(P.GROUND):
        for x, c in enumerate(r): im.putpixel((x, y), hx(P.KEY[c]) + (255,))
    todo = []
    for n, x, y in P.SHARED + P.OWN[v]:
        for dx in (-16, 0, 16):
            for dy in (-16, 0, 16): todo.append((y + dy + len(P.CLUMPS[n]), x + dx, y + dy, n))
    for _, x0, y0, n in sorted(todo):                                    # the nearer cushions over the farther
        for j, r in enumerate(P.CLUMPS[n]):
            for i, c in enumerate(r):
                if c != '.' and 0 <= x0 + i < 16 and 0 <= y0 + j < 16: im.putpixel((x0 + i, y0 + j), hx(P.KEY[c]) + (255,))
    return im
def build(repo, out):
    T = os.path.join(repo, 'web/game-art/battle/terrain/')
    fill = Image.new('RGBA', (64, 16))
    for v in range(4): fill.paste(tile(v), (16 * v, 0))
    src = Image.open(T + 'tall_grass.png').convert('RGBA'); base = Image.open(T + 'tall_grass_fill.png').convert('RGBA')
    sheet = Image.new('RGBA', (64, 64)); mine = tile(0)
    for y in range(64):
        for x in range(64):
            c = src.getpixel((x, y))
            if c[3] == 0: continue
            if c[3] < 255: sheet.putpixel((x, y), hx('#2e222f') + (c[3],))
            elif c == base.getpixel((x % 16, y % 16)): sheet.putpixel((x, y), mine.getpixel((x % 16, y % 16)))
            else: sheet.putpixel((x, y), near(c[:3]) + (255,))
    os.makedirs(out, exist_ok=True)
    sheet.save(os.path.join(out, 'heather.png')); fill.save(os.path.join(out, 'heather_fill.png'))
if __name__ == '__main__': build(sys.argv[1], sys.argv[2])
