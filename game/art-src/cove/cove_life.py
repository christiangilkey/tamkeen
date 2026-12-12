"""Lantern Cove made livelier (the owner's Decision 5, 2026-12-12, ideas A-M; the cove chat's brief
cove-life-art-brief.md; code behind the prototype flag cove_life). Each piece is planned here pixel by pixel and then
drawn into its .aseprite through the Aseprite MCP, as the cove's houses were (glyph/plans/cove_houses.py).

A  the waterwheel, taken out of long_house so the code can turn it: long_house without it (day and lit), and
   waterwheel_1..4, one turn of 1/8 (the wheel has eight spokes, so frame 5 would be frame 1 again), in the house's own
   wood (cove_houses PLANK, IRON, SHALLOW) so it matches the house it hangs on.

    .venv/Scripts/python game/art-src/cove/cove_life.py      writes game/art-src/cove/plans/*.txt
"""
import inspect
import math
import sys
from pathlib import Path

HERE = Path(__file__).parent
PLANS = HERE / "plans"
sys.path.insert(0, str(HERE.parent / "glyph" / "plans"))
import cove_houses as ch  # noqa: E402

ch.HERE = PLANS                     # (its plans are written here, named cove2_<name>.txt; the originals stay put)
Plan, PLANK, IRON, SHALLOW, OUTLINE, SHADOW, h, fleck = ch.Plan, ch.PLANK, ch.IRON, ch.SHALLOW, ch.OUTLINE, ch.SHADOW, ch.h, ch.fleck


def write(name, grid, w, hh):
    """A plan file in the cove's format (SIZE, key=colour lines, then one row of keys per line)."""
    cols = []
    for row in grid:
        for col in row:
            if col and col not in cols:
                cols.append(col)
    keys = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!$%&*+?<>^~"
    key = {col: keys[i] for i, col in enumerate(cols)}
    out = [f"# {name} (game/art-src/cove/cove_life.py)", f"SIZE {w} {hh}"] + [f"{key[c]}={c}" for c in cols]
    out += ["".join(key[c] if c else "." for c in row) for row in grid]
    (PLANS / f"{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))


# ==================================================================================================== A. the waterwheel
def long_house_parts():
    """The long house as cove_houses drew it, and the same house without its wheel (and axle, and foam)."""
    src = inspect.getsource(ch.long_house)
    a = src.index("    # the waterwheel at the east end")
    b = src.index("    p.outline()")
    plain = src[:a] + src[b:]
    plain = plain.replace("def long_house():", "def long_house_plain():").replace('p.write("long_house")', 'p.write("long_house_nowheel")')
    ns = dict(vars(ch))
    exec(plain, ns)
    ch.long_house()                      # cove2_long_house(.txt, _lit.txt): should match the art in the game now
    ns["long_house_plain"]()             # cove2_long_house_nowheel(.txt, _lit.txt)


CX, CY, R, WATER = 65, 39, 10, 49        # as cove_houses.long_house


def wheel(theta, frame):
    """The wheel turned by `theta` (clockwise, the stream runs under it to the right), on the house's grid (2 px wider)."""
    p = Plan(80, 56)                     # (2 px wider than the house, so the paddles keep their outline)
    for x in range(52, CX):                                      # the axle out of the wall (it doesn't turn)
        p.shade(x, CY - 1, PLANK, 6 if x < 55 else 5); p.shade(x, CY, PLANK, 3)
    joints = [theta + k * math.pi / 4 for k in range(8)]         # where the rim's boards meet: they go round

    def near_joint(a, width):
        return any(abs((a - j + math.pi) % (2 * math.pi) - math.pi) < width for j in joints)
    for y in range(CY - R - 2, CY + R + 3):
        for x in range(CX - R - 2, CX + R + 3):
            d = math.hypot(x - CX, y - CY)
            a = math.atan2(y - CY, x - CX)
            lit = -math.cos(a + math.pi / 4)                     # the top left catches the light
            # the boards' grain turns with the wheel: the fleck is read at the pixel's place on the unturned wheel
            ux, uy = round(CX + d * math.cos(a - theta)), round(CY + d * math.sin(a - theta))
            if R - 1.5 <= d < R + 0.5:
                k = 5 + round(lit * 1.6) + max(-1, min(1, fleck(ux, uy, 39))) * (h(ux, uy, 5) % 2)
                if near_joint(a, 0.07):
                    k -= 2                                       # a dark gap where two rim boards meet
                p.shade(x, y, PLANK, k)
            elif R - 4.6 <= d < R - 3.6:
                p.shade(x, y, PLANK, 3 + round(lit) - (1 if near_joint(a, 0.12) else 0))
    for k in range(8):                                           # the paddles, standing out at each spoke
        a = theta + k * math.pi / 4 + math.pi / 8
        lit = -math.cos(a + math.pi / 4)
        for r in (R + 1, R + 2):
            for da in (-0.09, 0.09):
                x, y = round(CX + r * math.cos(a + da)), round(CY + r * math.sin(a + da))
                p.shade(x, y, PLANK, 4 + round(lit * 1.5) + (da < 0))
    for k in range(8):                                           # the spokes
        a = theta + k * math.pi / 4 + math.pi / 8
        for r in range(2, R - 1):
            x, y = round(CX + r * math.cos(a)), round(CY + r * math.sin(a))
            p.shade(x, y, PLANK, 4 + round(-math.cos(a + math.pi / 4) * 1.5))
    for (x, y, k) in ((CX - 1, CY - 1, 7), (CX, CY - 1, 6), (CX + 1, CY - 1, 4), (CX - 1, CY, 6), (CX, CY, 4), (CX + 1, CY, 3),
                      (CX - 1, CY + 1, 4), (CX, CY + 1, 3), (CX + 1, CY + 1, 2)):
        p.shade(x, y, IRON, k)
    bolt = theta + math.pi / 8                                   # a bolt on the hub, so the hub turns too
    p.shade(CX + round(math.cos(bolt) * 1.4), CY + round(math.sin(bolt) * 1.4), IRON, 8)
    for y in range(WATER, p.h):                                  # under the surface: gone
        for x in range(52, p.w):
            if p.get(x, y) in PLANK:
                p.put(x, y, None)
    for x in range(CX - 8, CX + 9):                              # foam where the paddles come up out of the stream
        if p.get(x, WATER - 1) in PLANK or h(x, 1 + frame) % 3 == 0:
            p.shade(x, WATER - 1, SHALLOW, 7 if h(x, 2 + frame) % 3 else 8)
        if p.get(x, WATER - 2) in PLANK and h(x, 3 + frame) % 3 == 0:
            p.shade(x, WATER - 2, SHALLOW, 8)
    p.outline()
    return p


def load(name):
    lines = (PLANS / f"{name}.txt").read_text(encoding="utf-8").splitlines()
    pal, rows = {}, []
    for l in lines[2:]:
        if len(l) > 2 and l[1] == "=" and l[2] == "#":
            pal[l[0]] = l[2:]
        else:
            rows.append(l)
    return [[pal.get(c) for c in r] for r in rows]


def waterwheel():
    house = load("cove2_long_house_nowheel")
    frames = []
    for f in range(4):
        p = wheel(f * (math.pi / 4) / 4, f)
        for y in range(p.h):                                     # no outline against the house: outside only
            for x in range(p.w):
                if p.c[y][x] == OUTLINE and x < 78 and house[y][x] and house[y][x] != SHADOW:
                    p.c[y][x] = None
        frames.append(p.c)
    xs = [x for c in frames for y, row in enumerate(c) for x, v in enumerate(row) if v]
    ys = [y for c in frames for y, row in enumerate(c) for x, v in enumerate(row) if v]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    for f, c in enumerate(frames):
        write(f"waterwheel_{f + 1}", [row[x0:x1 + 1] for row in c[y0:y1 + 1]], x1 - x0 + 1, y1 - y0 + 1)
    return x0, y0, x1 - x0 + 1, y1 - y0 + 1



# ==================================================================================================== F. the shore fisher
# A Muffle, so it is drawn with the Muffles' own parts (tools/game_art/muffles.py: their hoods, mittens, boots, outline) and
# the fisher's look (teal hood, wide straw hat). Its strip has fisher.png's 17 frames (muffles.js POSE): frames 0-8 and
# 13-16 are the fisher's own; 9-10 ("eat" in POSE) stand side on with the line out, the float bobbing at the bottom
# right; 11-12 ("cook") pull up a small fish that wriggles on the line.
sys.path.insert(0, str(HERE.parents[2] / "tools" / "game_art"))
import muffles as mm  # noqa: E402

LINE = mm.hexc("e8e4f0")


def plan_of(name, im):
    w, hh = im.size
    px = im.load()
    write(name, [["#%02x%02x%02x" % px[x, y][:3] + ("" if px[x, y][3] == 255 else "%02x" % px[x, y][3]) if px[x, y][3] else None
                  for x in range(w)] for y in range(hh)], w, hh)


def fishing(k, reel):
    hood = mm.HOODS[mm.MUFFLES["fisher"]]
    cv = mm.C()
    mm.legs(cv, "side", 0)
    mm.cloak(cv, hood, "side")
    mm.head(cv, hood, "side")
    mm.hats(cv, "fisher", "side")
    if reel:  # the rod swung up, both mittens high on it; the fish on the line beside the tip
        tip = (37, 3)
        mm.arm(cv, hood, 21, 23, 25, 22)
        cv.line(26, 23, tip[0], tip[1], mm.hexc("7a5a3a")); cv.line(25, 25, 26, 23, mm.hexc("4a3420"))
        fy = 13 + k
        cv.ell(35.5, fy + 0.5, 2.6, 1.6, mm.hexc("8ab8d8")); cv.put(35, fy - 1, mm.hexc("c8e4f4")); cv.put(36, fy - 1, mm.hexc("c8e4f4"))
        cv.put(34, fy, mm.hexc("1a1a2a"))  # its eye (the head is up, by the line)
        for (x, y) in ((((36, fy + 2), (37, fy + 3)) if k == 0 else ((37, fy + 2), (36, fy + 3)))):  # the tail flicks
            cv.put(x, y, mm.hexc("5a88b0"))
    else:  # the rod held out over the water, its tip dipping a little with the float
        tip = (37, 11 + k)
        mm.arm(cv, hood, 21, 23, 25, 25)
        cv.line(26, 25, tip[0], tip[1], mm.hexc("7a5a3a")); cv.line(25, 27, 26, 25, mm.hexc("4a3420"))
    cv.outline()
    if reel:
        cv.line(tip[0] + 1, tip[1] + 1, 35, 11 + k, LINE)
    else:
        fx, fy = 38, 35 + k  # the float, red over white, on the water at the bottom right
        cv.line(tip[0] + 1, tip[1] + 1, fx, fy - 1, LINE)
        cv.put(fx, fy, mm.hexc("e04848")); cv.put(fx, fy + 1, mm.hexc("f4f0ff"))
    return cv.im


def shorefisher():
    base = mm.strip("fisher")
    for f in range(17):
        if 9 <= f <= 12:
            im = fishing((f - 9) % 2, f >= 11)
        else:
            im = base.crop((f * 40, 0, f * 40 + 40, 40))
        plan_of(f"shorefisher_{f + 1}", im)


if __name__ == "__main__":
    PLANS.mkdir(exist_ok=True)
    long_house_parts()
    print("waterwheel at house px x, y, w, h:", waterwheel())


# ==================================================================================================== Resurrect 64 pieces
# The new things (no old picture to match) use the owner's 64 colours (game/ART-STYLE.md), one outline outside only.
R64 = {
    "o": "#2e222f", "w": "#ffffff", "l": "#c7dcd0", "g": "#9babb2", "G": "#7f708a", "d": "#3e3546", "D": "#625565",
    "y": "#f9c22b", "Y": "#fbb954", "r": "#e6904e", "R": "#cd683d", "k": "#4c3e24", "b": "#9e4539", "B": "#6e2727",
    "t": "#ab947a", "T": "#966c6c", "c": "#694f62", "n": "#8fd3ff", "N": "#4d9be6", "u": "#4d65b4", "p": "#ea4f36",
    "P": "#b33831", "f": "#fca790", "F": "#f68181", "s": "#fdcbb0", "S": "#e83b3b", "h": "#fbff86", "q": "#0b8a8f",
    "Q": "#0eaf9b", "v": "#30e1b9", "V": "#8ff8e2", "m": "#547e64", "M": "#374e4a", "a": "#92a984", "x": "#140a266e",
    "e": "#2e222f",  # an eye (the outline colour, inside)
}


def art(name, rows, key=None):
    """A frame drawn as rows of letters (R64 above; '.' is see-through), written as a plan."""
    key = key or R64
    w = max(len(r) for r in rows)
    grid = [[key[c] if c != "." else None for c in r.ljust(w, ".")] for r in rows]
    write(name, grid, w, len(rows))


def art_out(name, rows, w, hh, at=(1, 1), key=None, shadow=None):
    """A frame drawn as rows of letters without an outline, placed at `at` on a w x hh frame; then one outline round
    the outside (4 neighbours, as the cove houses), and an optional see-through shadow row (x0, x1, y) under it."""
    key = key or R64
    grid = [[None] * w for _ in range(hh)]
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != ".":
                grid[at[1] + y][at[0] + x] = key[c]
    edge = [(x, y) for y in range(hh) for x in range(w) if not grid[y][x] and any(
        0 <= x + dx < w and 0 <= y + dy < hh and grid[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in edge:
        grid[y][x] = R64["o"]
    if shadow:
        x0, x1, y = shadow
        for x in range(x0, x1 + 1):
            if not grid[y][x]:
                grid[y][x] = R64["x"]
    write(name, grid, w, hh)


# E. a gull (12 x 8): white and grey with a yellow beak, black wing tips; facing right (the code flips it)
GULL = {
    "gull_1": [  # flying, wings up
        "dd........",
        "dGgg......",
        ".Gggg.ww..",
        ".wGggwwwey",
        "lwwwwwwwY.",
        "..llll....",
    ],
    "gull_2": [  # flying, wings down
        "..........",
        "......ww..",
        ".wwwwwwwey",
        "lwGggwwwY.",
        ".Gggll....",
        "ddG.......",
    ],
    "gull_3": [  # sitting, on the fish rack
        ".....ww...",
        "....wwey..",
        "..ggwwwY..",
        ".dGggww...",
        "ddGglll...",
        "...r.r....",
    ],
    "gull_4": [  # sitting, beak open (calling): the head up
        ".....wwy..",
        "....wwe.Y.",
        "..ggwww...",
        ".dGggww...",
        "ddGglll...",
        "...r.r....",
    ],
}


def gull():
    for name, rows in GULL.items():
        art_out(name, rows, 12, 8)


# ==================================================================================================== H: two more Muffles
# A grown-up who walks the lanes with a basket, and two small Muffles (3/4 size) who play by the well. They are drawn by
# muffles.py's own frame() so they match the village's Muffles; the children through a canvas that draws every shape at
# 3/4 size about their feet (the shapes are drawn small, not shrunk afterwards, so no pixel is blurred or doubled).
WICKER = [mm.hexc("7a5030"), mm.hexc("a8743a"), mm.hexc("c8904a")]
KIDS = {"child1": ("b", "e04848"), "child2": ("a", "f0d060")}  # body, scarf
_worn, _hats, _C = mm.worn, mm.hats, mm.C


def basket_in(cv, mx, my):
    """A wicker basket hanging below the mitten at (mx, my) by its handle; a loaf and an apple peep over its rim."""
    for (x, y) in ((mx - 4, my + 4), (mx - 3, my + 3), (mx - 2, my + 2), (mx + 3, my + 2), (mx + 4, my + 3), (mx + 5, my + 4)):
        cv.put(x, y, WICKER[0])
    cv.ell(mx - 0.5, my + 4.6, 2, 1.2, mm.hexc("c88a4a")); cv.put(mx - 1, my + 4, mm.hexc("e8b070"))
    cv.ell(mx + 3, my + 4.5, 1.1, 1.1, mm.hexc("e04848")); cv.put(mx + 3, my + 4, mm.hexc("ff9080"))
    for y in range(my + 5, my + 9):
        x0, x1 = (mx - 3, mx + 4) if y == my + 8 else (mx - 4, mx + 5)
        for x in range(x0, x1 + 1):
            c = WICKER[2] if y == my + 5 else WICKER[0] if (x == x1 or y == my + 8) else WICKER[2] if x == x0 else WICKER[1]
            cv.put(x, y, c)
    cv.ell(mx + 0.5, my + 0.5, 2.8, 2.6, mm.MITT[1]); cv.put(mx + 1, my + 1, mm.MITT[0])  # the hand round the handle


def h_worn(cv, name, view):
    if name in KIDS:  # a little knitted scarf, its end hanging down the front
        c = mm.hexc(KIDS[name][1])
        cv.rect(15 if view == "side" else 14, 21, 24 if view == "side" else 26, 22, c)
        if view == "front":
            cv.rect(23, 23, 24, 26, c)
        return
    if name != "basket":
        return _worn(cv, name, view)
    if cv.act is not None:
        return
    sw = {0: 0, 1: 1, 2: -1}[cv.step]
    if view == "side":
        basket_in(cv, 22 + {0: 0, 1: 3, 2: -3}[cv.step], 28)
    elif view == "front":
        basket_in(cv, 27, 27 - sw)
    else:
        basket_in(cv, 12, 27 + sw)


def h_hats(cv, name, view):
    if name == "basket":  # a red kerchief knotted over the hood
        sx = -1 if view == "side" else 0
        for x in range(12 + sx, 29 + sx):
            up = 0 if 15 < x < 26 else 1
            cv.put(x, 4 + up, mm.hexc("e04848")); cv.put(x, 5 + up, mm.hexc("a83030"))
        cv.ell(11 if view == "side" else 28, 6, 1.6, 1.4, mm.hexc("e04848"))
        return
    return _hats(cv, name, view)


class Small(_C):
    """Draws everything at 3/4 size about the point between the feet (20, 37)."""
    def put(self, x, y, c):
        x2 = 20 + (x - 20) * 0.75
        y2 = 37 + (y + self.oy - 37) * 0.75
        x2, y2 = math.floor(x2 + 0.5), math.floor(y2 + 0.5)
        if 0 <= x2 < self.w and 0 <= y2 < self.h:
            self.px[x2, y2] = c


def h_frame(name, view, step, act):
    """muffles.frame() with the cove's extra Muffles: the canvas knows the pose so the basket can swing with the arm."""
    small = name in KIDS
    base = Small if small else _C

    class Cv(base):
        def __init__(self, oy=0, size=None):
            super().__init__(oy, size)
            self.view, self.step, self.act = view, step, act
    mm.C, mm.worn, mm.hats = Cv, h_worn, h_hats
    mm.MUFFLES.update({"basket": "c", **{k: v[0] for k, v in KIDS.items()}})
    try:
        return mm.frame(name, view, step, act)
    finally:
        mm.C, mm.worn, mm.hats = _C, _worn, _hats


def lane_muffles():
    """basket_1..17, child1_1..17, child2_1..17: the Muffle strip layout (muffles.js POSE). They only walk (and the
    children hop, frames 15-16), so the eating, cooking and lute slots (9-14) hold the standing front frame."""
    for name in ("basket", "child1", "child2"):
        for f, (view, step, act) in enumerate(mm.POSES):
            if 9 <= f <= 14 or (name == "basket" and f >= 15):
                view, step, act = "front", 0, None
            plan_of(f"{name}_{f + 1}", h_frame(name, view, step, act))


# ==================================================================================================== C. washing that flaps
# cove_houses.laundry() again, with the cloths blown sideways: each row of a cloth moves by how far it hangs below the
# rope (the pegged top stays put, the hem moves most). Frame 1 is the old laundry.png unchanged; frame 2 a breath of
# wind, frame 3 a gust. Played 1, 2, 3, 2 it sways. The posts, rope, pegs and shadow never move.
def laundry_frame(sway):
    p = Plan(46, 26)
    for x in (2, 42):
        for y in range(2, 24):
            p.shade(x, y, PLANK, 6 - (h(x, y) % 6 == 0)); p.shade(x + 1, y, PLANK, 3)
        p.shade(x, 1, PLANK, 7); p.shade(x + 1, 1, PLANK, 5)

    def sag(x):
        return 4 + round(3 * math.sin(math.pi * (x - 4) / 38))
    for x in range(4, 42):
        p.shade(x, sag(x), ch.ROPE, 3 if x % 3 else 2)

    def cloth(x0, x1, depth, pal, top, s, room):
        yc = sag((x0 + x1) // 2) + 1
        for x in range(x0, x1 + 1):
            y0 = sag(x) + 1
            fold = (x - x0) % 3
            for y in range(y0, y0 + depth - (h(x, 0, s) % 2)):
                rel = (x - x0) / max(1, x1 - x0)
                k = top + (1 if rel < 0.25 else -1 if rel > 0.8 else 0) - (1 if fold == 2 else 0) - (1 if y > y0 + depth - 3 else 0)
                dx = math.floor(sway * min(1, max(0, y - yc) / 9) + 0.5)    # the hem blows furthest (by row, so no holes)
                p.shade(min(x + dx, x1 + room), y, pal, k + max(-1, min(1, fleck(x, y, s))) * (h(x, y, s) % 2))
        for x in range(x0, x1 + 1, 4):
            p.shade(x, sag(x), ch.CANVAS, 6)                     # a peg
    cloth(7, 13, 8, ch.CANVAS, 4, 101, 1)                      # (room: how far past its edge it may blow and still
    cloth(16, 27, 11, ch.TEAL, 4, 102, 1)                      #  keep an outline between it and the next)
    cloth(30, 34, 6, ch.CLOTH, 4, 103, 0)
    cloth(36, 39, 5, ch.HAY, 5, 104, 1)
    p.outline()
    p.ground_shadow(2, 44, 24, rows=2)
    return p


def laundry():
    """laundry_1..3: still, a breath of wind, a gust (46 x 26 each; the sheet is 138 x 26)."""
    for k, sway in enumerate((0, 1, 2)):
        p = laundry_frame(sway)
        p.write(f"laundry_{k + 1}")


# ==================================================================================================== G. the fish stall
# A small stall on the square (40 x 34) in the cove's own ramps: a red and cream striped awning with a scalloped edge
# on two posts, a plank crate heaped with ice, three fish laid on it (two silver, one red), and a lantern on a bracket
# off the right post. Plan.write makes the night frame itself (cove2_fish_stall_lit: the lantern's glass lit warm) and
# cove2_fish_stall_glows.json (where the code puts the glow). Only the player's own catches: no prices, no coins.
FISH_L = (".ddd..t", "hemmmt.", ".lll..t")                  # a fish lying on its side, head to the left


def fish_stall():
    p = Plan(40, 34)
    CL = ch.CLOTH
    for y in range(3, 10):                                       # the awning, wider at its front edge
        for x in range(5 - (y - 3) // 2, 35 + (y - 3) // 2):
            red = (x - 2) // 4 % 2
            k = 5 + (1 if x < 12 else 0) - (1 if x > 28 else 0) - (1 if y >= 8 else 0)
            spot = max(-1, min(1, fleck(x, y, 201 + red))) * (h(x, y, 201 + red) % 3 == 0)
            p.shade(x, y, CL if red else ch.CANVAS, k + red + spot)
    for x in range(2, 38):                                       # the valance, then its scallops
        red = (x - 2) // 4 % 2
        p.shade(x, 10, CL if red else ch.CANVAS, (4 if red else 3) + (x < 12))
        if (x - 2) % 4 in (1, 2):
            p.shade(x, 11, CL if red else ch.CANVAS, (3 if red else 2) + (x < 12))
    for y in range(11, 32):                                      # the posts (in the awning's shade at the top)
        top = 1 if y < 14 else 0
        p.shade(4, y, PLANK, 6 - top - (h(4, y) % 7 == 0)); p.shade(5, y, PLANK, 4 - top)
        p.shade(34, y, PLANK, 5 - top - (h(34, y) % 7 == 0)); p.shade(35, y, PLANK, 3 - top)
    for y in range(19, 32):                                      # the crate: three boards, its corners battened
        for x in range(6, 34):
            if y == 19:
                p.shade(x, y, PLANK, 7 - (x > 29))
            elif y in (23, 27):
                p.shade(x, y, PLANK, 2)
            elif x in (6, 7):
                p.shade(x, y, PLANK, 6 if x == 6 else 5)
            elif x in (32, 33):
                p.shade(x, y, PLANK, 3 if x == 33 else 4)
            else:
                k = 5 + (x < 11) - (x > 27) - (y in (22, 26, 31))
                p.shade(x, y, PLANK, k + max(-1, min(1, fleck(x, y, 203))) * (h(x, y, 203) % 2))
    for y, (a, b) in ((16, (9, 30)), (17, (8, 31)), (18, (7, 32))):   # the ice, heaped
        for x in range(a, b + 1):
            k = 7
            if h(x, y, 204) % 5 == 0 or (y == 16 and x < 16):
                k = 8
            if x > 28 or (y == 18 and h(x, y, 205) % 3 == 0):
                k = 6
            p.shade(x, y, ch.SHALLOW, k)

    def fish(x0, y0, pal, tones, left=True):
        for r, row in enumerate(FISH_L):
            for i, c in enumerate(row if left else row[::-1]):
                if c == "e":
                    p.shade(x0 + i, y0 + r, IRON, 0)
                elif c != ".":
                    p.shade(x0 + i, y0 + r, pal, tones[c])
    silver = {"d": 2, "m": 5, "l": 7, "h": 4, "t": 3}             # darker than the ice, so they read on it
    fish(9, 15, ch.SLATE, silver)
    fish(17, 14, CL, {"d": 3, "m": 6, "l": 7, "h": 5, "t": 4}, left=False)
    fish(24, 15, ch.SLATE, silver)
    p.shade(36, 13, IRON, 4); p.shade(37, 13, IRON, 3); p.shade(37, 14, IRON, 2)     # the lantern on its bracket
    for x in (36, 37, 38):
        p.shade(x, 15, IRON, 4 if x < 38 else 2); p.shade(x, 18, IRON, 3 if x < 38 else 1)
    for y in (16, 17):
        p.shade(36, y, IRON, 4); p.shade(38, y, IRON, 2)
    p.shade(37, 16, ch.SLATE, 6); p.shade(37, 17, IRON, 2)       # its glass by day: dark, a glint of sky
    p.panes.append([(37, 16), (37, 17)])
    p.outline()
    p.ground_shadow(3, 37, 32, rows=2)
    return p.write("fish_stall")


# ==================================================================================================== I. a hen and a cat
# Resurrect 64 like the gull, one outline round the outside (art_out) and a see-through shadow under the feet. Both
# face right (the code flips them). The hen (10 x 10): russet, a red comb and wattle, a dark tail; pecking (head down,
# head half up) and walking (legs apart, head bobbed down). The cat (14 x 9): ginger with darker stripes and cream
# paws; asleep in a curl (breathing: the back up, then down) and stretching (a bow, then an arched back).
HEN = {
    "hen_1": [  # pecking: the beak at the ground
        "........",
        "B.......",
        "BB......",
        "BBrrrr..",
        ".rrrRRrS",
        ".bRRRRre",
        "..bbbbSr",
        "...Y.Y.y",
    ],
    "hen_2": [  # pecking: the head coming up
        "........",
        "B.......",
        "BB....S.",
        "BBrrrrer",
        ".rrrRRRy",
        ".bRRRRS.",
        "..bbbb..",
        "...Y.Y..",
    ],
    "hen_3": [  # walking: head up, legs together
        ".....SS.",
        "B...rrr.",
        "BB..rery",
        "BBrrrRS.",
        ".rrrRRR.",
        ".bRRRRb.",
        "..bbbb..",
        "...Y.Y..",
    ],
    "hen_4": [  # walking: a step, the head bobbed down
        "........",
        "B....SS.",
        "BB..rrr.",
        "BBrrrery",
        ".rrrRRS.",
        ".bRRRRb.",
        "..bbbb..",
        "..Y...Y.",
    ],
}
CAT = {
    "cat_1": [  # asleep, breathing in: the back up
        "........R.R.",
        "..YYYYY.rYr.",
        ".YrRrrRrrrrr",
        "rrrrrrrrrbbr",
        "rRrrRrrrrrsF",
        "RRRRRRRrsss.",
        ".Rrrrrrrrs..",
    ],
    "cat_2": [  # asleep, breathing out: the back down a pixel
        "........R.R.",
        "........rYr.",
        ".YYYYYYrrrrr",
        "rrRrrRrrrbbr",
        "rRrrRrrrrrsF",
        "RRRRRRRrsss.",
        ".Rrrrrrrrs..",
    ],
    "cat_3": [  # stretching: a bow, front paws out, tail up
        "Y...........",
        "YY..........",
        ".rrRr.......",
        ".rRrrRrr.R.R",
        ".rrrRRrrrYrr",
        ".r.r.RRrrrdF",
        ".s.s...sssss",
    ],
    "cat_4": [  # stretching: up on all four legs, the back arched
        "Y...........",
        "Y...YYYY.R.R",
        ".YrrRrrRrrrr",
        "..rRrrRrrrdF",
        "..rrRRRRrrr.",
        "..r.r..r.r..",
        "..s.s..s.s..",
    ],
}


def hen_cat():
    for name, rows in HEN.items():
        art_out(name, rows, 10, 10, shadow=(2, 8, 9))
    for name, rows in CAT.items():
        art_out(name, rows, 14, 9, shadow=(1, 12, 8))


# ==================================================================================================== K. the lantern string
# A rope slung between the two lamp posts on the lane (battlemap lamp_post at tiles 9 and 16, row 6: their shafts at
# cove x 150-153 and 262-265, the collar under each lamp head at cove y 82-83). The picture runs from cove x 154 to 261
# (108 px: the rope's ends touch the shafts just under the collars), its top at cove y 82; so x the middle 208, foot
# (bottom edge) 97. Six paper lanterns hang from it, red, gold and teal by turns; by day their paper is plain, at night
# (frame 2) each is lit from inside like the houses' windows. The rope itself is one dark line, no outline round it
# (a 3 px band would weigh too much); the lanterns have the usual outline.
LANTERN_X = (16, 31, 46, 61, 76, 91)                            # (even about the middle, 53.5, like the sag)
LANTERN_PAPER = (("CLOTH", 5), ("HAY", 5), ("TEAL", 4), ("CLOTH", 5), ("HAY", 5), ("TEAL", 4))


def lantern_string():
    p = Plan(108, 15)

    def sag(x):
        return 1 + round(7 * math.sin(math.pi * x / 107))
    for (x, (pal_name, k)) in zip(LANTERN_X, LANTERN_PAPER):
        pal = getattr(ch, pal_name)
        y = sag(x) + 1
        p.shade(x, y, IRON, 3)                                    # the cap, a pixel of iron at the knot
        p.shade(x - 1, y + 1, pal, k)                             # the paper: round, lit at its upper left
        p.shade(x, y + 1, pal, k + 1)
        p.shade(x + 1, y + 1, pal, k - 1)
        p.shade(x - 1, y + 2, pal, k + 1)
        p.shade(x, y + 2, pal, k + 2)
        p.shade(x + 1, y + 2, pal, k - 1)
        p.shade(x - 1, y + 3, pal, k - 1)
        p.shade(x, y + 3, pal, k)
        p.shade(x + 1, y + 3, pal, k - 2)
        p.shade(x, y + 4, IRON, 2)                                # the base, a tassel's knot
        p.panes.append([(x - 1, y + 1), (x, y + 1), (x + 1, y + 1), (x - 1, y + 2), (x, y + 2), (x + 1, y + 2),
                        (x - 1, y + 3), (x, y + 3), (x + 1, y + 3)])
    p.outline()
    for x in range(108):                                          # the rope, over the outline's top edge
        p.shade(x, sag(x), ch.ROPE, 0 if x in (0, 107) else 1 if x % 4 else 0)
    return p.write("lantern_string")


# ==================================================================================================== L. the bell post
# A wooden post with an arm out to the right and a brass bell on a hook under the arm's end (the harbour bell, rung when
# boats come in). 18 x 28: the post at x 2-3, its foot at y 25 (the shadow under it to y 27), the bell's hook at (11, 5).
# Three frames: still, swung left, swung right. At this size a turned bell breaks into jaggies, so the swing is a lean:
# each row of the bell shifted a little more than the one above it (its lip 2 px), and the clapper, lagging behind,
# shows under the lip on the side the bell has left.
BELL_ROWS = (   # the upright bell under the hook, crown to lip: (its left dx, its tones: L 7, l 6, m 5, d 4, D 3)
    (-1, "lmd"),
    (-1, "Lmd"),
    (-2, "lLmdD"),
    (-2, "lLmdD"),
    (-3, "lmmmddD"),
)
BELL_K = {"L": 7, "l": 6, "m": 5, "d": 4, "D": 3}


def bell_post_frame(lean):
    p = Plan(18, 28)
    for y in range(3, 26):                                        # the post, lit at its left
        p.shade(2, y, PLANK, 6 - (h(2, y) % 6 == 0)); p.shade(3, y, PLANK, 4 - (y < 5))
    for x in range(1, 5):                                         # its cap
        p.shade(x, 2, PLANK, 7 if x < 3 else 5)
    for x in range(4, 14):                                        # the arm: two boards' depth, lit on top
        p.shade(x, 3, PLANK, 7 - (x > 10)); p.shade(x, 4, PLANK, 3)
    for (x, y) in ((4, 7), (5, 6), (6, 5)):                       # the brace
        p.shade(x, y, PLANK, 5)
    hx, hy = 11, 5
    p.shade(hx, hy, IRON, 4)                                      # the hook
    for r, (x0, tones) in enumerate(BELL_ROWS):
        shift = lean * (0, 0, 1, 1, 2)[r]
        for i, t in enumerate(tones):
            p.shade(hx + x0 + i + shift, hy + 1 + r, ch.HAY, BELL_K[t])
    p.shade(hx, hy + 6, IRON, 1)                                  # the clapper, hanging straight below the hook
    p.outline()
    p.ground_shadow(1, 5, 26, rows=2)
    return p


def bell_post():
    """bell_post_1..3: still, swung left, swung right (18 x 28 each)."""
    for k, lean in enumerate((0, -1, 1)):
        bell_post_frame(lean).write(f"bell_post_{k + 1}")


if __name__ == "__main__":
    for job in sys.argv[1:] or ["gull"]:
        globals()[job]()
