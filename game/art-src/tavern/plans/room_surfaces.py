"""The guild tavern's room, its big surfaces (method B: this plan is written to a picture and imported into Aseprite;
the furniture on top is room_props.py, drawn pixel by pixel). The same room as before (the owner, 2026-11-29: "I like
the layout of it"): the ceiling boards and joists, the beam, the plaster wall between timber posts with its braces,
the rail and the board wainscot, the floorboards getting deeper towards us, the stone chimney breast with its arched
firebox and hearthstone, the night sky in the window and the rug. Redrawn to game/ART-STYLE.md: every texture below
is typed by hand (boards, stones, plaster flecks) and laid in rows with hand-picked offsets and tones; the firelight
and the shadows are hand-placed zones that move a pixel one step along its own ramp. No outline on the room itself.
"""
from tavern_common import HERE, PAL, Grid, rel, shift

W, H = 400, 200
t = Grid(W, H, PAL)


def fill(x0, y0, rows, w=None):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r if w is None else r[:w]):
            t.put(x0 + i, y0 + j, ch)


def tiled(y0, rows, unit_rows, offsets=None):
    """Rows y0.. filled across the room from typed strips, each 80 px block taken from its own offset."""
    n = len(unit_rows[0])
    for j in range(rows):
        src = unit_rows[j % len(unit_rows)]
        for x in range(W):
            off = (offsets or [0])[(x // 80) % len(offsets or [0])]
            t.put(x, y0 + j, src[(x + off) % n])


# ---------------------------------------------------------------- the ceiling (y 0-12): boards and joist ends
CEIL = [
    "ABBCBBB", "ABCBBBC", "ABBBCBB", "ACBBBBB", "ABBBBCB", "ABBCBBB",
    "ABBBBBC", "ACBBCBB", "ABBBBCB", "ABCBBCB", "ABBBBBB", "AABBBAB",
]
for x in range(W):
    b = x // 7
    for y in range(12):
        t.put(x, y, CEIL[(y + b * 5) % 12][x % 7])
    t.put(x, 12, "A")
JOIST = [
    "EGFFEFFDC", "EGFEFFEDC", "EGFFFDEDC", "EGGFEFEDC", "EGFDFFEDC", "EGFFEFFDC",
    "EGFFEFEDC", "EGEFFFEDC", "EGFFEDEDC", "EGFFFEFDC", "DEEEEEEDC", "BCCCCCCCB", "AAAAAAAAA",
]
for jx in range(8, W, 46):
    fill(jx, 0, JOIST)

# ---------------------------------------------------------------- the beam (y 13-21)
BEAM = [
    "HIHHHIHHIHHHHIHHIHHH" "IHHHIHHHHIHHIHHHIHHI" "HHHIHHIHHHHIHHHIHHIH" "HHIHHHIHHIHHHHIHHHIH",
    "GGHGGGFGGHGGGGFGGHGG" "GFGGHGGGGFGGGHGGGFGG" "HGGGFGGGHGGGGFGHGGGG" "FGGGHGGFGGGGHGGGFGGH",
    "FFEFFGFFFEFFFGFFEFFF" "GFFEFFFFGFFEFFFGFFFE" "FFGFFFEFFFFGFFEFFFGF" "FEFFFGFFFEFFGFFFFEFF",
    "EEFEEEDEEEEFEEEEDDEE" "EFEEEEDEEFEEEEEDEEEF" "EEEDDEEEFEEEEDEEEFEE" "EDEEEFEEEEDDEEEFEEEE",
    "EDEEFEEEEDDDEEEFEEDE" "EEEDEEEFEEEEDDEEEFEE" "DEEEEFEEDEEEEEDDDEEE" "FEEEDEEEEFEEDEEEEDEE",
    "EEEDEEEFEEEEEDEEEEFE" "DDDEEEEFEEDEEEEEFEED" "EEFEEEEDEEEFEEEDDEEE" "EEDEEFEEEEEDEEEFEEED",
    "DEDDDEDDEDDDDEDDCDDD" "EDDDDCDDEDDDEDDDDCDD" "DDEDDDCDDDDEDDDCDDED" "DDDCDDEDDDDCDDEDDDDC",
    "CCDCCCCCDCCCCBCCCDCC" "CCCCBCCCCDCCCCCBCCCC" "DCCCCBCCCCDCCCCCBCCC" "CCDCCCCBCCCCDCCCCCBC",
    "BBBBABBBBBBBABBBBBBA" "BBBBBBABBBBBBBABBBBB" "BABBBBBBBABBBBBBBABB" "BBBBABBBBBBABBBBBBBB",
]
tiled(13, 9, BEAM, [0, 23, 51, 9, 37])

# ---------------------------------------------------------------- the plaster (y 22-88)
UNDER_BEAM = ["rrrqrrrrrrqrrr", "srrsrsrrsrsrrs", "ssssrsssssrsss", "tststtsttststt", "tuttututtuttut"]
for j, unit in enumerate(UNDER_BEAM):
    for x in range(W):
        t.put(x, 22 + j, unit[(x + 3 * j) % len(unit)])
P1 = [
    "utuvutuuvuttuuvutuuuvtuu", "uuvuutvuuuuvutuuvtuutuvu", "tuuuvuutuuvuuuuvuutuuuut", "uvtuuuvuttuuvuuutvuuvuuu",
    "uuuuvtuuuuvuutuuuuvuttuv", "vutuuuuvuutuuvwuuuuuuvuu", "uuuvuttuuuuvuuuuvutuuuut", "tuuuuuvuuvtuuuvtuuuvuvuu",
    "uvutuuuutuuuvuuuutuuuuvu", "uuuuvuuvuuuttuuvuuuvtuuu", "utvuuuvuuuuuuvuuttuuuuvu", "uuuuttuuvuvuuuuuuvuutuuu",
]
P2 = [
    "uuvuuutuuvuuutvuuuuvuutu", "vtuuvuuuuutuuuuvuttuuuuv", "uuuuuvtuuvuuvuuuuuuvuvuu", "uuvtuuuuuuuvtuuutuuuutuu",
    "tuuuvuuvuttuuuuvuuvuuuvu", "uuvuuuuuuuuvuuvuuttuvuuu", "uutuuvtuuvuuuuuuvuuuuutv", "vuuuuuuvuuuutvuuuuvuuuuu",
    "uuvuttuuuuvuuuuvtuuuvtuu", "tuuuuvuuvuuuuuuuuuvuuuuv", "uuvuuuuutuuvtuuvuuuuttuu", "uuuuvuvuuuuuuuuuvutuuuuu",
]
P3 = [
    "tuuvuuuuvutuuuvuuuuvutuu", "uuuuuvttuuuuvuuuvtuuuuuv", "uvuuuuuuuvuuuuuuuuuvuuuu", "uuutvuuuvuutuvuttuuuuvtu",
    "vuuuuuvuuuuuuuuuuuvuuuuu", "uutuuuuuuvtuuvuuuutuuvuu", "uuuuvutuuuuuuuuvuuuuuuuu", "uvuuuuuvuuuvtuuuutuvuttu",
    "uuuuttuuuvuuuuvuuuuuuuuv", "tuvuuuuuuuuuuuuuvuutuuuu", "uuuuuvuutuvuttuuuuuuvuuu", "uvtuuuuuuuuuuuuvuuvuuutu",
]
PLASTER_TILES = {"1": P1, "2": P2, "3": P3}
LAYOUT = [  # which tile in each 24 x 12 cell, and how far each band of cells is pushed right
    ("12312231321312213", 0), ("23121312231231321", 8), ("31232121313212132", 16),
    ("13213232121323121", 4), ("21321213312131232", 12), ("32132321231213213", 20),
]
for band, (cells, push) in enumerate(LAYOUT):
    for y in range(27 + band * 12, min(89, 39 + band * 12)):
        for x in range(W):
            cx = (x + push) // 24
            tile = PLASTER_TILES[cells[cx % len(cells)]]
            t.put(x, y, tile[(y - 27) % 12][(x + push) % 24])
CRACK = ["s.", "s.", ".s", ".s", ".s", "s.", ".t"]
for cx, cy in ((44 + 60, 64), (226, 78), (300, 30), (16, 58), (372, 66)):
    for j, r in enumerate(CRACK):
        for i, ch in enumerate(r):
            if ch != "." and t.g[cy + j][cx + i] in "tuvw":
                t.put(cx + i, cy + j, ch)

# ---------------------------------------------------------------- the rail (y 89-92) and the wainscot (y 93-117)
RAIL = [
    "IHIHHHIHHHIHHIHHHHIHHIHHHIHHHHIHHHIHHIHH",
    "GGHGGFGGGHGGGGFGGHGGGGGFGGHGGGFGGGGHGGGG",
    "EFEEEEFEEDEEFEEEEEDEEFEEEEFEEEDEEEFEEEEE",
    "CCBCCCCCBCCCCCCBCCCCCBCCCCCCBCCCCBCCCCCC",
]
tiled(89, 4, RAIL, [0, 17, 29, 5, 33])
BOARD = [
    "BFEEEEDEEE", "BFEEFEDEEE", "BFEDEEEEED", "BGEDEEEFED", "BFEEEEEEDE", "BFEEFEDEDE", "BFFEEEDEEE", "BFEEEEEEFE",
    "BFEDEFEEEE", "BGEDEEEEED", "BFEEEEDEED", "BFEFEEDEEE", "BFEEEEEFEE", "BFEEDDEEEE", "BFEDCDEEFE", "BFEEDDEEEE",
    "BFEEEEEEDE", "BGEFEEDEDE", "BFEEEEDEEE", "BFEEEFEEEE", "BFEDEEEEFE", "BFEDEEEEEE", "BFEEEFEDEE",
]
for x in range(W):
    b = x // 10
    for j in range(23):
        ch = BOARD[(j + b * 7) % 23][x % 10]
        if b % 3 == 2 and x % 10 > 1:
            ch = shift(ch, -1)
        t.put(x, 93 + j, ch)
    t.put(x, 116, "C" if x % 7 else "B")
    t.put(x, 117, "B" if x % 5 else "A")

# ---------------------------------------------------------------- the posts and braces
POST = ["GHFFEDC", "GHFEEDC", "GHFFEDC", "GGFFDDC", "GHFFEDC", "GHEFEDC", "GHFFEDC", "GHFFEDB",
        "GHFEEDC", "GGFFEDC", "GHFFDDC", "GHFFEDC", "GHEFEDC", "GHFFEEC", "GHFFEDC", "GGFFEDC"]
for x0, x1 in ((0, 5), (108, 114), (192, 198), (252, 257), (394, 399)):
    wide = x1 - x0 + 1
    for y in range(22, 118):
        row = POST[(y + x0) % 16]
        row = row if wide == 7 else row[:3] + row[4:]
        for i, ch in enumerate(row):
            t.put(x0 + i, y, ch)
    for y in range(22, 116):               # its shade on the wall to its right
        if x1 + 1 < W:
            t.put(x1 + 1, y, shift(t.g[y][x1 + 1], -1))
    t.put(x0 + 1, 116, "E"); t.put(x0 + 2, 116, "D"); t.put(x0 + 1, 117, "C")
for ax, ay, bx, by in ((115, 40, 133, 22), (190, 40, 172, 22), (199, 40, 215, 25)):
    n = max(abs(bx - ax), abs(by - ay))
    for i in range(n + 1):
        x = round(ax + (bx - ax) * i / n)
        y = round(ay + (by - ay) * i / n)
        for k, ch in enumerate("GFEC"):
            t.put(x + k, y, "FG"[i % 2] if k == 0 else ch)
        if y + 1 < 89:
            t.put(x + 1, y + 1, shift(t.g[y + 1][x + 1], -1) if t.g[y + 1][x + 1] in "pqrstuvw" else t.g[y + 1][x + 1])

# ---------------------------------------------------------------- the floor (y 118-199): boards across, deeper towards us
GRAIN = [  # relative: b the board's tone, d a shade darker (grain), l a shade lighter, k a knot
    "bldbbdbblbbdddbblbbd" "bbldbbdbbbldbbdddbbl" "bbdbblbbdbbbldbbdbbl" "bdddbbblbbdbblbbdbbb" "lbbdbbldbbbdddbblbbd",
    "dbblbbbdbldbbbdbblbb" "dbbbldbbdddbblbbdbbb" "lbdbbbdbblbbbdddbbld" "bbblbbdbbbldbbdbblbb" "dbblbbdddbbbldbbdbbl",
    "bbdddbblbbdbblbbbddb" "lbbdbbblbbdbbbddbblb" "dbbbldbbdbblbbbdbbld" "bdbbblbbdddbbldbbbdb" "blbbdbblbbbdbbldbbdb",
    "lbbdbbldbbbdddbblbbd" "bbdbblbbdbbbldbbdbbl" "bdbbdddbblbbdbbbldbb" "dbblbbdbbbddbblbbdbb" "bbldbbdbbblbbdbbdddb",
    "bdbblbbbddbbldbbdbbl" "bbbdbblbbkkbbdbblbbd" "bbldbbdbbbdbblbbdddb" "lbbdbbbldbbdbblbbbdb" "dbbbldbbdbbblbbdbbld",
    "dbbbdbblbbdddbblbbdb" "blbbdbbbldbbdbblbbdb" "bdbblbbdbbbdbbldbbbd" "bbdddbblbbdbbbldbbdb" "lbbdbblbbdbbbddbblbb",
    "blbbdbbbldbbdbblbbbd" "dbbdbblbbdddbblbbdbb" "bdbbldbbbdbblbbdbbbl" "dbbblbbdbbldbbbdddbb" "bbdbblbbbdbbldbbdbbl",
    "dddbblbbdbbbldbbdbbl" "bbdbbbldbbdbblbbbdbb" "lbbdddbbldbbdbbblbbd" "bdbblbbbdbbldbbdbblb" "dbbbldbbdddbblbbdbbb",
    "bbldbbdbblbbbdbbldbb" "dbblbbdbbbdddbblbbdb" "bbdbbldbbbdbblbbdbbl" "lbbdbbbldbbdbblbbbdd" "dbblbbdbbbldbbdbblbb",
    "bdbbbldbbdbblbbbdddb" "blbbdbbldbbbdbblbbdb" "dbblbbbdbbldbbdbbblb" "bbdbblbbdddbbldbbbdb" "lbbdbbblbbdbbldbbdbb",
    "dbbdbbbdbbdbbbdbbdbb" "bdbbbdbbdbbbdbbdbbbd" "bbdbbbdbbdbbbdbbdbbb" "dbbdbbbdbbdbbbdbbdbb" "bdbbbdbbdbbbdbbdbbbd",
]
LIT_EDGE = "llllLllllllLlllllllLllllllLlllll"
BANDS = [  # (first row, rows, texture offset, [(board start x, tone)])
    (118, 5, 0, [(0, "D"), (44, "C"), (118, "D"), (190, "E"), (262, "C"), (330, "D")]),
    (123, 6, 37, [(0, "C"), (26, "D"), (96, "E"), (160, "C"), (228, "D"), (300, "C"), (372, "D")]),
    (129, 7, 71, [(0, "E"), (62, "C"), (138, "D"), (204, "D"), (276, "E"), (348, "C")]),
    (136, 8, 13, [(0, "D"), (34, "D"), (110, "C"), (176, "E"), (250, "D"), (318, "C"), (388, "E")]),
    (144, 9, 58, [(0, "C"), (78, "E"), (146, "D"), (218, "C"), (292, "D"), (360, "E")]),
    (153, 10, 24, [(0, "D"), (50, "C"), (124, "D"), (186, "E"), (262, "C"), (334, "D")]),
    (163, 11, 86, [(0, "E"), (20, "D"), (98, "C"), (170, "D"), (240, "E"), (312, "C"), (380, "D")]),
    (174, 12, 45, [(0, "C"), (66, "D"), (140, "E"), (210, "C"), (288, "D"), (356, "C")]),
    (186, 13, 9, [(0, "D"), (40, "E"), (114, "C"), (182, "D"), (256, "E"), (326, "D")]),
]
for y0, rows, off, boards in BANDS:
    starts = [b[0] for b in boards] + [W]
    for k, (bx, tone) in enumerate(boards):
        for x in range(bx, starts[k + 1]):
            t.put(x, y0, "A" if (x + y0) % 5 else "B")                       # the gap above the row
            t.put(x, y0 + 1, rel(LIT_EDGE[(x + off) % len(LIT_EDGE)], tone))  # the board's lit top edge
            for j in range(rows - 2):
                g = GRAIN[j if j < rows - 3 else 10]
                t.put(x, y0 + 2 + j, rel(g[(x + off + 7 * k) % 100], tone))
        if bx:                                                                  # the joint, and a nail each side
            for j in range(1, rows):
                t.put(bx, y0 + j, "B")
            t.put(bx + 2, y0 + 3, "m"); t.put(bx - 3, y0 + 3, "m")
            t.put(bx + 1, y0 + 1, rel("b", tone))
for x in range(W):
    t.put(x, 199, "B" if x % 6 else "A")

# ---------------------------------------------------------------- the chimney breast (x 26-90, y 0-117)
STONE_TEX = [
    ["bbebbfbbbebbfbbb", "bfbbbbebbbbbbebb", "bbbebbbbfbbebbbf", "ebbbbfbbbbbbbbeb"],
    ["bfbbebbbbfbbbebb", "bbbbbbfbebbbbbbb", "bebbfbbbbbbfbbeb", "bbbbbbebbbebbbbb"],
    ["bbbfbbbebbbbbfbe", "ebbbbebbbfbbbbbb", "bbfbbbbbbbbebbfb", "bbbbebbfbbbbebbb"],
]
COURSES = [  # (shift left, [(width, tone)]) for each course of 7 rows, top to bottom
    (0, [(12, "6"), (15, "5"), (10, "7"), (14, "6"), (16, "5")]),
    (6, [(14, "5"), (11, "7"), (16, "6"), (12, "5"), (13, "6"), (10, "7")]),
    (2, [(10, "7"), (13, "6"), (15, "5"), (11, "6"), (16, "7")]),
    (7, [(15, "6"), (12, "5"), (10, "6"), (14, "7"), (12, "5"), (9, "6")]),
    (0, [(13, "5"), (16, "6"), (11, "7"), (12, "5"), (15, "6")]),
    (5, [(11, "6"), (14, "7"), (13, "5"), (16, "6"), (12, "7")]),
    (3, [(16, "7"), (10, "5"), (12, "6"), (15, "6"), (13, "5")]),
    (8, [(12, "5"), (15, "6"), (11, "6"), (13, "7"), (14, "5"), (10, "6")]),
    (1, [(14, "6"), (12, "7"), (16, "5"), (10, "6"), (15, "7")]),
    (6, [(10, "5"), (16, "6"), (13, "7"), (12, "5"), (14, "6"), (11, "7")]),
    (0, [(15, "7"), (11, "6"), (14, "5"), (12, "6"), (16, "5")]),
    (4, [(13, "6"), (10, "5"), (15, "7"), (14, "6"), (12, "5"), (9, "7")]),
    (2, [(11, "5"), (16, "6"), (12, "7"), (13, "5"), (15, "6")]),
    (7, [(16, "6"), (13, "7"), (10, "5"), (15, "6"), (12, "7")]),
    (0, [(12, "7"), (14, "5"), (13, "6"), (11, "6"), (16, "5")]),
    (5, [(14, "5"), (12, "6"), (16, "7"), (10, "5"), (15, "6")]),
    (3, [(10, "6"), (15, "5"), (12, "7"), (14, "6"), (13, "5")]),
]
for c, (push, stones) in enumerate(COURSES):
    y0 = c * 7
    x = 26 - push
    for s, (w, tone) in enumerate(stones + [(14, "6")]):   # (a last stone where a course falls short of the edge)
        tex = STONE_TEX[(c + s) % 3]
        for j in range(7):
            y = y0 + j
            if y > 117:
                break
            for i in range(w):
                xx = x + i
                if not 26 <= xx <= 90:
                    continue
                if j == 6 or i == w - 1:
                    ch = "3"
                elif j == 0 or i == 0:
                    ch = shift(tone, 1)
                elif j == 5:
                    ch = shift(tone, -1) if (i + c) % 4 else tone
                else:
                    ch = {"b": tone, "e": shift(tone, -1), "f": shift(tone, 1)}[tex[j - 1][(i + s * 3) % 16]]
                t.put(xx, y, ch)
        x += w
for y in range(118):                        # the breast's lit left edge, its shaded right side, its shade on the wall
    t.put(26, y, "7" if y % 7 != 6 else "4")
    t.put(89, y, shift(t.g[y][89], -1)); t.put(90, y, "2" if y % 7 != 6 else "3")
    t.put(91, y, shift(t.g[y][91], -1)); t.put(92, y, shift(t.g[y][92], -1) if y % 2 else t.g[y][92])

# the firebox: an arch of pale stones round the dark opening (centre x 58, the arch's top at y 80)
OUTER = [9, 13, 16, 18, 19, 20, 21, 22, 22, 23, 23, 24, 24]     # half-widths of the arch from y 80 down
INNER = [-1, -1, -1, 8, 12, 14, 16, 17, 18, 18, 19, 19, 20]     # half-widths of the opening
JOINTS = (-21, -15, -8, 8, 15, 21)
for y in range(80, 118):
    r = y - 80
    ow = OUTER[r] if r < len(OUTER) else 24
    iw = INNER[r] if r < len(INNER) else 20
    for dx in range(-ow, ow + 1):
        x = 58 + dx
        if abs(dx) <= iw:                                       # the opening
            depth = y - 80
            ch = "1"
            if depth > 18:
                ch = "2" if (x + y) % 3 else "1"
            if depth > 27 and (x * 7 + y * 13) % (5 if depth > 31 else 9) == 0:
                ch = "x"                                         # the back wall lit red low down
            t.put(x, y, ch)
            continue
        edge_out = abs(dx) == ow or (r > 0 and abs(dx) > (OUTER[r - 1] if r - 1 < len(OUTER) else 24))
        edge_in = abs(dx) == iw + 1 or (r + 1 < len(INNER) and abs(dx) <= INNER[r + 1])
        if edge_in:
            ch = "9" if dx < 0 else "8"                          # lit by the fire inside
        elif edge_out:
            ch = "8" if dx < 0 else "6"
        else:
            ch = "7" if (x + 2 * y) % 5 else ("8" if dx < 0 else "6")
        if dx in JOINTS and r < 13 or (r >= 13 and (y - 93) % 7 == 0):
            ch = "4"
        t.put(x, y, ch)
for x in range(37, 80):                                         # embers on the firebox floor
    t.put(x, 115, "z" if (x * 7) % 5 < 2 else "y")
    t.put(x, 116, "y" if (x * 3) % 4 else "a")
    t.put(x, 117, "x")

# the hearthstone, out onto the floor (x 24-92, y 118-124): a lit top face, a shaded front, joints
HEARTH = [
    "889898988898989889898988898989889898988898989889898988898989889898988",
    "787778777877787778777877787778777877787778777877787778777877787778777",
    "777677767776777677767776777677767776777677767776777677767776777677767",
    "556556565556564556556565556564556556565556564556556565556564556556565",
    "545545454545453545545454545453545545454545453545545454545453545545454",
    "444344434443444344434443444344434443444344434443444344434443444344434",
    "222222222222222222222222222222222222222222222222222222222222222222222",
]
fill(24, 118, HEARTH)
for x in (41, 58, 75):
    for y in (121, 122, 123):
        t.put(x, y, "3")
t.put(24, 118, "7"); t.put(92, 118, "6")

# ---------------------------------------------------------------- the night sky in the window (panes x 139-156, 160-177; y 35-54, 58-77)
SKY_ROWS = [  # top to bottom, a band of each shade, dithered into the next
    "<<<<<<<<<<<<<<<<<<", "<<<<<<<<<<<<<<<<<<", "<<<<<<<<<<<<<<<<<<", "<<<<><<<<<<<><<<<<", "<<<<<<<><<<<<<<<<>",
    "<><<<<<<<<><<<<<<<", "<<<<><<<<<<<<<><<<", "<><<<<<><<<<><<<<<", "><<<><<<><<<><<><<", "<<><<><<<><<<><<<>",
    "><><<><><<><><<><>", "<><><><><><><><><>", "><><><><><><><><><", ">>><>>><>>><>>>><>", ">>>>>>>>>>>>>>>>>>",
    ">>>>>>>>>>>>>>>>>>", ">>>>^>>>>>>>^>>>>>", ">>>>>>>^>>>>>>>>>^", ">^>>>>>>>>^>>>>>>>", ">>>>^>>>^>>>>^>>>>",
]
SKY_LOW = [
    ">^>>>^>>^>>>^>>>^>", "^>>^>>^>^>>^>>^>>^", ">^>^>^>^>^>^>^>^>^", "^>^^>^^>^^>^^>^^>^", "^^^^^^^^^^^^^^^^^^",
    "^^^^^^^^^^^^^^^^^^", "^^^~^^^^^^^~^^^^^^", "^^^^^^^~^^^^^^^^~^", "^~^^^^^^^~^^^^^^^^", "^^^~^^~^^^^^~^^~^^",
    "~^^~^^^~^^~^^^~^^~", "^~^~^~^~^~^~^~^~^~", "~^~~^~~^~~^~~^~~^~", "~~~~~~~~~~~~~~~~~~", "~~~*~~~~~~~*~~~~~~",
    "~~~~~~~*~~~~~~~*~~", "~*~~~*~~~*~~~*~~~*", "*~*~*~*~*~*~*~*~*~", "~*~*~*~*~*~*~*~*~*", "**~***~***~***~***",
]
for x0 in (139, 160):
    fill(x0, 35, SKY_ROWS)
    fill(x0, 58, SKY_LOW)
HILLS = [  # the far hills and a line of trees against the sky, along the bottom of the lower panes
    "...............<<<", "..........<<<<<<<<", ".<<.....<<<<<<<<<<", "<<<<..<<<<<<<<<<<<", "<<<<<<<<<<<<<<<<<<",
]
HILLS_R = ["<<................", "<<<<<.......<.....", "<<<<<<<...<<<<....", "<<<<<<<<<<<<<<<<<.", "<<<<<<<<<<<<<<<<<<"]
fill(139, 73, HILLS)
fill(160, 73, HILLS_R)
MOON = ["...gh...", "..h!g...", ".h!h....", ".!h.....", ".!h.....", ".h!g....", "..h!h...", "...hg..."]
for j, r in enumerate(MOON):
    for i, ch in enumerate(r):
        t.put(165 + i, 38 + j, ch)
for x, y, ch in ((143, 38, "h"), (152, 45, "!"), (147, 51, "g"), (175, 50, "h"), (171, 37, "g"), (141, 62, "h"),
                 (150, 66, "g"), (163, 61, "!"), (174, 65, "g"), (154, 59, "g"), (145, 44, "g")):
    t.put(x, y, ch)
t.put(152, 44, "g"); t.put(152, 46, "g"); t.put(151, 45, "g"); t.put(153, 45, "g")   # a twinkle

# ---------------------------------------------------------------- the rug (an oval round x 200, y 164)
RUG_HALF = [14, 24, 31, 36, 40, 43, 45, 47, 48, 49, 50, 51, 51, 52, 52, 52, 51, 51, 50, 49, 48, 47, 45, 43, 40, 36, 31, 24, 14]
RUG_TILE = [  # its middle: a red field with a dark-red and gold lozenge pattern (relative to the CLOTH ramp at N)
    "bbbdbbbbbbbbdbbb", "bbdldbbbbbbdldbb", "bdlLldbbbbdlLldb", "bbdldbbkkbbdldbb", "bbbdbbkddkbbdbbb",
    "bbbbbkdbbdkbbbbb", "bbbbbbkddkbbbbbb", "bbbdbbbkkbbbdbbb",
]
for j, half in enumerate(RUG_HALF):
    y = 150 + j
    for x in range(200 - half, 200 + half):
        dx = (x - 200 + 0.5) / half if half else 1
        e = abs(dx)
        ring = j in (0, 1, len(RUG_HALF) - 1, len(RUG_HALF) - 2) or e > 1 - 3.2 / half
        band = j in (2, 3, len(RUG_HALF) - 3, len(RUG_HALF) - 4) or 1 - 5.6 / half < e <= 1 - 3.2 / half
        if ring:
            ch = "L" if (x + y) % 3 else "M"
            if j < 2 or (dx < -0.5 and j < 14):
                ch = "M" if (x + y) % 3 else "N"                # its lit far and left rims
            if j > len(RUG_HALF) - 3:
                ch = "K" if (x + y) % 4 else "L"
        elif band:
            ch = "W" if (x + y) % 4 else ("X" if dx < 0 else "V")
            if j > len(RUG_HALF) - 5 or dx > 0.55:
                ch = "V" if (x + y) % 4 else "U"
        else:
            ch = rel(RUG_TILE[(y - 154) % 8][(x - 200) % 16], "N", "CLOTH")
            if dx > 0.45 or j > 21:
                ch = shift(ch, -1) if (x + y) % 2 else ch      # the far right and the near edge in a little shade
        t.put(x, y, ch)
for x in range(162, 240):                                       # its shadow on the boards along the near edge
    if t.g[179][x] in "ABCDEFGHI":
        t.put(x, 179, shift(t.g[179][x], -1))

# ---------------------------------------------------------------- light and shade (hand-placed zones: shift each pixel a step)
def zone(x0, y0, x1, y1, n, dither=False, only=None):
    for y in range(max(0, y0), min(H, y1 + 1)):
        for x in range(max(0, x0), min(W, x1 + 1)):
            if dither and (x + y) % 2:
                continue
            ch = t.g[y][x]
            if only and ch not in only:
                continue
            t.put(x, y, shift(ch, n))


WOOD = "ABCDEFGHI"
WALL = "pqrstuvw"
# the fire's warm light on the floor in front of the hearth: rings round the fire (x 58), +1 inside the first
# reach, dithered beyond it, +1 more close in (a hand-typed table: rows, reach, near reach)
GLOW = [(118, 125, 96, 52), (126, 135, 88, 44), (136, 143, 80, 34), (144, 152, 70, 22), (153, 162, 58, 0),
        (163, 173, 44, 0), (174, 185, 26, 0)]
for y0, y1, reach, near in GLOW:
    for y in range(y0, y1 + 1):
        for x in range(0, 58 + reach + 10):
            d = abs(x - 58)
            ch = t.g[y][x]
            if ch not in WOOD:
                continue
            n = 0
            if d <= reach:
                n = 1
            elif d <= reach + 10 and (x + y) % 2 == 0 and (d <= reach + 5 or (x + 2 * y) % 4 == 0):
                n = 1
            if near and (d <= near - 6 or (d <= near and (x + y) % 2 == 0)):
                n += 1
            if n:
                t.put(x, y, shift(ch, n))
zone(93, 93, 107, 117, 1, True, WOOD)                           # on the wainscot beside it
zone(0, 93, 24, 117, 1, True, WOOD)
# the sconces' warm light on the plaster
def glow(cx, cy, r_solid, r_dither, n=1):
    for y in range(cy - r_dither, cy + r_dither + 1):
        for x in range(cx - r_dither, cx + r_dither + 1):
            d = ((x - cx) ** 2 + ((y - cy) * 1.2) ** 2) ** 0.5
            if t.g[y][x] in WALL and (d <= r_solid or (d <= r_dither and (x + y) % 2 == 0)):
                t.put(x, y, shift(t.g[y][x], n))


for cx in (124, 253):
    glow(cx, 56, 6, 11)
    glow(cx, 56, 2, 4)
glow(321, 88, 0, 7)                                              # and the bar candle's
# shade: under the window sill, the shelves and the banner, the counter and the barrels on the floor
zone(133, 85, 183, 86, -1, False, WALL)
zone(135, 87, 181, 88, -1, True, WALL)
for sy in (49, 73):
    zone(262, sy, 390, sy + 1, -1, False, WALL)
    zone(262, sy + 2, 390, sy + 2, -1, True, WALL)
zone(240, 36, 240, 66, -1, False, WALL)
zone(241, 37, 241, 64, -1, True, WALL)
zone(254, 130, 399, 131, -1, False, WOOD)
zone(254, 132, 399, 133, -1, True, WOOD)
zone(216, 128, 254, 129, -1, False, WOOD)
zone(216, 130, 254, 130, -1, True, WOOD)
zone(24, 125, 93, 125, -1, False, WOOD)
zone(26, 126, 93, 126, -1, True, WOOD)
# the room's near corners falling into shade
zone(0, 186, 30, 199, -1, True, WOOD)
zone(370, 186, 399, 199, -1, True, WOOD)
zone(0, 192, 14, 199, -1, True, WOOD)
zone(386, 192, 399, 199, -1, True, WOOD)

assert all(ch != "." for row in t.g for ch in row), "a hole in the room"
t.write("room_surfaces_v2", HERE)
