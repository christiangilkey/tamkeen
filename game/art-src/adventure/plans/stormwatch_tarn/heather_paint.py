# heather_fill.png is heather_fill.txt, expanded. heather.png (the corner sheet) is the original tall grass sheet: its edges
# recoloured by TALL, its inside swapped for tile 1 of the plan.   python heather_paint.py REPO OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from expand import expand, D
TALL = {'#0b1e22': '#2e222f', '#12302c': '#313638', '#1a442e': '#165a4c', '#235a32': '#374e4a', '#307238': '#547e64',
        '#43893e': '#547e64', '#62a447': '#6b3e75', '#8ec25a': '#905ea9', '#c0dc78': '#905ea9'}
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def near(c): return hx(TALL[min(TALL, key=lambda h: sum((a - b) ** 2 for a, b in zip(hx(h), c)))])
def build(repo, out):
    T = os.path.join(repo, 'web/game-art/battle/terrain/')
    fill = expand(os.path.join(D, 'heather_fill.txt'))
    src = Image.open(T + 'tall_grass.png').convert('RGBA'); base = Image.open(T + 'tall_grass_fill.png').convert('RGBA')
    sheet = Image.new('RGBA', (64, 64))
    for y in range(64):
        for x in range(64):
            c = src.getpixel((x, y))
            if c[3] == 0: continue
            if c[3] < 255: sheet.putpixel((x, y), hx('#2e222f') + (c[3],))
            elif c == base.getpixel((x % 16, y % 16)): sheet.putpixel((x, y), fill.getpixel((x % 16, y % 16)))
            else: sheet.putpixel((x, y), near(c[:3]) + (255,))
    sheet.save(os.path.join(out, 'heather.png')); fill.save(os.path.join(out, 'heather_fill.png'))
if __name__ == '__main__': build(sys.argv[1], sys.argv[2])
