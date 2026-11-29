"""The Wellspring Glyph, remade (the owner, 2026-11-29: "I think the rosetta stone looking builidng needs a remake").
The first stone (wellspring_glyph.py) was a smooth round-topped slab with a recessed panel: a gravestone or a museum
tablet more than a stone the Muffles found in a cave. This one is planned pixel by pixel to game/ART-STYLE.md:

- a rough menhir of the cave's own rock (CAVESTONE, extended to 9 shades with a warmer pale end), not a slab: a
  chipped, slanting top whose upper face catches the light, a lit left rim, a front face, a darker side face on the
  right, a chunk broken off its upper left, a ledge jutting from its right side, a crack from the top, the faces
  flecked in 1-2 px clumps like the granite outside;
- the glyph in a roundel carved into the rock near the top (the same sign as before: a ring round a lit diamond),
  and under it three uneven rows of the Muffles' letters cut into the stone itself (plus two on the side face): each
  letter a 1 px groove, dark, with the lower-right lip of the cut catching the light; two of them half worn away
  (the Forgetting's mark);
- the light-crack runs from the glyph down through the letters into the dais;
- it stands on a dais of laid stones in the ruins' warm stone (the pillars'), flagstones on top, blocks down its front
  edge, with the six chapter notches at exactly the old pixels (glyphcave.js NOTCHES), a little cave moss and glowing
  lichen, the old blue crystals at its foot, a see-through shadow;
- one #120c18 outline, round the outside only (no dark line where the stone meets the dais: a contact shade instead).

Two states, three pulse frames each (normal, bright, dim; the same glow colours as before, so NOTCH_LIT still
matches), in one 288 x 64 sheet:
- frames 1-3, asleep (under 3,000 words): the glyph glowing in its roundel, the letters dark, two faintly lit;
- frames 4-6, awake (the Glyph Awakens): the ring has risen out of the roundel (glyphrewards-ui ringScene) and light
  pours from the socket it left; every letter glows, the worn ones fainter; the crack burns brighter.

Writes wellspring_v2.txt beside this file (drawn through the Aseprite MCP into game/art-src/cave/wellspring_v2.aseprite).
"""
from pathlib import Path

W, H = 48, 64
OUTLINE = "#120c18"
SHADOW = "#140a266e"
# the cave's rock (props.py CAVESTONE), with a ninth, warmer pale step for the lit top
STONE = "#141220 #201e30 #2e2a40 #3e3a52 #524c66 #6a6280 #847c98 #a8a0b8 #ccc2cc".split()
# the ruins' warm cut stone (the pillars', cave_granite.py WARM), dark to light
WARM = "#1e1a24 #2c2630 #403840 #564c54 #6e6268 #887a7e #a29496 #bcaeac #d6c8c0".split()
# the crystals (the village props' crystal ramp, as the first stone)
CRYSTAL = {"o": "#0c0820", "a": "#2c3c96", "b": "#3460c0", "c": "#4290e0", "d": "#6cc4f4", "e": "#b4ecff", "f": "#ffffff"}
# cave moss (GRASS greens, dimmed by the cave: its darker steps)
MOSS = "#10262a #173a32 #1f5236 #2a6a3c #3a8443".split()
# the glow, per pulse frame: halo on the stone, the glyph's inside, its strokes, its core, faint lichen
GLOW = [
    {"G": "#4f6f99", "L": "#5f86b8", "C": "#86fcff", "W": "#e8ffff", "g": "#2b8fb3"},
    {"G": "#5c86b8", "L": "#78a6d6", "C": "#c4feff", "W": "#ffffff", "g": "#3aa6cc"},
    {"G": "#46607f", "L": "#4f6f99", "C": "#5fd0e8", "W": "#a8f6ff", "g": "#22708e"},
]
NOTCH_X = (8, 15, 21, 27, 33, 39)  # the six chapter notches (each 2 px wide), as before


def h(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) % 1000


def fleck(x, y, s, lit=0.5, k=1.0):
    """Rule 3: a shade step off the body, in 1-2 px clumps; lighter flecks more often on the lit side (`k` scales how
    many: the inscribed face takes fewer, so the cut letters read)."""
    cx = x // 2 if h(0, y, s + 7) % 2 else (x + 1) // 2
    r = h(cx, y, s) if h(x, y, s + 3) < 550 else h(x, y, s + 1)
    light = int((90 + 110 * lit) * k)
    dark = int((260 - 110 * lit) * k)
    if r < 30:
        return -2
    if r < 30 + dark:
        return -1
    if r < 30 + dark + light:
        return 1
    if r < 30 + dark + light + 25:
        return 2
    return 0


# ---- the dais (as the first stone, so the notches and the foot stay put): an ellipse round x 24
DAIS_TOP = {48: (21, 27), 49: (11, 37), 50: (7, 41), 51: (4, 44), 52: (3, 45), 53: (2, 46), 54: (3, 45), 55: (4, 44),
            56: (7, 41), 57: (11, 37), 58: (17, 31)}


def lower(x):
    return max(y for y, (a, b) in DAIS_TOP.items() if a <= x <= b)


# ---- the menhir's silhouette, row by row (left, right), set by hand: a slanting chipped top, a chunk off the upper
# left, a dent low on the left, a notch and a jutting ledge on the right, wider at the foot
SPAN = {2: (25, 28), 3: (21, 31), 4: (19, 33), 5: (18, 34), 6: (18, 35), 7: (17, 35), 8: (17, 35), 9: (16, 35),
        10: (16, 35), 11: (15, 35), 12: (15, 35), 13: (14, 35), 14: (14, 35), 15: (14, 35), 16: (13, 35), 17: (13, 35),
        18: (13, 35), 19: (14, 34), 20: (14, 34), 21: (13, 36), 22: (13, 36), 23: (13, 36), 24: (13, 36), 25: (14, 36),
        26: (14, 36), 27: (13, 36), 28: (13, 36), 29: (13, 36), 30: (12, 36), 31: (12, 36), 32: (12, 37), 33: (12, 38),
        34: (12, 38), 35: (12, 37), 36: (12, 36), 37: (12, 36), 38: (12, 37), 39: (12, 37), 40: (12, 37), 41: (12, 37),
        42: (11, 37), 43: (11, 37), 44: (11, 37), 45: (11, 37), 46: (11, 37), 47: (11, 37), 48: (11, 37), 49: (11, 37),
        50: (11, 37), 51: (11, 37)}
# the chunk broken off its upper left: these pixels of the span are gone (the break shows its own darker face)
CHUNK = {(17, 7), (17, 8), (16, 9), (16, 10), (18, 7)}


def arris(y):
    """The edge between the front face and the side face, wandering a little as a hewn stone's does."""
    return 29 + (y - 8) // 15 + (1 if y in (19, 20, 21) else 0)


def top_edge(x):
    """The last row of the stone's upper face at column x (it slants down to the right; the side face's top climbs)."""
    a = arris(11)
    if x <= a:
        return 8 + round((x - 15) * 3 / 14)
    return 11 - round((x - a) * 3 / 6)


# ---- the Muffles' letters (3 x 4, '#' a cut stroke)
LETTERS = [
    ["##.", "#.#", "##.", "#.."],
    [".#.", "###", ".#.", "#.#"],
    ["#.#", "#.#", ".#.", ".#."],
    ["###", "..#", ".#.", "#.."],
    ["#..", "##.", "#.#", "#.."],
    [".##", "#..", "#..", ".##"],
    ["#.#", ".#.", "#.#", ".#."],
    ["###", ".#.", ".#.", "###"],
    ["#..", "#.#", "###", "..#"],
    [".#.", "#.#", "#.#", ".#."],
    ["#.#", "###", "#..", "#.."],
]
# (x, y, letter, how it is: "cut", "lit" (faintly lit while asleep), "worn" (half worn away))
INSCRIPTION = [
    (14, 27, 0, "cut"), (18, 28, 3, "lit"), (25, 27, 6, "cut"),
    (15, 33, 1, "cut"), (19, 34, 7, "cut"), (26, 33, 4, "lit"),
    (14, 40, 9, "cut"), (18, 39, 2, "worn"), (26, 40, 10, "cut"),
    (32, 24, 5, "cut"), (32, 37, 8, "worn"),
]
# the light-crack from the roundel down into the dais
CRACK = [(21, 25), (22, 26), (22, 27), (22, 28), (23, 29), (23, 30), (22, 31), (23, 32), (23, 33), (24, 34), (24, 35),
         (23, 36), (24, 37), (24, 38), (24, 39), (25, 40), (25, 41), (24, 42), (24, 43), (25, 44), (25, 45), (26, 46),
         (26, 47), (25, 48), (26, 49), (26, 50), (26, 51), (27, 52), (27, 53)]
GLYPH = [  # 9 x 9 at (17, 14): a ring round a lit diamond (the first stone's sign)
    "..CCCCC..",
    ".CLLLLLC.",
    "CLLLCLLLC",
    "CLLCLCLLC",
    "CLCLWLCLC",
    "CLLCLCLLC",
    "CLLLCLLLC",
    ".CLLCLLC.",
    "..CC.CC..",
]
GX, GY = 17, 14
RX, RY = 21, 18  # the roundel's middle


def build(awake):
    """One frame's cells: each a ('s', shade) stone step, ('w', shade) warm-stone step, ('k', key) a glow key,
    ('x', key) a crystal, ('m', i) moss, 'K' outline, 'S' shadow."""
    c = [[None] * W for _ in range(H)]
    shape = [[False] * W for _ in range(H)]

    # ---- the dais: flagstones on top, blocks down the front edge
    for y, (a, b) in DAIS_TOP.items():
        for x in range(a, b + 1):
            shape[y][x] = True
            far = y <= 50
            base = 5 if not far else 4
            if x >= 36 and y <= 54:
                base -= 1                                   # the stone's shadow falls to the right
            c[y][x] = ("w", base + fleck(x, y, 11, 0.7 if x < 24 else 0.3))
    # the flagstones' joints (a shade down, the lit edge of the next stone beside it), by hand
    for (x, y0, y1) in ((9, 51, 55), (17, 52, 57), (31, 52, 57), (39, 51, 55)):
        for y in range(y0, y1 + 1):
            if c[y][x]:
                c[y][x] = ("w", 3)
                if c[y][x + 1]:
                    c[y][x + 1] = ("w", 6)
    for (x0, x1, y) in ((10, 16, 54), (32, 38, 53), (18, 30, 56)):
        for x in range(x0, x1 + 1):
            if c[y][x] and c[y][x][1] > 3:
                c[y][x] = ("w", 3)
                if c[y + 1][x]:
                    c[y + 1][x] = ("w", 6)
    for x in range(2, 47):
        yb = lower(x)
        lit = 1.0 if x < 16 else 0.5 if x < 34 else 0.0
        for k, y in enumerate(range(yb + 1, yb + 5)):
            shape[y][x] = True
            base = (5 if x < 16 else 4 if x < 34 else 3) - (1 if k == 3 else 0)
            c[y][x] = ("w", base + fleck(x, y, 13, lit))
        c[yb][x] = ("w", 7 if x < 24 else 6) if h(x, yb, 5) % 5 else ("w", 6 if x < 24 else 5)  # the lit front rim
    for x in (5, 12, 19, 26, 32, 37, 43):  # the front blocks' joints
        yb = lower(x)
        for y in range(yb + 1, yb + 4):
            c[y][x] = ("w", 2)
            if x + 1 < W and c[y][x + 1]:
                c[y][x + 1] = ("w", min(8, c[y][x + 1][1] + 1))

    # ---- the menhir
    for y, (a, b) in SPAN.items():
        for x in range(a, b + 1):
            if (x, y) in CHUNK:
                continue
            shape[y][x] = True
            ar = arris(y)
            if y <= top_edge(x):                            # the upper face, open to the light
                base = 7 if x < 27 else 6
                lit = 1.0
            elif x > ar:                                    # the side face, away from the light
                base = 3 if y < 44 else 2
                lit = 0.0
            else:                                           # the front face
                base = 5 if y < 44 else 4
                lit = 0.6 if x < 22 else 0.4
                if x - (a if (x - 1, y) not in CHUNK else x) <= 0:
                    base = 6                                # the left rim catches the light
                if x == ar:
                    base = 6 if h(x, y, 2) % 3 else 5       # the arris, worn bright in places
            calm = 13 <= x <= 30 and 25 <= y <= 45     # (the inscribed part of the face: fewer flecks)
            c[y][x] = ("s", base + fleck(x, y, 7, lit, 0.55 if calm else 0.8))
    # the broken chunk's face: the rock just inside the break, a shade darker, its lower lip lit
    for (x, y) in ((18, 8), (17, 9), (17, 10), (19, 7), (18, 9)):
        c[y][x] = ("s", 4)
    for (x, y) in ((16, 11), (17, 11)):
        c[y][x] = ("s", 7)
    # the upper face's back edge, a touch darker, and its front lip the lightest
    for x in range(15, 36):
        te = top_edge(x)
        if SPAN.get(te) and SPAN[te][0] <= x <= SPAN[te][1] and (x, te) not in CHUNK and x <= arris(11):
            c[te][x] = ("s", 8 if h(x, te, 9) % 4 else 7)
    # the ledge on the right (rows 32-35): its top lit, a cast shade under it
    for x in range(35, 39):
        if c[32][x]:
            c[32][x] = ("s", 5)
    for (x, y) in ((36, 36), (35, 36), (36, 37), (35, 37), (34, 36)):
        if c[y][x]:
            c[y][x] = ("s", 1)
    # the crack from the top right (a dark cut, its left lip lit)
    for (x, y) in ((32, 9), (32, 10), (33, 11), (33, 12), (32, 13), (32, 14), (31, 15), (31, 16)):
        c[y][x] = ("s", 1)
        if c[y][x - 1] and c[y][x - 1][0] == "s":
            c[y][x - 1] = ("s", 6 if x - 1 <= arris(y) else 4)
    # small chips and pits (one per 8 x 8 or so), each with a lit pixel below-right
    for (x, y) in ((25, 5), (20, 43), (15, 23), (28, 46), (34, 28), (16, 47)):
        c[y][x] = ("s", 2)
        c[y + 1][x + 1] = ("s", 6 if x + 1 <= arris(y + 1) else 4)
    # the contact shade where the stone meets the dais: its foot darker, the dais just in front of it too
    for x in range(11, 38):
        if c[51][x] and c[51][x][0] == "s":
            c[51][x] = ("s", max(1, c[51][x][1] - 2))
    for x in range(8, 41):
        if c[52][x] and c[52][x][0] == "w":
            c[52][x] = ("w", max(1, c[52][x][1] - 2))

    # ---- the roundel: a ring cut round the glyph (r ~ 6), its lower-right lip lit; a halo on the stone inside it
    for y in range(RY - 7, RY + 8):
        for x in range(RX - 7, RX + 8):
            d2 = (x - RX) ** 2 + (y - RY) ** 2
            if 30 <= d2 <= 42:
                c[y][x] = ("s", 2)
                if x >= RX and y >= RY or (x - RX) + (y - RY) > 3:
                    if (x + 1 - RX) ** 2 + (y + 1 - RY) ** 2 > 42:
                        c[y + 1][x + 1] = ("s", 7)          # the lip of the cut, outside, lower right
                elif (x + 1 - RX) ** 2 + (y + 1 - RY) ** 2 < 30:
                    c[y + 1][x + 1] = ("s", 3)              # the cut's inner wall, upper left, in shade
            elif 21 <= d2 < 30:
                c[y][x] = ("k", "G")                        # the glyph's light on the stone round it
    for j, row in enumerate(GLYPH):
        for i, ch in enumerate(row):
            if ch == ".":
                continue
            x, y = GX + i, GY + j
            if awake and ch == "C":
                c[y][x] = ("k", "W")                        # the ring has risen: light pours from its socket
            elif awake and ch == "L":
                c[y][x] = ("k", "C")
            else:
                c[y][x] = ("k", ch)

    # ---- the letters
    for (x0, y0, li, how) in INSCRIPTION:
        for j, row in enumerate(LETTERS[li]):
            for i, ch in enumerate(row):
                if ch != "#":
                    continue
                x, y = x0 + i, y0 + j
                if how == "worn" and h(x, y, 41) % 5 < 2:
                    continue                                # this stroke is worn away
                side = x > arris(y)
                lit = awake or how == "lit"
                if lit:
                    c[y][x] = ("k", "g" if (how != "cut" and not awake) or (how == "worn") else "C")
                else:
                    c[y][x] = ("s", 0 if side else 1)
                nx, ny = x + 1, y + 1
                if 0 <= ny - y0 < 4 and 0 <= nx - x0 < 3 and LETTERS[li][ny - y0][nx - x0] == "#":
                    continue
                if c[ny][nx] and c[ny][nx][0] == "s":
                    c[ny][nx] = ("k", "G") if lit else ("s", (4 if side else 7))   # the cut's lit lip
    # ---- the light-crack
    for k, (x, y) in enumerate(CRACK):
        c[y][x] = ("k", "W" if awake and k % 3 == 0 else "C")
        if awake and c[y][x + 1] and c[y][x + 1][0] in "sw":
            c[y][x + 1] = ("k", "G")
    for (x, y) in ((22, 30), (24, 33), (23, 37), (26, 41), (25, 46), (27, 50)):
        if c[y][x] and c[y][x][0] in "sw":
            c[y][x] = ("k", "G")

    # ---- moss on the upper face's left and at the foot; glowing lichen on the side face
    for (x, y, i) in ((19, 6, 2), (20, 6, 3), (21, 5, 3), (22, 5, 4), (20, 5, 4), (18, 7, 2), (19, 7, 1),
                      (12, 46, 2), (12, 47, 3), (13, 48, 2), (12, 49, 1), (13, 47, 4), (14, 49, 3), (12, 50, 2),
                      (36, 33, 3), (37, 33, 2)):
        c[y][x] = ("m", i)
    for (x, y) in ((34, 42), (35, 43), (34, 44), (35, 46), (36, 45)):
        c[y][x] = ("k", "g")

    # ---- the outline, outside only
    for y in range(H):
        for x in range(W):
            if shape[y][x] and any(not (0 <= x + dx < W and 0 <= y + dy < H) or not shape[y + dy][x + dx]
                                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                c[y][x] = "K"
    # ---- the six chapter notches, cut dark into the dais's front edge (lit by the game as chapters come)
    for x in NOTCH_X:
        y = lower(x) + 2
        for xx in (x, x + 1):
            c[y][xx] = ("w", 0)
    # ---- the crystals at its foot (the first stone's, as they were)
    tall = ["..o..", ".ofo.", "oeeao", "oedao", "oedao", "odcao", "odcao", "odcbo", "odcao", "ocbao", "ocbao", "ooooo"]
    mid = [".o..", "ofo.", "oeao", "odao", "odao", "ocao", "obao", "oooo"]
    small = [".o.", "oeo", "odo", "oco", "ooo"]
    for (x0, ybot), sprite in (((5, 55), tall), ((9, 56), mid), ((2, 56), small), ((40, 55), mid), ((44, 57), small)):
        for j, row in enumerate(sprite):
            for i, ch in enumerate(row):
                if ch != ".":
                    c[ybot - len(sprite) + 1 + j][x0 + i] = ("x", ch)
    # ---- the see-through shadow on the floor, lower right
    for x in range(6, 45):
        for k in (5, 6):
            y = lower(x) + k
            if y < H and c[y][x] is None and (k == 5 or 10 <= x <= 42):
                c[y][x] = "S"
    return c


def colour(cell, pulse):
    if cell == "K":
        return OUTLINE
    if cell == "S":
        return SHADOW
    kind, v = cell
    if kind == "s":
        return STONE[max(0, min(8, v))]
    if kind == "w":
        return WARM[max(0, min(8, v))]
    if kind == "k":
        return GLOW[pulse][v]
    if kind == "x":
        return CRYSTAL[v]
    return MOSS[v]


def main():
    frames = [build(awake) for awake in (False, True)]
    sheet = [[None] * (W * 6) for _ in range(H)]
    for f in range(6):
        c = frames[f // 3]
        for y in range(H):
            for x in range(W):
                if c[y][x] is not None:
                    sheet[y][f * W + x] = colour(c[y][x], f % 3)
    cols = []
    for row in sheet:
        for v in row:
            if v and v not in cols:
                cols.append(v)
    keys = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    key = {v: keys[i] for i, v in enumerate(cols)}
    out = ["# wellspring_v2: the Wellspring Glyph remade, 6 frames of 48 x 64 (asleep x3, awake x3); planned by hand in wellspring_v2.py",
           f"SIZE {W * 6} {H}"]
    out += [f"{key[v]}={v}" for v in cols]
    out += ["".join(key[v] if v else "." for v in row) for row in sheet]
    (Path(__file__).parent / "wellspring_v2.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
    one = {sheet[y][x] for y in range(H) for x in range(W) if sheet[y][x]}
    print(f"wellspring_v2: {len(cols)} colours in the sheet, {len(one)} in frame 1; notches at", [(x, lower(x) + 2) for x in NOTCH_X])


if __name__ == "__main__":
    main()
