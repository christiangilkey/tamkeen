# Turns plan.py's typed letters into the temple's pictures (transport only). Run from podcast-studio:
#   python game/art-src/adventure/plans/canyon_temple/paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P

def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
COL = {k: hx(v) for k, v in P.KEY.items()}; COL['.'] = (0, 0, 0, 0); COL['S'] = hx(*P.SHADE)
def pic(rows, w, h):
    assert len(rows) == h, (len(rows), h)
    im = Image.new('RGBA', (w, h))
    for y, r in enumerate(rows):
        assert len(r) == w, ('row', y, len(r), r)
        for x, c in enumerate(r): im.putpixel((x, y), COL[c])
    return im
def strip(ims):
    out = Image.new('RGBA', (sum(i.width for i in ims), ims[0].height)); x = 0
    for i in ims: out.paste(i, (x, 0)); x += i.width
    return out

def top(): return strip([pic(t, 16, 16) for t in P.TOP])
def rim_w():
    slab = P.TOP[0] + P.TOP[1]
    return pic([e + r[6:] for e, r in zip(P.RIM_W_EDGE, slab)], 16, 32)
def stair(): return pic([a + ''.join(t) + b for a, t, b in zip(P.KERB_W, P.TREADS, P.KERB_E)], 64, 16)
def shadow_s():
    im = Image.new('RGBA', (16, 10))
    for y, a in enumerate(P.SHADOW_S):
        for x in range(16):
            if y < P.SHADOW_SOLID or (x + y) % 2 == 0: im.putpixel((x, y), hx(P.SHADOW, a))
    return im
def shadow_e():
    im = Image.new('RGBA', (6, 16))
    for x, a in enumerate(P.SHADOW_E):
        for y in range(16):
            if x < P.SHADOW_SOLID or (x + y) % 2 == 0: im.putpixel((x, y), hx(P.SHADOW, a))
    return im
def court_sheet():
    """The 16 corner tiles (NW 1, NE 2, SW 4, SE 8): the flags of the fill, cut square, with the typed worn edges."""
    sheet = Image.new('RGBA', (64, 64))
    for m in range(1, 16):
        src = pic(P.COURT[m % 3], 16, 16); im = Image.new('RGBA', (16, 16))
        on = lambda x, y: bool(m & (1 << ((x > 7) + 2 * (y > 7))))
        worn = lambda x, y: ((y > 7 and not on(x, 7) and y - 8 < P.WORN['n'][x]) or (y < 8 and not on(x, 8) and 7 - y < P.WORN['s'][x])
                             or (x > 7 and not on(7, y) and x - 8 < P.WORN['w'][y]) or (x < 8 and not on(8, y) and 7 - x < P.WORN['e'][y]))
        solid = lambda x, y: on(min(max(x, 0), 15), min(max(y, 0), 15)) and not (0 <= x < 16 and 0 <= y < 16 and worn(x, y))
        for y in range(16):
            for x in range(16):
                if not solid(x, y): continue
                c = src.getpixel((x, y))
                if not solid(x, y + 1) or not solid(x + 1, y): c = COL[P.DARK_EDGE[(x + y) % 8]]
                elif not solid(x, y - 1) or not solid(x - 1, y): c = COL[P.LIT_EDGE[(x + y) % 8]]
                im.putpixel((x, y), c)
        sheet.paste(im, ((m % 4) * 16, (m // 4) * 16))
    return sheet

PIECES = {
 'adventure/cliffs/temple_top': top, 'adventure/cliffs/temple_face': lambda: strip([pic(f, 16, 16) for f in P.FACE]),
 'adventure/cliffs/temple_face_end_w': lambda: pic(P.FACE_END_W, 16, 16),
 'adventure/cliffs/temple_face_end_e': lambda: pic(P.FACE_END_E, 16, 16),
 'adventure/cliffs/temple_rim_w': rim_w, 'adventure/cliffs/temple_stair_s': stair,
 'adventure/cliffs/temple_stair_side_w': lambda: pic(P.STAIR_SIDE_W, 16, 16),
 'adventure/cliffs/temple_stair_side_e': lambda: pic(P.STAIR_SIDE_E, 16, 16),
 'adventure/cliffs/temple_shadow_s': shadow_s, 'adventure/cliffs/temple_shadow_e': shadow_e,
 'battle/terrain/court_flags_fill': lambda: strip([pic(t, 16, 16) for t in P.COURT]),
 'battle/terrain/court_flags': court_sheet,
 'battle/terrain/prop_carved_post': lambda: strip([pic(t, 16, 32) for t in P.POST]),
}
def build(out):
    os.makedirs(out, exist_ok=True)
    for n, f in PIECES.items(): f().save(os.path.join(out, os.path.basename(n) + '.png'))
if __name__ == '__main__': build(sys.argv[1])
