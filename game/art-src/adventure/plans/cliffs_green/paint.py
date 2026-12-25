# Turns the hand-typed plans (<set>.txt, edges.txt) into the hill tile pictures: letters to colours, nothing else.
# Run from podcast-studio:
#   python game/art-src/adventure/plans/cliffs_green/paint.py OUTDIR [set ...]
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan as P

TERRAIN = 'web/game-art/battle/terrain/'
CLEAR, SHADOW = (0, 0, 0, 0), (0x2e, 0x22, 0x2f, 102)
SIZE = dict(top=(64, 16), grain=(64, 16), face=(64, 16), face_top=(64, 16), face_mid=(64, 16), face_foot=(64, 16), rim_n=(32, 16), rim_w=(16, 32),
            rim_e=(16, 32), ramp_s=(32, 16), ramp_n=(32, 16), ramp_w=(16, 32), ramp_e=(16, 32), ramp_s_top=(32, 16),
            ramp_s_mid=(32, 16), ramp_s_foot=(32, 16), shadow_s=(16, 10), shadow_e=(6, 16))     # all others 16 x 16
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

def typed(name):
    """{piece: rows} of a plan file, checked against the pieces' sizes."""
    out, at = {}, None
    for n, line in enumerate(open(os.path.join(HERE, name + '.txt'), encoding='utf8'), 1):
        line = line.strip()
        if not line or line[0] == '#': continue
        if line[0] == '[': at = line[1:-1]; out[at] = []; continue
        row = line.replace(' ', ''); w = SIZE.get(at, (16, 16))[0]
        assert len(row) == w, '%s.txt line %d (%s): %d letters, not %d' % (name, n, at, len(row), w)
        out[at].append(row)
    for k, rows in out.items(): assert len(rows) == SIZE.get(k, (16, 16))[1], (name, k, len(rows))
    return out

class Set:
    def __init__(self, name):
        s = P.SETS[name]
        self.name = name
        self.col = {str(i): hx(c) for i, c in enumerate(s['ramp'])}
        for part in ('grass', 'root', 'stone', 'path'): self.col.update({k: hx(c) for k, c in s[part].items()})
        self.col.update({'.': CLEAR, 's': SHADOW})
        self.rows = {**typed('edges'), **typed(name)}
        self.grain = self.rows.pop('grain') if s.get('grain') else self.rows.pop('grain') and None
        self.top = Image.new('RGBA', (64, 16))
        if 'top' in s:                                           # a top typed by hand
            for y, r in enumerate(self.rows.pop('top')):
                for x, ch in enumerate(r): self.top.putpixel((x, y), hx(s['top'][ch]))
            return
        src = Image.open(TERRAIN + s['fill']).convert('RGBA')    # or the level's own ground, recoloured by `topmap`
        for y in range(16):
            for x in range(64):
                k = '#%02x%02x%02x' % src.getpixel((x, y))[:3]
                self.top.putpixel((x, y), hx(s['topmap'].get(k, k)))
    def draw(self, rows, v, still):
        w, h = len(rows[0]), len(rows)
        im = Image.new('RGBA', (w, h))
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch == '4' and self.grain and not still:       # the typed flecks, on the rock's body tone only
                    ch = {'-': '3', '+': '5'}.get(self.grain[y % 16][x], ch)
                k = (v + x // 16 + y // 16) % 4                  # the top's own ground, variant by variant
                im.putpixel((x, y), self.top.getpixel((k * 16 + x % 16, y % 16)) if ch == '*' else self.col[ch])
        return im
    def all(self):
        out = {n: self.draw(r, i % 4, 'ramp' in n or 'rim' in n) for i, (n, r) in enumerate(sorted(self.rows.items()))}
        out['top'], out['top_tint'] = self.top, self.top.crop((0, 0, 16, 16))
        return out

if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:] or P.SETS:
        for k, im in Set(n).all().items(): im.save(os.path.join(sys.argv[1], '%s_%s.png' % (n, k)))
