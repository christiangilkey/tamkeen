"""Lantern bay, the fishing spot at the village pier (the owner, 2026-11-28: the default pond "remade and renamed to fit
the new village"; his pick of names: "Lantern bay"). Two new layers of the pond's backdrop (habitat/harbour/, 320 x 144
each, as the other scenes' layers), drawn by hand: hand-designed pixel plans, each shape placed on purpose (nothing
random). The dusk sky stays as it was (copied from the shore scene).

far.txt: the village across the bay at dusk, backlit by the sunset: slate roofs catching the last light on their edges,
dark walls with lit windows, the town hall's bell tower with its lit belfry and a gold finial, chimneys, round trees to
the east, and on the headland to the west a small lighthouse with its lantern lit (the bay's namesake) and a soft halo.
Below it the bay itself: the sky's glow on the water at the horizon, deepening to the village sea's blue, with the
warm reflections of the windows and the lantern trembling on it.

mid.txt: the waterfront on the quay: two village lamp posts with their lanterns lit, a stack of crates, a barrel, nets
hung to dry between two poles with their cork floats, a mooring bollard with a coil of rope, and a lobster pot.

ground.txt: the quay along the near bank (in place of the shore's neon sand): its top edge lit by the sunset, flagstones,
a face of stone blocks in staggered courses, iron mooring rings, weeds in the cracks, wet stone at the waterline.

Palette: the village's (props_more PLANK, IRON, GOLD; the village sea from battle/terrain/deep_water) with dusk
silhouette tones taken between the sky's bands (#62289e, #9a36a6) and the night.
Writes far.txt, mid.txt and ground.txt (the plans grid.py reads).
"""
import math
from pathlib import Path

W, H = 320, 144

FAR_PAL = {
    "K": "#120e2a",  # the deepest silhouette (outline, under the eaves)
    "A": "#1e1840",  # walls
    "B": "#2a2050",  # slate roofs
    "C": "#40306a",  # roof edges catching the sunset behind them
    "D": "#5e4486",  # ridges and peaks, the brightest
    "L": "#1a1838",  # the far shore
    "T": "#18203e",  # trees
    "t": "#2a3058",  # trees' lit edge
    "Y": "#ffe08a",  # a lit window
    "y": "#f0a040",  # its lower half, warmer
    "h": "#fff4c8",  # the lighthouse lantern's heart
    "g": "#ffb860",  # its halo
    "w": "#3a3264",  # the lighthouse's lit side
    "W": "#5a4c84",  # its bands
    "1": "#4a3a8a", "2": "#2e3478", "3": "#1e3a72", "4": "#13396e", "5": "#0e2b58",  # the bay, horizon to near
    "r": "#ffc860",  # a reflection, bright
    "R": "#c87838",  # a reflection, dim
}


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h and ch != ".":
            self.g[y][x] = ch

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else "."

    def rect(self, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, ch)

    def rows(self, x0, y0, art):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                self.put(x0 + i, y0 + j, ch)

    def write(self, name, pal):
        lines = [f"# {name} (planned by hand: game/art-src/habitat/harbour/plans/lantern_bay.py)", f"SIZE {self.w} {self.h}"]
        lines += [f"{k}={v}" for k, v in pal.items()]
        lines += ["".join(r) for r in self.g]
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF everywhere)


# ================================================================ far: the village across the bay
f = Grid(W, H)
HORIZON = 96  # the far shore meets the water


def shore_top(x):
    """The far shore's top: the headland in the west (the lighthouse's), a gentle rise under the village."""
    if x <= 28:
        return 82
    if x <= 44:
        return 82 + round((x - 28) * 10 / 16)
    if 60 <= x <= 250:
        return 92 - round(4 * math.sin(math.pi * (x - 60) / 190))
    return 92


# the bay: bands from the sky's glow at the horizon to the village sea's blue, checkered where they meet
BANDS = [(HORIZON, "1"), (99, "2"), (103, "3"), (109, "4"), (122, "5")]
for y in range(HORIZON, H):
    ch = [c for (y0, c) in BANDS if y >= y0][-1]
    for x in range(W):
        f.put(x, y, ch)
for (y0, c) in BANDS[1:]:
    prev = [cc for (yy, cc) in BANDS if yy < y0][-1]
    for x in range(W):
        if (x + y0) % 2 == 0:
            f.put(x, y0, prev)  # (the row where a band starts keeps half of the band above)
# the far shore: dark land down to the water, its top edge a shade lighter
for x in range(W):
    top = shore_top(x)
    for y in range(top, HORIZON):
        f.put(x, y, "L")
    f.put(x, top, "B" if x % 7 else "C")

# ---- trees: round crowns, lit along their tops (drawn first: the houses stand in front of them)
TREES = [(40, 79, 5), (252, 86, 6), (264, 84, 8), (300, 85, 7), (314, 87, 5), (128, 84, 4)]
for (cx, cy, r) in TREES:
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + ((y - cy) * 1.1) ** 2 <= r * r + 1:
                f.put(x, y, "T")
    for x in range(cx - r + 1, cx + r):  # (the lit rim: the crown's top pixels)
        for y in range(cy - r - 1, cy + 1):
            if f.get(x, y) == "T":
                f.put(x, y, "t")
                break
    for y in range(cy + r - 1, shore_top(cx) + 1):  # its trunk down to the ground
        f.put(cx, y, "K")


def house(x0, x1, wall, roof, roof_h, windows=(), chimney=None):
    """A house standing on the shore: walls `wall` rows high from the ground at its middle; a gable ("gable": the
    slopes meet at a point) or a hipped roof ("hip": slopes `roof_h` rows, then a flat ridge); lit windows at
    (x, rows up from the ground, w, h); a chimney at x."""
    base = shore_top((x0 + x1) // 2) - 1
    top = base - wall + 1
    for x in range(x0, x1 + 1):
        for y in range(top, shore_top(x)):
            f.put(x, y, "A")
    f.rect(x0, top, x1, top, "K")  # (the shadow under the eaves)
    # the roof
    n = (x1 - x0) // 2 + 1 if roof == "gable" else roof_h
    for k in range(n):
        y = top - 1 - k
        a, b = x0 - 1 + k, x1 + 1 - k
        if a > b:
            break
        for x in range(a, b + 1):
            f.put(x, y, "B")
        f.put(a, y, "C")
        f.put(b, y, "C")
        if k == n - 1 or b - a <= 1:
            for x in range(a, b + 1):
                f.put(x, y, "D")  # the ridge or the peak, brightest
    if chimney is not None:
        roof_y = next(y for y in range(top - n - 1, top) if f.get(chimney, y) in "BCD")
        f.rect(chimney, roof_y - 3, chimney + 1, roof_y, "B")
        f.put(chimney, roof_y - 3, "C")
        f.put(chimney + 1, roof_y - 3, "D")
    for (wx, up, ww, wh) in windows:
        for j in range(wh):
            for i in range(ww):
                f.put(wx + i, base - up + j, "Y" if j < (wh + 1) // 2 else "y")
    return base


WINDOWS = []  # (x, y) of each lit window's middle, for its reflection
def lit(x0, x1, wall, roof, roof_h, windows=(), chimney=None):
    base = house(x0, x1, wall, roof, roof_h, windows, chimney)
    for (wx, up, ww, wh) in windows:
        WINDOWS.append((wx + ww // 2, base - up))


# cluster west of the tower (on the rise)
lit(48, 59, 6, "gable", 0, [(52, 4, 2, 2)])
lit(61, 78, 11, "hip", 5, [(64, 9, 2, 2), (71, 9, 2, 2), (67, 4, 2, 2)])
lit(80, 91, 13, "gable", 0, [(84, 11, 1, 2), (84, 5, 2, 2)], chimney=88)
lit(93, 110, 9, "gable", 0, [(97, 6, 2, 2), (104, 6, 2, 2)])
lit(112, 124, 7, "hip", 4, [(117, 4, 2, 2)])

# ---- the town hall's bell tower: a tall square tower, its belfry lit (a bell in the arch), a steep slate spire with a
# gold finial
TX0, TX1 = 132, 147
tbase = shore_top(140) - 1
for x in range(TX0, TX1 + 1):
    for y in range(56, shore_top(x)):
        f.put(x, y, "A")
f.rect(TX0, 56, TX1, 56, "K")
f.rect(TX0 - 1, 55, TX1 + 1, 55, "C")  # the cornice
for x in (TX0, TX1):  # (its corners a shade lighter: stone quoins)
    for y in range(57, tbase, 3):
        f.put(x, y, "B")
f.rows(136, 58, [   # the belfry's round arch, lit from inside, the bell hanging in its top
    "..YYYY..",
    ".YYKKYY.",
    ".YKKKKY.",
    ".YKKKKY.",
    ".yyKKyy.",
    ".yyyyyy.",
    ".yyyyyy.",
])
f.rect(135, 65, 144, 65, "K")  # its sill
f.rect(139, 74, 140, 76, "Y")  # a window lower down
f.rect(139, 77, 140, 77, "y")
for k in range(18):  # the spire: in by one every two rows
    y = 54 - k
    a, b = TX0 - 1 + k // 2, TX1 + 1 - k // 2
    if a > b:
        break
    for x in range(a, b + 1):
        f.put(x, y, "B")
    f.put(a, y, "C")
    f.put(b, y, "D" if k % 2 else "C")
for y in range(33, 37):
    f.put(139, y, "C")
    f.put(140, y, "K")
f.rows(139, 31, ["yY", "Yy"])  # the gold finial
WINDOWS.append((139, 61))

# cluster east of the tower
lit(152, 165, 10, "gable", 0, [(155, 7, 2, 2), (160, 7, 2, 2)], chimney=162)
lit(167, 186, 8, "hip", 6, [(170, 5, 2, 2), (175, 5, 2, 2), (180, 5, 2, 2)])
lit(188, 199, 14, "gable", 0, [(192, 12, 2, 2), (192, 6, 2, 2)], chimney=196)
lit(201, 218, 9, "gable", 0, [(205, 6, 2, 2), (212, 6, 2, 2)])
lit(220, 232, 6, "hip", 4, [(225, 4, 2, 2)])
lit(234, 244, 5, "gable", 0, [(238, 3, 2, 2)])
lit(276, 290, 6, "gable", 0, [(281, 4, 2, 2)])

# ---- the lighthouse on the headland: a banded tower, its gallery, the lit lantern, a pointed cap, a soft halo
LX = 18
for y in range(70, 82):
    f.rect(LX, y, LX + 5, y, "A")
    f.put(LX, y, "w")
    f.put(LX + 1, y, "w")
for y in range(62, 70):
    f.rect(LX + 1, y, LX + 5, y, "A")
    f.put(LX + 1, y, "w")
    f.put(LX + 2, y, "w")
for y in (66, 74, 78):  # its bands
    for x in range(LX, LX + 6):
        if f.get(x, y) in "Aw":
            f.put(x, y, "W")
f.rect(LX - 1, 61, LX + 6, 61, "C")  # the gallery
f.put(LX - 1, 60, "C")
f.put(LX + 6, 60, "C")
f.rows(LX, 56, [  # the lantern room, lit
    "yhhhhy",
    "yhhhhy",
    "yhhhhy",
    "yhhhhy",
    "KyyyyK",
])
f.rows(LX, 53, ["KBBBBK", ".KBBK.", "..CD.."])  # the cap
f.put(LX + 2, 52, "y")
f.put(LX + 3, 52, "Y")
for (dx, dy) in ((-5, 0), (10, 0), (-3, -4), (8, -4), (-3, 4), (8, 4), (2, -7), (3, -7)):  # its glow: points of light
    if f.get(LX + dx, 58 + dy) == ".":
        f.put(LX + dx, 58 + dy, "g")
WINDOWS.append((LX + 2, 58))

# ---- the reflections: under each light, short dashes trembling down the water, fainter as they go
DASH_ROWS = (98, 100, 103, 106, 110)            # (rows a window's light falls on, further apart as it comes nearer)
DASH = ((-1, 2, "r"), (0, 2, "r"), (-1, 3, "R"), (0, 1, "R"), (-1, 2, "R"))  # (offset, length, colour) for each
for (wx, wy) in WINDOWS:
    if wx < 30:
        continue
    for k, (y, (dx, n, ch)) in enumerate(zip(DASH_ROWS, DASH)):
        if (wx + k) % 4 == 3:
            continue  # (a ripple swallows one now and then)
        for i in range(n):
            f.put(wx + dx + i + (wx % 2 if k % 2 else 0), y, ch)
for k, y in enumerate(range(97, 116, 2)):  # the lantern's: a long trembling column of light
    n = 4 if k < 3 else 3 if k < 6 else 2
    x0 = LX + 1 + (0, 1, -1, 0, 1, 0, -1, 1, 0, 0)[k] - (1 if n == 4 else 0)
    for i in range(n):
        f.put(x0 + i, y, "r" if k < 5 else "R")
f.write("far", FAR_PAL)

# ================================================================ mid: the waterfront on the near bank
MID_PAL = {
    "K": "#1e120e", "e": "#46291a", "p": "#5e3a22", "r": "#7a4e2c", "a": "#966636", "q": "#b28048", "w": "#cc9e62",  # wood
    "I": "#1e1a2c", "i": "#3a3450", "j": "#5a5470",  # iron
    "Y": "#ffe08a", "y": "#f0a040", "g": "#ffb860",  # lantern light
    "o": "#c8a060", "O": "#8a6a3a",  # rope
}
m = Grid(W, H)
BANK = 117  # where things stand on the quay (its lit edge, ground.txt, overlaps their foot by a row)


def lamp(cx):
    """A village lamp post (as the yard's): a base, the post, a lantern cage with its glass lit, a cap, a halo."""
    m.rows(cx - 2, BANK - 2, ["IiiiI", "IIIII", ".III."])
    for y in range(92, BANK - 2):
        m.put(cx - 1, y, "j" if y % 6 else "i")
        m.put(cx, y, "I")
    m.rows(cx - 3, 81, [
        "...I...",
        "..III..",
        ".IiiiI.",
        "IIIIIII",
        "IYYYYYI",
        "IYYYYyI",
        "IYYYyyI",
        "IyyyyyI",
        "IIIIIII",
        ".IiiiI.",
        "..III..",
    ])
    for (dx, dy) in ((-6, 0), (6, 0), (-4, -5), (4, -5), (-4, 5), (4, 5), (0, -8)):  # its glow: points of light
        if m.get(cx + dx, 86 + dy) == ".":
            m.put(cx + dx, 86 + dy, "g")


def crate(x0, y0):
    """A crate, 10 x 9: a frame of darker boards, planks across, a diagonal brace."""
    m.rect(x0, y0, x0 + 9, y0 + 8, "r")
    m.rect(x0, y0, x0 + 9, y0, "K")
    m.rect(x0, y0 + 8, x0 + 9, y0 + 8, "K")
    m.rect(x0, y0, x0, y0 + 8, "K")
    m.rect(x0 + 9, y0, x0 + 9, y0 + 8, "K")
    m.rect(x0 + 1, y0 + 1, x0 + 8, y0 + 1, "a")  # the top board lit
    m.rect(x0 + 1, y0 + 4, x0 + 8, y0 + 4, "p")  # a seam
    for k in range(7):
        m.put(x0 + 1 + k, y0 + 7 - k, "q" if k % 2 else "a")  # the brace
    m.rect(x0 + 1, y0 + 2, x0 + 1, y0 + 7, "p")
    m.rect(x0 + 8, y0 + 2, x0 + 8, y0 + 7, "e")


lamp(98)
crate(124, BANK - 9)
crate(135, BANK - 9)
crate(129, BANK - 18)
# the barrel: staves lit on the left, two iron hoops, its top
m.rows(150, BANK - 11, [
    ".KKKKKK.",
    "KaqqqarK",
    "KIIIIIIK",
    "KaqaarpK",
    "KqaarrpK",
    "KqaarrpK",
    "KqaarrpK",
    "KaqarrpK",
    "KIIIIIIK",
    "KaaarppK",
    ".KKKKKK.",
])
# nets hung to dry: two poles, a rope sagging between them, the net's diamond mesh hanging from it (deeper in the
# middle), cork floats along its foot
P0, P1 = 194, 238
for px in (P0, P1):
    for y in range(92, BANK + 1):
        m.put(px, y, "K")
        m.put(px + 1, y, "r" if y % 5 else "p")
    m.put(px, 91, "K")
    m.put(px + 1, 91, "a")
for x in range(P0 + 2, P1):
    u = (x - P0) / (P1 - P0)
    top = 93 + round(3 * math.sin(math.pi * u))
    foot = 105 + round(4 * math.sin(math.pi * u))
    m.put(x, top, "o")
    for y in range(top + 1, foot):
        if (x + y) % 4 == 0 or (x - y) % 4 == 0:
            m.put(x, y, "O")  # (the mesh: cords crossing on the diagonal)
    if (x - P0) % 6 == 3:
        m.rows(x - 1, foot - 1, ["Kq", "qa"])  # a cork float
m.rows(256, BANK - 7, [".KKK.", "KqaeK", "KaeeK", ".KeK.", ".KeK.", ".KeK.", "KKKKK"])  # the bollard
m.rows(246, BANK - 3, [".KKKK.", "KoOOoK", "KOooOK"])  # the coil of rope at its foot
# the lobster pot at the waterline: a rounded cage of withies on a board base
m.rows(298, BANK - 9, [
    "..KKKKKK..",
    ".KaKaaKaK.",
    "KaK.aK.aKK",
    "K.aK.aK.aK",
    "KaK.aK.aKK",
    "K.aK.aK.aK",
    "KKKKKKKKKK",
    "KrrrrrrrrK",
    "KKKKKKKKKK",
])
lamp(278)
m.write("mid", MID_PAL)

# ================================================================ ground: the quay along the near bank
GROUND_PAL = {
    "S": "#9a8494",  # the top edge, lit by the sunset
    "s": "#7a6a80",  # flagstones
    "j": "#5a4c66",  # their joints; a block's lit top
    "b": "#4a4058",  # the face's blocks
    "m": "#2a2238",  # mortar, the shadow under the edge, wet stone at the waterline
    "M": "#1c1628",  # below the waterline (hidden by the pond)
    "I": "#1e1a2c", "i": "#5a5470",  # an iron ring
    "G": "#3e6a2e", "g": "#5e8c3a",  # weeds
}
q = Grid(W, H)
TOP = 117
for x in range(W):
    q.put(x, TOP, "S")
    q.put(x, TOP + 1, "j" if (x + 7) % 16 == 0 else "s")  # flagstones and their joints
    q.put(x, TOP + 2, "m")  # the shadow under the edge
    for y in range(TOP + 3, 128):  # the face: courses of blocks, 3 rows each, joints staggered
        course = (y - TOP - 3) // 3
        row = (y - TOP - 3) % 3
        if row == 2:
            ch = "m"  # the mortar between courses
        elif (x + course * 7) % 14 == 0:
            ch = "m"  # a joint between blocks
        else:
            ch = "j" if row == 0 else "b"
        q.put(x, y, ch)
    q.put(x, 127, "m")  # wet stone at the waterline
    for y in range(128, H):
        q.put(x, y, "M")
for rx in (58, 170, 286):  # iron mooring rings in the face
    q.rows(rx - 2, TOP + 4, [".II.", "I..I", "I..I", ".Ii."])
for (wx, art) in ((22, ["g.G", "GgG"]), (118, [".g", "gG"]), (204, ["G.g", "gGG"]), (262, [".g.", "GgG"]), (311, ["g", "G"])):
    q.rows(wx, TOP - len(art) + 1, art)  # weeds in the cracks along the edge
q.write("ground", GROUND_PAL)
print("ok")
