# Expand a hand-typed segment plan into a PNG. Transport only.
# Lines: "y x:letters x:letters ..." ('.' inside a string leaves the pixel as it is, '_' erases it);
# later lines draw over earlier ones. "K a=#hex b=#hex" lines set the colour keys. "OUTLINE" puts the
# outline colour (key O) on every empty pixel that touches the drawing (4 neighbours), outside only.
import sys
from PIL import Image
def load(path, W=57, H=57):
    K, g = {}, {}
    for line in open(path):
        line = line.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#'): continue
        t = line.split()
        if t[0] == 'K': K.update(dict(s.split('=') for s in t[1:])); continue
        if t[0] == 'SIZE': W, H = int(t[1]), int(t[2]); continue
        if t[0] == 'OUTLINE':
            for (x, y) in list(g):
                for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if q not in g and 0 <= q[0] < W and 0 <= q[1] < H: g[q] = 'O'
            continue
        y = int(t[0])
        for seg in t[1:]:
            x, s = seg.split(':', 1); x = int(x)
            for i, ch in enumerate(s):
                if ch == '.': continue
                if ch == '_': g.pop((x + i, y), None)
                else: g[(x + i, y)] = ch
    im = Image.new('RGBA', (W, H))
    for (x, y), ch in g.items():
        if 0 <= x < W and 0 <= y < H:
            h = K[ch]; im.putpixel((x, y), tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255 if len(h) == 7 else int(h[7:9], 16),))
    return im
if __name__ == '__main__':
    im = load(sys.argv[1]); im.save(sys.argv[2]); print(im.getbbox())
