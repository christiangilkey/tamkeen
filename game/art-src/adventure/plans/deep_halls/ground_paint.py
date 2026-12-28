# Cuts ground_plan.py's typed middle tiles into the game's ground files: <id>.png (the 16 corner tiles) and <id>_fill.png.
#   python game/art-src/adventure/plans/deep_halls/ground_paint.py OUTDIR [ground ...]      (from podcast-studio)
import os, sys
from PIL import Image
import kit, ground_plan as P
def tile(rows):
    im = Image.new('RGBA', (16, 16)); assert len(rows) == 16 and all(len(r) == 16 for r in rows), [(j, len(r)) for j, r in enumerate(rows) if len(r) != 16]
    for y, r in enumerate(rows):
        for x, c in enumerate(r): im.putpixel((x, y), kit.hx(kit.PAL[c]))
    return im
def lay(im, x, y, rows, ox, oy):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            q = (ox + x + i, oy + y + j)
            if c == '.' or not (0 <= x + i < 16 and 0 <= y + j < 16): continue
            im.putpixel(q, (0, 0, 0, 0) if c == '_' else kit.hx(kit.PAL[c]))
def paint(g):
    G = P.GROUNDS[g]; tiles = [tile(r) for r in G['fill']]
    if G.get('tile'):       # a map tile's middle is a drawn cell's corner: turn it by half a tile
        def turn(t):
            o = Image.new('RGBA', (16, 16))
            for y in range(16):
                for x in range(16): o.putpixel(((x + 8) % 16, (y + 8) % 16), t.getpixel((x, y)))
            return o
        tiles = [turn(t) for t in tiles]
    fill = Image.new('RGBA', (64, 16))
    for k, t in enumerate(tiles): fill.paste(t, (16 * k, 0))
    sheet = Image.new('RGBA', (64, 64))
    for m in range(1, 16):
        ox, oy = m % 4 * 16, m // 4 * 16; on = lambda i, j: 0 <= i < 2 and 0 <= j < 2 and bool(m >> (i + 2 * j) & 1)
        for j in range(2):
            for i in range(2):
                if on(i, j): sheet.paste(tiles[0].crop((8 * i, 8 * j, 8 * i + 8, 8 * j + 8)), (ox + 8 * i, oy + 8 * j))
        for j in range(2):
            for i in range(2):
                if not on(i, j): continue
                x, y = 8 * i, 8 * j
                if 'N' in G and j == 1 and not on(i, 0): lay(sheet, x, y, G['N'], ox, oy)
                if 'S' in G and j == 0 and not on(i, 1): lay(sheet, x, y + 8 - len(G['S']), G['S'], ox, oy)
                if 'OUT' in G and j == 0 and not on(i, 1): lay(sheet, x, 8, G['OUT'], ox, oy)     # its shadow on the floor
                if 'W' in G and i == 1 and not on(0, j): lay(sheet, x, y, G['W'], ox, oy)
                if 'E' in G and i == 0 and not on(1, j): lay(sheet, x + 8 - len(G['E'][0]), y, G['E'], ox, oy)
    return sheet, fill
if __name__ == '__main__':
    for g in sys.argv[2:] or P.GROUNDS:
        s, f = paint(g); s.save(os.path.join(sys.argv[1], g + '.png')); f.save(os.path.join(sys.argv[1], g + '_fill.png'))
        print(g, 'off palette', {'%02x%02x%02x' % c[:3] for im in (s, f) for n, c in im.getcolors(9999) if c[3]} - kit.R64)
