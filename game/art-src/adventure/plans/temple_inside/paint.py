# Turns the typed plan (plan.py) into the sheets: letters into colours, typed parts onto typed places, nothing invented.
# Run from podcast-studio: python game/art-src/adventure/plans/temple_inside/paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
def col(ch): return hx(*P.SOFT[ch]) if ch in P.SOFT else hx(P.KEY[ch])
def grid(rows, w=None):
    w = w or len(rows[0]); s = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        assert len(r) == w, ('row width', y, len(r), w, r)
        for x, ch in enumerate(r):
            if ch != '.': s.putpixel((x, y), col(ch))
    return s
def on(im, part, x, y): im.alpha_composite(part, (x, y))
def strip(ims):
    s = Image.new('RGBA', (sum(i.width for i in ims), ims[0].height)); x = 0
    for i in ims: s.paste(i, (x, 0)); x += i.width
    return s
def burning(stone, fire):
    def frame(k):
        im = Image.new('RGBA', (16, 32)); on(im, grid(fire[1][k], 16), 0, fire[0]); on(im, grid(stone[1], 16), 0, stone[0]); return im
    return [frame(k) for k in range(4)]
def door(k):                                                # k sockets lit; 5: open
    im = Image.new('RGBA', (48, 48)); on(im, grid(P.LINTEL, 48), 0, 4)
    mid = P.OPEN if k == 5 else P.SLAB
    assert len(P.JAMB) == 35 and len(P.SLAB) == 35 and len(P.OPEN) == 35, (len(P.JAMB), len(P.SLAB), len(P.OPEN))
    on(im, grid([l + m + r for (l, r), m in zip(P.JAMB, mid)], 48), 0, 13)
    if k < 5:
        for x, y, ch in P.SLAB_WEAR: im.putpixel((9 + x, 13 + y), col(ch))
        for i, (x, y) in enumerate(P.SOCKET_AT): on(im, grid(P.SOCKET_LIT if i < k else P.SOCKET_DARK, 6), x, y)
    return im
def seal(k, lit):
    im = grid(P.SEAL_STONE, 16); m = P.SIGN_LIT if lit else P.SIGN_DARK
    for y, r in enumerate(P.SIGNS[k]):
        for x, ch in enumerate(r): im.putpixel((4 + x, 8 + y), col(m[ch]))
    if lit:
        for x, y, ch in P.SEAL_LIT_OVER: im.putpixel((x, y), col(ch))
    return im
def seals():
    s = Image.new('RGBA', (64, 64))
    for k in range(4): s.paste(seal(k, False), (16 * k, 0)); s.paste(seal(k, True), (16 * k, 32))
    return s
def plinths():
    a = grid(P.PLINTH, 32); b = a.copy()
    for y, r in enumerate(P.PLINTH_LIGHT):
        for x, ch in enumerate(r):
            if ch == '.': continue
            stone = P.PLINTH[y][x]
            if stone == '.': b.putpixel((x, y), col(ch)); continue
            for _ in range(P.PLINTH_STEPS[ch]): stone = P.PLINTH_UP.get(stone, stone)
            b.putpixel((x, y), col(stone))
    for x, y, ch in P.PLINTH_DUST: b.putpixel((x, y), col(ch))
    return strip([a, b])
def inside(m, x, y): return bool(m & ((1 if x < 8 else 2) if y < 8 else (4 if x < 8 else 8)))
def wall_tile(m):
    im = Image.new('RGBA', (16, 16)); top = P.WALL_TOP[0]
    south = [x for x in range(16) if inside(m, x, 0) and not inside(m, x, 8)]        # columns that show a face
    for y in range(16):
        for x in range(16):
            if x in south:
                if y < 11: im.putpixel((x, y), col(P.WALL_FACE[y][x]))
                continue
            if not inside(m, x, y): continue
            ch = top[y][x]
            east = 7 - x if x < 8 and not inside(m, 8, y) else 9
            west = x - 8 if x >= 8 and not inside(m, 7, y) else 9
            north = y - 8 if y >= 8 and not inside(m, x, 7) else 9
            if 8 in south and x < 8 and y < 8: east = 9                              # (beside a face the top just goes on)
            if 7 in south and x >= 8 and y < 8: west = 9
            if east < 2: ch = P.WALL_EAST[east]
            if north < 3: ch = P.WALL_NORTH[north]
            if west < 3 and not (north < west): ch = P.WALL_WEST[west]
            if east == 0: ch = 'K'
            im.putpixel((x, y), col(ch))
    for x in south:                                                                  # the face's own ends
        for y in range(11):
            if x == 7 and not inside(m, 8, 0) or x == 8 and not inside(m, 7, 0): im.putpixel((x, y), col('K'))
            elif x == 9 and not inside(m, 7, 0) and 0 < y < 9: im.putpixel((x, y), col('f'))
            elif x == 6 and not inside(m, 8, 0) and y < 10: im.putpixel((x, y), col('t'))
            elif x == 8 and inside(m, 0, 8) and y < 10: im.putpixel((x, y), col('t'))   # in the shade of the wall to its west
    solid = [[im.getpixel((x, y))[3] == 255 for x in range(16)] for y in range(16)]
    for y in range(16):
        for x in range(16):
            if solid[y][x]: continue
            a = 0
            for i, v in enumerate(P.WALL_SHADOW_S):
                if y - 1 - i == 10 and (x in south or x - 1 in south): a = max(a, v)
            for i, v in enumerate(P.WALL_SHADOW_E):
                if x - 1 - i >= 0 and solid[y][x - 1 - i]: a = max(a, v)
            if a: im.putpixel((x, y), hx('#2e222f', a))
    return im
def dual(tile, fill):
    s = Image.new('RGBA', (64, 64))
    for m in range(1, 15): s.paste(tile(m), (m % 4 * 16, m // 4 * 16))
    s.paste(grid(fill[0], 16), (48, 48)); return s
def floor_tile(m):
    im = Image.new('RGBA', (16, 16))
    for y in range(16):
        for x in range(16):
            if not inside(m, x, y): continue
            edge = any(0 <= x + a < 16 and 0 <= y + b < 16 and not inside(m, x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            im.putpixel((x, y), col(P.FLOOR_SEAM if edge else P.FLOOR[0][y][x]))
    return im
SHEETS = {'temple_wall': lambda: dual(wall_tile, P.WALL_TOP), 'temple_wall_fill': lambda: strip([grid(g, 16) for g in P.WALL_TOP]),
          'temple_floor': lambda: dual(floor_tile, P.FLOOR), 'temple_floor_fill': lambda: strip([grid(g, 16) for g in P.FLOOR]), 'ornament_temple_torch': lambda: strip(burning(P.TORCH_STONE, P.TORCH_FIRE)), 'prop_temple_brazier': lambda: strip(burning(P.BRAZIER_STONE, P.BRAZIER_FIRE)),
          'sealed_door': lambda: strip([door(k) for k in range(6)]), 'seal_stone': seals, 'order_slab': lambda: grid(P.ORDER_SLAB, 48),
          'floor_plate': lambda: strip([grid(g, 16) for g in P.FLOOR_PLATE]), 'push_block': lambda: grid(P.PUSH_BLOCK, 16), 'temple_plinth': plinths,
          'prop_temple_jar': lambda: strip([grid(g, 16) for g in P.JARS]), 'prop_temple_bench': lambda: grid(P.BENCH, 32),
          'decal_floor_dust': lambda: strip([grid(g, 16) for g in P.FLOOR_DUST]), 'temple_exit': lambda: grid(P.TEMPLE_EXIT, 32)}
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True); bad = 0
    for n, f in SHEETS.items():
        try:
            im = f(); im.save(os.path.join(sys.argv[1], n + '.png'))
            lay = os.path.join(sys.argv[1], 'layers'); os.makedirs(lay, exist_ok=True)   # the Aseprite layers: see-through, then solid
            soft, art = Image.new('RGBA', im.size), Image.new('RGBA', im.size)
            for y in range(im.height):
                for x in range(im.width):
                    q = im.getpixel((x, y))
                    if q[3]: (art if q[3] == 255 else soft).putpixel((x, y), q)
            art.save(os.path.join(lay, n + '_art.png'))
            if soft.getbbox(): soft.save(os.path.join(lay, n + '_soft.png'))
        except AssertionError as e: bad = 1; print(n, e)
    sys.exit(bad)
