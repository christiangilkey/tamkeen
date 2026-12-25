# Prints one frame of a strip as a draw_pixels list (with the two anchors that make the MCP take true coordinates).
import sys, json
from PIL import Image
s = Image.open('strips/%s.png' % sys.argv[1]).convert('RGBA'); i = int(sys.argv[2])
f = s.crop((32 * i, 0, 32 * i + 32, 32))
px = [{"x": x, "y": y, "color": '#%02x%02x%02x' % f.getpixel((x, y))[:3]} for y in range(32) for x in range(32) if f.getpixel((x, y))[3]]
have = {(p["x"], p["y"]) for p in px}
for a in ((0, 0), (31, 31)):
    if a not in have: px.insert(0, {"x": a[0], "y": a[1], "color": "#ff00ff"})
print(len(px), file=sys.stderr)
print(json.dumps(px, separators=(',', ':')))
