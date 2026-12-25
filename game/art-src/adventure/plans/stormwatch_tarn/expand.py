# Expands a typed plan into a picture, one letter one pixel, frames side by side. It checks the rows; it adds nothing.
# '== n' starts a frame ('== n 48x112' gives its size); '@ x y' starts a small typed patch laid over that frame ('.' leaves
# what is under it). A row may be written start|letters|end: the empty columns before and after are left out, and the end
# column is checked.
#   python expand.py plan.txt OUT.png        (keys.txt holds the letters)
import os, sys
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
KEY = {}
for l in open(os.path.join(D, 'keys.txt')):
    if not l.startswith('#'):
        for w in l.split(): KEY[w[0]] = tuple(int(w[3 + i:5 + i], 16) for i in (0, 2, 4)) + (255,)
KEY['.'] = (0, 0, 0, 0); KEY[','] = (0x2e, 0x22, 0x2f, 110)
size_of = lambda head: [t for t in head.split()[2:3] if t.replace('x', '').isdigit()]      # '== 1 56x56' (else words, no size)
def frames(path):
    out = []; bad = []; w = None
    for l in open(path):
        l = l.rstrip()
        if l.startswith('#') or not l: continue
        if l.startswith('=='):
            size = size_of(l); w = int(size[0].split('x')[0]) if size else None
            out.append([[0, 0, []]])
        elif l.startswith('@'): out[-1].append([int(l.split()[1]), int(l.split()[2]), []])
        else:
            if '|' in l:
                a, body, b = l.split('|')
                if b and int(a) + len(body) - 1 != int(b): bad.append('row %d of frame %d ends at %d, not %s: %s' % (len(out[-1][-1][2]), len(out), int(a) + len(body) - 1, b, l))
                l = ('.' * int(a) + body).ljust(w, '.')
            out[-1][-1][2].append(l)
    if bad: sys.exit(path + '\n  ' + '\n  '.join(bad[:40]))
    return out
def expand(path):
    fr = frames(path); bad = []
    size = size_of(next(l for l in open(path) if l.startswith('==')))
    if size:                                              # (a frame may be patches only, on an empty picture)
        w, h = map(int, size[0].split('x'))
        for f in fr: f[0][2] = f[0][2] or ['.' * w] * h
    else: w, h = len(fr[0][0][2][0]), len(fr[0][0][2])
    im = Image.new('RGBA', (w * len(fr), h))
    for n, f in enumerate(fr):
        for k, (x0, y0, rows) in enumerate(f):
            if k == 0 and len(rows) != h: bad.append('frame %d has %d rows, not %d' % (n + 1, len(rows), h))
            for y, r in enumerate(rows):
                if len(r) != (w if k == 0 else len(rows[0])): bad.append('frame %d part %d row %d is %d wide: %s' % (n + 1, k, y, len(r), r))
                for x, c in enumerate(r):
                    if c not in KEY: bad.append('frame %d row %d unknown letter %r' % (n + 1, y, c))
                    elif c != '.':
                        if not (0 <= x0 + x < w and 0 <= y0 + y < h):
                            if k: bad.append('frame %d part %d runs off the picture' % (n + 1, k))
                        else: im.putpixel((n * w + x0 + x, y0 + y), KEY[c])
    if bad: sys.exit(path + '\n  ' + '\n  '.join(bad[:40]))
    return im
if __name__ == '__main__': im = expand(sys.argv[1]); im.save(sys.argv[2]); print(os.path.basename(sys.argv[1]), im.size)
