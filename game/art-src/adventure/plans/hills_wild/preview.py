# Lays a hill set out on a test map, the way README.md says to pick the pieces. Preview only. Run from podcast-studio:
#   python game/art-src/adventure/plans/hills_wild/preview.py SET SHEETDIR OUT.png [ground] [scale]
import os, sys
from PIL import Image
TERR = 'web/game-art/battle/terrain/'
# T top, C the cliff ring, R a ramp, . lower ground
HILL = ['.CCCCCCC.', 'CCTTTTTCC', 'CTTTTTTTC', 'CTTTTTTTC', 'CTTTTTTTC', 'CCTTTTTCC', '.CCCRRCC.']
def load(name, d):
    out = {}
    for f in os.listdir(d):
        if f.startswith(name + '_') and f.endswith('.png'): out[f[len(name) + 1:-4]] = Image.open(os.path.join(d, f)).convert('RGBA')
    return out

def pieces(m, x, y):
    """(name, crop box) for the cell at x, y of map m (None: nothing)."""
    H, W = len(m), len(m[0])
    k = lambda a, b: m[b][a] if 0 <= a < W and 0 <= b < H else '.'
    low = lambda a, b: k(a, b) == '.'
    t = k(x, y); full = (0, 0, 16, 16)
    if t == '.': return None
    if t == 'T': return 'top_tint', full
    n, s, w, e = low(x, y - 1), low(x, y + 1), low(x - 1, y), low(x + 1, y)
    if t == 'R':
        if n or s:
            c = 0 if k(x - 1, y) != 'R' else 16
            return ('ramp_n' if n else 'ramp_s'), (c, 0, c + 16, 16)
        r = 0 if k(x, y - 1) != 'R' else 16
        return ('ramp_w' if w else 'ramp_e'), (0, r, 16, r + 16)
    if n and w: return 'corner_nw', full
    if n and e: return 'corner_ne', full
    # a south corner whose inner neighbour (towards the hill) is itself a south-facing cell ends the long face
    if s and w: return ('face_end_w' if low(x + 1, y + 1) else 'corner_sw'), full
    if s and e: return ('face_end_e' if low(x - 1, y + 1) else 'corner_se'), full
    if s: v = (x * 3 + y) % 4; return 'face', (v * 16, 0, v * 16 + 16, 16)
    if n: v = x % 2; return 'rim_n', (v * 16, 0, v * 16 + 16, 16)
    if w: v = y % 2; return 'rim_w', (0, v * 16, 16, v * 16 + 16)
    if e: v = y % 2; return 'rim_e', (0, v * 16, 16, v * 16 + 16)
    for name, dx, dy in (('inner_nw', -1, -1), ('inner_ne', 1, -1), ('inner_sw', -1, 1), ('inner_se', 1, 1)):
        if low(x + dx, y + dy): return name, full
    return 'top_tint', full

def lay(c, m, P, ox, oy):
    """Shadows on the lower ground first, then the pieces. ox, oy in tiles."""
    H, W = len(m), len(m[0])
    k = lambda a, b: m[b][a] if 0 <= a < W and 0 <= b < H else '.'
    for y in range(H + 1):
        for x in range(W + 1):
            if k(x, y) != '.': continue
            if k(x, y - 1) in 'C': c.alpha_composite(P['shadow_s'], ((ox + x) * 16, (oy + y) * 16))
            if k(x - 1, y) in 'C': c.alpha_composite(P['shadow_e'], ((ox + x) * 16, (oy + y) * 16))
    for y in range(H):
        for x in range(W):
            p = pieces(m, x, y)
            if p: c.alpha_composite(P[p[0]].crop(p[1]), ((ox + x) * 16, (oy + y) * 16))

# ---- tall hills: T the top, F the face (two or three cells down), S the stairs through it, . lower ground
def tall_piece(m, x, y, n_face=4):
    """[(name, crop box), ...] for the cell at x, y, bottom to top."""
    H, W = len(m), len(m[0]); full = (0, 0, 16, 16)
    k = lambda a, b: m[b][a] if 0 <= a < W and 0 <= b < H else '.'
    wall = lambda a, b: k(a, b) in 'FS'
    def start(a, b):
        while wall(a, b - 1): b -= 1
        return b
    t = k(x, y)
    if t in 'FS':
        row = 'top' if not wall(x, y - 1) else 'mid' if wall(x, y + 1) else 'foot'
        if t == 'S': c = 16 if k(x - 1, y) == 'S' else 0; return [('ramp_s_' + row, (c, 0, c + 16, 16))]
        # a side is open where lower ground is, or a face that stands further back (starts higher up)
        free = lambda a: k(a, y) == '.' or (wall(a, y) and start(a, y) < start(x, y))
        if free(x - 1): return [(f'face_{row}_end_w', full)]
        if free(x + 1): return [(f'face_{row}_end_e', full)]
        v = x % n_face; return [('face_' + row, (v * 16, 0, v * 16 + 16, 16))]
    n, w, e = k(x, y - 1) == '.', k(x - 1, y) != 'T', k(x + 1, y) != 'T'
    lip = lambda a: wall(a, y) and start(a, y) == y      # the neighbour is a face's top row: its lip turns the corner here
    if n and w: return [('corner_nw', full)]
    if n and e: return [('corner_ne', full)]
    if lip(x - 1): return [('inner_sw', full)]
    if lip(x + 1): return [('inner_se', full)]
    if n: v = x % 2; return [('rim_n', (v * 16, 0, v * 16 + 16, 16))]
    if w: v = y % 2; return [('rim_w', (0, v * 16, 16, v * 16 + 16))]
    if e: v = y % 2; return [('rim_e', (0, v * 16, 16, v * 16 + 16))]
    if k(x - 1, y - 1) == '.': return [('inner_nw', full)]
    if k(x + 1, y - 1) == '.': return [('inner_ne', full)]
    v = int('0130213102310120'[(x * 5 + y * 7) % 16]); return [('top', (v * 16, 0, v * 16 + 16, 16))]

def lay_tall(c, m, P, ox, oy):
    H, W = len(m), len(m[0])
    k = lambda a, b: m[b][a] if 0 <= a < W and 0 <= b < H else '.'
    for y in range(H + 1):
        for x in range(W + 1):
            if k(x, y) != '.': continue
            if k(x, y - 1) == 'F': c.alpha_composite(P['shadow_s'], ((ox + x) * 16, (oy + y) * 16))
            if k(x - 1, y) in 'TF': c.alpha_composite(P['shadow_e'], ((ox + x) * 16, (oy + y) * 16))
    for y in range(H):
        for x in range(W):
            if m[y][x] == '.': continue
            for n, box in tall_piece(m, x, y, P['face_top'].width // 16): c.alpha_composite(P[n].crop(box), ((ox + x) * 16, (oy + y) * 16))

def ground(name, W, H):
    f = Image.open(TERR + name + '_fill.png').convert('RGBA'); n = f.width // 16; c = Image.new('RGBA', (W * 16, H * 16))
    for y in range(H):
        for x in range(W):
            v = (x * 7 + y * 5 + (x * y) % 3) % n
            c.paste(f.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    return c
if __name__ == '__main__':
    P = load(sys.argv[1], sys.argv[2]); z = int(sys.argv[5]) if len(sys.argv) > 5 else 4
    c = ground(sys.argv[4] if len(sys.argv) > 4 else 'snow', 22, 10)
    lay(c, HILL, P, 1, 1)
    lay(c, ['.CCRRCC.', 'CCTTTTCC', 'RTTTTTTR', 'RTTTTTTR', 'CCTTTTCC', '.CCCCCC.'], P, 12, 2)
    c.resize((c.width * z, c.height * z), 0).save(sys.argv[3])
