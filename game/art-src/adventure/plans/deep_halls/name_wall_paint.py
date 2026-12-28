# Lays the typed plan in name_wall_plan.py out as two 96x64 pictures (no randomness; every mark is in the plan).
#   python game/art-src/adventure/plans/deep_halls/name_wall_paint.py OUTDIR      (from podcast-studio)
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import name_wall_plan as P
def hx(h): return tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)) + ((255,) if len(h) == 7 else ())
G = Image.open('web/game-art/muffle/glyphs.png').convert('RGBA')
def glyph(k): return {(x, y) for y in range(7) for x in range(7) if G.getpixel((k * 8 + x, y))[3] > 200}

def paint(back):
    tone, col = {}, {}                       # stone tones first, then flat colours over them
    def rows(at, grid):
        for j, r in enumerate(grid):
            for i, c in enumerate(r):
                if c != '.': tone[(at[0] + i, at[1] + j)] = int(c)
    rows(P.BED_AT, P.BED)
    names, lit = {}, set()
    for s in P.STONES:
        face = {(s['x'] + i, s['y'] + j): int(c) for j, r in enumerate(s['rows']) for i, c in enumerate(r) if c != '.'}
        tone.update(face)
        whole = back and s.get('back')
        if whole: lit = set(face)
        for k, gx, w in s['names']:
            for x, y in glyph(k):
                q = (s['x'] + gx + x, s['y'] + 1 + y)
                if whole: names[q] = 1
                elif P.WORN[w][y][x] == '#' and face.get(q, 0) in (4, 2, 3) or w == 0 and q in face:
                    tone[q] = {0: 2, 1: 2, 2: 2, 3: 2}[w] if s['y'] < 45 else 1
    for line in P.CRACKS:
        for x, y in line:
            if (x + 1, y) in tone: tone[(x + 1, y)] = min(6, tone[(x + 1, y)] + 1)
        for x, y in line: tone[(x, y)] = 1
    for x, y, t in P.TOPS: tone[(x, y)] = t
    rows(P.HOLE_AT, P.HOLE)
    rows(P.CAP_AT, P.CAP); rows(P.PIER_L_AT, P.PIER_L); rows(P.PIER_R_AT, P.PIER_R)
    rows(P.STEP_AT, P.STEP)
    for gx, gy in P.GLOWS:
        for j, r in enumerate(P.GLOW):
            for i, c in enumerate(r):
                q = (gx + i, gy + j)
                if c == '+' and tone.get(q) in P.WARM: col[q] = P.WARM[tone[q]]
    if back:
        B = P.BACK
        for q in lit:
            t = tone[q]; col[q] = {1: B['shade'], 2: B['shade'], 3: B['shade'], 4: B['body'], 5: B['fleck'], 6: B['edge']}.get(t, B['body'])
        for x, y in names:
            for dx, dy in ((1, 0), (0, 1)):
                if (x + dx, y + dy) in lit: col[(x + dx, y + dy)] = B['near']
        for x, y in names: col[(x, y)] = B['core'] if y < min(b for a, b in names) + 4 else B['letter']
    def marks(items, cmap):
        for x, y, g in items:
            for j, r in enumerate(g):
                for i, c in enumerate(r):
                    if c != '.' and ((x + i, y + j) in tone): col[(x + i, y + j)] = cmap[c]
    marks(P.WATER, P.WATER_COL); marks(P.MOSS, P.MOSS_COL)
    for j, r in enumerate(P.FALLEN):
        for i, c in enumerate(r):
            if c != '.':
                q = (P.FALLEN_AT[0] + i, P.FALLEN_AT[1] + j); tone[q] = int(c); col.pop(q, None)
    for x, y, k in P.CANDLES:
        for j, r in enumerate(P.CANDLE[k]):
            for i, c in enumerate(r):
                if c != '.': col[(x + i, y + j)] = P.CANDLE_COL[c]
    if back:
        for x, y, c in P.SPARKS: col[(x, y)] = c
    im = Image.new('RGBA', (96, 64))
    for y, (a, b) in P.SHADOW_ROWS.items():
        for x in range(a, b): im.putpixel((x, y), hx(P.SHADOW))
    for (x, y), t in tone.items():
        if 0 <= x < 96 and 0 <= y < 64: im.putpixel((x, y), hx(P.RAMP[t]))
    for (x, y), c in col.items(): im.putpixel((x, y), hx(c))
    for j, r in enumerate(P.PUDDLE):
        for i, c in enumerate(r):
            q = (P.PUDDLE_AT[0] + i, P.PUDDLE_AT[1] + j)
            if c != '.' and q[1] < 64: im.putpixel(q, hx(P.WATER_COL[c]))
    return im
if __name__ == '__main__':
    for k in (0, 1): paint(k).save(os.path.join(sys.argv[1], f'name_wall_{k + 1}.png'))
