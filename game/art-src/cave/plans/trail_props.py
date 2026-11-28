"""The trail's new props, planned by hand (spans and details set here one by one; the outline is the pixels on the
shape's edge, as Aseprite's outline would put it; nothing random):
  waystone   16 x 32  a small standing stone along the trail with one glowing sign of the Muffles' script (a ring
                      round a lit eye) and three dots under it, moss at its foot, its shadow. Two frames: lit, and
                      unlit (waystone_unlit.txt), where the sign and the dots are only carved: dark grooves, the eye a
                      carved disc a shade darker than the face, no halo (the trail's stones light one by one as the
                      Wellspring Glyph's chapters are reached)
  cave_mouth 64 x 48  the way into the Wellspring cave: three boulders heaped together, each lit from its upper left,
                      dark crevices between them, moss on each and hanging down, an arch of cut stones round a dark opening, the keystone carved with a glowing
                      sign, and deep inside the blue light of the glyph pooling on the floor
The outside uses the village rocks' warm greys (props.py ROCK), moss (props.py MOSS); the glow is the glyph skin's.
Writes waystone.txt and cave_mouth.txt (the plans grid.py reads).
"""
from pathlib import Path

PAL = {"K": "#120c18", "a": "#241c2c", "b": "#342a3c", "c": "#463a4e", "d": "#5a4c60", "e": "#706070", "f": "#8a7a86",
       "g": "#a8989e", "h": "#c8b8b4", "S": "#16111e",
       "n": "#24442a", "m": "#33602e", "M": "#4a7c34", "N": "#6a9a40", "P": "#7db756",
       "G": "#4f6f99", "C": "#86fcff", "W": "#e8ffff", "o": "#0c0a14", "u": "#14203a", "v": "#1e3a5a", "x": "#2b8fb3"}


def outline(g, shape):
    H, W = len(g), len(g[0])
    for y in range(H):
        for x in range(W):
            if shape[y][x] and any(not (0 <= x + dx < W and 0 <= y + dy < H) or not shape[y + dy][x + dx]
                                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = "K"


def waystone(lit=True):
    W, H = 16, 32
    g = [["."] * W for _ in range(H)]
    shape = [[False] * W for _ in range(H)]
    spans = {3: (6, 9), 4: (5, 10), 5: (4, 11), 6: (4, 11)}
    spans.update({y: (3, 12) for y in range(7, 29)})
    for y, (a, b) in spans.items():
        for x in range(a, b + 1):
            shape[y][x] = True
            k = x - a
            g[y][x] = "g" if k == 1 else "f" if k == 2 else "c" if x == b - 1 else "d" if x == b - 2 else "e"
        if y <= 5:  # the cap catches the light
            for x in range(a + 1, b - 1):
                g[y][x] = "h" if x < (a + b) / 2 + 1 else "g"
    outline(g, shape)
    # the sign (a ring round a lit eye, 5 x 5 at 5, 10) and its halo on the stone
    # unlit: the ring and the dots are dark grooves (b), the eye and the ring's inside one carved disc a shade darker
    # than the face (d, its eye c), and no halo on the stone
    ring, inside, eye = ("C", "G", "W") if lit else ("b", "d", "c")
    for j, row in enumerate([".CCC.", "C...C", "C.W.C", "C...C", ".CCC."]):
        for i, ch in enumerate(row):
            g[10 + j][5 + i] = {"C": ring, "W": eye}[ch] if ch != "." else (inside if 0 < i < 4 and 0 < j < 4 else g[10 + j][5 + i])
    if lit:
        for (x, y) in ((6, 9), (7, 9), (8, 9), (6, 15), (7, 15), (8, 15), (4, 11), (4, 12), (4, 13), (10, 11), (10, 12), (10, 13)):
            g[y][x] = "G"
    for (x, y) in ((7, 18), (6, 20), (8, 20)):  # three dots under it
        g[y][x] = ring
    for (x, y) in ((9, 7), (10, 8), (5, 23), (6, 23)):  # a chip, a crack
        g[y][x] = "c"
    # moss at its foot (and up its shaded side a little)
    for (x, y, ch) in ((4, 26, "M"), (5, 26, "N"), (4, 27, "m"), (5, 27, "M"), (6, 27, "N"), (7, 27, "M"), (8, 28, "m"),
                       (11, 25, "m"), (11, 26, "M"), (10, 27, "m"), (11, 27, "m"), (4, 25, "N")):
        g[y][x] = ch
    for x in range(2, 14):  # its shadow
        g[29][x] = "S" if 3 <= x <= 12 else g[29][x]
    for x in range(4, 12):
        g[30][x] = "S"
    return g


def cave_mouth():
    W, H = 64, 48
    g = [["."] * W for _ in range(H)]
    shape = [[False] * W for _ in range(H)]
    # the outcrop: three boulders heaped together (hand-set: centre, half-width, half-height), on a base of rock
    lumps = [(15, 17, 13, 12), (32, 14, 16, 12), (49, 19, 13, 11)]
    def lump_of(x, y):
        for k, (cx, cy, rx, ry) in enumerate(lumps):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                return k
        return None
    for y in range(2, 46):
        for x in range(1, 63):
            k = lump_of(x, y)
            base = 24 <= y <= 45 and 2 <= x <= 61 - (1 if y >= 44 else 0)
            if k is None and not base:
                continue
            shape[y][x] = True
            if k is not None:  # each boulder lit from its own upper left, darker to its lower right
                cx, cy, rx, ry = lumps[k]
                t = ((x - cx) / rx + (y - cy) / ry) / 2  # -1 lit .. 1 dark
                g[y][x] = "h" if t < -0.55 else "g" if t < -0.3 else "f" if t < 0 else "e" if t < 0.3 else "d" if t < 0.55 else "c"
            else:
                g[y][x] = "e" if x < 20 else "d" if x < 44 else "c"
    # the crevices where the boulders meet, dark, with a lit lip
    for (x, y) in ((24, 12), (24, 13), (25, 14), (25, 15), (24, 16), (25, 17), (24, 18), (40, 15), (41, 16), (40, 17),
                   (41, 18), (41, 19), (42, 20), (41, 21)):
        g[y][x] = "b"
        if g[y][x - 1] not in "b.":
            g[y][x - 1] = "g"
    # a few cracks and chips
    for (x, y) in ((9, 22), (10, 23), (10, 24), (55, 23), (56, 24), (54, 30), (8, 36), (9, 37), (51, 39)):
        g[y][x] = "c"
    outline(g, shape)
    # moss caps on each boulder, and moss hanging down
    for (cx, cy, rx, ry) in lumps:
        top = cy - ry
        for dy in range(0, 4):
            half = int(rx * (0.35 + 0.18 * dy))
            for x in range(cx - half, cx + half + 1):
                y = top + dy + (1 if abs(x - cx) > rx * 0.3 else 0)
                if 0 <= y < H and shape[y][x] and g[y][x] != "K":
                    g[y][x] = "P" if dy == 0 and x < cx else "N" if dy <= 1 else "M"
    for (x, y0, n) in ((10, 9, 3), (14, 8, 4), (27, 5, 3), (31, 5, 5), (37, 6, 2), (46, 11, 4), (51, 11, 2)):
        for k in range(n):
            if g[y0 + k][x] != "K":
                g[y0 + k][x] = "M" if k < n - 1 else "m"
    # the opening: an arch (x 22..41), dark inside, the glyph's blue light pooling deep in on the floor
    hole = {}
    for y in range(20, 46):
        if y < 30:
            half = int(round((100 - (30 - y) ** 2) ** 0.5)) if (30 - y) <= 10 else 0
            hole[y] = (32 - half, 31 + half)
        else:
            hole[y] = (22, 41)
    for y, (a, b) in hole.items():
        for x in range(a, b + 1):
            g[y][x] = "o"
    for (x0, x1, y) in ((27, 36, 41), (25, 38, 42), (24, 39, 43), (23, 40, 44), (22, 41, 45)):
        for x in range(x0, x1 + 1):
            g[y][x] = "u"
    for (x0, x1, y) in ((29, 34, 43), (27, 36, 44), (26, 37, 45)):
        for x in range(x0, x1 + 1):
            g[y][x] = "v"
    for (x, y) in ((31, 45), (32, 45), (30, 44), (33, 44), (31, 43)):
        g[y][x] = "x"
    g[45][32] = "C"
    # the arch of cut stones round it: 3 wide, alternating light and mid stones, dark joints, a dark line outside it
    ring = []
    for y, (a, b) in hole.items():
        for x in (a - 3, a - 2, a - 1, b + 1, b + 2, b + 3):
            ring.append((x, y))
    for y in range(17, 20):
        for x in range(24 - (19 - y) * 2, 40 + (19 - y) * 2):
            if g[y][x] != "o":
                ring.append((x, y))
    for i, (x, y) in enumerate(ring):
        if 0 <= x < W and shape[y][x]:
            stone = ((y // 4) + (0 if x < 32 else 1)) % 2
            g[y][x] = ("h" if stone else "g") if x < 32 else ("e" if stone else "f")
    for y in range(20, 46, 4):  # joints between the stones
        a, b = hole[y]
        for x in (a - 3, a - 2, a - 1, b + 1, b + 2, b + 3):
            if shape[y][x]:
                g[y][x] = "b"
    for (x, y) in ((25, 18), (28, 17), (35, 17), (38, 18), (31, 17), (32, 17), (30, 18), (33, 18)):
        g[y][x] = "b"
    for y, (a, b) in hole.items():  # the line between the arch and the rock
        for x in (a - 4, b + 4):
            if shape[y][x] and g[y][x] not in "K":
                g[y][x] = "b"
    g[18][31] = "C"; g[18][32] = "C"; g[19][31] = "x"; g[19][32] = "x"; g[17][31] = "G"; g[17][32] = "G"  # the keystone's sign
    for (x, y) in ((20, 26), (20, 31), (20, 37), (43, 26), (43, 31)):  # dot-signs carved up the arch's stones
        g[y][x] = "C"
    # contact shadow along the ground, and the outcrop's shadow on the grass
    for x in range(2, 62):
        if g[45][x] not in "ouvxC." and shape[45][x]:
            g[45][x] = "K"
    for x in range(4, 60):
        g[46][x] = "S"
    for x in range(8, 56):
        g[47][x] = "S"
    return g


def write(name, g):
    lines = [f"# {name} (planned by hand: game/art-src/cave/plans/trail_props.py)", f"SIZE {len(g[0])} {len(g)}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in g]
    Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)


if __name__ == "__main__":
    write("waystone", waystone())
    write("waystone_unlit", waystone(lit=False))
    write("cave_mouth", cave_mouth())
    print("ok")
