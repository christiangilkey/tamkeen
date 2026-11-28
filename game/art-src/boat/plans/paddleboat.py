"""The paddle boat, second design (the owner, 2026-11-28: "more wooden and less decks ... still fits in the fantasy
aesthetic"), 96 x 76, four frames: a hand-designed pixel plan (shapes and details set here one by one, each part placed
on purpose; nothing random). Writes paddleboat_f1..f4.txt (the plans grid.py reads).

A small wooden side-wheeler facing right, lit from the upper left, one deck. A planked hull (strakes with their seams
and staggered butt joints, a cap rail, a teal wale and a gold bead under it, tarred at the waterline) with a raised,
rounded stern and a raked bow ending in a carved scroll. Aft, a cottage of a cabin: board-and-batten walls between
timber corner posts, two lit windows with their shutters, a brass porthole, the door with a little lit window, and a
blue slate roof like the village's (hipped, staggered slates, a ridge cap), with a copper stack through it (brass
bands, a flared brass crown) puffing smoke. Amidships a wooden paddle box (a half-wheel of radiating planks round a
brass sun, a teal rim); under it the wheel turns (an eighth of a turn over the four frames), its blades splashing. The
foredeck is clear for your creature, with a wooden rail; a lantern on a post at the bow, a red pennant at the stern.
Palette: the village props' (props_more PLANK, IRON, ROOF, GOLD; village_props CANVAS, TEAL, YELLOW, APPLE, BLUE;
village_ground SLATE).
"""
import math
from pathlib import Path

W, H = 96, 60
PAL = {
    # wood: PLANK (K darkest .. w lightest)
    "K": "#1e120e", "e": "#46291a", "p": "#5e3a22", "r": "#7a4e2c", "a": "#966636", "q": "#b28048",
    "w": "#cc9e62", "v": "#e2bc84", "E": "#2e1c14",
    # teal trim: TEAL
    "t": "#2a868a", "T": "#1e6870", "z": "#164c56", "l": "#3ea6a2",
    # tar at the waterline: IRON
    "i": "#2a2a38", "j": "#1a1a26",
    # slate roof: SLATE
    "0": "#1a2030", "S": "#3e4a64", "s": "#5e6e88", "f": "#76869e", "F": "#98a8bc",
    # copper stack: ROOF ramp
    "c": "#e08e58", "C": "#cc6e40", "o": "#b45430", "O": "#9a3e26", "n": "#7c2c1e", "N": "#5c1e18",
    # brass: GOLD
    "6": "#fce47c", "7": "#d8aa30", "8": "#b48420", "9": "#8a5c16", "%": "#5e3a0e",
    # windows: YELLOW (lit), BLUE (dark glass)
    "W": "#fff4b4", "y": "#f8e27a", "Y": "#ecc84c", "d": "#d2a834", "g": "#142250", "G": "#1e3474", "b": "#5488d4",
    # foam and smoke: CANVAS
    "h": "#f2ece2", "x": "#bcb2b2", "X": "#968a92", "k": "#dcd4cc",
    # the pennant: APPLE
    "A": "#f0604a", "B": "#d0342e", "D": "#6a1420",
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
# the gunwale's top row for each x (the sheer: the stern raised, low amidships, rising to the bow), hand-set
TOP = {}
for x, y in ((3, 37), (4, 37), (5, 38), (6, 38), (7, 38), (8, 39), (9, 39), (10, 39)):
    TOP[x] = y
for x in range(11, 16): TOP[x] = 40
for x in range(16, 66): TOP[x] = 41
for x in range(66, 74): TOP[x] = 40
for x in range(74, 80): TOP[x] = 39
for x in range(80, 84): TOP[x] = 38
for x in range(84, 87): TOP[x] = 37
TOP.update({87: 36, 88: 36, 89: 35, 90: 35})
WATER = 58
# the stern (rounded counter) and the raked bow: the first and last x of each row
STERN = {**{y: 3 for y in range(37, 46)}, **{y: 4 for y in range(46, 51)}, **{y: 5 for y in range(51, 54)},
         54: 6, 55: 6, 56: 7, 57: 8, 58: 9}
BOW = {35: 90, 36: 90, 37: 90, 38: 89, 39: 89, 40: 88, 41: 88, 42: 87, 43: 87, 44: 86, 45: 86, 46: 85, 47: 85,
       48: 84, 49: 84, 50: 83, 51: 83, 52: 82, 53: 81, 54: 81, 55: 80, 56: 79, 57: 78, 58: 77}


def hull_has(x, y):
    return x in TOP and TOP[x] <= y <= WATER and x >= STERN.get(y, 3) and x <= BOW.get(y, 90)


# the strakes below the gold bead: three rows each (lit top, body, seam), their butt joints staggered strake by strake
JOINTS = [(14, 38, 62), (22, 46, 70), (8, 30, 54, 76), (18, 42, 66), (26, 50, 72)]
for x in range(3, 91):
    for y in range(TOP.get(x, 99), WATER + 1):
        if not hull_has(x, y):
            continue
        k = y - TOP[x]
        if k == 0:
            ch = "K"
        elif k == 1:
            ch = "v" if x < 40 else "w"   # the cap rail, brightest aft where the light falls
        elif k == 2:
            ch = "q"
        elif k == 3:
            ch = "E"                         # its shadow
        elif k == 4:
            ch = "t"
        elif k == 5:
            ch = "T"                         # the teal wale
        elif k == 6:
            ch = "7" if x % 7 else "9"       # the gold bead, a dark nick every 7
        elif y >= WATER - 1:
            ch = "j" if y == WATER else "i"  # tar at the waterline
        else:
            s, m = divmod(k - 7, 3)          # strake s, row m in it
            low = y >= WATER - 7
            ch = ("a" if not low else "r") if m == 0 else ("r" if not low else "p") if m == 1 else "p" if not low else "e"
            if m < 2 and x in JOINTS[s % len(JOINTS)]:
                ch = "p" if not low else "e"  # a butt joint
        if not hull_has(x - 1, y) or not hull_has(x + 1, y):
            ch = "K"                         # the stern and bow edges
        put(x, y, ch)
# a little wear on the strakes: lighter scuffs and a darker knot or two, set by hand
for (x, y, ch) in ((11, 49, "q"), (12, 49, "q"), (35, 52, "e"), (60, 49, "q"), (73, 47, "a"), (24, 55, "r")):
    if hull_has(x, y):
        put(x, y, ch)
# two brass portholes in the hull, under the cabin
for px in (15, 27):
    rows(px, 48, [".87.", "8gb9", "9Gg9", ".99."])
# ---------------- the carved scroll at the bow (a curl of wood with a gold edge) ----------------
rows(86, 27, [
    "..KKKK..",
    ".Kv7wK..",
    "Kw7pq7K.",
    "K7pKKq7K",
    "K7qKa7K.",
    ".K97wK..",
    "..Kq7K..",
    "..Kqw7K.",
    "...Kq7K.",
])
# ---------------- the stern: a little rail, the pennant on its pole ----------------
for x in range(3, 9):
    top = TOP[x] - 4
    put(x, top, "q")
    if x in (3, 6) or x == 8:
        for y in range(top + 1, TOP[x]):
            put(x, y, "r")
for y in range(12, 37):
    put(5, y, "e" if y % 5 else "p")
put(5, 11, "7")
put(5, 10, "6")
rows(6, 12, ["AAAAAA", "BBBBB.", "BBBB..", "DDD..."])
rows(7, 13, ["7"])  # a gold stitch on the pennant
# ---------------- the cabin ----------------
CAB0, CAB1, CTOP = 9, 40, 27
for x in range(CAB0, CAB1 + 1):
    bot = TOP[x] - 1
    for y in range(CTOP, bot + 1):
        if x in (CAB0, CAB1):
            ch = "p"                                   # the corner posts
        elif x in (CAB0 + 1, CAB1 - 1):
            ch = "r"
        elif y in (CTOP, CTOP + 1):
            ch = "r" if y == CTOP else "p"             # the top plate
        elif y >= bot - 1:
            ch = "p" if y == bot else "r"              # the sill
        else:
            ch = "q" if (x - CAB0) % 5 else "a"        # boards, a batten every 5
            if (x - CAB0) % 5 == 1:
                ch = "w"                               # the batten's lit edge
        put(x, y, ch)
# a lit window between teal shutters, a brass porthole, the door with its own little lit window (the paddle box
# covers the cabin's front corner a little)
rows(11, 30, [
    "lteeeeeeeTz",
    "lteWyeyYeTz",
    "lteyYeYdeTz",
    "lteeeeeeeTz",
    "lteYdeddeTz",
    "lted9e99eTz",
    "zzeeeeeeezz",
])
rows(23, 31, [".878.", "87gb9", "8Gbg9", "99Gg%", ".9%%."])
rows(30, 29, [
    "eeeeee",
    "eaWyre",
    "eaYdre",
    "eeeeee",
    "eaqare",
    "eaqar7",
    "eaqare",
    "eaqare",
    "eaqare",
    "eeeeee",
])
# ---------------- the roof: blue slate like the village's, hipped (sloping ends), a ridge cap ----------------
EAVE, RIDGE = 26, 18
for y in range(RIDGE, EAVE + 1):
    inset = (y - RIDGE) // 2           # wider towards the eaves
    x0, x1 = 10 - inset, 39 + inset
    for x in range(x0, x1 + 1):
        r = (y - RIDGE) % 3             # slate courses three rows deep
        course = (y - RIDGE) // 3
        joint = (x + course * 3) % 6 == 0
        if y == RIDGE:
            ch = "0"
        elif y == EAVE:
            ch = "0" if x in (x0, x1) else "S"
        elif x in (x0, x1):
            ch = "0"
        elif r == 0:
            ch = "F" if x < 22 else "f"  # each course's lit lower edge... (the upper rows of a slate)
        elif r == 1:
            ch = "S" if joint else ("f" if x < 18 else "s")
        else:
            ch = "S" if joint else "s"
        put(x, y, ch)
for x in range(10, 40):  # the ridge cap
    put(x, RIDGE - 1, "0")
    put(x, RIDGE, "S" if x % 4 else "0")
for x in range(6, 44):   # the eaves' shadow on the walls
    if CAB0 < x < CAB1:
        put(x, EAVE + 1, "e")
# ---------------- the copper stack through the roof: brass bands, a flared brass crown ----------------
SX = 33
for y in range(4, RIDGE + 3):
    for i, ch in enumerate("NcCoOn"):
        put(SX + i, y, ch)
for y in (8, 14):
    for i, ch in enumerate("%67789%"):
        put(SX - 1 + i, y, ch)
rows(SX - 2, 0, [
    "6.......9.",
    "67.6779.99",
    "%677778899",
    ".%677889%.",
])
put(SX + 2, 10, "c")
put(SX + 3, 11, "C")  # a patina dent
# ---------------- the paddle box: radiating planks round a brass sun, a teal rim ----------------
CX, CY, R = 52, 41, 12
SPOKES = [22.5, 45, 67.5, 90, 112.5, 135, 157.5]
for y in range(CY - R, CY):
    for x in range(CX - R, CX + R + 1):
        dx, dy = x - CX, CY - y
        dist = math.hypot(dx, dy)
        if dist > R + 0.3:
            continue
        ang = math.degrees(math.atan2(dy, dx))
        if dist > R - 0.8:
            ch = "K"
        elif dist > R - 2.2:
            ch = "l" if ang > 110 else "t" if ang > 50 else "T"
        elif dist < 4.3:
            ch = "%" if dist > 3.5 else ("6" if ang > 100 and dist > 1.5 else "7" if ang > 55 else "9")
        elif min(abs(ang - a) for a in SPOKES) < 2.4 + 6 / max(dist, 1):
            ch = "p"
        else:
            plank = sum(1 for a in SPOKES if a < ang) % 2
            ch = ("w" if plank else "q") if ang > 90 else ("q" if plank else "a")
        put(x, y, ch)
# the sun's rays, gold pips on the planks just outside it
for (x, y) in ((CX - 5, CY - 2), (CX - 4, CY - 4), (CX - 2, CY - 5), (CX, CY - 6), (CX + 2, CY - 5), (CX + 4, CY - 4),
               (CX + 5, CY - 2)):
    put(x, y, "7")
put(CX, CY - 1, "%")
for x in range(CX - R - 1, CX + R + 2):  # the guard beam under it
    put(x, CY, "q")
    put(x, CY + 1, "p")
put(CX - R - 1, CY, "K")
put(CX + R + 1, CY, "K")
# ---------------- the foredeck: a wooden rail; the bow lantern on its post ----------------
for x in range(66, 87):
    top = TOP[x] - 4
    put(x, top, "q")
    if (x - 66) % 4 == 0 or x == 86:
        for y in range(top + 1, TOP[x]):
            put(x, y, "r")
for y in range(22, 36):
    put(84, y, "e")
rows(82, 15, [
    "..%..",
    ".%9%.",
    "%%%%%",
    "%WyY%",
    "%yYd%",
    "%%%%%",
    ".%9%.",
])


def wheel(f, grid):
    """The wheel below the box, turned f eighths of an eighth: 8 spokes and blades, a dark rim with brass bolts, the
    hub; foam where the blades meet the water."""
    WX, WY, RR = CX, 46, 10

    def p(x, y, ch):
        if CY + 2 <= y <= WATER - 1 and 0 <= x < W:
            grid[y][x] = ch
    for y in range(CY + 2, WATER):  # the dark wheel well behind it, so the wheel stands out
        for x in range(WX - RR - 1, WX + RR + 2):
            if math.hypot(x - WX, y - WY) <= RR + 0.5:
                p(x, y, "E" if y > CY + 3 else "e")
    for a in range(0, 360, 3):  # the rim
        x, y = WX + RR * math.cos(math.radians(a)), WY + RR * math.sin(math.radians(a))
        p(round(x), round(y), "r" if 150 < a < 270 else "p")
    for k in range(8):
        a = math.radians(k * 45 + f * 11.25)
        ca, sa = math.cos(a), math.sin(a)
        for r in range(3, RR):
            p(round(WX + r * ca), round(WY + r * sa), "a")
        for r in range(7, RR + 2):
            for t in (-1, 0, 1):
                ch = "w" if r == RR + 1 or t == -1 else "q"
                p(round(WX + r * ca - t * sa), round(WY + r * sa + t * ca), ch)
        p(round(WX + RR * ca), round(WY + RR * sa), "7")  # a brass bolt where the spoke meets the rim
        ex, ey = WX + (RR + 1) * ca, WY + (RR + 1) * sa
        if ey > WATER - 2:  # a blade going into the water throws up foam
            for (fx, fy) in ((0, 0), (-1, 0), (1, -1), (-2, -1) if ca < 0 else (2, -1)):
                xx, yy = round(ex) + fx, WATER - 1 + fy
                if 0 <= xx < W:
                    grid[yy][xx] = "h" if fy == 0 else "k"
    for (dx, dy, ch) in ((0, 0, "%"), (-1, 0, "8"), (1, 0, "8"), (0, -1, "6"), (0, 1, "9"), (-1, -1, "7"), (1, 1, "9"),
                         (-1, 1, "8"), (1, -1, "8")):
        p(WX + dx, WY + dy, ch)


PUFF = {
    "s": [".XX.", "XhkX", "XkxX", ".XX."],
    "m": [".XXXX.", "XhhkkX", "XhkkxX", ".XXXX."],
    "l": ["..XXXX..", ".XhhkkX.", "XhhkkkxX", "XkkxxxXX", ".XXXXXX."],
    "f": ["...XXXX...", ".XXhhkkXX.", "XhhhkkkxxX", "XhkkxxxxxX", ".XXXXXXXX."],
}
TOP_ROWS = 16
# the smoke's trail, hand-set (full-picture rows): up out of the crown first, then bending back (aft) as it rises
TRAIL = [(35, 16), (34, 10), (31, 5), (26, 2), (19, 1)]


def smoke(f, grid):
    """Four puffs along the trail, a quarter step further each frame, growing as they go."""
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
                if ch != "." and 0 <= y0 + j < TOP_ROWS + 4 and 0 <= x0 + k < W and grid[y0 + j][x0 + k] == ".":
                    grid[y0 + j][x0 + k] = ch


def wake(f, grid):
    """The water at the hull: a bow wave and a trail of foam behind the stern, moving back each frame."""
    for (x, y) in ((77, WATER), (78, WATER), (79, WATER - 1), (80, WATER), (81, WATER)):
        grid[TOP_ROWS + y][x] = "h" if (x + f) % 2 else "k"
    for k in range(3):
        x = 7 - ((f + k * 2) % 4) - k * 2
        if 0 <= x < W:
            grid[TOP_ROWS + WATER][x] = "k"
            if x - 1 >= 0:
                grid[TOP_ROWS + WATER][x - 1] = "h"


def frame(f):
    grid = [row[:] for row in g]
    wheel(f, grid)
    grid = [["."] * W for _ in range(TOP_ROWS)] + grid  # room above for the smoke to rise
    wake(f, grid)
    smoke(f, grid)
    return grid


def write(name, grid):
    lines = [f"# {name} (planned by hand: game/art-src/boat/plans/paddleboat.py)", f"SIZE {W} {len(grid)}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in grid]
    Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)


if __name__ == "__main__":
    for f in range(4):
        write(f"paddleboat_f{f + 1}", frame(f))
    print("ok")
