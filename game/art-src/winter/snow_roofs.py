"""Winter: the snow lying on the roofs, as overlays (`<sprite>_snow.png`, laid over the sprite by web/js/game/snowmap.js).

Hand-typed shapes, drawn in Aseprite through the MCP; this file only expands them into plans/<name>_1.txt (palette
lines, then rows; "." = see-through), which the drawing must match pixel for pixel. Light from the top left,
Resurrect 64 colours, a 1 px #2e222f outline outside the snow only; where one bank of snow lies on another, the seam
is a pale crease, not an outline.

A roof's snow file is the roof's own picture (w*16 + 6 by h*16) with 4 rows more on top (for the snow's height) and
8 below its eaves (icicles over the wall): the cottage's thatch 6x3 is 102 x 48, so its snow is 102 x 60 with the
roof at rows 4..51.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT, LIT, MID, SHADE, DEEP, GLINT, ICE = "#2e222f", "#ffffff", "#c7dcd0", "#9babb2", "#7f708a", "#8fd3ff", "#4d9be6"


def runs(spec, x0):
    """[(count, value), ...] typed left to right from column x0 -> {x: value}."""
    out, x = {}, x0
    for n, v in spec:
        for _ in range(n):
            out[x] = v
            x += 1
    return out


def bank(g, top, bot, *, under=2, right_shade=None):
    """Fill one bank of snow column by column: a lit rim (its right-falling flanks a step darker), white body,
    `under` rows of shade along its foot; past column `right_shade` the body turns pale (away from the light)."""
    for x, t in top.items():
        b = bot[x]
        for y in range(t, b + 1):
            dt, db = y - t, b - y
            if db == 0:
                c = SHADE
            elif db < under:
                c = MID
            elif dt == 0:
                c = MID if (x - 1 in top and top[x - 1] < t) else LIT
            elif right_shade is not None and x >= right_shade:
                c = MID
            else:
                c = LIT
            g[y][x] = c


def outline(g, W, H):
    snow = {(x, y) for y in range(H) for x in range(W) if g[y][x]}
    for y in range(H):
        for x in range(W):
            if not g[y][x] and any((x + dx, y + dy) in snow for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT


def write(name, title, g):
    W, H = len(g[0]), len(g)
    colours = sorted({c for r in g for c in r if c})
    pal = {c: chr(65 + i) for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {W} {H}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in g]
    (HERE / "plans").mkdir(exist_ok=True)
    (HERE / "plans" / f"{name}_1.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return sum(1 for r in g for c in r if c)


# ================================================================ roof_thatch_6x3_snow: 102 x 60, the cottage.
# Three banks: the back slope's blanket heaped up over the roof's top edge, a deep roll along the ridge (roof row 16,
# here 20), and the front slope's blanket, which stops short of the eave so the thatch's edge shows under it, and
# slides over it in four soft lips. The thatch also shows at the roof's two ends and in a thin band between the back
# blanket and the roll. Icicles hang from the lips and from the bare eave.
BACK_TOP = [(3, 5), (3, 3), (6, 2), (5, 1), (4, 2), (3, 3), (5, 2), (7, 1), (4, 2), (2, 3), (4, 4), (3, 3), (6, 2), (4, 1),
            (5, 2), (3, 3), (4, 2), (6, 1), (4, 2), (3, 3), (5, 4), (3, 3), (2, 5)]                  # x 4..97
BACK_BOT = [(5, 13), (7, 15), (6, 16), (4, 15), (8, 14), (5, 15), (5, 16), (6, 15), (4, 13), (7, 15), (8, 16), (5, 15),
            (6, 14), (7, 16), (5, 15), (6, 14)]                                                    # x 4..97
RIDGE_TOP = [(2, 19), (6, 18), (9, 17), (5, 18), (7, 17), (4, 18), (8, 17), (6, 18), (5, 19), (7, 18), (10, 17),
             (6, 18), (8, 17), (5, 18), (10, 17), (2, 19)]                                         # x 1..100
RIDGE_BOT = [(2, 29), (7, 31), (5, 32), (6, 31), (4, 30), (8, 31), (5, 32), (4, 31), (6, 30), (7, 31), (9, 32), (5, 31),
             (4, 30), (6, 31), (8, 32), (6, 31), (5, 30), (3, 29)]                                # x 1..100
FRONT_BOT = [(3, 44), (4, 46), (2, 49), (5, 52), (2, 49), (6, 47), (4, 45), (6, 46), (4, 48), (2, 50), (6, 53), (2, 50),
             (6, 47), (4, 44), (5, 46), (4, 47), (2, 50), (5, 52), (2, 49), (6, 46), (4, 45), (2, 48), (4, 51), (3, 47),
             (3, 45)]                                                                              # x 3..98
EAVE = 52  # (the first row under the thatch's eave)
# (x, length, two wide): from the front bank's foot where it hangs over the eave, else from the bare eave.
ICICLES = [(7, 3, False), (13, 4, True), (16, 2, False), (22, 4, False), (27, 2, False), (32, 5, True), (37, 2, False),
           (42, 5, True), (45, 3, False), (51, 3, False), (57, 4, False), (61, 2, False), (65, 3, False), (71, 4, True),
           (74, 2, False), (80, 5, True), (85, 2, False), (90, 3, False), (95, 3, False)]
# Dimples (pale) and glints (blue) in the blankets.
SPECKS = [(8, 8, MID), (9, 8, MID), (17, 9, GLINT), (24, 7, MID), (31, 10, MID), (32, 10, MID), (40, 9, GLINT), (47, 6, MID),
          (55, 9, MID), (56, 9, MID), (63, 8, GLINT), (70, 10, MID), (78, 8, MID), (79, 8, MID), (86, 9, GLINT), (93, 9, MID),
          (6, 38, MID), (7, 38, MID), (14, 43, GLINT), (21, 40, MID), (29, 37, MID), (30, 37, MID), (38, 43, GLINT), (44, 39, MID),
          (52, 42, MID), (53, 42, MID), (60, 38, GLINT), (67, 41, MID), (75, 40, MID), (76, 40, MID), (83, 37, GLINT), (90, 42, MID),
          (95, 39, MID)]


def thatch_6x3():
    W, H = 102, 60
    g = [[None] * W for _ in range(H)]
    back_top, back_bot = runs(BACK_TOP, 4), runs(BACK_BOT, 4)
    ridge_top, ridge_bot, front_bot = runs(RIDGE_TOP, 1), runs(RIDGE_BOT, 1), runs(FRONT_BOT, 3)
    assert sorted(back_top) == sorted(back_bot) == list(range(4, 98)) and sorted(front_bot) == list(range(3, 99))
    assert sorted(ridge_top) == sorted(ridge_bot) == list(range(1, 101))
    bank(g, back_top, back_bot, under=3, right_shade=95)
    bank(g, {x: 30 for x in front_bot}, front_bot, under=4, right_shade=96)
    for x, y, c in SPECKS:
        assert g[y][x] == LIT, (x, y)
        g[y][x] = c
    bank(g, ridge_top, ridge_bot, under=3, right_shade=98)
    for x in ridge_top:                              # the seams: a crease above the roll, its shadow on the front slope
        if g[ridge_top[x] - 1][x]:
            g[ridge_top[x] - 1][x] = SHADE
        for k, c in ((1, SHADE), (2, MID)):
            if g[ridge_bot[x] + k][x]:
                g[ridge_bot[x] + k][x] = c
    for x, n, wide in ICICLES:
        lip = front_bot[x] >= EAVE - 1
        y0 = front_bot[x] + 1 if lip else EAVE
        assert lip or front_bot[x] <= EAVE - 4, x    # (a bare-eave icicle: the thatch's edge shows above it)
        assert y0 + n < H, (x, n)
        for k in range(n):
            g[y0 + k][x] = LIT if k == 0 else (MID if k == n - 1 else GLINT)
        if wide:
            assert front_bot[x + 1] == front_bot[x], x
            for k in range((n + 1) // 2):
                g[y0 + k][x + 1] = GLINT if k == 0 else ICE
    outline(g, W, H)
    return g


# ================================================================ roof_chimney_snow: 16 x 32, the chimney's cap.
# Two humps on the back of the rim (the smoke rises between them), its sides and front edge white, two drips.
CHIMNEY = {
    6:  "...OOO.....OOO..",
    7:  "..OWWWO...OWWWO.",
    8:  ".OWWWWCO.OWWWCSO",
    9:  ".OCWWCSO.OWCCSSO",
    10: ".OWWO.....OCSO..",
    11: ".OWCO.....OCSO..",
    12: "..OWWWWWWWWWCSO.",
    13: "...OCO..OSO.....",
    14: "....O....O......",
}
LETTER = {"O": OUT, "W": LIT, "C": MID, "S": SHADE, "G": GLINT}


def chimney():
    g = [[None] * 16 for _ in range(32)]
    for y, row in CHIMNEY.items():
        assert len(row) == 16, y
        for x, ch in enumerate(row):
            if ch != ".":
                g[y][x] = LETTER[ch]
    return g


PIECES = [("roof_thatch_6x3_snow", "Snow on the cottage's thatch roof", thatch_6x3),
          ("roof_chimney_snow", "Snow on the chimney's rim", chimney)]

if __name__ == "__main__":
    for name, title, make in PIECES:
        print(name, write(name, title, make()), "px")
