# Cave mouths (brief b4): expands the hand-typed plan files in this folder into sheets. Transport only: every pixel
# comes from the plans. Run from podcast-studio:
#   python game/art-src/adventure/plans/cave_mouth/build.py OUTDIR
# Each plan file holds "K letter #hex[aa]" colours and "PIECE name x y" pieces (one line per row, '.' left clear).
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
SHEETS = {'mouths.txt': ('cave_mouth.png', 96, 32, 32), 'fog.txt': ('cave_mouth_fog.png', 128, 32, 32),
          'cue.txt': ('cave_mouth_cue.png', 64, 16, 16)}

def read(fn):
    keys, out, cur = {}, {}, None
    for n, line in enumerate(open(os.path.join(HERE, fn)), 1):
        line = line.rstrip('\n')
        if not line or line.startswith('#'): continue
        t = line.split()
        if t[0] == 'K':
            h = t[2]; keys[t[1]] = tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)); continue
        if t[0] == 'PIECE':
            cur = t[1]; out[cur] = (int(t[2]), int(t[3]), []); continue
        out[cur][2].append((n, line))
    return keys, out

def sheet(fn):
    name, w, h, cell = SHEETS[fn]
    keys, pieces = read(fn)
    im = Image.new('RGBA', (w, h))
    for pname, (x0, y0, rows) in pieces.items():
        assert len(rows) == cell, f'{fn} {pname}: {len(rows)} rows, want {cell}'
        for y, (n, r) in enumerate(rows):
            assert len(r) == cell, f'{fn} line {n} ({pname} row {y}): {len(r)} wide, want {cell}'
            for x, ch in enumerate(r):
                if ch == '.': continue
                c = keys[ch]
                im.putpixel((x0 + x, y0 + y), c if len(c) == 4 else c + (255,))
    return name, im

if __name__ == '__main__':
    for fn in SHEETS:
        if os.path.exists(os.path.join(HERE, fn)):
            name, im = sheet(fn)
            im.save(os.path.join(sys.argv[1], name))
            print('ok', name)
