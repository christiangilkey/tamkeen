"""The paddle steamer, 112 x 112, four frames: a hand-designed pixel plan (shapes and details set here one by one, each
part placed on purpose; nothing random). Writes steamer_f1..f4.txt (the plans grid.py reads).

An old side-wheeler facing right, lit from the upper left. A rusty riveted iron hull with a pointed bow: a wooden
rubbing strake, a teal band, plates with seams, rivets and rust running from them, a riveted patch by the stern,
portholes, an anchor at the bow, a black boot-top at the waterline. On the deck a cream deck house with teal trim,
lit windows, a door and a life ring; the upper deck with its railing, a second smaller cabin, a pilot house with a red
roof (set a little crooked) and a bell; a tall iron stack, leaning a touch, with a brass band and a brass crown. Over
the wheel, a ribbed paddle box (a fan of cream panels and teal ribs round a brass half-medallion); below it the wheel
turns (an eighth of a turn over the four frames), its blades splashing into the water. Rigging with bunting runs from
the crown to the bow lamp and to the stern flag. Smoke puffs drift up and back from the crown, growing as they go.
Palette: the village props' (props_more PLANK, IRON, ROOF, GOLD; village_props CANVAS, TEAL, YELLOW, APPLE, BLUE;
village_ground SLATE; dungeon_art RUST).
"""
import math
from pathlib import Path

W, H = 112, 96
PAL = {
    # hull: ROOF ramp (rusty red iron), RUST, IRON (boot-top)
    "K": "#260c10", "R": "#9a3e26", "m": "#7c2c1e", "n": "#5c1e18", "o": "#b45430", "u": "#9c5a2c",
    "i": "#2a2a38", "j": "#1a1a26",
    # wood: PLANK
    "q": "#b28048", "r": "#7a4e2c", "p": "#5e3a22", "e": "#46291a", "a": "#966636",
    # teal trim: TEAL
    "t": "#2a868a", "T": "#1e6870", "z": "#164c56", "Z": "#10343c", "l": "#3ea6a2",
    # cream paint: CANVAS
    "c": "#dcd4cc", "C": "#bcb2b2", "h": "#f2ece2", "v": "#968a92", "k": "#4a3e4a", "x": "#6e6270",
    # windows: YELLOW (lit), BLUE (dark glass)
    "W": "#fff4b4", "y": "#f8e27a", "Y": "#ecc84c", "d": "#d2a834", "g": "#142250", "G": "#1e3474", "b": "#5488d4",
    # roofs: SLATE
    "s": "#5e6e88", "S": "#3e4a64", "0": "#1a2030",
    # iron stack: IRON
    "1": "#9496a2", "2": "#727282", "3": "#565666", "4": "#3e3e4e", "5": "#0e0e16",
    # brass: GOLD
    "6": "#fce47c", "7": "#d8aa30", "8": "#b48420", "9": "#8a5c16", "%": "#5e3a0e",
    # red (pilot house roof, flag, life ring, bunting): APPLE / ROOF
    "A": "#f0604a", "B": "#d0342e", "D": "#6a1420", "E": "#b45430", "F": "#7c2c1e", "&": "#3e1414",
}

g = [["."] * W for _ in range(H)]


def put(x, y, ch):
    if 0 <= x < W and 0 <= y < H and ch != ".":
        g[y][x] = ch


def rows(x0, y0, art):
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            put(x0 + i, y0 + j, ch)


def line(x0, y0, x1, y1, ch):
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n + 1):
        put(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), ch)


# ---------------- the hull ----------------
# the gunwale's top row for each x (the sheer: low amidships, rising to the bow), hand-set
TOP = {}
for x in range(4, 10): TOP[x] = 76
for x in range(10, 31): TOP[x] = 77
for x in range(31, 76): TOP[x] = 78
for x in range(76, 89): TOP[x] = 77
for x in range(89, 97): TOP[x] = 76
for x in range(97, 102): TOP[x] = 75
for x in range(102, 105): TOP[x] = 74
TOP.update({105: 73, 106: 73, 107: 72, 108: 72, 109: 71})
STERN = {**{y: 4 for y in range(76, 83)}, **{y: 5 for y in range(83, 87)}, **{y: 6 for y in range(87, 90)}, 90: 7, 91: 7, 92: 8}
BOW = {71: 109, 72: 109, 73: 108, 74: 108, 75: 107, 76: 106, 77: 106, 78: 105, 79: 104, 80: 104, 81: 103, 82: 102,
       83: 102, 84: 101, 85: 100, 86: 100, 87: 99, 88: 98, 89: 98, 90: 97, 91: 96, 92: 96}
WATER = 92


def hull_has(x, y):
    return x in TOP and TOP[x] <= y <= WATER and x >= STERN.get(y, 4) and x <= BOW.get(y, 109)


def house_bottom(x):
    return TOP[x] - 1


for x in range(4, 110):
    for y in range(TOP[x], WATER + 1):
        if not hull_has(x, y):
            continue
        k = y - TOP[x]
        ch = ("K" if k == 0 else "q" if k == 1 else "r" if k == 2 else "t" if k == 3 else "T" if k == 4 else
              "R" if k <= 7 else "m" if y <= 86 else "n" if y <= 88 else "i" if y <= 90 else "j")
        if not hull_has(x - 1, y) or not hull_has(x + 1, y):  # stern and bow edges
            ch = "K"
        put(x, y, ch)
# a few chips in the teal band showing rust
for (x, y) in ((15, 80), (16, 80), (58, 81), (84, 80), (93, 79)):
    put(x, y, "u")
# plate seams (darker) with rivets every third pixel, and a seam along the hull with rivets above it
for sx in (18, 32, 46, 60, 74, 88):
    for y in range(TOP[sx] + 5, 89):
        put(sx, y, "n")
        if (y - TOP[sx]) % 3 == 0:
            put(sx + 1, y, "o")
for x in range(6, 99):
    if hull_has(x, 84) and g[84][x] != "K":
        put(x, 84, "n")
        if x % 4 == 2 and g[83][x] not in "K":
            put(x, 83, "o")
# rust running down from rivets and portholes
for (x, y0, y1) in ((19, 85, 88), (33, 85, 87), (61, 85, 88), (75, 85, 89), (89, 85, 88), (25, 84, 86), (83, 84, 87)):
    for y in range(y0, y1 + 1):
        put(x, y, "o" if y == y0 else "u")
# a riveted patch by the stern (a plate of another shade)
rows(9, 85, ["nnnnnnn", "nouuuon", "nuuuuun", "nouuuon"])
# portholes: brass rings, dark glass with a glint
for px in (22, 80, 91):
    rows(px, 79, [".78.", "7gb8", "8Gg9", ".99."])
# the anchor at the bow
rows(96, 79, ["..3..", ".343.", "..3..", "3.3.3", ".434."])
# ---------------- the stern and bow railings, the flag, the lamp ----------------
for x0, x1 in ((5, 11), (88, 106)):
    for x in range(x0, x1 + 1):
        top = TOP[x] - 5
        put(x, top, "t")
        if (x - x0) % 3 == 0 or x == x1:
            for y in range(top + 1, TOP[x]):
                put(x, y, "T")
# the stern flag: a pole, a brass knob, a red pennant streaming aft
for y in range(48, 76):
    put(6, y, "e")
put(6, 47, "7")
rows(1, 48, ["AAAAA", ".BBBB", "..BBB", "...DD"])
# the bow lamp on its post
for y in range(55, 74):
    put(104, y, "e")
rows(102, 49, ["..%..", ".%%%.", "%WyY%", "%yYd%", ".%%%.", "..%.."])
# ---------------- rigging with bunting (behind everything it passes) ----------------
line(64, 19, 104, 49, "e")
line(53, 19, 6, 47, "e")
FLAGS = ["B", "Y", "l"]
for k, x in enumerate(range(68, 101, 5)):
    y = round(19 + (x - 64) * 30 / 40)
    rows(x, y + 1, [FLAGS[k % 3] * 2, FLAGS[k % 3]])
for k, x in enumerate(range(48, 9, -6)):
    y = round(19 + (53 - x) * 28 / 47)
    rows(x - 1, y + 1, [FLAGS[(k + 1) % 3] * 2, "." + FLAGS[(k + 1) % 3]])
# ---------------- the deck house (lower) ----------------
for x in range(12, 87):
    b = house_bottom(x)
    for y in range(60, b + 1):
        ch = "C" if y <= 61 else "c"
        if y >= b - 2:
            ch = "T"
        if y == b - 3:
            ch = "t"
        if x in (12, 86):
            ch = "k"
        put(x, y, ch)
for x in (31, 69):  # teal pilasters
    for y in range(62, house_bottom(x) - 3):
        put(x, y, "T")
LIT = [".kk.", "kWyk", "kyYk", "kkkk", "kYdk", "tttt"]
DARK = [".kk.", "kgbk", "kGgk", "kkkk", "kgGk", "tttt"]
for x0, art in ((15, LIT), (20, DARK), (71, LIT), (76, LIT)):
    rows(x0, 63, art)
rows(81, 62, ["kkkk", "kppk", "kyYk", "kppk", "kprk", "kppk", "kppk", "kpek", "kppk", "kkkk"])  # the door, a lit porthole
rows(25, 62, [".BBB.", "BhkhB", "BkxkB", "BhkhB", ".BBB."])  # the life ring
# the upper deck: a slate slab over the deck house, overhanging it
for x in range(10, 89):
    put(x, 58, "0" if x in (10, 88) else "s")
    put(x, 59, "0" if x in (10, 88) else "S")
# ---------------- the upper cabin ----------------
for x in range(20, 71):
    for y in range(46, 58):
        put(x, y, "k" if x in (20, 70) else "C" if y <= 47 else "c")
for k, x0 in enumerate(range(23, 67, 6)):
    lit = k % 3 != 2
    rows(x0, 49, ["kkk", "kWk" if lit else "kbk", "kyk" if lit else "kgk", "kYk" if lit else "kGk", "ttt"])
for x in range(18, 73):
    put(x, 44, "0" if x in (18, 72) else "s")
    put(x, 45, "0" if x in (18, 72) else "S")
# the railing along the upper deck (in front of the cabin)
for x in range(11, 88):
    put(x, 53, "t")
    if (x - 11) % 3 == 0:
        for y in range(54, 58):
            put(x, y, "T")
# a little stovepipe on the cabin roof
for y in range(38, 44):
    put(66, y, "3")
    put(67, y, "4")
rows(65, 36, ["5555", "4334"])
# ---------------- the pilot house (a touch crooked) ----------------
for x in range(25, 42):
    for y in range(32, 44):
        put(x, y, "k" if x in (25, 41) else "C" if y <= 33 else "c")
rows(27, 35, ["kkkkkkkkkkkkk", "kWyykWyykyYyk", "kyYYkyYYkYddk", "kYddkYddkdddk", "kkkkkkkkkkkkk"])
for x in range(26, 41):
    put(x, 40, "t")
    put(x, 41, "T")
# its red roof, the right end a pixel lower (the crooked charm), and the bell on top
for x in range(23, 44):
    drop = 1 if x >= 37 else 0
    put(x, 29 + drop, "&" if x in (23, 43) else "A" if x < 30 else "E")
    put(x, 30 + drop, "&" if x in (23, 43) else "B" if x < 30 else "F")
    put(x, 31 + drop, "&")
rows(31, 24, [".9.", "676", "789", "%%%"])
put(32, 28, "e")
# ---------------- the stack: iron, leaning a pixel right above its band, a brass band, a brass crown ----------------
for y in range(21, 44):
    x0 = 56 if y <= 33 else 55
    for i, ch in enumerate("j1234j"):
        put(x0 + i, y, ch)
for x in range(54, 62):
    put(x, 34, "7" if x < 58 else "9")
    put(x, 35, "9" if x < 58 else "%")
for (x, y) in ((54, 34), (61, 34), (54, 35), (61, 35)):
    put(x, y, "%")
put(58, 26, "3")
put(59, 27, "2")  # a dent
rows(52, 14, [
    "6...........",
    "6....66....9",
    "66..6779..99",
    "667.j778.j99",
    "667777788899",
    "%6777778899%",
    ".%%778899%%.",
])
# ---------------- the paddle box: a fan of cream panels and teal ribs round a brass half-medallion ----------------
CX, CY, R = 50, 76, 17
RIBS = [20, 40, 60, 80, 100, 120, 140, 160]  # the ribs' angles, degrees from the right, going up
for y in range(CY - R, CY):
    for x in range(CX - R, CX + R + 1):
        dx, dy = x - CX, CY - y
        dist = math.hypot(dx, dy)
        if dist > R + 0.3:
            continue
        ang = math.degrees(math.atan2(dy, dx))
        if dist > R - 0.7:
            ch = "Z"
        elif dist > R - 2.2:
            ch = "l" if ang > 110 else "t" if ang > 45 else "T"
        elif dist < 5.3:
            ch = "%" if dist > 4.5 else ("6" if ang > 100 and dist > 2 else "7" if ang > 60 else "9")
        elif min(abs(ang - a) for a in RIBS) < 3.2 + 8 / max(dist, 1):
            ch = "z"
        else:
            panel = sum(1 for a in RIBS if a < ang) % 2
            if ang > 90:
                ch = "h" if panel else "c"
            else:
                ch = "c" if panel else "C"
        put(x, y, ch)
put(CX, CY - 2, "%")
put(43, 66, "v")
put(57, 70, "u")
put(58, 71, "u")  # wear: a chipped panel, rust from a bolt
for x in range(CX - R - 1, CX + R + 2):  # the guard beam under it
    put(x, 76, "a")
    put(x, 77, "p")
put(CX - R - 1, 76, "e")
put(CX + R + 1, 76, "e")


def wheel(f, grid):
    """The wheel below the box, turned f eighths of an eighth: 8 spokes and blades, an iron rim, the hub; foam where
    the blades meet the water."""
    WX, WY, RR = 50, 80, 12

    def p(x, y, ch):
        if 78 <= y <= WATER - 1 and 0 <= x < W:
            grid[y][x] = ch
    for y in range(79, WATER):  # the dark wheel well behind it, so the wheel stands out
        for x in range(WX - RR - 1, WX + RR + 2):
            if math.hypot(x - WX, y - WY) <= RR + 0.5:
                p(x, y, "j" if y > 80 else "i")
    for a in range(0, 360, 3):  # the iron rim, lit on its upper left
        x, y = WX + RR * math.cos(math.radians(a)), WY + RR * math.sin(math.radians(a))
        p(round(x), round(y), "2" if 150 < a < 270 else "3")
    for k in range(8):
        a = math.radians(k * 45 + f * 11.25)
        ca, sa = math.cos(a), math.sin(a)
        for r in range(3, RR):
            p(round(WX + r * ca), round(WY + r * sa), "a")
        for r in range(9, RR + 2):
            for t in (-1, 0, 1):
                ch = "q" if r == RR + 1 or t == -1 else "r"
                p(round(WX + r * ca - t * sa), round(WY + r * sa + t * ca), ch)
        ex, ey = WX + (RR + 1) * ca, WY + (RR + 1) * sa
        if ey > WATER - 2:  # a blade going into the water throws up foam
            for (fx, fy) in ((0, 0), (-1, 0), (1, -1), (-2, -1) if ca < 0 else (2, -1)):
                xx, yy = round(ex) + fx, WATER - 1 + fy
                if 0 <= xx < W:
                    grid[yy][xx] = "h" if fy == 0 else "C"
    for (dx, dy, ch) in ((0, 0, "j"), (-1, 0, "3"), (1, 0, "3"), (0, -1, "1"), (0, 1, "4"), (-1, -1, "2"), (1, 1, "4"),
                         (-1, 1, "3"), (1, -1, "3")):
        p(WX + dx, WY + dy, ch)


PUFF = {
    "s": [".xx.", "xhcx", "xcCx", ".xx."],
    "m": [".xxxx.", "xhhccx", "xhccCx", "xcCCvx", ".xxxx."],
    "l": ["..xxxx..", ".xhhccx.", "xhhcccCx", "xccCCCvx", ".xcCCvx.", "..xxxx.."],
    "f": ["...vvvv...", ".vvhhccvv.", "vhhhcccCCv", "vhccCCCCCv", ".vcCCCCCv.", "...vvvv..."],
}
# the smoke's trail, hand-set: straight up out of the crown first, then bending back (aft) as it rises
TRAIL = [(59, 27), (57, 19), (52, 12), (45, 7), (36, 5)]  # (in the full picture: 16 rows of sky above the boat)
TOP_ROWS = 16


def smoke(f, grid):
    """Four puffs along the trail, a quarter step further each frame, growing as they go (the last one fading)."""
    for i in (3, 2, 1, 0):
        s = i + f / 4
        (ax, ay), (bx, by) = TRAIL[int(s)], TRAIL[int(s) + 1]
        u = s - int(s)
        cx, cy = round(ax + (bx - ax) * u), round(ay + (by - ay) * u)
        kind = "s" if s < 1 else "m" if s < 2 else "l" if s < 3.25 else "f"
        art = PUFF[kind]
        x0, y0 = cx - len(art[0]) // 2, cy - len(art) // 2
        for j, row in enumerate(art):
            for k, ch in enumerate(row):
                if ch != "." and 0 <= y0 + j < H + TOP_ROWS and 0 <= x0 + k < W:
                    grid[y0 + j][x0 + k] = ch


def wake(f, grid):
    """The water at the hull: a bow wave and a trail of foam behind the stern, moving back each frame."""
    for (x, y) in ((97, 91), (98, 91), (99, 92), (100, 92), (96, 90)):
        grid[y][x] = "h" if (x + f) % 2 else "C"
    for k in range(3):
        x = 3 - ((f + k * 2) % 4) - k * 2
        if 0 <= x < W:
            grid[92][x] = "C"
            if x - 1 >= 0:
                grid[92][x - 1] = "h"


def frame(f):
    grid = [row[:] for row in g]
    wheel(f, grid)
    wake(f, grid)
    grid = [["."] * W for _ in range(TOP_ROWS)] + grid  # room above for the smoke to rise
    smoke(f, grid)
    return grid


def write(name, grid):
    lines = [f"# {name} (planned by hand: game/art-src/boat/plans/steamer.py)", f"SIZE {W} {len(grid)}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in grid]
    Path(__file__).with_name(f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    for f in range(4):
        write(f"steamer_f{f + 1}", frame(f))
    print("ok")
