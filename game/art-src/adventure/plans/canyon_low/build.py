# The low ledge set (brief b3): expands the hand-typed ramps.txt into a sheet, and cuts the one-tile-high face and its
# ends out of the tall wall's own sheets (rows 0-9 of the top row type, rows 10-15 of the foot), so a ledge is a step
# of the same rock. Transport only: nothing here invents pixels. Run from podcast-studio:
#   python game/art-src/adventure/plans/canyon_low/build.py SHEETDIR OUTDIR
# SHEETDIR holds canyon_tall_face.png and canyon_tall_face_ends.png (normally web/game-art/adventure/cliffs).
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
RAMP = ['#2e222f', '#45293f', '#6e2727', '#7a3045', '#9e4539', '#b33831', '#cd683d', '#e6904e', '#fbb954', '#fca790',
        '#fdcbb0']
TINT = '#fbb954'
TINT_A = {'a': 0x22, 'b': 0x2e, 'c': 0x3a}
# shadows on the floor below a ledge, #45293f: alpha per row (south, 10 rows) or per column (east, 6 columns);
# solid for the first rows, dithered after
SHADOW_S = [140, 118, 98, 80, 62, 48, 34, 22, 12, 6]
SHADOW_E = [104, 76, 50, 30, 14, 6]
SHADOW_SOLID = 2
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def pieces():
    out, cur = {}, None
    for line in open(os.path.join(HERE, 'ramps.txt')):
        line = line.rstrip('\n')
        if not line or line.startswith('#'): continue
        t = line.split()
        if t[0] in ('PIECE', 'TINT'):
            cur = 'top_tint' if t[0] == 'TINT' else t[1]
            x, y = (int(t[1]), int(t[2])) if t[0] == 'TINT' else (int(t[2]), int(t[3]))
            out[cur] = (x, y, []); continue
        out[cur][2].append(line.replace(' ', ''))
    return out

def ramp_sheet():
    im = Image.new('RGBA', (64, 48))
    for name, (x0, y0, rows) in pieces().items():
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if name == 'top_tint': im.putpixel((x0 + x, y0 + y), hx(TINT) + (TINT_A[ch],))
                elif ch != '.': im.putpixel((x0 + x, y0 + y), hx(RAMP[int(ch, 16)]) + (255,))
    return im

def one_high(src):
    s = Image.open(src).convert('RGBA'); w = s.size[0]
    im = Image.new('RGBA', (w, 16)); im.paste(s.crop((0, 0, w, 10)), (0, 0)); im.paste(s.crop((0, 42, w, 48)), (0, 10))
    return im

def shadows():
    s = Image.new('RGBA', (16, len(SHADOW_S)))
    for y, a in enumerate(SHADOW_S):
        for x in range(16):
            if y < SHADOW_SOLID or (x + y) % 2 == 0: s.putpixel((x, y), hx('#45293f') + (a,))
    e = Image.new('RGBA', (len(SHADOW_E), 16))
    for x, a in enumerate(SHADOW_E):
        for y in range(16):
            if x < SHADOW_SOLID or (x + y) % 2 == 0: e.putpixel((x, y), hx('#45293f') + (a,))
    return s, e

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    ramp_sheet().save(os.path.join(out, 'canyon_ramps.png'))
    one_high(os.path.join(src, 'canyon_tall_face.png')).save(os.path.join(out, 'canyon_face.png'))
    one_high(os.path.join(src, 'canyon_tall_face_ends.png')).save(os.path.join(out, 'canyon_face_ends.png'))
    s, e = shadows(); s.save(os.path.join(out, 'canyon_shadow_s.png')); e.save(os.path.join(out, 'canyon_shadow_e.png'))
    print('ok')
