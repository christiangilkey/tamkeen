"""Expand a hand-written .hp plan into a standard plans/*.txt grid. It makes no art decisions.
A .hp file is typed by hand: 'KEY c=#rrggbb', 'SIZE w h', 'OFFSET dx dy', then lines 'y x tokens'.
Tokens are a colour letter (or '.') with an optional repeat count: 'D3' = DDD. Later lines draw over earlier ones;
'.' leaves what is under it; '_' clears the cell to see-through. Usage: python handplan.py in.hp out.txt [preview.png scale]"""
import re, sys

src, out = sys.argv[1], sys.argv[2]
key, W, H, dx, dy, grid = {}, 128, 128, 0, 0, None
for raw in open(src, encoding="utf-8"):
    line = raw.split("#", 1)[0].strip() if not raw.lstrip().startswith("KEY") else raw.strip()
    if not line:
        continue
    p = line.split()
    if p[0] == "KEY":
        for kv in p[1:]:
            c, v = kv.split("=")
            key[c] = v
        continue
    if p[0] == "SIZE":
        W, H = int(p[1]), int(p[2]); continue
    if p[0] == "OFFSET":
        dx, dy = int(p[1]), int(p[2]); continue
    if grid is None:
        grid = [["."] * W for _ in range(H)]
    y, x = int(p[0]) + dy, int(p[1]) + dx
    for ch, n in re.findall(r"([A-Za-z._])(\d*)", "".join(p[2:])):
        for _ in range(int(n or 1)):
            if ch == "_":
                assert 0 <= x < W and 0 <= y < H, (raw, x, y)
                grid[y][x] = "."
            elif ch != ".":
                assert ch in key, (raw, ch)
                assert 0 <= x < W and 0 <= y < H, (raw, x, y)
                grid[y][x] = ch
            x += 1
name = src.replace("\\", "/").split("/")[-1].rsplit(".", 1)[0]
with open(out, "w", encoding="utf-8", newline=chr(10)) as f:
    f.write("# %s\nSIZE %d %d\n" % (name, W, H))
    for c in sorted(key):
        f.write("%s=%s\n" % (c, key[c]))
    for row in grid:
        f.write("".join(row) + "\n")
if len(sys.argv) > 3:
    from PIL import Image
    s = int(sys.argv[4]) if len(sys.argv) > 4 else 4
    im = Image.new("RGBA", (W * 2 + 4, H), (42, 106, 60, 255))
    im.paste((38, 30, 44, 255), (W + 4, 0, W * 2 + 4, H))
    for y in range(H):
        for x in range(W):
            if grid[y][x] != ".":
                v = key[grid[y][x]].lstrip("#")
                c = (int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16), 255)
                im.putpixel((x, y), c); im.putpixel((x + W + 4, y), c)
    im.resize((im.width * s, im.height * s), Image.NEAREST).save(sys.argv[3])
print("ok", sum(c != "." for r in grid for c in r), "pixels")
