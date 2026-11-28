"""The Wellspring Glyph, 48 x 64: a hand-designed pixel plan (every pixel placed here on purpose, nothing random).
Writes wellspring_glyph_f1..f3.txt (the plans grid.py reads): the three frames of its pulse (normal, bright, dim).

A rough-hewn standing stone on a round stone dais, lit from the upper left: its front face, a darker side face on the
right, a few chisel lines and a crack. An arched recess is carved in its face, and in it the glyph from the Muffles'
forgotten script (a ring round a lit diamond, as glyphs.png's first sign, its ring open where the crack's light runs out), glowing as the creatures' glyph skin does
(cyan strokes, a blue-lit inside, a halo on the stone). A glowing crack runs from the recess down into the dais; a band
of three dot-signs (two lit) sits under the recess; the dais's front edge carries the six chapter notches (500 to
3,000 words), carved dark here: the game lights each one in the glyph's cyan as its chapter is reached (glyphcave.js
NOTCHES, the same two pixels as below). Blue crystals grow at its foot; a little glowing lichen on its shaded side.
"""
from pathlib import Path

W, H = 48, 64
PAL = {
    "K": "#120c18", "2": "#2e2a40", "3": "#3e3a52", "4": "#524c66", "5": "#6a6280", "6": "#847c98",
    "7": "#a8a0b8", "8": "#c4bcd4", "S": "#16111e",
    "G": "#4f6f99", "L": "#5f86b8", "C": "#86fcff", "W": "#e8ffff", "g": "#2b8fb3",
    # the crystals (the village props' crystal ramp)
    "o": "#0c0820", "a": "#2c3c96", "b": "#3460c0", "c": "#4290e0", "d": "#6cc4f4", "e": "#b4ecff", "f": "#ffffff",
}
NOTCH_X = (8, 15, 21, 27, 33, 39)  # the six chapter notches' left pixels (each two pixels wide)
PULSE = [
    {},
    {"G": "#5c86b8", "L": "#78a6d6", "C": "#c4feff", "W": "#ffffff", "g": "#3aa6cc"},
    {"G": "#46607f", "L": "#4f6f99", "C": "#5fd0e8", "W": "#a8f6ff", "g": "#22708e"},
]

# the stone's outline span per row (left, right), hand-set: a rounded, slightly lopsided cap, a bulge low on the left
STONE = {2: (22, 26), 3: (20, 28), 4: (18, 30), 5: (17, 31), 6: (16, 32), 7: (15, 33), 8: (14, 33), 9: (14, 34), 10: (13, 34)}
STONE.update({y: (13, 35) for y in range(11, 16)})
STONE.update({y: (12, 35) for y in range(16, 23)})
STONE.update({y: (12, 36) for y in range(23, 31)})
STONE.update({y: (11, 36) for y in range(31, 45)})
STONE.update({y: (10, 37) for y in range(45, 51)})
# the dais: an ellipse round x 24, its top from row 48 to 58, its front edge 3 rows deep below the lower half
DAIS_TOP = {48: (21, 27), 49: (11, 37), 50: (7, 41), 51: (4, 44), 52: (3, 45), 53: (2, 46), 54: (3, 45), 55: (4, 44),
            56: (7, 41), 57: (11, 37), 58: (17, 31)}


def lower(x):
    """The last row of the dais's top at column x."""
    return max(y for y, (a, b) in DAIS_TOP.items() if a <= x <= b)


def plan():
    g = [["."] * W for _ in range(H)]
    shape = [[False] * W for _ in range(H)]
    # ---- the dais first (the stone stands on it)
    for y, (a, b) in DAIS_TOP.items():
        for x in range(a, b + 1):
            shape[y][x] = True
            g[y][x] = "6"
    for x in range(2, 47):
        yb = lower(x)
        for y in range(yb + 1, yb + 5):
            shape[y][x] = True
            g[y][x] = "5" if x < 16 else "4" if x < 34 else "3"
        g[yb + 3][x] = "3" if x < 34 else "2"  # (its bottom row in shadow)
    for x in range(2, 47):  # the top's front rim catches the light
        g[lower(x)][x] = "8" if x < 24 else "7"
    for y, (a, b) in DAIS_TOP.items():  # the back of the top is a little darker, and the stone's shadow falls right
        for x in range(a, b + 1):
            if y <= 50 and g[y][x] == "6":
                g[y][x] = "5"
            if x >= 37 and y <= 54 and g[y][x] in "56":
                g[y][x] = "4"
    # ---- the stone
    for y, (a, b) in STONE.items():
        for x in range(a, b + 1):
            shape[y][x] = True
            side = b - x  # 0 is its outline
            if side <= 4:
                g[y][x] = {1: "2", 2: "3", 3: "3", 4: "4"}.get(side, "5")
            elif x - a == 1:
                g[y][x] = "7"
            elif x - a == 2:
                g[y][x] = "6"
            else:
                g[y][x] = "5"
        if y <= 4:  # the cap, lit from the upper left
            for x in range(a + 1, b - 3):
                g[y][x] = "8" if x - a < (b - a) * 0.6 else "7"
        elif y <= 9:
            for x in range(a + 3, b - 4):
                g[y][x] = "7" if y <= 6 and x - a < (b - a) * 0.5 else "6"
    for x in range(12, 32):  # where it stands, a little darker
        if g[50][x] == "5":
            g[50][x] = "4"
    # ---- outline: every shape pixel with an empty side
    for y in range(H):
        for x in range(W):
            if shape[y][x] and any(not (0 <= x + dx < W and 0 <= y + dy < H) or not shape[y + dy][x + dx]
                                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = "K"
    # the stone's own bottom edge, where it meets the dais's top
    for x in range(10, 38):
        g[51][x] = "K" if g[51][x] != "." else g[51][x]
    for x in range(11, 37):
        g[51][x] = "4" if 12 <= x <= 35 else "K"
    # ---- a chipped plane low on the right of the face (darker), its ridge catching the light
    for y in range(37, 51):
        a, b = STONE[y]
        x0 = 28 + (y - 37) // 2
        for x in range(x0, b - 4):
            if g[y][x] == "5":
                g[y][x] = "4"
        if g[y][x0 - 1] == "5":
            g[y][x0 - 1] = "6"
    # ---- the dais is laid stones: joints down its front edge
    for x in (12, 20, 29, 37):
        for y in range(lower(x) + 1, lower(x) + 4):
            g[y][x] = "3" if x < 34 else "2"
    # ---- chisel lines (a groove with its lit edge above), a crack at the top right
    for (x0, x1, y) in ((16, 19, 12), (13, 16, 41), (28, 31, 45), (25, 27, 9)):
        for x in range(x0, x1 + 1):
            g[y - 1][x] = "6"
            g[y][x] = "4"
    for (x, y) in ((31, 8), (31, 9), (32, 10), (32, 11), (31, 12)):
        g[y][x] = "2"
        g[y][x - 1] = "6"
    # ---- the arched recess: its top and left inner walls in shadow, its bottom and right walls lit
    panel = {16: (19, 25), 17: (17, 27)}
    panel.update({y: (16, 28) for y in range(18, 32)})
    for y, (a, b) in panel.items():
        for x in range(a, b + 1):
            top = y == 16 or (y == 17 and (x < 19 or x > 25)) or (y == 18 and (x < 17 or x > 27))
            g[y][x] = "3" if (top or x == a) else "6" if (y == 31 or x == b) else "4"
    # ---- the glyph (9 x 9 at 18, 20): a ring round a lit diamond
    glyph = [  # (its ring opens at the bottom, where the crack's light runs out of it)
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
    for j, row in enumerate(glyph):
        for i, ch in enumerate(row):
            if ch != ".":
                g[20 + j][18 + i] = ch
    halo = [(19, x) for x in range(20, 25)] + [(29, x) for x in range(20, 25)]
    halo += [(y, 17) for y in range(22, 27)] + [(y, 27) for y in range(22, 27)]
    halo += [(20, 19), (20, 25), (21, 18), (21, 26), (27, 18), (27, 26), (28, 19), (28, 25)]
    for (y, x) in halo:
        g[y][x] = "G"
    # ---- the glowing crack from the recess down into the dais
    for (x, y) in ((22, 29), (22, 30), (22, 31), (22, 32), (22, 33), (23, 34), (23, 35), (22, 36), (22, 37), (23, 38), (23, 39), (24, 40), (24, 41),
                   (23, 42), (23, 43), (24, 44), (24, 45), (25, 46), (25, 47), (25, 48), (25, 49), (26, 50), (26, 52), (27, 53)):
        g[y][x] = "C"
    for (x, y) in ((23, 32), (24, 35), (23, 37), (24, 39), (25, 41), (24, 43), (25, 45), (26, 47), (26, 49)):
        if g[y][x] in "4567":
            g[y][x] = "G"
    # ---- the band of dot-signs under the recess: two lit, one still dark
    for (x0, y0), rows in (((14, 34), [".C.", "C.C", ".C."]), ((18, 34), [".C.", "...", "C.C"]),
                           ((28, 34), [".2.", "2.2", ".2."])):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != ".":
                    g[y0 + j][x0 + i] = ch
    # ---- glowing lichen low on its shaded side
    for (x, y) in ((33, 40), (34, 41), (33, 42), (34, 44), (35, 45)):
        g[y][x] = "g"
    # ---- the six chapter notches on the dais's front edge, carved dark (lit in the game as chapters are reached)
    for x in NOTCH_X:
        y = lower(x) + 2
        for xx in (x, x + 1):
            g[y][xx] = "2"
    # ---- crystals at its foot (hand-drawn, the props' crystal ramp)
    tall = ["..o..", ".ofo.", "oeeao", "oedao", "oedao", "odcao", "odcao", "odcbo", "odcao", "ocbao", "ocbao", "ooooo"]
    mid = [".o..", "ofo.", "oeao", "odao", "odao", "ocao", "obao", "oooo"]
    small = [".o.", "oeo", "odo", "oco", "ooo"]
    for (x0, ybot), sprite in (((5, 55), tall), ((9, 56), mid), ((2, 56), small), ((40, 55), mid), ((44, 57), small)):
        for j, row in enumerate(sprite):
            for i, ch in enumerate(row):
                if ch != ".":
                    g[ybot - len(sprite) + 1 + j][x0 + i] = ch
    # ---- its shadow on the floor
    for x in range(8, 41):
        y = lower(x) + 5
        if y < H and g[y][x] == ".":
            g[y][x] = "S"
    return g


def write(path, g, pal):
    lines = ["# The Wellspring Glyph, frame plan (hand-placed: game/art-src/cave/plans/wellspring_glyph.py)", f"SIZE {W} {H}"]
    lines += [f"{k}={v}" for k, v in pal.items()]
    lines += ["".join(r) for r in g]
    Path(path).write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    g = plan()
    print("notches", [(x, lower(x) + 2) for x in NOTCH_X])
    for i, change in enumerate(PULSE):
        write(here / f"wellspring_glyph_f{i + 1}.txt", g, {**PAL, **change})
    print("ok")
