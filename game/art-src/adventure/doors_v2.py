"""The four Adventure doors (ADVENTURE-PLAN 4.1; game/adventure-areas-art-brief.md, Shared pieces, Doors).
Asked for by the asset chat, 2026-12-12. Read by web/js/game/advdoors-ui.js from web/game-art/adventure/things/.

  door_arch    48x64, 8 frames: the word-arch, an arch of light over two old road-stone footings.
               rise 0-2, idle 3-5 (a loop), enter 6-7. The light keeps to the pale ramp (#ffffff #c7dcd0 #8fd3ff)
               so the game's tint (the next area's colour, source-atop) reads on it.
  door_fog     48x64, 6 frames: the same footings, the arch hidden in the Forgetting's violet fog.
               swirl 0-3 (a loop: the puffs turn a quarter round per frame), enter 4-5 (the fog parts).
  door_sealed  48x64, 6 frames: a stone arch with an old wooden double door, three wax seals across its seam,
               purple fog at its foot. 0 sealed, 1-3 the seals break one by one (one per real card), 4-5 it opens.
  door_plate   40x12, 1 frame: the blank stone word plate under each arch (the game writes the word on it).

Every piece stands on the bottom edge of its frame, centred (outline on the last row). Solid things (stone, wood,
iron, wax) have the 1 px #2e222f outline round the outside, lit from the top left; light and fog have none.
Writes plans/doors/<file>_<n>.txt (the foes' plan format) that the Aseprite drawing through the MCP must match
pixel for pixel, and preview/doors.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/doors_v2.py
"""
from pathlib import Path
import math
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from foes_v2 import R64, OUT  # noqa: E402  (the palette and the outline colour)

W, H = 48, 64
CX = 23.5                                       # the frame's centre line
SPRING = 24                                     # where the arch's legs turn into its curve
STONE = "3e3546 625565 7f708a 9babb2"           # darkest rim, lower third, body, lit rim
WOOD = "4c3e24 694f62 966c6c ab947a"
IRON = "2e222f 3e3546 625565 7f708a"
WAX = "6e2727 ae2334 e83b3b f57d4a"
LIGHT = ("8fd3ff", "c7dcd0", "ffffff")          # edge, middle, core
FOG = ("6b3e75", "905ea9", "a884f3", "eaaded")  # thin to thick


def h(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791) ^ 0x5bd1) % 100


def archd(x, y, k=0.94):
    """How far (x, y) is from the arch's centre line: straight legs below SPRING, a slightly peaked curve above."""
    dx = abs(x + 0.5 - (CX + 0.5))
    if y >= SPRING:
        return dx
    dy = (SPRING - y) * k
    return math.hypot(dx, dy) + dx * 0.06 * (SPRING - y) / SPRING   # a gentle point at the top, not a circle


class F:
    def __init__(self, w=W, hh=H):
        self.w, self.h, self.g = w, hh, {}

    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[(x, y)] = "#" + c

    def get(self, x, y):
        return self.g.get((x, y))

    def ring(self, m):
        for (x, y) in m:
            for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if n not in m:
                    self.put(*n, OUT[1:])

    def solid(self, m, ramp, low_frac=2 / 3):
        """Fill mask m with its ring, lit from the top left: up-left rim lightest, down-right rim darkest."""
        r = ramp.split()
        self.ring(m)
        ys = [y for _, y in m]
        low = min(ys) + (max(ys) - min(ys) + 1) * low_frac
        for (x, y) in m:
            if (x - 1, y) not in m or (x, y - 1) not in m: c = r[3]
            elif (x + 1, y) not in m or (x, y + 1) not in m: c = r[0]
            elif y >= low: c = r[1]
            else: c = r[2]
            self.put(x, y, c)


def rect(x0, y0, x1, y1):
    return {(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)}


# ---- the shared base: a worn threshold slab and two old road-stone footings ----
def base(f, footings=True):
    slab = rect(5, 58, 42, 62) - {(5, 58), (42, 58), (5, 62), (42, 62), (6, 58), (41, 58)}
    f.ring(slab)
    for (x, y) in slab:                                            # top face lit, front face in shade
        if y <= 59: c = "9babb2" if y == 58 or x < 12 else "7f708a"
        else: c = "625565" if y < 62 else "3e3546"
        if y >= 60 and x in (5, 6) or y == 58 and x in (7,): c = "7f708a" if y >= 60 else "c7dcd0"
        f.put(x, y, c)
    for x in (14, 27, 35):                                         # joints between the slab's stones
        f.put(x, 60, "3e3546"); f.put(x, 61, "3e3546")
    for x, y in ((10, 59), (19, 58), (31, 59), (38, 58)):          # wear flecks
        f.put(x, y, "625565")
    if not footings:
        return
    for side in (0, 1):
        x0, x1 = (6, 13) if side == 0 else (34, 41)
        m = rect(x0, 44, x1, 57)
        m -= {(x0, 44), (x1, 44), (x0 + 1, 44) if side == 0 else (x1 - 1, 44)}
        m |= {(x0 + 2, 43), (x0 + 3, 43), (x0 + 4, 43)} if side == 0 else {(x1 - 4, 43), (x1 - 3, 43), (x1 - 2, 43)}
        f.solid(m, STONE)
        cx = (x0 + x1) // 2                                        # the old road mark carved on its face
        for (dx, dy) in ((0, 0), (0, 1), (0, 2), (-1, 2), (1, 2), (0, 4), (-1, 5), (1, 5)):
            f.put(cx + dx, 47 + dy, "3e3546")
        f.put(cx - 1, 47, "625565")
        for (dx, dy) in ((x0 + 1, 55), (x0 + 2, 56), (x1 - 1, 52)):  # lichen at its foot
            f.put(dx, dy, "547e64")
        f.put(x0 + 1, 54, "92a984")


# ---- the arch of light ----
def light_arch(f, top=0, seed=0, pulse=None, halo=35, veil=1, lick=0):
    """The band of light: d 11.5 to about 17 from the centre line, legs standing on the footings (rows 43 up).
    top: rows above this are not lit yet (rising). pulse: a row band that brightens (idle shimmer).
    lick: the phase of the little licks of light along its outer edge (they climb one step a frame)."""
    for y in range(1, 43):
        for x in range(1, W - 1):
            if y < top:
                continue
            d = archd(x, y)
            ang = math.atan2(SPRING - y, x - CX) if y < SPRING else (y - SPRING) * (1 if x < CX else -1) * 0.12
            arc = (ang if x < CX else -ang) if y >= SPRING else ang
            rout = 16.6 + 0.9 * math.sin((y if y >= SPRING else 30 - abs(arc) * 9) * 0.9 - lick * 1.6 + (x < CX) * 2)
            tip = y - top                                          # the rising tip thins out
            if 11.5 <= d <= rout:
                if d < 12.4: c = LIGHT[1]
                elif d > rout - 0.9: c = LIGHT[0]
                elif d > rout - 2.0: c = LIGHT[1]
                else: c = LIGHT[2]
                if pulse is not None and abs(y - pulse) <= 1 and c == LIGHT[1]:
                    c = LIGHT[2]
                if top and tip < 3 and c != LIGHT[2] and h(x, y, seed) < 50:
                    continue
                if top and tip < 1:
                    c = LIGHT[0]
                f.put(x, y, c)
            elif rout < d <= rout + 1.6 and h(x, y, seed) < halo and y >= top + 2:
                f.put(x, y, LIGHT[0])
    if veil:                                                       # thin rays of light standing in the opening
        for k, rx in enumerate((15, 19, 23, 27, 31)):
            y0 = 10 + (k * 7 + seed * 5) % 22
            n = 3 + (k + seed) % 4
            for y in range(max(y0, top + 2), min(y0 + n, 43)):
                if archd(rx, y) < 10.5:
                    f.put(rx, y, LIGHT[0] if y < y0 + n - 1 else LIGHT[1])


def door_arch():
    fs = []
    for i, top in enumerate((36, 18, 0)):                          # rise: up the legs, then over the top
        f = F(); base(f)
        light_arch(f, top=top, seed=i, halo=20 + 10 * i, veil=i, lick=i)
        if i == 2:
            for (x, y) in ((6, 5), (41, 9), (3, 22), (44, 27)):    # it arrives with a few sparks
                f.put(x, y, LIGHT[2])
        fs.append(f)
    for i, pulse in enumerate((40, 26, 12)):                       # idle: a pulse climbs the light, motes drift
        f = F(); base(f)
        light_arch(f, seed=10 + i, pulse=pulse, lick=3 + i)
        for k, (x, y) in enumerate(((18, 34), (28, 30), (22, 20), (26, 14), (20, 40))):
            yy = y - 4 * i
            if yy > 8:
                f.put(x + (k + i) % 2, yy, LIGHT[2])
        fs.append(f)
    for i in range(2):                                             # enter: the opening floods with light
        f = F(); base(f)
        light_arch(f, seed=20 + i, halo=60, veil=0, lick=6 + i)
        for y in range(2, 43):
            for x in range(1, W - 1):
                d = archd(x, y)
                if d < 11.5:
                    edge = 11.5 - d
                    if i == 0:
                        c = LIGHT[2] if edge > 3 else LIGHT[1] if edge > 1.5 or h(x, y, 30) < 50 else LIGHT[0]
                    else:
                        c = LIGHT[2]
                    f.put(x, y, c)
                elif i == 1 and 17.0 < d <= 21 and h(x, y, 31) < 45 - (d - 17) * 10:
                    f.put(x, y, LIGHT[1] if d < 19 else LIGHT[0])
        if i == 1:
            for x in range(8, 40):                                 # light spills onto the threshold
                if h(x, 58, 32) < 55:
                    f.put(x, 58, LIGHT[1])
            for x in range(10, 38, 3):
                f.put(x, 59, LIGHT[0])
        fs.append(f)
    return fs


# ---- the fogged door ----
def fog_field(t, spread=0.0, thin=0.0):
    """The fog's thickness at each spot: eight puffs turning round the opening (an eighth of a turn over the 4 frames,
    so frame 4 runs into frame 1) and four inner ones turning the other way. spread pushes them out to the sides."""
    puffs = []
    for k in range(8):
        a = (k / 8 + t / 32) * 2 * math.pi
        puffs.append((CX + math.cos(a) * (10 + 14 * spread), 23 + math.sin(a) * (13 + 4 * spread), 6.0))
    for k in range(4):
        a = (k / 4 - t / 16) * 2 * math.pi + 0.4
        puffs.append((CX + math.cos(a) * (4 + 16 * spread), 25 + math.sin(a) * 6, 4.5))
    puffs += [(CX - 13 - 4 * spread, 37, 4.0), (CX + 13 + 4 * spread, 36, 4.0)]
    field = {}
    for y in range(1, 44):
        for x in range(1, W - 1):
            d = archd(x, y)
            if d > 18:
                continue
            v = sum(math.exp(-((x - px) ** 2 + ((y - py) * 1.2) ** 2) / (r * r)) for px, py, r in puffs)
            v *= 1.0 - max(0.0, d - 15.5) / 2.5                     # it keeps to the arch's shape
            v -= thin
            if spread:
                v -= 0.9 * spread * max(0.0, 1 - abs(x - CX) / (6 + 10 * spread))   # the middle clears first
            field[(x, y)] = v
    return field


def fog_paint(f, field, seed, arch=True):
    if arch:                                                       # the arch's shape, dim under the fog
        for y in range(2, 44):
            for x in range(1, W - 1):
                if 12.5 <= archd(x, y) <= 16.5 and (x + y) % 2 == 0:
                    f.put(x, y, FOG[0])
    for (x, y), v in field.items():
        v *= 0.78
        n = (h(x, y, seed) - 50) / 400                              # a little grain in the fog's edges
        v += n
        if v > 1.15: c = FOG[3]
        elif v > 0.75: c = FOG[2]
        elif v > 0.45: c = FOG[1]
        elif v > 0.28 and (x + y) % 2 == 0: c = FOG[0]
        else: continue
        f.put(x, y, c)


def door_fog():
    fs = []
    for t in range(4):
        f = F(); base(f)
        fog_paint(f, fog_field(t), 90)
        fs.append(f)
    for i in range(2):                                             # enter: the fog parts, the road's light shows
        f = F(); base(f)
        light_arch(f, seed=60 + i, halo=10 if i else 0, veil=1, lick=i)
        if i == 1:
            for y in range(4, 43):
                for x in range(1, W - 1):
                    e = 11.5 - archd(x, y)
                    if e > 0:
                        f.put(x, y, LIGHT[2] if e > 4 else LIGHT[1] if e > 2 else LIGHT[0])
        fog_paint(f, fog_field(4 + i, spread=0.35 + 0.45 * i, thin=0.15 + 0.25 * i), 91 + i, arch=False)
        fs.append(f)
    return fs


# ---- the sealed door ----
def stone_arch(f):
    m = {(x, y) for y in range(2, 58) for x in range(4, 44) if 11.5 <= archd(x, y) <= 18.5}
    f.solid(m, STONE, low_frac=0.8)
    for a in range(1, 8):                                          # joints between the arch's stones
        ang = math.pi * a / 8
        for r in (12.5, 13.5, 14.5, 15.5, 16.5, 17.5):
            x = round(CX + math.cos(ang) * r)
            y = round(SPRING - math.sin(ang) * r / 0.94)
            if (x, y) in m and f.get(x, y) not in ("#" + OUT[1:],):
                f.put(x, y, "3e3546")
    for y in (31, 39, 47, 53):
        for x in list(range(6, 11)) + list(range(37, 42)):
            if (x, y) in m and 12.5 <= archd(x, y) <= 17.5:
                f.put(x, y, "3e3546")
    for (x, y) in ((8, 26), (9, 27), (39, 33), (7, 44), (40, 50)):  # chips and lichen
        f.put(x, y, "547e64" if y > 40 else "625565")
    return m


def door_leaves(f, leafw=12):
    """The double door filling the opening. leafw: each leaf's width as seen (12 shut; less as they swing in)."""
    inside = {(x, y) for y in range(7, 58) for x in range(5, 43) if archd(x, y) < 11.5}
    if leafw == 12:
        leaves = [inside]
    else:
        left = {(x, y) for (x, y) in inside if x < 12 + leafw and y >= 7 + (12 - leafw) // 3}
        right = {(x, y) for (x, y) in inside if x > 35 - leafw and y >= 7 + (12 - leafw) // 3}
        leaves = [left, right]
        hole = inside - left - right                               # the hidden place beyond: violet dark, its light
        for (x, y) in hole:
            e = (11.5 - archd(x, y)) / 11.5                        # 0 at the stone, 1 in the middle
            far = e + (y - 30) / 90
            if leafw <= 4: far += 0.15
            c = ("ffffff" if far > 0.8 else "eaaded" if far > 0.6 else "a884f3" if far > 0.42
                 else "905ea9" if far > 0.25 else "6b3e75" if far > 0.12 else "45293f")
            if c in ("a884f3", "905ea9") and (x + y) % 2 and 0.40 < far < 0.46: c = "eaaded"
            f.put(x, y, c)
    for leaf in leaves:
        if not leaf:
            continue
        f.ring(leaf)
        xs = [x for x, _ in leaf]
        lx, rx = min(xs), max(xs)
        shut = leafw == 12
        for (x, y) in leaf:
            col = x - lx
            if shut:
                if x in (23, 24): c = "4c3e24"                      # the seam
                elif (x - 12) % 4 == 3: c = "4c3e24"                 # gaps between the planks
                elif (x - 12) % 4 == 0 or (x, y - 1) not in leaf: c = "ab947a"
                elif (x - 12) % 4 == 2: c = "694f62"
                else: c = "966c6c"
            else:                                                  # seen edge-on: lit inner edge, planks squeezed
                inner = x == rx if lx < CX else x == lx
                c = "ab947a" if inner else "4c3e24" if col % 3 == 2 else "694f62" if lx > CX else "966c6c"
            if y >= 54 and c == "966c6c": c = "694f62"
            f.put(x, y, c)
        for by in (19, 45):                                        # iron bands with rivets
            for x in range(lx, rx + 1):
                if (x, by) in leaf:
                    f.put(x, by, "7f708a"); f.put(x, by + 1, "3e3546")
                    if shut and (x - lx) % 5 == 2: f.put(x, by, "c7dcd0")
        if shut:
            for (x, y) in ((14, 30), (17, 38), (31, 33), (33, 51), (15, 52)):   # knots in the grain
                if f.get(x, y) == "#966c6c": f.put(x, y, "694f62")
    if leafw == 12:
        for (x, y) in ((19, 31), (18, 32), (18, 33), (19, 34), (28, 31), (29, 32), (29, 33), (28, 34)):  # ring pulls
            f.put(x, y, "3e3546")
        f.put(18, 32, "7f708a"); f.put(29, 32, "7f708a")


SEALS = ((24, 24), (24, 33), (24, 42))                            # across the seam, top to bottom


def seal(f, cx, cy):
    for x in range(cx - 7, cx + 7):                                # the violet cord binding the two leaves
        f.put(x, cy, "905ea9" if x < cx else "6b3e75")
    m = {(cx + dx, cy + dy) for dy in range(-3, 3) for dx in range(-3, 3)}
    m -= {(cx - 3, cy - 3), (cx + 2, cy - 3), (cx - 3, cy + 2), (cx + 2, cy + 2)}
    m |= {(cx + 3, cy), (cx + 3, cy + 1)}                          # a run of wax to one side
    f.solid(m, WAX)
    for (dx, dy) in ((-1, -1), (0, -1), (-2, 0), (1, 0), (-1, 1), (0, 1)):   # the pressed ring
        f.put(cx + dx, cy + dy, "ae2334")
    f.put(cx - 2, cy - 2, "f57d4a")
    f.put(cx - 1, cy, "6e2727"); f.put(cx, cy, "6e2727")           # the stamped glyph's heart


def broken_seal(f, cx, cy):
    """The seal breaking: the cord snapped, two halves falling apart, flecks of wax, a puff of violet light."""
    f.put(cx - 7, cy, "905ea9"); f.put(cx - 6, cy + 1, "905ea9"); f.put(cx + 6, cy + 1, "6b3e75")
    f.solid({(cx - 5, cy + 1), (cx - 4, cy + 1), (cx - 5, cy + 2), (cx - 4, cy + 2), (cx - 3, cy + 2)}, WAX)
    f.solid({(cx + 3, cy + 2), (cx + 4, cy + 2), (cx + 3, cy + 3), (cx + 4, cy + 3), (cx + 4, cy + 1)}, WAX)
    for (dx, dy, c) in ((-1, -2, "eaaded"), (1, -3, "a884f3"), (0, -4, "ffffff"), (-2, -1, "a884f3"),
                        (2, -1, "eaaded"), (0, -1, "ffffff"), (-1, 0, "eaaded"), (1, 0, "a884f3")):
        f.put(cx + dx, cy + dy, c)
    f.put(cx - 1, cy + 5, "e83b3b"); f.put(cx + 1, cy + 7, "ae2334")


def seal_stain(f, cx, cy):
    f.put(cx - 1, cy, "6e2727"); f.put(cx, cy, "6e2727"); f.put(cx, cy + 1, "6e2727")


def sealed_fog(f, amount, seed):
    """The purple fog the sealed door stands in: low clouds round its foot and up its sides (thinner per seal)."""
    puffs = [(7, 55, 6), (40, 54, 6), (16, 58, 4.5), (31, 58, 4.5), (24, 57, 4), (4, 46, 3.5), (44, 45, 3.5)]
    for y in range(40, 63):
        for x in range(0, W):
            if f.get(x, y) is not None and y < 49:
                continue
            v = amount * sum(math.exp(-((x - px) ** 2 + ((y - py) * 1.4) ** 2) / (r * r)) for px, py, r in puffs)
            v += (h(x, y, seed) - 50) / 400
            if v > 1.0: c = FOG[3]
            elif v > 0.7: c = FOG[2]
            elif v > 0.45: c = FOG[1]
            elif v > 0.3 and (x + y) % 2 == 0: c = FOG[0]
            else: continue
            f.put(x, y, c)


def door_sealed():
    fs = []
    for i in range(4):                                             # sealed, then each seal breaks in turn
        f = F(); base(f, footings=False)
        stone_arch(f)
        door_leaves(f)
        for k, (sx, sy) in enumerate(SEALS):
            if k < i - 1: seal_stain(f, sx, sy)
            elif k == i - 1: broken_seal(f, sx, sy)
            else: seal(f, sx, sy)
        sealed_fog(f, 1.0 - 0.22 * i, 70 + i)
        fs.append(f)
    for i, leafw in enumerate((7, 3)):                             # it swings inward on the hidden place
        f = F(); base(f, footings=False)
        stone_arch(f)
        door_leaves(f, leafw)
        if i == 1:
            for x in range(14, 34):                                # light on the threshold
                if h(x, 58, 80) < 60: f.put(x, 58, "eaaded")
        fs.append(f)
    return fs


# ---- the word plate ----
def door_plate():
    f = F(40, 12)
    m = rect(1, 1, 38, 10) - {(1, 1), (38, 1), (1, 10), (38, 10), (2, 1), (37, 1)}
    f.ring(m)
    for (x, y) in m:
        if y == 1 or x == 1 or y == 2 and x < 4: c = "c7dcd0"
        elif y >= 9 or x == 38: c = "625565"
        elif y == 8 or x == 37: c = "7f708a"
        else: c = "9babb2"
        f.put(x, y, c)
    for px in (3, 36):                                             # two pegs holding it to the stones
        f.put(px, 5, "3e3546"); f.put(px, 6, "3e3546"); f.put(px - 1 if px == 3 else px, 5, "c7dcd0")
    for (x, y) in ((8, 3), (30, 7), (33, 3)):                     # wear
        f.put(x, y, "7f708a")
    return [f]


PIECES = {"door_arch": door_arch, "door_fog": door_fog, "door_sealed": door_sealed, "door_plate": door_plate}


def write(name, i, f):
    cols = sorted(set(f.g.values()))
    for c in cols:
        assert c[1:] in R64, (name, i, c)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    pal = {c: letters[k] for k, c in enumerate(cols)}
    rows = ["".join(pal.get(f.g.get((x, y)), ".") for x in range(f.w)) for y in range(f.h)]
    lines = [f"# {name} frame {i} ({f.w}x{f.h}, foot at bottom centre)", f"SIZE {f.w} {f.h}"]
    lines += [f"{l}={c}" for c, l in pal.items()] + rows
    out = HERE / "plans" / "doors"
    out.mkdir(parents=True, exist_ok=True)
    (out / f"{name}_{i}.txt").write_text("\n".join(lines) + "\n", newline="\n")
    return len(f.g)


def main():
    from PIL import Image
    Z = 4
    sheet = Image.new("RGBA", (W * 8 * Z, H * 4 * Z), (40, 34, 52, 255))
    for r, (name, fn) in enumerate(PIECES.items()):
        for i, f in enumerate(fn(), 1):
            n = write(name, i, f)
            print(f"{name} {i}: {n} px")
            for (x, y), c in f.g.items():
                rgb = tuple(int(c[k:k + 2], 16) for k in (1, 3, 5))
                for dy in range(Z):
                    for dx in range(Z):
                        sheet.putpixel(((i - 1) * W * Z + x * Z + dx, r * H * Z + y * Z + dy), rgb + (255,))
    (HERE / "preview").mkdir(exist_ok=True)
    sheet.save(HERE / "preview" / "doors.png")


if __name__ == "__main__":
    main()
