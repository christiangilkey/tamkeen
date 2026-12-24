# Expands a hand-typed sprite plan into an image (transport only). Lines, applied in order:
#   SIZE W H            K=#hex ...              colour keys
#   R L y x0-x1 [x0-x1 ...]   fill these hand-typed row spans with letter L
#   OUTLINE             every filled pixel touching an empty one (4 ways) becomes O
#   y x tokens          run-length row: a letter with an optional count; '.' erases
#   y @x1,x2,... L      the letter at each listed x
#   SHIFT dx dy         move everything drawn so far (to centre a flier in its frame)
import re, sys
from PIL import Image
def load(path):
    K = {}; W = H = 0; g = {}
    for line in open(path):
        line = line.split('#', 1)[0].strip() if not line.lstrip().startswith(('K=', 'O=')) and '=#' not in line else line.strip()
        if not line: continue
        p = line.split()
        if p[0] == 'SIZE': W, H = int(p[1]), int(p[2]); continue
        if '=' in p[0]: K.update(dict(t.split('=') for t in p)); continue
        if p[0] == 'R':
            for s in p[3:]:
                a, b = (s.split('-') + [s])[:2]
                for x in range(int(a), int(b) + 1): g[(x, int(p[2]))] = p[1]
            continue
        if p[0] == 'SHIFT':
            dx, dy = int(p[1]), int(p[2]); g = {(x + dx, y + dy): c for (x, y), c in g.items()}; continue
        if p[0] == 'OUTLINE':
            edge = [q for q in g if any((q[0] + dx, q[1] + dy) not in g for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
            for q in edge: g[q] = 'O'
            continue
        y = int(p[0])
        if p[1].startswith('@'):
            for x in p[1][1:].split(','): g[(int(x), y)] = p[2]
            continue
        x = int(p[1])
        for t in p[2:]:
            m = re.fullmatch(r'([A-Za-z.])(\d*)', t)
            for _ in range(int(m.group(2) or 1)):
                if m.group(1) == '.': g.pop((x, y), None)
                else: g[(x, y)] = m.group(1)
                x += 1
    im = Image.new('RGBA', (W, H))
    for (x, y), ch in g.items():
        if 0 <= x < W and 0 <= y < H:
            h = K[ch]; im.putpixel((x, y), tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
        else: print('outside', x, y)
    return im
if __name__ == '__main__':
    im = load(sys.argv[1]); im.save(sys.argv[2]); print(im.getbbox())
