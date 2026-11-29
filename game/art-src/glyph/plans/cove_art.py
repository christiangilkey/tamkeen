"""The Muffles' village to the south (Lantern Cove) and its lighthouse: hand-designed pixel plans, for the owner's OK of
the sketch first (2026-11-29; his notes on the first sketch: "too much emphasis on colour variation instead of stylistic
variation ... too poppy, too neon ... variety in sizes, layout and decorations ... the base of the lighthouse looks
really bad ... the lighthouse needs a more complex sprite"). One muted palette, close to the village's (its thatch,
slate, shingle and plaster ramps, a weathered tile and a turf roof), and the houses told apart by their SHAPE and their
accents: a tall narrow house, a long stone house with a waterwheel, a round hill house, a stilt house, a two-storey house
with a balcony, a tiny hut, and the lighthouse on its rocks with the keeper's cottage.

Every part is placed on purpose at the coordinates written here (the small helpers only repeat a texture row or draw
a course of stones the same way each time). The village's own projection: the roof seen from above and in front, its
front wall below with the door and windows, the light from the top left, the dark violet outline.
Writes cove_<name>.txt beside this file; after the owner's OK each is drawn by hand through the Aseprite MCP.
"""
from pathlib import Path

HERE = Path(__file__).parent

PAL = {
    "K": "#120c18",  # the outline
    # thatch (the village's roof_thatch ramp)
    "t": "#4a3016", "u": "#6a481c", "v": "#8c6424", "w": "#ac802e", "x": "#c69c3c", "y": "#dcb652",
    # slate (roof_slate)
    "1": "#262e42", "2": "#323c54", "3": "#3e4a64", "4": "#4c5a76", "5": "#5e6e88", "6": "#76869e", "7": "#98a8bc",
    # shingle and timber (roof_shingle, house_wall)
    "a": "#3e221c", "b": "#543022", "c": "#6c402a", "d": "#865234", "e": "#a06840", "f": "#bc824e",
    # weathered tile (a muted, greyed terracotta)
    "j": "#4a2a26", "k": "#683a30", "l": "#82503f", "m": "#9a6650", "n": "#b07e66",
    # plaster
    "p": "#9a8a72", "q": "#baa98c", "r": "#d8cbb0", "s": "#ece2c6",
    # stone (the village rocks' ramp)
    "A": "#342a3c", "B": "#463a4e", "C": "#5a4c60", "D": "#706070", "E": "#8a7a86", "F": "#a8989e", "G": "#c8b8b4",
    # greens (turf, ivy, moss)
    "M": "#24442a", "N": "#33602e", "O": "#4a7c34", "P": "#6a9a40", "Q": "#7db756",
    # glass (dark by day; lit at night is the game's glow), a warm lamp, flowers
    "g": "#2c3448", "h": "#5a6a86", "L": "#ffd070", "Y": "#fff2c0", "R": "#c8505a", "W": "#e8e0f0", "V": "#9a7ac8",
    # brass and iron
    "S": "#c8a050", "T": "#6a5a40", "I": "#3a3440",
    # the lighthouse's white and its muted red bands
    "Z": "#e6e0d4", "X": "#c2b8aa", "U": "#9a8e82", "H": "#a84a3e", "J": "#7a3430",
    # water, wet sand
    "o": "#3a6a8a", "i": "#5a8aa8",
    # the see-through shadow at a foot
    "z": "#140a266e",
}


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = ch

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else "."

    def run(self, y, x0, s):
        for i, ch in enumerate(s):
            if ch == "_":
                self.put(x0 + i, y, ".")
            elif ch != ".":
                self.put(x0 + i, y, ch)

    def rows(self, x0, y0, lines):
        for k, line in enumerate(lines):
            self.run(y0 + k, x0, line)

    def rect(self, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, ch)

    def box(self, x0, y0, x1, y1, ch="K"):
        for x in range(x0, x1 + 1):
            self.put(x, y0, ch); self.put(x, y1, ch)
        for y in range(y0, y1 + 1):
            self.put(x0, y, ch); self.put(x1, y, ch)

    def pts(self, ch, pts):
        for x, y in pts:
            self.put(x, y, ch)

    def write(self, name):
        rows = ["".join(r) for r in self.g]
        used = {ch for r in rows for ch in r if ch != "."}
        out = [f"# cove_{name} (planned by hand: game/art-src/glyph/plans/cove_art.py)", f"SIZE {self.w} {self.h}"]
        out += [f"{k}={v}" for k, v in PAL.items() if k in used]
        out += rows
        (HERE / f"cove_{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))


# ---------------------------------------------------------------- shared parts
ROOFS = {  # each roof's ramp, dark to light, and how its courses look (one row of texture repeated with a shift)
    "thatch": ("tuvwxy", "wxwwxwyxwwxwwxyw"),
    "slate": ("1234567", "45454654546545"),
    "shingle": ("abcdef", "deddedfeddedde"),
    "tile": ("jklmn", "lmllmlnmllmlml"),
}


def roof_front(g, x0, y0, x1, y1, kind, inset_top=0, eave=True):
    """A roof's front slope seen from above: courses of its material from the ridge (y0) down to the eave (y1), lit at
    the left, shadowed at the right, a dark ridge line and a dark drip line under the eave. `inset_top`: how much
    narrower the ridge is than the eave on each side (a hipped roof)."""
    ramp, course = ROOFS[kind]
    n = y1 - y0
    for y in range(y0, y1 + 1):
        k = (y - y0) / max(1, n)
        ins = round(inset_top * (1 - k))
        xa, xb = x0 + ins, x1 - ins
        for x in range(xa, xb + 1):
            c = course[(x + (y - y0) * 3) % len(course)]
            idx = ramp.index(c) if c in ramp else len(ramp) // 2
            rel = (x - xa) / max(1, xb - xa)
            if rel > 0.82:
                idx -= 1
            if rel < 0.12:
                idx += 1
            if (y - y0) % 3 == 2:  # the shadow under each course
                idx -= 2
            g.put(x, y, ramp[max(0, min(len(ramp) - 1, idx))])
        g.put(xa - 1, y, "K"); g.put(xb + 1, y, "K")
    ins = inset_top
    for x in range(x0 + ins - 1, x1 - ins + 2):
        g.put(x, y0 - 1, "K")
    for x in range(x0 + ins, x1 - ins + 1):  # the ridge cap, lit
        g.put(x, y0, ramp[-1] if (x % 4) else ramp[-2])
    if eave:
        for x in range(x0 - 1, x1 + 2):
            g.put(x, y1 + 1, "K")


def plaster_wall(g, x0, y0, x1, y1, beams=True):
    """A plastered front wall in a timber frame: cream plaster lit at the left, dark posts at the ends and between
    bays, a sill beam along the bottom."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            g.put(x, y, "s" if rel < 0.25 else "r" if rel < 0.75 else "q")
    if beams:
        for x in (x0, x1):
            for y in range(y0, y1 + 1):
                g.put(x, y, "b")
        for x in range(x0, x1 + 1):
            g.put(x, y0, "c"); g.put(x, y1, "b")
    g.box(x0 - 1, y0, x1 + 1, y1 + 1)


def stone_wall(g, x0, y0, x1, y1):
    """A wall of fitted stones: courses three high, the joints staggered, each stone lit on its upper left."""
    for y in range(y0, y1 + 1):
        row = (y - y0) // 3
        for x in range(x0, x1 + 1):
            joint_x = (x - x0 + (row % 2) * 3) % 6 == 0
            joint_y = (y - y0) % 3 == 2
            rel = (x - x0) / max(1, x1 - x0)
            base = "F" if rel < 0.3 else "E" if rel < 0.75 else "D"
            g.put(x, y, "C" if (joint_x or joint_y) else base)
            if not joint_y and (y - y0) % 3 == 0 and not joint_x and (x - x0 + (row % 2) * 3) % 6 == 1:
                g.put(x, y, "G")
    g.box(x0 - 1, y0, x1 + 1, y1 + 1)


def plank_wall(g, x0, y0, x1, y1, ramp="bcde"):
    """Vertical planks, each with a darker seam, the light from the left."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            seam = (x - x0) % 4 == 3
            rel = (x - x0) / max(1, x1 - x0)
            c = ramp[0] if seam else ramp[3] if rel < 0.3 else ramp[2] if rel < 0.8 else ramp[1]
            g.put(x, y, c)
    g.box(x0 - 1, y0, x1 + 1, y1 + 1)


def window(g, x, y, kind="square", shutters=False, box=False):
    """A window at (x, y) its top left: square (6 x 6, four panes), tall (5 x 8), round (6 x 6). With shutters (a
    plank either side) or a flower box under it."""
    if kind == "square":
        g.rows(x, y, ["KKKKKK", "KghghK", "KhgghK", "KKKKKK", "KghghK", "KKKKKK"])
        g.pts("h", [(x + 1, y + 1)])
    elif kind == "tall":
        g.rows(x, y, ["KKKKK", "KhgK.", "KggK.", "KKKK.", "KghK.", "KggK.", "KggK.", "KKKK."])
        g.rows(x, y, ["KKKK", "KhgK", "KggK", "KKKK", "KghK", "KggK", "KggK", "KKKK"])
    elif kind == "round":
        g.rows(x, y, [".KKKK.", "KhggKK", "KgKKgK", "KgKKgK", "KggggK", ".KKKK."])
        g.pts("g", [(x + 2, y + 2), (x + 3, y + 2), (x + 2, y + 3), (x + 3, y + 3)])
        g.pts("K", [(x + 1, y + 3), (x + 4, y + 2)])
        g.pts("h", [(x + 1, y + 1)])
    w = {"square": 6, "tall": 4, "round": 6}[kind]
    h = {"square": 6, "tall": 8, "round": 6}[kind]
    if shutters:
        for yy in range(y, y + h):
            g.put(x - 2, yy, "d" if yy % 2 else "c"); g.put(x - 1, yy, "K")
            g.put(x + w, yy, "K"); g.put(x + w + 1, yy, "c" if yy % 2 else "b")
    if box:
        g.rows(x - 1, y + h - 1, ["K" + "PRPQRP"[:w] + "K"])
        g.rows(x - 1, y + h, ["K" + "c" * w + "K"])
        g.rows(x - 1, y + h + 1, ["K" * (w + 2)])


def door(g, x, y, kind="plank", h=10):
    """A door at (x, y) its top left: plank (6 wide, a dark frame, two planks, a brass knob), arched, or round."""
    if kind == "round":
        g.rows(x, y, [".KKKKKK.", "KccddccK", "KcdeedcK", "KcdeedcK", "KcdeedSK", "KcdeedcK", "KcdeedcK", "KKKKKKKK"])
        return
    top = ".KKKK." if kind == "arched" else "KKKKKK"
    g.run(y, x, top)
    for yy in range(y + 1, y + h):
        g.run(yy, x, "KcdedK" if kind != "arched" or yy > y + 1 else "KKddKK")
    g.put(x + 4, y + h // 2 + 1, "S")
    g.run(y + h, x, "KKKKKK")


def chimney(g, x, y, h=8):
    """A stone chimney stack (4 wide) from (x, y) down `h` rows, its cap darker."""
    g.rows(x, y, ["KKKKKK", "KDEDCK"])
    for yy in range(y + 2, y + h):
        g.run(yy, x, "KFEDCK" if (yy - y) % 3 else "KCCCCK")


def lantern(g, x, y):
    """A lantern on a bracket over a door: its iron hook and a warm glass."""
    g.rows(x, y, ["KKK.", "..K.", ".KKK", ".KLK", ".KYK", ".KKK"])


def flowers(g, x, y, n=5):
    for i in range(n):
        g.put(x + i, y, "N" if i % 2 else "O")
        g.put(x + i, y - 1, "R" if i % 3 == 0 else "W" if i % 3 == 1 else "V")


def shadow(g, x0, x1, y):
    for x in range(x0, x1 + 1):
        if g.get(x, y) == ".":
            g.put(x, y, "z")


# ---------------------------------------------------------------- 1. the tall narrow house (32 x 64)
def tall_house():
    g = Grid(32, 64)
    roof_front(g, 4, 8, 27, 30, "shingle", inset_top=5)  # a steep roof, its ridge narrow
    # a dormer window on the roof: its own little gable
    g.rows(12, 14, ["..KKKK..", ".KdeedK.", "KdeeeedK", "KKKKKKKK", "KsghhgsK", "KsgggsK.", "KKKKKKKK"])
    g.rows(12, 19, ["KsgggssK"])
    chimney(g, 21, 2, 9)
    # the upper floor: plaster in timber, two tall windows with shutters
    plaster_wall(g, 5, 32, 26, 44)
    for x in (12, 19):
        for y in range(33, 44):
            g.put(x, y, "b")
    window(g, 8, 34, "tall", shutters=False)
    window(g, 21, 34, "tall")
    # a jetty beam: the upper floor stands out over the lower one
    g.run(45, 4, "K" + "d" * 22 + "K")
    g.run(46, 4, "K" + "b" * 22 + "K")
    # the ground floor: stone, the door at the left with a lantern, a window with a flower box
    stone_wall(g, 6, 47, 25, 60)
    door(g, 8, 50, "arched", h=10)
    lantern(g, 14, 47)
    window(g, 18, 50, "square", box=True)
    g.run(61, 5, "K" * 22)
    shadow(g, 5, 27, 62)
    g.write("tall_house")


# ---------------------------------------------------------------- 2. the long stone house with a waterwheel (72 x 52)
def long_house():
    g = Grid(72, 52)
    roof_front(g, 3, 6, 56, 26, "thatch", inset_top=8)  # a hipped thatch, long and low
    chimney(g, 14, 0, 9)
    chimney(g, 44, 2, 7)
    # the eave's fringe of straw
    for x in range(3, 57):
        if x % 3 == 0:
            g.put(x, 27, "v")
    # the wall: stone, three windows with shutters, the door under a porch roof on two posts
    stone_wall(g, 4, 28, 55, 46)
    window(g, 9, 32, "square", shutters=True)
    window(g, 21, 32, "square", shutters=True)
    window(g, 46, 32, "square", shutters=True)
    # the porch: a little roof on posts over the door
    g.rows(30, 28, ["KKKKKKKKKKKK", "KcdddddddccK", "KKKKKKKKKKKK"])
    for y in range(31, 47):
        g.put(31, y, "c"); g.put(40, y, "c")
    door(g, 33, 36, "plank", h=10)
    # a hanging sign on a bracket: a fish
    g.rows(58, 30, ["KKKKKK", "....K.", "KKKKKK", "KehheK", "KhKhhK", "KKKKKK"])
    # the waterwheel at the east end, turning in the race (its spokes and paddles)
    cx, cy = 63, 38
    for y in range(26, 51):
        for x in range(54, 72):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if 10.5 <= d < 11.5:
                g.put(x, y, "K")
            elif 9.5 <= d < 10.5:
                g.put(x, y, "d" if (x + y) % 3 else "b")
    for k in range(8):  # the spokes
        import math
        a = k * math.pi / 4
        for r in range(2, 10):
            g.put(round(cx + r * math.cos(a)), round(cy + r * math.sin(a)), "c")
    g.rows(cx - 1, cy - 1, ["KKK", "KSK", "KKK"])
    g.run(47, 3, "K" * 54)
    shadow(g, 3, 57, 48)
    g.write("long_house")


# ---------------------------------------------------------------- 3. the round hill house (48 x 40)
def hill_house():
    g = Grid(48, 40)
    import math
    # the grassy mound: a dome of turf with flowers and a stone pipe chimney
    for y in range(4, 32):
        for x in range(2, 46):
            dx, dy = (x - 24) / 22, (y - 31) / 27
            if dx * dx + dy * dy <= 1:
                rel = (x - 2) / 44
                g.put(x, y, "Q" if rel < 0.25 and y < 16 else "P" if rel < 0.55 else "O" if rel < 0.85 else "N")
    for y in range(4, 33):  # its outline
        for x in range(1, 47):
            if g.get(x, y) == "." and any(g.get(x + a, y + b) not in (".", "K") for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g.put(x, y, "K")
    for (x, y) in ((10, 14), (16, 9), (26, 7), (34, 11), (38, 18), (8, 21), (20, 15), (30, 16)):  # tufts and flowers
        g.put(x, y, "N"); g.put(x + 1, y - 1, "N")
    for (x, y, c) in ((13, 12, "W"), (22, 10, "R"), (31, 9, "W"), (36, 14, "V"), (11, 19, "R"), (28, 13, "W")):
        g.put(x, y, c)
    g.rows(31, 2, ["KKKK", "KIIK", "KDCK", "KDCK", "KDCK"])  # the chimney pipe
    # the front: a stone face set into the mound, a round green door, two round windows
    for y in range(20, 32):
        for x in range(10, 38):
            if g.get(x, y) not in (".",):
                pass
    stone_wall(g, 11, 21, 36, 31)
    g.rows(19, 21, ["..KKKKKKKKKK..", ".KKCCCCCCCCKK."])
    g.rows(20, 23, [".KKKKKKKK.", "KOPPPPOOOK", "KOPQPPOONK", "KOPQPPSONK", "KOPPPPOONK", "KOPPPPOONK", "KOPPPPOONK", "KOPPPPOONK", "KKKKKKKKKK"])
    window(g, 13, 24, "round")
    window(g, 30, 24, "round")
    g.run(32, 10, "K" * 28)
    flowers(g, 12, 33, 5)
    flowers(g, 32, 33, 4)
    g.rows(22, 32, ["KFFFFK", "KEEEEK", "KKKKKK"])  # a stone step at the door
    shadow(g, 6, 42, 35)
    g.write("hill_house")


# ---------------------------------------------------------------- 4. the stilt house over the shallows (44 x 60)
def stilt_house():
    g = Grid(44, 60)
    roof_front(g, 3, 6, 40, 22, "tile", inset_top=0)  # weathered tile, a deep overhang
    chimney(g, 30, 0, 7)
    plank_wall(g, 6, 24, 37, 38)
    window(g, 10, 27, "square", shutters=True)
    door(g, 25, 28, "plank", h=10)
    # a little deck in front, its railing, a coil of rope, nets hung on the rail
    g.run(39, 3, "K" * 38)
    g.run(40, 3, "K" + "efefefefefefefefefefefefefefefefefef" + "K")
    g.run(41, 3, "K" + "c" * 36 + "K")
    g.run(42, 3, "K" * 38)
    for x in (4, 12, 20, 28, 36):
        for y in range(35, 39):
            g.put(x, y, "c")
    g.run(35, 3, "K" * 38)
    for (x, y) in ((6, 36), (7, 37), (8, 36), (9, 37), (10, 36), (11, 37)):  # a net hung over the rail
        g.put(x, y, "T")
    g.rows(31, 36, ["KKK", "KSK", "KKK"])  # a coil of rope
    # the stilts down into the water, and a ladder
    for x in (6, 18, 30, 38):
        for y in range(43, 58):
            g.put(x, y, "b"); g.put(x + 1, y, "a")
    for y in range(43, 58):
        g.put(23, y, "c"); g.put(27, y, "c")
        if y % 3 == 0:
            for x in range(24, 27):
                g.put(x, y, "d")
    for x in range(2, 42):  # the water's ripples round the stilts
        if x % 5 == 0:
            g.put(x, 58, "i")
    g.write("stilt_house")


# ---------------------------------------------------------------- 5. the two-storey house with a balcony (52 x 66)
def balcony_house():
    g = Grid(52, 66)
    roof_front(g, 4, 6, 47, 24, "slate", inset_top=3)
    # a weathervane on the ridge: a fish on a spindle
    g.rows(22, 0, ["..K..", ".KSK.", "KSSSK", "..K..", "..K..", "..K.."])
    chimney(g, 38, 0, 7)
    # the upper floor: timber-framed plaster, a balcony on beams with a railing, a door out onto it
    plaster_wall(g, 6, 26, 45, 40)
    for x in (15, 26, 36):
        for y in range(27, 40):
            g.put(x, y, "b")
    window(g, 9, 29, "tall")
    window(g, 39, 29, "tall")
    door(g, 18, 29, "plank", h=10)
    g.run(40, 14, "K" * 24)
    g.run(41, 14, "K" + "d" * 22 + "K")
    g.run(42, 14, "K" * 24)
    for x in range(15, 37, 3):  # the railing's balusters
        for y in range(36, 40):
            g.put(x, y, "c")
    g.run(35, 14, "K" + "e" * 22 + "K")
    g.rows(16, 43, ["KcK", ".K."])  # the beams under the balcony
    g.rows(33, 43, ["KcK", ".K."])
    # ivy climbing the left corner from the ground
    for (x, y) in ((5, 50), (6, 48), (5, 46), (6, 44), (7, 42), (6, 40), (7, 38), (6, 36), (8, 34), (7, 32)):
        g.put(x, y, "N"); g.put(x + 1, y + 1, "O")
    # the ground floor: stone, the door with a lantern over it, a wide window with a flower box
    stone_wall(g, 7, 44, 44, 62)
    door(g, 24, 50, "arched", h=12)
    lantern(g, 30, 46)
    window(g, 11, 49, "square", box=True)
    window(g, 35, 49, "square", box=True)
    g.run(63, 6, "K" * 40)
    shadow(g, 6, 46, 64)
    g.write("balcony_house")


# ---------------------------------------------------------------- 6. the tiny hut (28 x 34)
def tiny_hut():
    g = Grid(28, 34)
    # a turf roof, a little crooked, a pipe for a chimney
    for y in range(6, 17):
        for x in range(3, 25):
            rel = (x - 3) / 21
            lean = (y - 6) // 4
            g.put(x + lean - 1, y, "Q" if rel < 0.25 else "P" if rel < 0.6 else "O" if rel < 0.85 else "N")
    for x in range(2, 26):
        g.put(x, 5, "K"); g.put(x + 1, 17, "K")
    for y in range(5, 18):
        g.put(1 + (y - 6) // 4, y, "K"); g.put(25 + (y - 6) // 4, y, "K")
    for (x, y) in ((6, 8), (12, 10), (18, 8), (9, 13), (20, 12)):
        g.put(x, y, "N")
    g.pts("W", [(14, 7), (8, 11)]); g.pts("R", [(21, 10)])
    g.rows(18, 1, ["KKK", "KIK", "KIK", "KIK", "KIK"])
    plank_wall(g, 5, 18, 23, 29)
    door(g, 7, 19, "plank", h=10)
    window(g, 15, 20, "square")
    g.run(30, 4, "K" * 21)
    g.rows(19, 27, ["KKKK", "KcdK", "KbcK"])  # a barrel at its corner
    shadow(g, 4, 26, 31)
    g.write("tiny_hut")


# ---------------------------------------------------------------- 7. the lighthouse on its rocks, with the keeper's cottage (72 x 120)
def lighthouse(lit=False):
    g = Grid(72, 120)
    cx = 26  # the tower's middle
    # the rocky outcrop it stands on, in the water: big slabs, lit on top, dark and wet at the foot
    import math
    for y in range(92, 118):
        for x in range(0, 66):
            dx, dy = (x - 30) / 33, (y - 104) / 14
            if dx * dx + dy * dy <= 1:
                layer = (y - 92) // 5
                rel = (x - 0) / 66
                c = "G" if y < 96 and rel < 0.5 else "F" if y < 100 else "E" if y < 106 else "D" if y < 111 else "C"
                if (x + layer * 4) % 11 == 0:
                    c = "B"
                g.put(x, y, c)
    for y in range(91, 119):
        for x in range(0, 67):
            if g.get(x, y) == "." and any(g.get(x + a, y + b) not in (".", "K") for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g.put(x, y, "K")
    for x in range(4, 60):  # the wet line and the foam where the sea meets the rock
        if g.get(x, 113) not in (".", "K"):
            g.put(x, 113, "A")
    for x in range(2, 64, 4):
        g.put(x, 118, "W")
    # moss and weed on the rocks
    for (x, y) in ((8, 100), (14, 96), (46, 98), (52, 102), (20, 108), (40, 110)):
        g.put(x, y, "O"); g.put(x + 1, y, "N")
    # the stone foundation: a round plinth of fitted stones, steps up to the tower's door
    for y in range(84, 96):
        half = 14
        for x in range(cx - half, cx + half + 1):
            row = (y - 84) // 3
            joint = (x + row * 3) % 6 == 0 or (y - 84) % 3 == 2
            rel = (x - cx + half) / (2 * half)
            g.put(x, y, "C" if joint else "F" if rel < 0.3 else "E" if rel < 0.75 else "D")
        g.put(cx - half - 1, y, "K"); g.put(cx + half + 1, y, "K")
    g.run(83, cx - 15, "K" * 31)
    g.run(84, cx - 14, "G" * 29)
    for k, y in enumerate((92, 94, 96)):  # the steps, down the front of the plinth
        g.run(y, cx - 5 - k, "K" + ("G" if k == 0 else "F") * (10 + 2 * k) + "K")
        g.run(y + 1, cx - 5 - k, "K" + "D" * (10 + 2 * k) + "K")
    # the tower: tapering, white with two muted red bands, brick courses, weathering streaks
    top, bottom = 22, 83
    for y in range(top, bottom + 1):
        k = (y - top) / (bottom - top)
        half = round(7 + 4 * k)
        band = (40 <= y <= 47) or (64 <= y <= 71)
        for x in range(cx - half, cx + half + 1):
            rel = (x - cx + half) / (2 * half)
            if band:
                c = "H" if rel < 0.6 else "J"
            else:
                c = "Z" if rel < 0.35 else "X" if rel < 0.8 else "U"
            if (y - top) % 4 == 3 and (x + (y // 4) * 2) % 5 == 0:  # brick joints
                c = "U" if not band else "J"
            g.put(x, y, c)
        g.put(cx - half - 1, y, "K"); g.put(cx + half + 1, y, "K")
    for (x, y0, n) in ((cx + 5, 50, 9), (cx + 7, 73, 7), (cx - 3, 30, 6)):  # rust and rain streaks
        for y in range(y0, y0 + n):
            g.put(x, y, "U")
    # the tower's door at the top of the steps, a small window above, another higher up
    g.rows(cx - 3, 76, [".KKKKK.", "KcdedcK", "KcdedcK", "KcdeSdK", "KcdedcK", "KcdedcK", "KcdedcK", "KKKKKKK"])
    g.rows(cx - 2, 56, ["KKKKK", "KghgK", "KgggK", "KKKKK"])
    g.rows(cx - 2, 31, ["KKKK", "KhgK", "KggK", "KKKK"])
    # the gallery: a stone ledge round the top, an iron railing
    g.run(21, cx - 13, "K" * 27)
    g.run(20, cx - 13, "K" + "G" * 25 + "K")
    g.run(19, cx - 13, "K" + "E" * 25 + "K")
    g.run(18, cx - 13, "K" * 27)
    for x in range(cx - 12, cx + 13, 3):
        for y in (15, 16, 17):
            g.put(x, y, "I")
    g.run(14, cx - 13, "K" + "I" * 25 + "K")
    # the lamp room: glass panes in iron frames, the great lamp inside (dark by day, bright when lit)
    for y in range(6, 18):
        for x in range(cx - 7, cx + 8):
            if (x - cx) % 4 == 0:
                g.put(x, y, "I")
            else:
                g.put(x, y, ("Y" if abs(x - cx) < 3 and 8 <= y <= 15 else "L") if lit else ("h" if (x - cx + 7) % 4 == 1 and y < 10 else "g"))
        g.put(cx - 8, y, "K"); g.put(cx + 8, y, "K")
    if not lit:
        g.rows(cx - 2, 9, [".KK.", "KTSK", "KSSK", ".KK."])  # the lamp, unlit, brass
    # the cupola: a dark dome with a vent and a little spire
    g.run(5, cx - 9, "K" * 19)
    g.run(4, cx - 8, "K" + "2" * 4 + "3" * 7 + "2" * 4 + "K")
    g.run(3, cx - 6, "K" + "3" * 11 + "K")
    g.run(2, cx - 4, "K" + "4" * 7 + "K")
    g.run(1, cx - 2, "KK4KK")
    g.run(0, cx, "K")
    # the keeper's cottage against the tower's right side: plaster, a slate roof, a chimney, a lit window at night
    roof_front(g, 40, 64, 64, 76, "slate", inset_top=2)
    chimney(g, 58, 56, 8)
    plaster_wall(g, 42, 78, 62, 88)
    window(g, 45, 80, "square")
    if lit:
        g.rect(46, 81, 49, 83, "L"); g.rect(46, 80 + 4, 49, 84, "L")
        g.pts("Y", [(47, 81), (47, 84)])
    door(g, 54, 79, "plank", h=9)
    g.run(89, 41, "K" * 23)
    # a railing along the plinth's edge and the dock below: planks on posts out into the water
    for x in range(cx + 15, 66, 3):
        for y in (88, 89, 90):
            g.put(x, y, "I")
    g.run(87, cx + 15, "K" * (66 - cx - 15))
    for y in (104, 105, 106):
        g.run(y, 50, "K" + ("efefefefefefefefefef" if y == 105 else "cccccccccccccccccccc") + "K")
    g.run(103, 50, "K" * 22)
    g.run(107, 50, "K" * 22)
    for x in (52, 60, 68):
        for y in range(108, 116):
            g.put(x, y, "b")
    g.write("lighthouse_lit" if lit else "lighthouse")


# ---------------------------------------------------------------- 8. the shore's pieces
def shore_bits():
    # a rowing boat pulled up on the sand (36 x 16)
    g = Grid(36, 16)
    g.rows(0, 2, [
        "....KKKKKKKKKKKKKKKKKKKKKKKK........",
        "..KKdeeeeeeeeeeeeeeeeeeeeeedKK......",
        ".KdeKKKKKKKKKKKKKKKKKKKKKKKKedK.....",
        "KdeKbcccccKbcccccKbcccccccccKedK....",
        "KdeKbcccccKbcccccKbcccccccccKedKK...",
        ".KdKKKKKKKKKKKKKKKKKKKKKKKKKKdeeK...",
        "..KKddddddddddddddddddddddddddKK....",
        "....KKKKKKKKKKKKKKKKKKKKKKKKKK......",
    ])
    g.rows(22, 0, ["..KK", "..Ke", ".KeK", "KeK.", "KK.."])  # an oar resting across it
    for x in range(2, 32):
        g.put(x, 10, "z")
    g.write("boat")
    # a fish-drying rack (40 x 28): two A-frames, a pole, fish hung by their tails
    g = Grid(40, 28)
    for (x0, y) in ((2, 26), (34, 26)):
        for k in range(16):
            g.put(x0 + k // 3, y - k, "c"); g.put(x0 + 5 - k // 3, y - k, "b")
    g.run(9, 3, "K" + "d" * 34 + "K")
    g.run(10, 3, "K" * 36)
    for x in range(8, 33, 4):
        g.rows(x, 11, ["K", "K", "KhK", "KhhK", "KhhK", "KhK", ".K"])
        g.put(x + 1, 13, "i")
    for x in range(1, 40):
        g.put(x, 27, "z")
    g.write("fish_rack")
    # a laundry line between two posts (44 x 24): shirts and a sheet in muted colours
    g = Grid(44, 24)
    for x in (2, 41):
        for y in range(2, 23):
            g.put(x, y, "c"); g.put(x + 1, y, "b")
    g.run(1, 1, "KKKK"); g.run(1, 40, "KKKK")
    for x in range(4, 41):
        g.put(x, 4 + (abs(x - 22) < 12) * (1 if abs(x - 22) < 6 else 0), "T")
    g.rows(8, 5, ["KKKKKK", "KrssrK", "KrssrK", "KrsrrK", "KKKKKK"])
    g.rows(16, 6, ["KKKKKKKK", "KhihhihK", "KhiihhhK", "KihhhihK", "KhhhihhK", "KKKKKKKK"])
    g.rows(27, 5, ["KKKKK", "KlmlK", "KmmlK", "KlmlK", "KKKKK"])
    g.rows(34, 5, ["KKKK", "KqrK", "KrqK", "KKKK"])
    for x in range(1, 44):
        g.put(x, 23, "z")
    g.write("laundry")


if __name__ == "__main__":
    tall_house(); long_house(); hill_house(); stilt_house(); balcony_house(); tiny_hut()
    lighthouse(False); lighthouse(True); shore_bits()
    print("written")
