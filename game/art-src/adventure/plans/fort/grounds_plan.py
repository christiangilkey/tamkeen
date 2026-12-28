# Three pieces that start from original pictures with their colours changed (Chris's yes, 2026-12-24), with hand-typed marks:
#   scorched_floor  from ash:    soot over burnt ground, pale ash, charred boards, a dead ember
#   packed_earth    from dirt:   paler and smoother than the dirt, trodden, with wagon ruts, prints and dropped straw
#   ash.png (fx)    from embers: the Ember springs' embers in grey, nothing else changed
# Every mark and every place is typed, in the colour key of place.py.  Run from the repo root: python .../grounds_plan.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import KEY, rgb
T = 'web/game-art/battle/terrain/'
BOARD = ["22.......",
         "0022k....",
         ".00002k..",
         "...00022k",
         "......000"]
STUB = [".22k.",
        "0002k",
        ".000."]
PALE = ["...22.2..",
        ".2232322.",
        "2m23m322.",
        ".22m232..",
        "...22...."]
DUST = [".22.",
        "2322",
        ".2.."]
EMBER = ["x.",
         "nx"]
RUT = ["..wwwwwww.ww..",
       "w..TTT.TT..T.."]
PRINT = [".ww..",
         ".mw..",
         ".T.ww",
         "...mw",
         "...T."]
STRAW = ["O...",
         ".yOw",
         "..wO"]
FLAT = [".43.",
        "3332",
        ".ww."]
GROUNDS = {
    'scorched_floor': dict(
        source='ash', stones=(),
        colours={'382e34': '1', '2a222a': '0', '463a3e': 'k', '1e1820': '0', '584a4a': '2', '6e5e5a': 'm', '141018': '0', '8a7a70': '3',
                 '8e2410': 'x', '3a0c10': 'k', '5a1410': 'k', '271d2e': '0', '201728': '0'},
        fills=[[(DUST, 10, 3)], [(BOARD, 4, 5), (DUST, 2, 12)], [(PALE, 3, 8), (EMBER, 12, 4)], [(STUB, 9, 10), (DUST, 2, 3)]],
        edges={7: [(DUST, 2, 2)], 11: [(STUB, 8, 3)], 13: [(DUST, 3, 10)], 14: [(BOARD, 6, 9)], 12: [(DUST, 9, 11)], 3: [(DUST, 3, 1)]},
        # loose soot past the edge: (x, y) in each corner tile
        soot={3: [(4, 9), (11, 8)], 12: [(3, 5), (9, 4), (13, 6)], 5: [(9, 4), (8, 11)], 10: [(6, 3), (7, 12)], 1: [(8, 3), (3, 8)], 2: [(6, 4), (12, 9)],
              4: [(8, 12), (3, 7)], 8: [(6, 12), (13, 6)]}),
    'packed_earth': dict(
        source='dirt', stones=('605868', '847a86', 'aaa0a4'),
        # tan, not the pinker brown tried first: the red attack marks were hard to see on that one
        colours={'6c4232': 't', '614239': 't', '88583c': 't', '52302c': 'w', '523432': 'w', 'a4724a': 't', 'bf8f5e': 'T', '3a2228': 'w', '43282c': 'w',
                 '351e29': 'm', '281727': 'm'},
        fills=[[(FLAT, 10, 9)], [(RUT, 1, 3), (RUT, 1, 10)], [(STRAW, 6, 9)], [(PRINT, 3, 2), (PRINT, 9, 9)]],
        edges={7: [(STRAW, 2, 3)], 11: [(FLAT, 9, 2)], 14: [(PRINT, 9, 8)], 12: [(FLAT, 4, 11)]}, soot={})}
ASH = {'fbff86': '4', 'f9c22b': '4', 'fb6b1d': '4', 'b33831': '2'}
def name(p): return '%02x%02x%02x' % p[:3]
def stamp(im, rows, x0, y0):
    assert len({len(r) for r in rows}) == 1, rows
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': im.putpixel((x0 + i, y0 + j), rgb(KEY[ch]))
def ground(g):
    col = {a: rgb(KEY[b]) for a, b in g['colours'].items()}
    f = Image.open(T + g['source'] + '_fill.png').convert('RGBA'); fill = Image.new('RGBA', (64, 16))
    for y in range(16):
        for x in range(64):
            k = 0
            while name(f.getpixel(((x + 16 * k) % f.width, y))) in g['stones']: k += 1       # the dirt's round pebbles go
            fill.putpixel((x, y), col[name(f.getpixel(((x + 16 * k) % f.width, y)))])
    for k, marks in enumerate(g['fills']):
        for rows, x, y in marks:
            assert x + len(rows[0]) <= 16 and y + len(rows) <= 16
            stamp(fill, rows, 16 * k + x, y)
    e = Image.open(T + g['source'] + '.png').convert('RGBA'); sheet = Image.new('RGBA', (64, 64))
    for y in range(64):
        for x in range(64):
            p = e.getpixel((x, y))
            if p[3]: sheet.putpixel((x, y), col[name(p)])
    for m, marks in g['edges'].items():
        for rows, x, y in marks: stamp(sheet, rows, m % 4 * 16 + x, m // 4 * 16 + y)
    for m, spots in g['soot'].items():
        for x, y in spots: sheet.putpixel((m % 4 * 16 + x, m // 4 * 16 + y), rgb(KEY['0']))
    sheet.paste(fill.crop((0, 0, 16, 16)), (48, 48))
    return sheet, fill
def ash():
    im = Image.open('web/game-art/adventure/fx/embers.png').convert('RGBA')
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y)); im.putpixel((x, y), rgb(KEY[ASH[name(p)]], p[3]) if p[3] else (0, 0, 0, 0))
    return im
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n, g in GROUNDS.items():
        a, b = ground(g); a.save(os.path.join(sys.argv[1], n + '.png')); b.save(os.path.join(sys.argv[1], n + '_fill.png'))
    ash().save(os.path.join(sys.argv[1], 'ash.png'))
