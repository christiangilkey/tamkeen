# Lays the low ledge set out on a test ledge the way the game is meant to pick the pieces (README.md): a terrace with
# its corners cut by one tile, a ramp on each side, beside a stretch of the tall wall. Preview only. Run from
# podcast-studio:  python game/art-src/adventure/plans/canyon_low/preview.py SHEETDIR OUTFILE
# SHEETDIR holds both the tall set and the low set's sheets.
import os, sys
from PIL import Image
TERR = 'web/game-art/battle/terrain/'
# '.' floor, 'G' the ledge's walkable top. Ramps: 'S', 'N' (two tiles in the ring), 'W', 'E' (two tiles).
MAP = ['....................',
       '....................',
       '...XGGGGNNGGGGGGX...',
       '...GGGGGGGGGGGGGG...',
       '...GGGGGGGGGGGGGG...',
       '...WGGGGGGGGGGGGE...',
       '...WGGGGGGGGGGGGE...',
       '...GGGGGGGGGGGGGG...',
       '...XGGGGGSSGGGGGX...',
       '....................',
       '....................']
TOP = {n: k for k, n in enumerate(['fill_a', 'fill_b', 'fill_c', 'fill_d', 'n_a', 'n_b', 'w_a', 'w_b', 'e_a', 'e_b',
                                   'nw', 'ne', 'we', 'nwe', 'inner_nw', 'inner_ne'])}
END = {'end_w': 0, 'end_e': 1, 'inner_w': 2, 'inner_e': 3, 'pillar': 4}
RAMPS = {'S': (0, 0, 32, 16), 'N': (32, 0, 32, 16), 'W': (0, 16, 16, 32), 'E': (16, 16, 16, 32)}

def main(sd, outf):
    L = lambda n: Image.open(os.path.join(sd, n)).convert('RGBA')
    face, ends, top, ramps = L('canyon_face.png'), L('canyon_face_ends.png'), L('canyon_tall_top.png'), L('canyon_ramps.png')
    shs, she = L('canyon_shadow_s.png'), L('canyon_shadow_e.png')
    m = [r.replace('X', '.') for r in MAP]          # 'X': the cut corners (floor)
    H, W = len(m), len(m[0])
    up = lambda x, y: 0 <= x < W and 0 <= y < H and m[y][x] != '.'
    ring = lambda x, y: up(x, y) and any(not up(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    def kind(x, y):  # '.', 'F' face (floor to the south), 'R' rock ring, 'G' walkable top, or a ramp letter
        if not up(x, y): return '.'
        if m[y][x] in 'SNWE': return m[y][x]
        if not ring(x, y): return 'G'
        return 'F' if not up(x, y + 1) else 'R'
    c = Image.new('RGBA', (W * 16, H * 16))
    fl = Image.open(TERR + 'red_earth_fill.png').convert('RGBA')
    tint = ramps.crop((32, 16, 48, 32))
    for y in range(H):
        for x in range(W):
            v = (x * 7 + y * 3) % 4
            c.alpha_composite(fl.crop((v * 16, 0, v * 16 + 16, 16)), (x * 16, y * 16))
    done = set()
    for y in range(H):
        for x in range(W):
            k, px, py = kind(x, y), x * 16, y * 16
            if k == '.':
                if kind(x, y - 1) in 'FS': c.alpha_composite(shs, (px, py))
                if kind(x - 1, y) != '.': c.alpha_composite(she, (px, py))
            elif k == 'G': c.alpha_composite(tint, (px, py))
            elif k in RAMPS:
                if (x, y) in done: continue
                rx, ry, rw, rh = RAMPS[k]
                c.alpha_composite(ramps.crop((rx, ry, rx + rw, ry + rh)), (px, py))
                for dx in range(rw // 16):
                    for dy in range(rh // 16): done.add((x + dx, y + dy))
            elif k == 'F':
                def side(dx):
                    n = kind(x + dx, y)
                    if n == '.': return 'open'
                    if n in 'GR': return 'inner'
                    if n in 'FS': return 'same'
                    return 'inner'
                w, e = side(-1), side(1)
                name = 'pillar' if w == e == 'open' else 'end_w' if w == 'open' else 'end_e' if e == 'open' else \
                    'inner_w' if w == 'inner' else 'inner_e' if e == 'inner' else None
                if name: c.alpha_composite(ends.crop((END[name] * 16, 0, END[name] * 16 + 16, 16)), (px, py))
                else: c.alpha_composite(face.crop(((x % 13) * 16, 0, (x % 13) * 16 + 16, 16)), (px, py))
            elif k == 'R':
                no, wo, eo = kind(x, y - 1) == '.', kind(x - 1, y) in '.F', kind(x + 1, y) in '.F'
                key = {(0, 0, 0): ['fill_a', 'fill_b', 'fill_c', 'fill_d'][(x * 5 + y * 3) % 4],
                       (1, 0, 0): ['n_a', 'n_b'][(x + y) % 2], (0, 1, 0): ['w_a', 'w_b'][(x + y) % 2],
                       (0, 0, 1): ['e_a', 'e_b'][(x + y) % 2], (1, 1, 0): 'nw', (1, 0, 1): 'ne', (0, 1, 1): 'we',
                       (1, 1, 1): 'nwe'}[(no, wo, eo)]
                t = TOP[key]
                c.alpha_composite(top.crop((t % 4 * 16, t // 4 * 16, t % 4 * 16 + 16, t // 4 * 16 + 16)), (px, py))
                for ov, dx in (('inner_nw', -1), ('inner_ne', 1)):
                    if not no and kind(x + dx, y) not in '.F' and kind(x + dx, y - 1) == '.':
                        t = TOP[ov]; c.alpha_composite(top.crop((t % 4 * 16, t // 4 * 16, t % 4 * 16 + 16, t // 4 * 16 + 16)), (px, py))
    c.resize((c.size[0] * 3, c.size[1] * 3), Image.NEAREST).save(outf)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
