# Turns the hand-typed plan in plan.py into the hill tile pictures (letters to colours, nothing else). Run from podcast-studio:
#   python game/art-src/adventure/plans/cliffs_green/paint.py OUTDIR [set ...]
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P

TERRAIN = 'web/game-art/battle/terrain/'
CLEAR = (0, 0, 0, 0)
SHADOW = (0x2e, 0x22, 0x2f, 102)                     # #2e222f at 40%
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def key(p): return '#%02x%02x%02x' % p[:3]

class Set:
    def __init__(self, name):
        self.name, self.s = name, P.SETS[name]
        self.ramp = [hx(c) for c in self.s['ramp']]
        self.col = {str(i): c for i, c in enumerate(self.ramp)}
        for part in ('grass', 'root', 'path'): self.col.update({k: hx(c) for k, c in self.s.get(part, {}).items()})
        self.stone = {k: hx(c) for k, c in self.s['stone'].items()}
        src = Image.open(TERRAIN + self.s['fill']).convert('RGBA')
        self.top = Image.new('RGBA', (64, 16))
        for y in range(16):
            for x in range(64):
                k = key(src.getpixel((x, y)))
                self.top.putpixel((x, y), hx(self.s['topmap'].get(k, k)))
    def ground(self, w, h, v=0):
        im = Image.new('RGBA', (w, h))
        for y in range(0, h, 16):
            for x in range(0, w, 16):
                k = (v + x // 16 + y // 16) % 4
                im.paste(self.top.crop((k * 16, 0, k * 16 + 16, 16)), (x, y))
        return im

    def typed(self, rows, v=0):
        w, h = len(rows[0]), len(rows)
        im = self.ground(w, h, v)
        for y, r in enumerate(rows):
            assert len(r) == w, (self.name, y, len(r), w)
            for x, ch in enumerate(r):
                if ch == '*': continue
                im.putpixel((x, y), CLEAR if ch == '.' else SHADOW if ch == 's' else self.col[ch] if ch in self.col
                            else self.stone[ch.lower() if ch != 'S' else ch])
        return im

    def strip(self, tiles, v):
        """Tiles typed one by one, laid side by side; rows not typed are the top's ground."""
        im = Image.new('RGBA', (16 * len(tiles), 16))
        for k, rows in enumerate(tiles):
            im.paste(self.typed(rows + ['*' * 16] * (16 - len(rows)), v + k), (16 * k, 0))
        return im
    def shadows(self):
        s, e = Image.new('RGBA', (16, 10)), Image.new('RGBA', (6, 16))
        for y, r in enumerate(P.SHADOW_S):
            for x, ch in enumerate(r):
                if ch == 's': s.putpixel((x, y), SHADOW)
        for y, r in enumerate(P.SHADOW_E):
            for x, ch in enumerate(r):
                if ch == 's': e.putpixel((x, y), SHADOW)
        return s, e

    def all(self):
        out = dict(face=self.strip(P.FACE, 0), rim_n=self.strip(P.RIM_N, 2),
                   rim_w=self.typed([r.ljust(16, '*') for r in P.RIM_W], 1),
                   rim_e=self.typed([r.rjust(16, '*') for r in P.RIM_E], 3))
        for v, (n, rows) in enumerate(P.CORNERS.items()): out[n] = self.typed(rows, v)
        for n in ('ramp_s', 'ramp_n', 'ramp_w', 'ramp_e'):
            if hasattr(P, n.upper()): out[n] = self.typed(getattr(P, n.upper()), 1)
        run = lambda rows: [r.replace(' ', '') for r in rows]             # (the runs of a row, joined)
        for n in ('top', 'mid', 'foot'):
            out['face_' + n] = self.typed(run(getattr(P, 'TALL_' + n.upper())))
            out['ramp_s_' + n] = self.typed(run(getattr(P, 'RAMP_' + n.upper())), 1)
        for n, rows in P.TALL_ENDS.items(): out[n] = self.typed(rows.split(), 2)
        out['shadow_s'], out['shadow_e'] = self.shadows()
        out['top_tint'] = self.top.crop((0, 0, 16, 16)); out['top'] = self.top
        return out

if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:] or P.SETS:
        for k, im in Set(n).all().items(): im.save(os.path.join(sys.argv[1], '%s_%s.png' % (n, k)))
