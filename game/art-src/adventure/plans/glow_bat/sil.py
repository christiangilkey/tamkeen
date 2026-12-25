# Expand a hand-typed half silhouette (mirrored) and show it as plain black at 1x and 10x. Check only.
import sys
from PIL import Image
def load(path, mirror=True, W=32):
    pts = set()
    for line in open(path):
        line = line.split('#')[0].strip()
        if not line: continue
        y, spans = line.split(':')
        for s in spans.split():
            a, b = (s.split('-') + [s])[:2]
            for x in range(int(a), int(b) + 1):
                pts.add((x, int(y)))
                if mirror: pts.add((W - 1 - x, int(y)))
    return pts
if __name__ == '__main__':
    pts = load(sys.argv[1], sys.argv[3] != 'nomirror' if len(sys.argv) > 3 else True)
    im = Image.new('RGBA', (32, 32))
    for p in pts: im.putpixel(p, (0, 0, 0, 255))
    im.save(sys.argv[2])
    o = Image.new('RGB', (32 * 10 + 40 + 64, 330), (200, 205, 215))
    o.paste(im.resize((320, 320), 0), (5, 5), im.resize((320, 320), 0))
    o.paste(im, (340, 20), im); o.paste(im.resize((64, 64), 0), (340, 70), im.resize((64, 64), 0))
    o.save(sys.argv[2].replace('.png', '_view.png'))
