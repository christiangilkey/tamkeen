# The draw list for frame i of a strip: the whole frame for i = 0 (with the two anchors), else only what differs from
# frame i-1 (erased pixels as #00000000), for a frame duplicated from the one before (it carries the anchors).
import sys, json
from PIL import Image
s = Image.open('strips/%s.png' % sys.argv[1]).convert('RGBA'); i = int(sys.argv[2])
fr = lambda k: s.crop((32 * k, 0, 32 * k + 32, 32))
def col(p): return '#%02x%02x%02x' % p[:3] if p[3] else None
f = fr(i); A = {(0, 0), (31, 31)}
if i == 0 or (len(sys.argv) > 3 and sys.argv[3] == 'full'):
    px = [{"x": x, "y": y, "color": col(f.getpixel((x, y)))} for y in range(32) for x in range(32) if f.getpixel((x, y))[3]]
    have = {(p["x"], p["y"]) for p in px}
    px = [{"x": a[0], "y": a[1], "color": "#ff00ff"} for a in A if a not in have] + px
else:
    g = fr(i - 1); px = []
    for y in range(32):
        for x in range(32):
            a, b = col(f.getpixel((x, y))), col(g.getpixel((x, y)))
            if (x, y) in A:
                a = a or '#ff00ff'; b = b or '#ff00ff'
            if a != b: px.append({"x": x, "y": y, "color": a or '#00000000'})
print(len(px), file=sys.stderr); print(json.dumps(px, separators=(',', ':')))
