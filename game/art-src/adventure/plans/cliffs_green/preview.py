# Lays the tiles out on a map the way the game should pick them (see README.md), to check them by eye.
# Run from podcast-studio:   python game/art-src/adventure/plans/cliffs_green/preview.py SHEETDIR SET OUT.png
import os, sys
from PIL import Image
TERR = 'web/game-art/battle/terrain/'
o = lambda p: Image.open(p).convert('RGBA')

# '.' lower ground, '#' hill, 'R' ramp (north or south), 'W' 'E' side ramps, in map tiles
HILL = ['.............',
        '...#######...',
        '..#########..',
        '..W#######E..',
        '..W#######E..',
        '..#########..',
        '..#########..',
        '...##RR###...',
        '.............',
        '.............']

def pick(at, x, y):
    """(piece, variant) for a hill tile; at(x, y) is True on the hill."""
    n, e, s, w = at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)
    if not s: return ('face', x % 4) if w and e else (('corner_sw' if n and not at(x - 1, y - 1) and not at(x + 1, y + 1) and at(x + 1, y) and at(x + 1, y + 1) else 'face_end_w') if not w else 'face_end_e', 0)
    if not n: return ('corner_nw', 0) if not w else ('corner_ne', 0) if not e else ('rim_n', x % 2)
    if not w: return 'rim_w', y % 2
    if not e: return 'rim_e', y % 2
    for name, dx, dy in (('inner_nw', -1, -1), ('inner_ne', 1, -1), ('inner_sw', -1, 1), ('inner_se', 1, 1)):
        if not at(x + dx, y + dy): return name, 0
    return 'top', (x * 3 + y * 5 + y // 2) % 4

def pieces(m):
    at = lambda x, y: 0 <= y < len(m) and 0 <= x < len(m[0]) and m[y][x] != '.'
    for y, row in enumerate(m):
        for x, ch in enumerate(row):
            if ch != '#': continue
            name, v = pick(at, x, y)
            if name == 'face_end_w' and at(x + 1, y + 1): name = 'corner_sw'     # the cut corner's upper bulge
            if name == 'face_end_e' and at(x - 1, y + 1): name = 'corner_se'
            yield x, y, name, v

def ground(c, fill, W, H):
    f = o(TERR + fill + '_fill.png'); n = f.width // 16
    for y in range(-1, H + 1):
        for x in range(-1, W + 1):
            v = (x * 7 + y * 3) % min(n, 4)
            c.paste(f.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16 + 8, y * 16 + 8))

def hill(c, sheets, name, m):
    p = lambda k: o(os.path.join(sheets, '%s_%s.png' % (name, k)))
    at = lambda x, y: 0 <= y < len(m) and 0 <= x < len(m[0]) and m[y][x] != '.'
    ss, se = p('shadow_s'), p('shadow_e')
    for y in range(len(m)):
        for x in range(len(m[0])):
            if at(x, y): continue
            if at(x, y - 1) and m[y - 1][x] != 'R': c.alpha_composite(ss, (x * 16, y * 16))
            elif at(x - 1, y) and m[y][x - 1] != 'E': c.alpha_composite(se, (x * 16, y * 16))
    for x, y, k, v in pieces(m):
        s = p(k); w, h = s.size
        c.alpha_composite(s.crop((0, v * 16, 16, v * 16 + 16)) if w == 16 else s.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    for y, row in enumerate(m):
        for x, ch in enumerate(row):
            if ch in 'WE' and m[y - 1][x] != ch: c.alpha_composite(p('ramp_w' if ch == 'W' else 'ramp_e'), (x * 16, y * 16))
            if ch == 'R' and row[x - 1] != 'R': c.alpha_composite(p('ramp_s' if not at(x, y + 1) else 'ramp_n'), (x * 16, y * 16))

# a tall hill (the south face two tiles high) with a stepped outline
TALL = ['................',
        '.....#####......',
        '...########.....',
        '..#########.....',
        '..###########...',
        '..###########...',
        '..###########...',
        '..###########...',
        '....##RR#####...',
        '....##RR##......',
        '................',
        '................',
        '................']

def tall(c, sheets, name, m, high=2):
    """Lays a hill whose south face is `high` tiles tall. README.md has the same rules in words."""
    p = lambda k: o(os.path.join(sheets, '%s_%s.png' % (name, k)))
    H, W = len(m), len(m[0])
    at = lambda x, y: 0 <= y < H and 0 <= x < W and m[y][x] != '.'
    def row(x, y):
        """None off the hill or on its top; else how many tiles of hill lie below this face tile (0 = the foot)."""
        if not at(x, y): return None
        for k in range(high):
            if not at(x, y + k + 1): return k
        return None
    kind = lambda x, y: None if row(x, y) is None else 'foot' if row(x, y) == 0 else 'top' if row(x, y) == high - 1 else 'mid'
    def put(k, v, x, y):
        s = p(k); w, h = s.size
        c.alpha_composite(s.crop((0, v * 16, 16, v * 16 + 16)) if h > 16 else s.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    ss, se = p('shadow_s'), p('shadow_e')
    for y in range(H):
        for x in range(W):
            if at(x, y): continue
            if at(x, y - 1) and m[y - 1][x] != 'R': c.alpha_composite(ss, (x * 16, y * 16))
            elif at(x - 1, y): c.alpha_composite(se, (x * 16, y * 16))
    for y in range(H):
        for x in range(W):
            if not at(x, y): continue
            k = kind(x, y)
            if m[y][x] == 'R':
                if m[y][x - 1] != 'R': c.alpha_composite(p('ramp_s_' + k), (x * 16, y * 16))
                continue
            if k:
                # a side is open beside lower ground, or beside a face that ends higher up (it stands behind this one)
                op = lambda dx: not at(x + dx, y) or (row(x + dx, y) is not None and row(x + dx, y) < row(x, y))
                put('face_%s%s' % (k, '_end_w' if op(-1) else '_end_e' if op(1) else ''), 0 if op(-1) or op(1) else x % 4, x, y)
                continue
            n = at(x, y - 1)
            w, e = (at(x + d, y) and kind(x + d, y) not in ('foot', 'mid') for d in (-1, 1))
            if not n: put('rim_n' if w and e else 'corner_nw' if not w else 'corner_ne', x % 2 if w and e else 0, x, y)
            elif not w: put('rim_w', y % 2, x, y)
            elif not e: put('rim_e', y % 2, x, y)
            elif kind(x - 1, y) == 'top': put('inner_sw', 0, x, y)
            elif kind(x + 1, y) == 'top': put('inner_se', 0, x, y)
            elif not at(x - 1, y - 1): put('inner_nw', 0, x, y)
            elif not at(x + 1, y - 1): put('inner_ne', 0, x, y)
            else: put('top', (x * 3 + y * 5 + y // 2) % 4, x, y)

def dual(c, sheet, m, letter):
    """The engine's own two-sheet ground: a cell sits where four map tiles meet; tile = NW 1, NE 2, SW 4, SE 8."""
    t, f = o(TERR + sheet + '.png'), o(TERR + sheet + '_fill.png')
    at = lambda x, y: m[max(0, min(len(m) - 1, y))][max(0, min(len(m[0]) - 1, x))] == letter
    for y in range(-1, len(m)):
        for x in range(-1, len(m[0])):
            i = at(x, y) + 2 * at(x + 1, y) + 4 * at(x, y + 1) + 8 * at(x + 1, y + 1)
            if not i: continue
            v = (x * 5 + y * 3) % 4
            im = f.crop((v * 16, 0, v * 16 + 16, 16)) if i == 15 else t.crop((i % 4 * 16, i // 4 * 16, i % 4 * 16 + 16, i // 4 * 16 + 16))
            X, Y = x * 16 + 8, y * 16 + 8
            c.alpha_composite(im.crop((max(0, -X), max(0, -Y), 16, 16)), (max(0, X), max(0, Y)))

if __name__ == '__main__':
    sheets, name, out = sys.argv[1:4]
    m = TALL if len(sys.argv) > 4 else HILL                                 # (a fourth word: the tall hill)
    W, H = len(m[0]), len(m)
    c = Image.new('RGBA', (W * 16, H * 16)); ground(c, {'willow': 'moss_grass', 'meadow': 'grass', 'shore': 'sand'}[name], W, H)
    (tall(c, sheets, name, TALL) if len(sys.argv) > 4 else hill(c, sheets, name, HILL))
    c.resize((c.width * 4, c.height * 4), 0).save(out)
