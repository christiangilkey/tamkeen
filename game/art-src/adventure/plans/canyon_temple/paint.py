# Turns plan.py's typed letters into the temple's pictures (transport only). Run from podcast-studio:
#   python game/art-src/adventure/plans/canyon_temple/paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P
import shrine as H

def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
COL = {k: hx(v) for k, v in P.KEY.items()}; COL['.'] = (0, 0, 0, 0); COL['S'] = hx(*P.SHADE)
def pic(rows, w, h, under=None):
    assert len(rows) == h, (len(rows), h)
    im = Image.new('RGBA', (w, h))
    for y, r in enumerate(rows):
        assert len(r) == w, ('row', y, len(r), r)
        for x, c in enumerate(r): im.putpixel((x, y), under.getpixel((x, y)) if c == '#' else COL[c])
    return im
def strip(plans, w=16, h=16):
    out = Image.new('RGBA', (w * len(plans), h))
    for i, p in enumerate(plans): out.paste(pic(p, w, h), (i * w, 0))
    return out
SLABS = P.TOP[0] + P.TOP[3]
def rim_w(): return pic([e + r[6:] for e, r in zip(P.RIM_W, SLABS)], 16, 32)
def rim_e(): return pic([r[:11] + e for e, r in zip(P.RIM_E, SLABS)], 16, 32)
def over(under, rows, x, y):
    im = under.copy()
    for j, r in enumerate(rows):
        for i, c in enumerate(r): im.putpixel((x + i, y + j), COL[c])
    return im
def rim_n(): return over(strip(P.TOP[:2]), P.RIM_N, 0, 0)
def corner(side, rows, x): return lambda: over(side().crop((0, 0, 16, 16)), rows, x, 0)
def inner(rows, x): return lambda: over(pic(P.TOP[0], 16, 16), rows, x, 0)
def stair_mid(): return pic([k + ''.join(t) + k for k, t in zip(P.KERB_MID, P.TREADS[8:24])], 64, 16)
def stair(): return pic([k + ''.join(t) + k for k, t in zip(P.KERB, P.TREADS)], 64, 32)
def shadow(strength, w, h, along, solid):
    im = Image.new('RGBA', (w, h))
    for y in range(h):
        for x in range(w):
            i = y if along == 's' else x
            if i < solid or (x + y) % 2 == 0: im.putpixel((x, y), hx(P.SHADOW, strength[i]))
    return im
def court_sheet():
    sheet, flags = Image.new('RGBA', (64, 64)), pic(P.COURT[0], 16, 16)
    tile = {m: pic(g, 16, 16, flags) for m, g in P.EDGE.items()}
    tile[15] = flags; tile[6] = Image.alpha_composite(tile[2], tile[4]); tile[9] = Image.alpha_composite(tile[1], tile[8])
    for m, im in tile.items(): sheet.paste(im, ((m % 4) * 16, (m // 4) * 16))
    return sheet
def shrine():
    im = Image.new('RGBA', (96, 80))
    for rows, x, y in H.PARTS: im.alpha_composite(pic(rows, len(rows[0]), len(rows)), (x, y))
    return im

C, T = 'adventure/cliffs/temple_', 'battle/terrain/'
one = lambda rows: (lambda: pic(rows, 16, 16))
PIECES = {
 C + 'top': lambda: strip(P.TOP), C + 'top_spiral': one(P.SPIRAL),
 C + 'face_top': lambda: strip(P.FACE_TOP), C + 'face_foot': lambda: strip(P.FACE_FOOT),
 C + 'face_top_end_w': one(P.FACE_TOP_END_W), C + 'face_foot_end_w': one(P.FACE_FOOT_END_W),
 C + 'face_top_end_e': one(P.FACE_TOP_END_E), C + 'face_foot_end_e': one(P.FACE_FOOT_END_E),
 C + 'face_mid': lambda: strip(P.FACE_MID), C + 'face_mid_end_w': one(P.FACE_MID_END_W), C + 'face_mid_end_e': one(P.FACE_MID_END_E),
 C + 'rim_n': rim_n, C + 'corner_nw': corner(rim_w, P.CORNER_NW, 0), C + 'corner_ne': corner(rim_e, P.CORNER_NE, 0),
 C + 'inner_nw': inner(P.INNER_NW, 0), C + 'inner_ne': inner(P.INNER_NE, 11),
 C + 'inner_sw': corner(rim_w, P.INNER_SW, 0), C + 'inner_se': corner(rim_e, P.INNER_SE, 11), C + 'stair_s_mid': stair_mid,
 C + 'rim_w': rim_w, C + 'rim_e': rim_e,
 C + 'stair_s_top': lambda: stair().crop((0, 0, 64, 16)), C + 'stair_s_foot': lambda: stair().crop((0, 16, 64, 32)),
 C + 'shadow_s': lambda: shadow(P.SHADOW_S, 16, 10, 's', 5), C + 'shadow_e': lambda: shadow(P.SHADOW_E, 6, 16, 'e', 3),
 T + 'court_flags_fill': lambda: strip(P.COURT), T + 'court_flags': court_sheet,
 T + 'prop_temple_shrine': shrine,
 T + 'prop_carved_post': lambda: strip(P.POST, 16, 32),
}
def build(out):
    os.makedirs(out, exist_ok=True)
    for n, f in PIECES.items(): f().save(os.path.join(out, os.path.basename(n) + '.png'))
if __name__ == '__main__': build(sys.argv[1])
