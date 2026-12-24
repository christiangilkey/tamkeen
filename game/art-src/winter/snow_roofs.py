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


def blanket(*slabs):
    """One unbroken blanket over every column any slab covers: from the highest top to the lowest foot (the owner,
    2026-12-23: no line across the snow and no bare roof in the middle; the ridge only as soft shading)."""
    top, bot = {}, {}
    for t, b in slabs:
        for x in t:
            top[x] = min(top.get(x, t[x]), t[x])
            bot[x] = max(bot.get(x, b[x]), b[x])
    return top, bot


def soft(g, line, dashes, colour, dy=0):
    """Hand-typed dashes [(x0, length), ...] of a grey laid along `line` (a row per column), `dy` rows below it."""
    for x0, n in dashes:
        for x in range(x0, x0 + n):
            y = line[x] + dy
            assert g[y][x] in (LIT, MID), (x, y, g[y][x])
            g[y][x] = colour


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
# One blanket from the back edge (heaped up over the roof's top edge) over the ridge to the front, which stops short
# of the eave so the thatch's edge shows under it, and slides over it in four soft lips. The ridge's roll (roof row 16,
# here 20) shows only as soft greys: pale dashes along its crest, a pale line under it with a few darker dashes, and a
# small drift heaped at the chimney's foot (the chimney stands over x 67..82, its foot at y 26). The thatch shows at
# the roof's two ends. Icicles hang from the lips and from the bare eave.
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
# The ridge in soft greys: (x0, length) dashes. The crest (a row above the roll's top), the line under the roll
# (pale all along, with darker dashes), and pale dashes a row lower.
CREST = [(5, 7), (19, 5), (31, 8), (47, 4), (56, 9), (85, 8)]
RIDGE_LINE = [(3, 96)]
RIDGE_DARK = [(8, 4), (22, 3), (36, 5), (50, 3), (88, 4)]
RIDGE_BELOW = [(3, 6), (14, 9), (30, 5), (41, 10), (58, 7), (72, 4), (84, 9), (96, 3)]
# The drift at the chimney's foot: lit on the left, its right flank (away from the light) in shade beside the chimney,
# and its foot's soft shadow along the roll.
DRIFT = [(83, 25, MID), (83, 26, SHADE), (84, 26, MID), (83, 27, SHADE), (84, 27, SHADE), (85, 27, MID)]
DRIFT_FOOT = (65, 28, 20)  # (x0, y, length), pale


def thatch_6x3():
    W, H = 102, 60
    g = [[None] * W for _ in range(H)]
    back_top, back_bot = runs(BACK_TOP, 4), runs(BACK_BOT, 4)
    ridge_top, ridge_bot, front_bot = runs(RIDGE_TOP, 1), runs(RIDGE_BOT, 1), runs(FRONT_BOT, 3)
    assert sorted(back_top) == sorted(back_bot) == list(range(4, 98)) and sorted(front_bot) == list(range(3, 99))
    assert sorted(ridge_top) == sorted(ridge_bot) == list(range(1, 101))
    top, bot = blanket((back_top, back_bot), (ridge_top, ridge_bot), ({x: 30 for x in front_bot}, front_bot))
    bank(g, top, bot, under=4, right_shade=96)
    for x, y, c in SPECKS:
        assert g[y][x] == LIT, (x, y)
        g[y][x] = c
    soft(g, ridge_top, CREST, MID, dy=-1)
    soft(g, ridge_bot, RIDGE_LINE, MID)
    soft(g, ridge_bot, RIDGE_DARK, SHADE)
    soft(g, ridge_bot, RIDGE_BELOW, MID, dy=1)
    for x, y, c in DRIFT:
        assert g[y][x] == LIT, (x, y)
        g[y][x] = c
    x0, y, n = DRIFT_FOOT
    for x in range(x0, x0 + n):
        assert g[y][x] == LIT, (x, y)
        g[y][x] = MID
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


# ================================================================ roof_shingle_6x3_snow: 102 x 60, the tavern.
# The tavern's roof has a wooden ridge board (roof rows 21..26, here 25..30). One smooth blanket covers back slope,
# board and front slope; the board shows only as soft greys (pale dashes where the snow rounds over it, a pale line
# along its buried lower edge with a few darker dashes, pale dashes a row lower). Faint creases over the shingle
# courses, and four lips over the eave. Icicles hang from the lips and the bare eave.
SH_BACK_TOP = [(2, 6), (3, 4), (4, 3), (7, 2), (5, 1), (6, 2), (8, 3), (5, 2), (7, 1), (4, 2), (6, 3), (5, 2), (8, 1), (6, 2),
               (5, 3), (6, 2), (3, 3), (3, 4), (3, 6)]                                            # x 3..98
SH_BACK_BOT = [(3, 14), (5, 17), (7, 19), (6, 21), (8, 20), (5, 21), (6, 20), (7, 18), (5, 20), (8, 21), (6, 21), (7, 19),
               (6, 21), (5, 20), (7, 19), (2, 17), (3, 14)]                                       # x 3..98
SH_CAP_TOP = [(3, 23), (8, 22), (6, 21), (9, 22), (5, 23), (7, 22), (10, 21), (6, 22), (8, 23), (7, 22), (9, 21), (6, 22),
              (10, 21), (6, 23)]                                                                  # x 1..100
SH_CAP_BOT = [(4, 26), (3, 27), (9, 26), (2, 27), (12, 26), (3, 27), (10, 26), (2, 27), (14, 26), (3, 27), (11, 26),
              (2, 27), (9, 26), (3, 27), (13, 26)]                                                # x 1..100
SH_FRONT_TOP = 31
SH_FRONT_BOT = [(3, 40), (5, 43), (4, 45), (5, 52), (3, 48), (7, 44), (6, 46), (5, 43), (4, 47), (6, 53), (3, 48), (7, 45),
                (6, 43), (5, 46), (4, 44), (3, 48), (5, 52), (3, 48), (2, 47), (4, 51), (5, 42), (3, 40)]  # x 2..99
SH_ICICLES = [(6, 3, False), (11, 2, False), (15, 4, True), (18, 2, False), (23, 3, False), (27, 2, False), (31, 5, True),
              (36, 2, False), (41, 3, False), (45, 5, True), (48, 3, False), (54, 2, False), (58, 4, False), (62, 2, False),
              (67, 3, False), (72, 4, True), (76, 2, False), (80, 5, True), (84, 2, False), (89, 3, False), (94, 4, False),
              (97, 2, False)]
# Creases over the shingle courses: (x, y, length), pale dashes on the white.
SH_CREASES = [(8, 9, 4), (24, 9, 5), (40, 9, 4), (57, 9, 5), (73, 9, 4), (88, 9, 4),
              (15, 14, 4), (31, 14, 5), (49, 14, 4), (64, 14, 5), (80, 14, 4),
              (6, 35, 4), (19, 35, 5), (33, 35, 3), (47, 35, 5), (61, 35, 4), (75, 35, 5), (88, 35, 3),
              (12, 39, 4), (26, 39, 5), (41, 39, 3), (55, 39, 5), (68, 39, 3), (82, 39, 4), (92, 37, 3),
              (15, 43, 3), (45, 43, 4), (79, 43, 3)]
SH_SPECKS = [(20, 6, GLINT), (52, 11, GLINT), (84, 7, GLINT), (10, 37, GLINT), (38, 37, GLINT), (64, 37, GLINT),
             (90, 41, GLINT)]
SH_CREST = [(4, 6), (15, 8), (30, 5), (42, 9), (60, 6), (72, 8), (88, 7)]       # a row above the cap's top
SH_EDGE = [(2, 98)]                                                              # a row below the cap's foot
SH_EDGE_DARK = [(10, 3), (27, 4), (52, 3), (70, 4), (85, 3)]
SH_BELOW = [(6, 5), (19, 8), (35, 4), (46, 7), (63, 5), (77, 9), (92, 4)]        # two rows below it


def shingle(W, t):
    """A shingle roof's snow (the tavern's 6x3, the barn's 4x3): one blanket over back slope, ridge board and front
    slope, the board only as soft greys; creases over the shingle courses, glints, icicles. `t` holds the hand-typed
    tables; the roof's columns run back x0..W-4, cap 1..W-2, front x0-1..W-3."""
    H = 60
    g = [[None] * W for _ in range(H)]
    back_top, back_bot = runs(t["back_top"], 3), runs(t["back_bot"], 3)
    cap_top, cap_bot, front_bot = runs(t["cap_top"], 1), runs(t["cap_bot"], 1), runs(t["front_bot"], 2)
    assert sorted(back_top) == sorted(back_bot) == list(range(3, W - 3)), (len(back_top), len(back_bot))
    assert sorted(cap_top) == sorted(cap_bot) == list(range(1, W - 1)), (len(cap_top), len(cap_bot))
    assert sorted(front_bot) == list(range(2, W - 2)), len(front_bot)
    top, bot = blanket((back_top, back_bot), (cap_top, cap_bot), ({x: SH_FRONT_TOP for x in front_bot}, front_bot))
    bank(g, top, bot, under=4, right_shade=W - 5)
    for x, y, n in t["creases"]:
        for k in range(n):
            assert g[y][x + k] == LIT, (x + k, y)
            g[y][x + k] = MID
    for x, y, c in t["specks"]:
        assert g[y][x] == LIT, (x, y)
        g[y][x] = c
    soft(g, cap_top, t["crest"], MID, dy=-1)
    soft(g, cap_bot, t["edge"], MID, dy=1)
    soft(g, cap_bot, t["edge_dark"], SHADE, dy=1)
    soft(g, cap_bot, t["below"], MID, dy=2)
    for x, n, wide in t["icicles"]:
        lip = front_bot[x] >= EAVE - 1
        y0 = front_bot[x] + 1 if lip else EAVE
        assert lip or front_bot[x] <= EAVE - 4, x
        assert y0 + n < H, (x, n)
        for k in range(n):
            g[y0 + k][x] = LIT if k == 0 else (MID if k == n - 1 else GLINT)
        if wide:
            assert front_bot[x + 1] == front_bot[x], x
            for k in range((n + 1) // 2):
                g[y0 + k][x + 1] = GLINT if k == 0 else ICE
    outline(g, W, H)
    return g


def shingle_6x3():
    return shingle(102, dict(back_top=SH_BACK_TOP, back_bot=SH_BACK_BOT, cap_top=SH_CAP_TOP, cap_bot=SH_CAP_BOT,
                             front_bot=SH_FRONT_BOT, icicles=SH_ICICLES, creases=SH_CREASES, specks=SH_SPECKS,
                             crest=SH_CREST, edge=SH_EDGE, edge_dark=SH_EDGE_DARK, below=SH_BELOW))


# ================================================================ roof_shingle_4x3_snow: 70 x 60, the barn on the farm.
# The tavern's roof made narrow (the same shingle sheet, 4 wide): one blanket, the ridge board as soft greys, three lips
# over the eave, icicles from the lips and the bare eave. Hand-typed for its own width, not cut from the tavern's.
BARN = dict(
    back_top=[(2, 6), (3, 4), (4, 3), (7, 2), (5, 1), (6, 2), (8, 3), (5, 2), (7, 1), (4, 2), (6, 3), (3, 4), (4, 6)],
    back_bot=[(3, 14), (5, 17), (7, 19), (6, 21), (8, 20), (5, 21), (6, 20), (7, 18), (5, 20), (7, 19), (2, 17), (3, 14)],
    cap_top=[(3, 23), (8, 22), (6, 21), (9, 22), (5, 23), (7, 22), (10, 21), (6, 22), (8, 22), (6, 23)],
    cap_bot=[(4, 26), (3, 27), (9, 26), (2, 27), (12, 26), (3, 27), (10, 26), (2, 27), (14, 26), (3, 27), (6, 26)],
    front_bot=[(3, 40), (5, 43), (4, 45), (5, 52), (3, 48), (7, 44), (6, 46), (4, 47), (6, 53), (3, 48), (6, 44), (3, 47),
               (5, 52), (3, 47), (3, 41)],                                                # x 2..67, lips at 14, 39, 57
    icicles=[(6, 3, False), (11, 2, False), (15, 4, True), (18, 2, False), (23, 3, False), (27, 2, False), (31, 5, True),
             (36, 2, False), (41, 5, True), (45, 2, False), (49, 3, False), (53, 2, False), (58, 4, True),
             (62, 2, False), (65, 3, False)],
    creases=[(8, 9, 4), (24, 9, 5), (40, 9, 4), (55, 9, 4), (15, 14, 4), (31, 14, 5), (48, 14, 4),
             (6, 35, 4), (19, 35, 5), (33, 35, 3), (47, 35, 5), (59, 35, 4),
             (8, 39, 4), (22, 39, 5), (37, 39, 3), (50, 39, 5), (60, 39, 3),
             (15, 43, 3), (40, 43, 4), (58, 43, 3)],
    specks=[(20, 6, GLINT), (44, 11, GLINT), (10, 37, GLINT), (38, 37, GLINT), (56, 41, GLINT)],
    crest=[(4, 6), (15, 8), (30, 5), (42, 7), (55, 6)],
    edge=[(2, 66)],
    edge_dark=[(10, 3), (27, 4), (45, 3), (58, 3)],
    below=[(6, 5), (19, 8), (35, 4), (48, 6), (60, 4)],
)


def shingle_4x3():
    return shingle(70, BARN)


# ================================================================ roof_slate_8x4_snow: 134 x 76, the championship hall.
# The hall's slate roof is 134 x 64: back slope, the ridge board (roof rows 21..26, here 25..30), a tall front slope
# and a grey gutter along the eave (roof rows 61..62, here 65..66). One blanket covers back slope, board and the top of
# the front slope (the board only as soft greys, as on the tavern). Snow slips on slate, so the front blanket is thinner
# and four tongues of it have slid down onto a ledge of snow lying along the gutter; the slate shows between them.
# Every icicle hangs from the gutter's ledge. The bell tower stands over the middle (roof x 51..82) and hides the snow
# behind it.
SL_BACK_TOP = [(2, 6), (3, 4), (5, 3), (8, 2), (6, 1), (7, 2), (9, 3), (6, 2), (8, 1), (5, 2), (7, 3), (6, 2), (9, 1), (7, 2),
               (6, 3), (8, 2), (5, 1), (7, 2), (5, 3), (3, 4), (3, 5), (3, 6)]                    # x 3..130
SL_BACK_BOT = [(3, 14), (5, 17), (7, 19), (6, 21), (8, 20), (5, 22), (7, 20), (8, 18), (6, 20), (9, 22), (6, 21), (7, 19),
               (8, 21), (6, 22), (7, 20), (8, 18), (6, 20), (7, 21), (5, 19), (2, 17), (2, 14)]   # x 3..130
SL_CAP_TOP = [(3, 23), (9, 22), (7, 21), (10, 22), (6, 23), (8, 22), (11, 21), (7, 22), (9, 23), (8, 22), (10, 21), (7, 22),
              (11, 21), (8, 22), (9, 23), (6, 22), (3, 23)]                                       # x 1..132
SL_CAP_BOT = [(4, 26), (3, 27), (11, 26), (2, 27), (14, 26), (3, 27), (12, 26), (2, 27), (16, 26), (3, 27), (13, 26),
              (2, 27), (11, 26), (3, 27), (15, 26), (2, 27), (16, 26)]                            # x 1..132
SL_FRONT_TOP = 31
SL_FRONT_BOT = [(3, 42), (5, 45), (6, 48), (5, 62), (4, 52), (7, 47), (6, 44), (5, 46), (6, 50), (4, 62), (5, 53), (7, 48),
                (6, 45), (8, 43), (5, 46), (6, 49), (6, 62), (4, 51), (7, 47), (5, 44), (6, 46), (4, 49), (5, 62), (3, 47),
                (2, 42)]                                                                          # x 2..131
SL_GUTTER_TOP = [(4, 64), (9, 63), (2, 62), (15, 63), (4, 64), (10, 63), (4, 62), (15, 63), (5, 64), (11, 63), (6, 62),
                 (12, 63), (4, 64), (10, 63), (5, 62), (11, 63), (5, 64)]                         # x 1..132
SL_GUTTER_BOT = [(5, 66), (4, 67), (12, 66), (3, 67), (15, 66), (5, 67), (13, 66), (3, 67), (16, 66), (4, 67), (12, 66),
                 (3, 67), (14, 66), (4, 67), (19, 66)]                                            # x 1..132
SL_ICICLES = [(3, 2, False), (6, 4, True), (9, 2, False), (13, 3, False), (17, 2, False), (20, 3, False), (23, 5, True),
              (27, 2, False), (31, 3, False), (35, 2, False), (38, 4, False), (41, 6, True), (44, 3, False), (48, 2, False),
              (52, 3, False), (55, 2, False), (59, 5, True), (63, 2, False), (67, 3, False), (71, 2, False), (74, 4, False),
              (78, 6, True), (82, 2, False), (86, 3, False), (90, 2, False), (94, 5, True), (98, 2, False), (102, 3, False),
              (106, 2, False), (111, 6, True), (115, 3, False), (119, 2, False), (123, 4, False), (127, 2, False),
              (130, 3, False)]
# Creases over the slate courses: (x, y, length), pale dashes on the white.
SL_CREASES = [(9, 9, 4), (25, 9, 5), (42, 9, 4), (85, 9, 5), (101, 9, 4), (117, 9, 4),
              (16, 14, 4), (33, 14, 5), (88, 14, 5), (104, 14, 4), (120, 14, 3),
              (6, 35, 4), (21, 35, 5), (37, 35, 4), (55, 35, 5), (70, 35, 4), (86, 35, 5), (101, 35, 4), (116, 35, 5),
              (125, 35, 3),
              (11, 39, 4), (26, 39, 5), (44, 39, 4), (59, 39, 5), (73, 39, 4), (85, 39, 4), (101, 39, 5), (113, 39, 4),
              (12, 43, 3), (27, 43, 4), (45, 43, 3), (60, 43, 4), (86, 43, 3), (102, 43, 4), (119, 43, 2),
              (17, 47, 3), (16, 51, 3), (18, 55, 2), (49, 47, 3), (50, 51, 3), (49, 55, 2),
              (91, 47, 4), (90, 51, 3), (92, 55, 3), (123, 47, 3), (122, 51, 3), (124, 55, 2)]
SL_SPECKS = [(21, 6, GLINT), (96, 7, GLINT), (112, 11, GLINT), (8, 37, GLINT), (34, 40, GLINT), (66, 37, GLINT),
             (80, 41, GLINT), (108, 38, GLINT), (124, 58, GLINT), (19, 57, GLINT)]
SL_CREST = [(5, 7), (18, 6), (33, 9), (85, 7), (99, 9), (116, 6), (125, 4)]    # the tower hides x 51..82
SL_EDGE = [(2, 130)]
SL_EDGE_DARK = [(9, 4), (25, 3), (39, 4), (90, 3), (106, 4), (120, 3)]
SL_BELOW = [(5, 6), (17, 9), (33, 5), (44, 6), (86, 8), (101, 5), (112, 9), (126, 4)]


def slate_8x4():
    W, H = 134, 76
    g = [[None] * W for _ in range(H)]
    back_top, back_bot = runs(SL_BACK_TOP, 3), runs(SL_BACK_BOT, 3)
    cap_top, cap_bot, front_bot = runs(SL_CAP_TOP, 1), runs(SL_CAP_BOT, 1), runs(SL_FRONT_BOT, 2)
    gut_top, gut_bot = runs(SL_GUTTER_TOP, 1), runs(SL_GUTTER_BOT, 1)
    assert sorted(back_top) == sorted(back_bot) == list(range(3, 131)), (len(back_top), len(back_bot))
    assert sorted(cap_top) == sorted(cap_bot) == sorted(gut_top) == sorted(gut_bot) == list(range(1, 133)), \
        (len(cap_top), len(cap_bot), len(gut_top), len(gut_bot))
    assert sorted(front_bot) == list(range(2, 132)), len(front_bot)
    for x, b in front_bot.items():                   # a tongue reaches the ledge; elsewhere slate shows above it
        assert b == gut_top[x] - 1 or b <= gut_top[x] - 4, (x, b)
    top, bot = blanket((back_top, back_bot), (cap_top, cap_bot), ({x: SL_FRONT_TOP for x in front_bot}, front_bot))
    bank(g, top, bot, under=4, right_shade=129)
    for x, y, n in SL_CREASES:
        for k in range(n):
            assert g[y][x + k] == LIT, (x + k, y)
            g[y][x + k] = MID
    for x, y, c in SL_SPECKS:
        assert g[y][x] == LIT, (x, y)
        g[y][x] = c
    soft(g, cap_top, SL_CREST, MID, dy=-1)
    soft(g, cap_bot, SL_EDGE, MID, dy=1)
    soft(g, cap_bot, SL_EDGE_DARK, SHADE, dy=1)
    soft(g, cap_bot, SL_BELOW, MID, dy=2)
    bank(g, gut_top, gut_bot, under=2, right_shade=130)
    for x in gut_top:                                # the seam where a tongue meets the ledge
        if g[gut_top[x] - 1][x]:
            g[gut_top[x] - 1][x] = SHADE
    for x, n, wide in SL_ICICLES:
        y0 = gut_bot[x] + 1
        assert y0 + n < H, (x, n)
        for k in range(n):
            g[y0 + k][x] = LIT if k == 0 else (MID if k == n - 1 else GLINT)
        if wide:
            assert gut_bot[x + 1] == gut_bot[x], x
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
          ("roof_chimney_snow", "Snow on the chimney's rim", chimney),
          ("roof_shingle_6x3_snow", "Snow on the tavern's shingle roof", shingle_6x3),
          ("roof_slate_8x4_snow", "Snow on the hall's slate roof", slate_8x4),
          ("roof_shingle_4x3_snow", "Snow on the barn's shingle roof", shingle_4x3)]

if __name__ == "__main__":
    for name, title, make in PIECES:
        print(name, write(name, title, make()), "px")
