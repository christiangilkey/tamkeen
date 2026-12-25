# Places keep_plan.py's typed grids, one PNG per Aseprite layer (shadow, outline, stone, details) plus the whole, for checking
# the .aseprite export against. It draws no shapes of its own but the 1 px outline round the finished silhouette.
# Run from the repo root: python .../keep_paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import keep_plan as P
W, H = 64, 112
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
class Layer(dict):
    def put(s, x, y, c):
        if 0 <= x < W and 0 <= y < H: s[(x, y)] = c
    def stamp(s, at, cmap={}):
        x0, y0, rows = at
        assert len({len(r) for r in rows}) == 1, (at[:2], [len(r) for r in rows])
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': s.put(x0 + i, y0 + j, cmap[ch] if ch in cmap else P.S[int(ch)])
def build():
    st, de = Layer(), Layer()
    for g in (P.DECK, P.WALL, P.PARAPET): st.stamp(g)
    for x, y, t in P.CHIPS: st.put(x, y, P.S[t])
    for x, y, c in P.WARM: st.put(x, y, c)
    st.stamp(P.BEAM, P.BEAMC); st.stamp(P.TURRET); st.stamp(P.ROOF, P.ROOFC)
    de.stamp(P.WINDOW, P.WINC); de.stamp(P.POLE, P.POLEC); de.stamp(P.FLAG, P.V)
    for x, y in P.SLITS: de.stamp((x, y, P.SLIT), {'e': '#8fd3ff'})
    de.stamp(P.BANNER, P.V); de.stamp(P.IVY, P.MOSS); de.stamp(P.FOOTMOSS, P.MOSS); de.stamp(P.GATE, P.GATEC)
    for x, y, c in P.GLOW: st.put(x, y, c)
    for x, y in P.TORCHES: de.stamp((x, y, P.TORCH), P.TORCHC)
    de.stamp(P.JARS, P.JARC)
    for s in P.STONES: de.stamp(s)
    ol = Layer(); solid = set(st) | set(de)
    for x, y in solid:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in solid: ol.put(q[0], q[1], P.OUTLINE)
    sh = Image.new('RGBA', (W, H))
    for y, (a, b) in P.SHADOW['rows'].items():
        for x in range(a, b + 1): sh.putpixel((x, y), hx(P.SHADOW['color'], P.SHADOW['alpha']))
    out = {'shadow': sh}
    for n, l in (('outline', ol), ('stone', st), ('details', de)):
        out[n] = Image.new('RGBA', (W, H))
        for q, c in l.items(): out[n].putpixel(q, hx(c))
    out['whole'] = Image.new('RGBA', (W, H))
    for n in ('shadow', 'outline', 'stone', 'details'): out['whole'].alpha_composite(out[n])
    return out
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n, im in build().items(): im.save(os.path.join(sys.argv[1], 'keep_%s.png' % n))
