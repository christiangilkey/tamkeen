# red_earth_pale v2: the rust base (no new colour); the patch is made of denser orange and straw flecks.
# Fill: each tile lays three of the hand-typed PALE tiles over each other (as typed, mirrored, flipped) for density.
# Sheet: inside dirt.png's edge shapes the same marks, thinning out toward the edge; past the edge loose flecks
# where a hand-typed pattern with uneven gaps says ('+' one fleck, '*' two).
import json
from PIL import Image
from red_earth_tiles import PALE, EARTH
T = [t.split("\n") for t in PALE]
def mir(t): return [r[::-1] for r in t]
def flp(t): return t[::-1]
def rol(t, a, b): return ["".join(t[(y + b) % 16][(x + a) % 16] for x in range(16)) for y in range(16)]
def trn(t): return ["".join(t[y][x] for y in range(16)) for x in range(16)]
def lay(*ts):
    out = [["."] * 16 for _ in range(16)]
    for t in ts:
        for y in range(16):
            for x in range(16):
                if t[y][x] != ".": out[y][x] = t[y][x]
    return ["".join(r) for r in out]
FILL = [lay(T[0], rol(trn(T[2]), 8, 7)), lay(T[1], rol(mir(T[0]), 7, 8)), lay(T[2], rol(flp(T[1]), 8, 9)), lay(T[3], rol(trn(T[0]), 9, 8))]
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
f = Image.new("RGBA", (64, 16))
for i, t in enumerate(FILL):
    for y in range(16):
        for x in range(16): f.putpixel((i * 16 + x, y), rgb(EARTH[t[y][x]]))
f.save("pale2_fill_check.png")
PATTERN = "..+...*.+....+..*.+...+..*....+.+..*..+...+.*....+..+.*.."
m = Image.open("C:/Users/chris/Documents/arabic-tts/podcast-studio/web/game-art/battle/terrain/dirt.png").convert("RGBA")
solid = {(x, y) for x in range(64) for y in range(64) if m.getpixel((x, y))[3]}
def inner(x, y): return 1 <= x % 16 <= 14 and 1 <= y % 16 <= 14
def same(a, b): return a[0] // 16 == b[0] // 16 and a[1] // 16 == b[1] // 16
def dist(x, y):
    for r in (1, 2, 3):
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                q = (x + dx, y + dy)
                if same(q, (x, y)) and 0 <= q[0] < 64 and 0 <= q[1] < 64 and q not in solid and inner(*q): return r
    return 9
img = Image.new("RGBA", (64, 64)); k = 0; flecks = []
for (x, y) in solid:
    t = FILL[((y // 16) * 4 + x // 16) % 4]; c = t[y % 16][x % 16]; d = dist(x, y)
    if c != "." and (d == 1 or d == 2 and (x + y) % 2): c = "."
    img.putpixel((x, y), rgb(EARTH[c]))
for cell in range(1, 15):
    cx, cy = (cell % 4) * 16, (cell // 4) * 16
    for y in range(cy, cy + 16):
        for x in range(cx, cx + 16):
            if (x, y) not in solid or not inner(x, y): continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q not in solid and inner(*q) and same(q, (x, y)):
                    ch = PATTERN[k % len(PATTERN)]; k += 1
                    if ch in "+*":
                        p = (x + 2 * dx, y + 2 * dy); pts = [p] + ([(p[0] + abs(dy), p[1] + abs(dx))] if ch == "*" else [])
                        if all(r not in solid and inner(*r) and same(r, (x, y)) for r in pts):
                            for i, r in enumerate(pts): img.putpixel(r, rgb("#cd683d" if (r[0] + i) % 3 else "#e6904e"))
                    break
img.save("pale2_sheet_check.png")
