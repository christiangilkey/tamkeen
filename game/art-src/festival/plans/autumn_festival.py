"""The Autumn festival's pieces (the owner, 2026-11-28: "Small seasonal festival in the village. That's sick."; mockup
first, prototype `seasons_festival`): hand-designed pixel plans (each part placed on purpose; nothing random). Writes
bunting.txt (48 x 12), lantern.txt (10 x 16) and harvest_table.txt (36 x 26), the plans grid.py reads.

- Bunting: a rope sagging between two posts, seven pennants in the season's colours (orange, gold, red, cream), lit
  from the left; strips join end to end.
- A paper lantern: a gold cap and foot, a round orange paper body with a rib down it, a tassel; it glows at night.
- The harvest table: a trestle table under a cream cloth with an orange stripe and a scalloped hem; on it a pumpkin, a
  basket of apples and a sheaf of wheat tied with twine. The Muffle with the season's order stands behind it.
Palette: the village props' (props_more PLANK, ROOF, GOLD; village_props CANVAS, APPLE, LEAF).
"""
import math
from pathlib import Path

PAL = {
    "K": "#1e120e", "E": "#2e1c14", "e": "#46291a", "p": "#5e3a22", "r": "#7a4e2c", "a": "#966636", "q": "#b28048", "w": "#cc9e62",
    "c": "#e08e58", "C": "#cc6e40", "o": "#b45430", "O": "#9a3e26", "N": "#5c1e18",
    "6": "#fce47c", "7": "#d8aa30", "8": "#b48420", "9": "#8a5c16", "%": "#5e3a0e",
    "A": "#f0604a", "B": "#d0342e", "D": "#6a1420",
    "h": "#f2ece2", "k": "#dcd4cc", "x": "#bcb2b2",
    "g": "#3e6a2e", "G": "#5e8c3a",
}


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h and ch != ".":
            self.g[y][x] = ch

    def rows(self, x0, y0, art):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                self.put(x0 + i, y0 + j, ch)

    def write(self, name):
        lines = [f"# {name} (planned by hand: game/art-src/festival/plans/autumn_festival.py)", f"SIZE {self.w} {self.h}"]
        lines += [f"{k}={v}" for k, v in PAL.items()]
        lines += ["".join(r) for r in self.g]
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


# ---------------------------------------------------------------- the bunting
b = Grid(48, 12)
rope = {x: 1 + round(4 * math.sin(math.pi * x / 47)) for x in range(48)}  # (it sags most in the middle)
FLAGS = [("c", "C", "O"), ("6", "7", "8"), ("A", "B", "D"), ("h", "k", "x")]  # (light, body, shade): orange, gold, red, cream
for k, x0 in enumerate(range(3, 44, 6)):
    lt, bd, dk = FLAGS[k % 4]
    top = max(rope[x] for x in range(x0, x0 + 5)) + 1
    b.rows(x0, top, [lt + bd * 3 + dk, lt + bd * 3 + dk, "." + lt + bd + dk, ".." + dk])
for x in range(48):  # the rope over the pennants' tops, a lighter twist now and then
    b.put(x, rope[x], "a" if x % 5 == 2 else "e")
b.write("bunting")

# ---------------------------------------------------------------- the paper lantern
L = Grid(10, 16)
L.rows(0, 0, [
    "....e.....",
    "....e.....",
    "...%77%...",
    "..%6778%..",
    ".KcCOCoOK.",
    "KcCCOCoOOK",
    "KccCOCoOOK",
    "KcCCOCoOOK",
    "KcCCOCoOOK",
    "KCCCOooOOK",
    ".KCCOoOOK.",
    "..%7788%..",
    "...%78%...",
    "....9.....",
    "...878....",
    "....8.....",
])
L.write("lantern")

# ---------------------------------------------------------------- the harvest table
t = Grid(36, 26)
# the trestle legs and their crossbar, the shadow under the table
for y in range(20, 25):
    for x, ch in ((5, "r"), (6, "p"), (29, "r"), (30, "p")):
        t.put(x, y, ch)
for x in range(7, 29):
    t.put(x, 22, "p")
for x in range(3, 33):
    t.put(x, 25, "E")
# the cloth: a lit top, a cream drape with an orange stripe, a scalloped hem
for y in range(12, 20):
    for x in range(2, 34):
        if x in (2, 33):
            ch = "K"
        elif y == 12:
            ch = "h" if x < 18 else "k"
        elif y in (16, 17):
            ch = "c" if y == 16 else "o"
        else:
            ch = "k" if x < 26 else "x"
        t.put(x, y, ch)
for x in range(2, 34):
    t.put(x, 11, "K")       # the table's top edge behind the cloth
    if (x - 2) % 4 in (0, 1):
        t.put(x, 20, "x")   # the hem's scallops
    t.put(x, 19, "x" if x >= 26 else "k")
# the pumpkin (left): ribbed, lit on the upper left, a curly stem
for y in range(4, 12):
    for x in range(3, 14):
        dx, dy = (x - 8) / 5.2, (y - 8) / 4.2
        d = dx * dx + dy * dy
        if d > 1:
            continue
        if d > 0.78:
            ch = "N"
        elif x in (6, 10):
            ch = "O"                         # the ribs
        elif dx < -0.3 and dy < 0:
            ch = "c"
        elif dx > 0.35:
            ch = "o"
        else:
            ch = "C"
        t.put(x, y, ch)
t.rows(7, 2, ["G.", "gG", ".g"])       # the stem and a curl
# the basket of apples (middle): woven sides, a rim, three apples
for y in range(8, 12):
    for x in range(15 - (11 - y) // 2, 24 + (11 - y) // 2 + 1):
        t.put(x, y, "K" if x in (15 - (11 - y) // 2, 24 + (11 - y) // 2) else ("a" if (x + y) % 2 else "r"))
for x in range(14, 26):
    t.put(x, 7, "q" if x not in (14, 25) else "K")
for (cx, cy) in ((17, 6), (20, 5), (23, 6)):
    t.rows(cx - 1, cy - 1, [".BB.", "BABB", "BBBD", ".DD."])
    t.put(cx, cy - 2, "e")
# the sheaf of wheat (right): six stalks fanning up from a twine tie at its waist, each with a drooping ear, and the
# cut ends flaring out at its foot
TIE = (29, 8)
EARS = [(25, 3), (27, 1), (28, 3), (30, 1), (31, 3), (33, 2)]  # (an ear's top left x, its top row)
for k, (ex, ey) in enumerate(EARS):
    tx, ty = ex + (0 if ex < TIE[0] else 1), ey + 3          # where the stalk meets the ear
    n = max(abs(tx - TIE[0]), abs(ty - TIE[1]))
    for s in range(n + 1):
        t.put(round(TIE[0] + (tx - TIE[0]) * s / n), round(TIE[1] + (ty - TIE[1]) * s / n), "8" if k % 2 else "7")
    t.rows(ex, ey, ["67", "77", "78"] if ex < TIE[0] else ["76", "77", "87"])  # (the ears lean out, lit on the left)
for (fx, fy) in ((27, 11), (28, 10), (29, 11), (30, 10), (31, 11), (29, 10)):
    t.put(fx, fy, "8")                     # the cut ends at its foot
for x in range(28, 31):
    t.put(x, TIE[1], "e")                  # the twine
t.put(29, TIE[1] + 1, "e")
t.write("harvest_table")
print("ok")
