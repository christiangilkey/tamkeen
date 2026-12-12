"""The Adventure chests and the Waystone beam (game/adventure-areas-art-brief.md, "Shared pieces"), drawn to
game/ART-STYLE.md by the asset chat.

Each picture is laid out here as letters (a plank, an iron band, a brass plate), then shaded the same way as the
village pieces: light from the top left (a lit rim up-left on every part, a shade rim down-right), a few flecks,
Resurrect 64 only, one #2e222f outline outside only. Things stand on the bottom edge of their frame, centred, with no
ground shadow (like the satchel). Writes plans/<name>_<n>.txt, which the Aseprite drawing (through the MCP) must match
pixel for pixel, and preview/<name>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/chest_props.py [name ...]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import write_plan, preview  # noqa: E402
from village_props import shade  # noqa: E402

OAK = "45293f 6e2727 9e4539 cd683d e6904e".split()
OAK_IN = "2e222f 45293f 6e2727 9e4539".split()               # the lid's inside, out of the light
IRON = "2e222f 3e3546 625565 9babb2".split()
BRASS = "9e4539 f79617 f9c22b fbff86".split()
DARK = "2e222f 45293f 694f62".split()
GLOW = ("#fbff86", "#f9c22b", "#fbb954", "#f79617")             # light from the chest, brightest first


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def rect(self, x0, y0, x1, y1, c):
        for y in range(max(0, y0), min(self.h, y1 + 1)):
            for x in range(max(0, x0), min(self.w, x1 + 1)):
                self.g[y][x] = c

    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = c

    def rows(self):
        return ["".join(r) for r in self.g]


# ================================================================ big_chest: 32 x 24, 5 frames
# A Muffle travelling chest: oak planks, two iron bands round lid and body, a brass word plate on the lid's front and
# a brass hasp. Closed, the lid lifting (light in the seam), the lid half up (its dark inside shows), nearly up (the
# hold glows), open.
BC_KEY = dict(L=(OAK, 4, 0.2), M=(OAK, 4, 0.3), F=(OAK, 2, 0.3), a=(OAK, 2, 0.3), b=(OAK, 2, 0.3), c=(OAK, 1, 0.3),
              r=(OAK, 3, 0.3), u=(OAK_IN, 2, 0.5), v=(OAK_IN, 1, 0.4), i=(IRON, 2, 0.2), j=(IRON, 3, 0.2),
              p=(BRASS, 2, 0.0), k=(BRASS, 1, 0.0), d=(DARK, 0, 0.3))
BANDS = ((7, 8), (23, 24))


def _body(cv, top=13):
    cv.rect(3, top, 28, 16, "a")
    cv.rect(3, 17, 28, 19, "b")
    cv.rect(3, 20, 28, 22, "c")
    for x0, x1 in BANDS:
        cv.rect(x0, top, x1, 22, "i")
    cv.rect(3, 20, 4, 22, "i")
    cv.rect(27, 20, 28, 22, "i")


def _lid_closed(cv, dy):
    cv.rect(5, 4 + dy, 26, 4 + dy, "L")
    cv.rect(3, 5 + dy, 28, 5 + dy, "L")
    cv.rect(3, 6 + dy, 28, 8 + dy, "M")
    cv.rect(3, 9 + dy, 28, 12 + dy, "F")
    for x0, x1 in BANDS:
        cv.rect(x0, 4 + dy, x1, 8 + dy, "j")
        cv.rect(x0, 9 + dy, x1, 12 + dy, "i")
    cv.rect(12, 9 + dy, 19, 11 + dy, "p")


def big_chest(f):
    cv = Canvas(32, 24)
    fixed = {}
    _body(cv)
    for x0, _x1 in BANDS:
        fixed[(x0, 15)] = "#9babb2"
        fixed[(x0, 19)] = "#9babb2"
    cv.rect(14, 13, 17, 15, "k")                                        # the lock plate
    fixed[(15, 14)] = "#2e222f"                                         # its keyhole
    fixed[(15, 15)] = "#45293f"
    if f == 0:
        _lid_closed(cv, 0)
        for x in range(3, 29):                                         # the lid's shadow on the body
            if cv.g[12][x] == "F":
                fixed[(x, 12)] = "#45293f"
        for x in (13, 14, 16, 18):
            fixed[(x, 10)] = "#9e4539"                                 # the word on the plate, as strokes
    elif f == 1:
        _lid_closed(cv, -2)
        cv.rect(3, 11, 28, 12, "r")
        for x in (13, 14, 16, 18):
            fixed[(x, 8)] = "#9e4539"
        for x in range(4, 28):                                         # light in the seam
            d = abs(x - 15.5)
            fixed[(x, 11)] = GLOW[0] if d < 5 else GLOW[1] if d < 9 else GLOW[2]
        fixed[(3, 11)] = "#45293f"
        fixed[(28, 11)] = "#45293f"
    else:
        # the open hold: a front rim (row 12), side rims, the dark hold behind
        cv.rect(3, 12, 28, 12, "r")
        top = {2: 10, 3: 9, 4: 9}[f]
        cv.rect(3, top, 3, 11, "r")
        cv.rect(28, top, 28, 11, "r")
        cv.rect(4, top, 27, 11, "d")
        if f == 2:                                                      # lid half up: outer top, front face, inside
            cv.rect(5, 1, 26, 1, "M")
            cv.rect(3, 2, 28, 3, "M")
            cv.rect(3, 4, 28, 6, "F")
            cv.rect(3, 7, 28, 9, "u")
            for x0, x1 in BANDS:
                cv.rect(x0, 1, x1, 3, "j")
                cv.rect(x0, 4, x1, 6, "i")
                cv.rect(x0, 7, x1, 9, "v")
            cv.rect(12, 4, 19, 5, "p")
            for x in (13, 14, 16, 18):
                fixed[(x, 5)] = "#9e4539"
            glow = {10: GLOW[1], 11: GLOW[0]}
        else:                                                           # lid up: its inside faces us
            y0 = 0 if f == 3 else 2
            cv.rect(4, y0, 27, y0, "F")                                 # the lid's front edge, seen end-on
            cv.rect(3, y0 + 1, 28, 8, "u")
            for x0, x1 in BANDS:
                cv.rect(x0, y0 + 1, x1, 8, "v")
            glow = {9: GLOW[2], 10: GLOW[1], 11: GLOW[0]} if f == 3 else {10: GLOW[2], 11: GLOW[1]}
        for y, col in glow.items():
            half = {9: 4, 10: 7, 11: 9}[y] - (1 if f == 4 else 0)
            for x in range(int(15.5 - half) + 1, int(15.5 + half) + 1):
                fixed[(x, y)] = col
        if f == 3:                                                      # the light catches the lid's inside
            for x in range(11, 21):
                fixed[(x, 8)] = "#9e4539"
            for x in range(13, 19):
                fixed[(x, 7)] = "#6e2727"
    return shade(cv.rows(), BC_KEY, fixed=fixed)


# ================================================================ sealed_vault: 32 x 32, 6 frames
# A squat stone vault: a lit top face, a coursed front, an arched iron-grey double door held shut by a red wax word
# seal. Closed, the seal cracking (3 frames: cracks, light leaking at the door's seam, the seal split and chips
# falling), open (the doors swung in, the hold glowing), then empty (the same hold, dark).
GREY = "3e3546 625565 7f708a 9babb2 c7dcd0".split()
WAX = "6e2727 b33831 ea4f36 f57d4a".split()
VAULT_KEY = dict(t=(GREY, 3, 0.3), s=(GREY, 2, 0.5), f=(GREY, 3, 0.2), d=(GREY, 1, 0.3), e=(GREY, 1, 0.3),
                 w=(WAX, 1, 0.0), h=(DARK, 0, 0.0))
DOOR_ROWS = [(12, 19, 14), (10, 21, 15)] + [(9, 22, y) for y in range(16, 30)]


def sealed_vault(f):
    cv = Canvas(32, 32)
    fixed = {}
    cv.rect(6, 5, 25, 5, "t")
    cv.rect(4, 6, 27, 10, "t")
    cv.rect(4, 11, 27, 29, "s")
    cv.rect(10, 12, 21, 12, "f")                                        # the arch stones round the door
    cv.rect(8, 13, 23, 13, "f")
    cv.rect(7, 14, 24, 29, "f")
    for y in (14, 19, 24):                                              # the front's courses
        for x in list(range(4, 7)) + list(range(25, 28)):
            fixed[(x, y)] = "#625565"
    for x, y0 in ((5, 15), (26, 20), (5, 25)):
        for y in range(y0, y0 + 4):
            fixed[(x, y)] = "#625565"
    for y in range(6, 11):                                              # the top slab's joint
        fixed[(16, y)] = "#7f708a"
    for x0, x1, y in DOOR_ROWS:
        for x in range(x0, x1 + 1):
            cv.put(x, y, "h" if f >= 4 else ("d" if x <= 15 else "e"))
    if f < 4:
        for x, y in ((11, 18), (11, 26), (20, 18), (20, 26)):          # iron studs
            fixed[(x, y)] = "#9babb2"
        seal = [(x, y) for y in range(18, 26) for x in range(12, 20) if (x - 15.5) ** 2 + (y - 21.5) ** 2 <= 9.5]
        if f == 3:                                                      # split down the seam, the halves apart
            seal = [(x - 1 if x <= 15 else x + 1, y + (1 if x <= 15 else 0)) for x, y in seal if x not in (15, 16)]
        for x, y in seal:
            cv.put(x, y, "w")
        if f < 3:
            for x, y in ((14, 25), (17, 25), (17, 26)):                 # drips
                cv.put(x, y, "w")
            for x, y in ((15, 21), (16, 21), (15, 22), (16, 20)):       # the pressed word mark
                fixed[(x, y)] = "#6e2727"
        cracks = {1: [(17, 19), (16, 20), (16, 21)],
                  2: [(17, 19), (16, 20), (16, 21), (15, 22), (15, 23), (14, 23), (18, 21), (18, 22)]}.get(f, [])
        for xy in cracks:
            fixed[xy] = "#2e222f"
        leak = {2: list(range(16, 19)) + list(range(26, 29)), 3: [y for y in range(15, 30)]}.get(f, [])
        for y in leak:
            if cv.g[y][15] in "de":
                fixed[(15, y)] = "#fbb954" if f == 2 else ("#fbff86" if 19 <= y <= 25 else "#f9c22b")
                if f == 3:
                    fixed[(16, y)] = "#f9c22b" if 19 <= y <= 25 else "#fbb954"
        if f == 3:
            for x, y in ((12, 27), (19, 28), (16, 29)):                 # chips falling
                cv.put(x, y, "w")
    else:
        for y in range(16, 30):                                         # the doors, swung in, edge-on
            cv.put(9, y, "d")
            cv.put(22, y, "e")
        if f == 4:
            for y in range(20, 30):
                for x in range(10, 22):
                    dd = ((x - 15.5) ** 2 + ((y - 29) * 1.4) ** 2) ** 0.5
                    if dd < 3:
                        fixed[(x, y)] = GLOW[0]
                    elif dd < 5:
                        fixed[(x, y)] = GLOW[1]
                    elif dd < 7:
                        fixed[(x, y)] = GLOW[2]
        else:
            for x, y in ((12, 29), (19, 29)):                           # the broken seal's chips on the floor
                fixed[(x, y)] = "#b33831"
            for x in range(10, 22):
                fixed[(x, 29)] = fixed.get((x, 29), "#45293f")
    return shade(cv.rows(), VAULT_KEY, fixed=fixed)


# ================================================================ muffle_cart: 48 x 32, 5 frames
# A little Muffle trader's cart, seen from the side: an oak bed on two spoked wheels, a shaft to pull it by, a purple
# pennant, and three wicker baskets under cloth covers (purple, teal, red). The covers come off one by one (a cover
# lifting shows a warm light in its basket); open, all three baskets stand uncovered with a glint over each, and the
# game shows the three items on offer above them.
WICKER = "694f62 966c6c ab947a fdcbb0".split()
PURPLE = "45293f 6b3e75 905ea9 a884f3".split()
TEAL = "0b5e65 0b8a8f 0eaf9b 30e1b9".split()
RED = "6e2727 b33831 ea4f36 f57d4a".split()
CART_KEY = dict(B=(OAK, 3, 0.2), b=(OAK, 2, 0.3), k=(OAK, 2, 0.1), r=(IRON, 2, 0.0), n=(IRON, 3, 0.0),
                x=(DARK, 1, 0.0), h=(OAK, 3, 0.2), o=(OAK, 1, 0.0), g=(PURPLE, 2, 0.0), P=(WICKER, 1, 0.0),
                p=(WICKER, 2, 0.2), q=(DARK, 1, 0.0), **{"1": (PURPLE, 2, 0.1), "2": (TEAL, 2, 0.1), "3": (RED, 2, 0.1)})
BASKETS = (5, 18, 31)


def _wheel(cv, cx, cy):
    for y in range(cy - 6, cy + 7):
        for x in range(int(cx) - 6, int(cx) + 7):
            dx, dy = x - cx, y - cy
            d = (dx * dx + dy * dy) ** 0.5
            if d > 5.6:
                continue
            if d > 4.6:
                c = "r"
            elif d > 3.6 or abs(dx) < 0.6 or abs(dy) < 0.6:
                c = "k"
            elif d < 1.3:
                c = "n"
            else:
                c = "x"
            cv.put(x, y, c)


def muffle_cart(f):
    cv = Canvas(48, 32)
    fixed = {}
    cv.rect(44, 4, 44, 15, "o")                                         # the pennant's pole
    for y, (x0, x1) in zip(range(4, 8), ((45, 47), (45, 47), (45, 46), (45, 45))):
        cv.rect(x0, y, x1, y, "g")
    cv.rect(3, 16, 44, 16, "B")
    cv.rect(3, 17, 44, 21, "b")
    for x in range(4, 44):
        fixed[(x, 19)] = "#6e2727"                                      # the bed's plank seam
    cv.rect(45, 18, 47, 19, "h")
    lifting = f - 1 if 1 <= f <= 3 else None                            # which basket's cover is coming off
    for i, s in enumerate(BASKETS):
        e = s + 10
        cv.rect(s, 10, e, 14, "p")
        cv.rect(s + 1, 15, e - 1, 15, "p")
        for y in range(10, 16):
            for x in range(s, e + 1):
                if (x + 2 * y) % 4 == 0 and cv.g[y][x] == "p":
                    fixed[(x, y)] = "#966c6c"                           # the weave
        covered = i > (f - 1) if f <= 3 else False
        if covered and i != lifting:
            top = 3
        elif i == lifting:
            top = 1
        else:
            top = None
        if top is None or i == lifting:                                 # the open basket's rim and dark inside
            cv.rect(s + 1, 8, e - 1, 8, "P")
            cv.rect(s, 9, s, 10, "P")
            cv.rect(e, 9, e, 10, "P")
            cv.rect(s + 1, 9, e - 1, 10, "q")
            if i == lifting:
                for x in range(s + 2, e - 1):
                    fixed[(x, 9)] = "#fbb954" if abs(x - (s + 5)) > 1 else "#fbff86"
        if top is not None:
            ck = str(i + 1)
            h = 7 if i == lifting else 8                                # rows of cloth
            cv.rect(s + 3, top, e - 3, top, ck)
            cv.rect(s + 1, top + 1, e - 1, top + 1, ck)
            cv.rect(s, top + 2, e, top + h - 1, ck)
            if i != lifting:
                for x in range(s, e + 1):
                    fixed[(x, top + h - 1)] = "#ab947a"                 # the cord round the basket
    _wheel(cv, 10.5, 26)
    _wheel(cv, 37.5, 26)
    g = shade(cv.rows(), CART_KEY, fixed=fixed)
    if f == 4:                                                          # a glint over each basket
        for s in BASKETS:
            cx = s + 5
            g[5][cx] = "#fbff86"
            for x, y in ((cx - 1, 5), (cx + 1, 5), (cx, 4), (cx, 6)):
                g[y][x] = "#f9c22b"
    return g


# ================================================================ cloaked_chest: 24 x 16, 5 frames
# A small chest wrapped in the violet fog of the Forgetting. Frame 1 is the fog alone, nearly see-through (the chest
# hidden in it); found, the fog thins to wisps round a small oak chest; then its lid lifts (light in the seam), stands
# up, and the chest is open with its hold glowing.
FOG = ("#a884f3", "#c7dcd0", "#905ea9")
CC_KEY = dict(L=(OAK, 4, 0.2), M=(OAK, 3, 0.2), F=(OAK, 2, 0.2), a=(OAK, 2, 0.2), r=(OAK, 3, 0.0),
              u=(OAK_IN, 2, 0.3), v=(OAK_IN, 1, 0.0), i=(IRON, 2, 0.0), j=(IRON, 3, 0.0), k=(BRASS, 2, 0.0),
              d=(DARK, 0, 0.0))


def _h(x, y, k):
    n = (x * 374761393 + y * 668265263 + k * 977) & 0xFFFFFFFF
    return (((n ^ (n >> 13)) * 1274126177) & 0xFFFF) % 100


def cloaked_chest(f):
    if f == 0:
        g = [[None] * 24 for _ in range(16)]
        for y in range(16):
            for x in range(24):
                d = ((x - 11.5) / 10) ** 2 + ((y - 9) / 6) ** 2
                n = _h(x, y, 1)
                if d <= 0.45 and n < 70:
                    g[y][x] = FOG[0] + ("60" if n < 25 else "40")
                elif d <= 1 and n < 45:
                    g[y][x] = (FOG[1] if n < 20 else FOG[0]) + "40"
        return g
    cv = Canvas(24, 16)
    fixed = {}
    cv.rect(5, 9, 18, 13, "a")
    if f <= 2:
        dy = 0 if f == 1 else -2
        cv.rect(7, 5 + dy, 16, 5 + dy, "L")
        cv.rect(5, 6 + dy, 18, 6 + dy, "M")
        cv.rect(5, 7 + dy, 18, 8 + dy, "F")
        for x in (8, 15):
            cv.rect(x, 5 + dy, x, 6 + dy, "j")
            cv.rect(x, 7 + dy, x, 8 + dy, "i")
        if f == 1:
            for x in range(5, 19):
                fixed[(x, 9)] = "#45293f"                               # the lid's shadow
        else:
            cv.rect(5, 7, 18, 8, "r")
            for x in range(6, 18):
                fixed[(x, 7)] = GLOW[0] if abs(x - 11.5) < 3 else GLOW[1] if abs(x - 11.5) < 5 else GLOW[2]
            fixed[(5, 7)] = "#45293f"
            fixed[(18, 7)] = "#45293f"
    else:
        top = 6
        cv.rect(5, 9, 18, 9, "r")                                       # the front rim
        cv.rect(5, top, 5, 8, "r")
        cv.rect(18, top, 18, 8, "r")
        cv.rect(6, top, 17, 8, "d")
        y0 = 1 if f == 3 else 2
        cv.rect(6, y0, 17, y0, "F")                                     # the lid, up, its inside toward us
        cv.rect(5, y0 + 1, 18, 5, "u")
        for x in (8, 15):
            cv.rect(x, y0 + 1, x, 5, "v")
        for x in range(7, 17):
            fixed[(x, 8)] = GLOW[0] if abs(x - 11.5) < 2 else GLOW[1]
            if abs(x - 11.5) < 4 and f == 3:
                fixed[(x, 7)] = GLOW[2]
    for x in (8, 15):
        cv.rect(x, 9, x, 13, "i")
    cv.rect(11, 10, 12, 11, "k")
    fixed[(11, 11)] = "#2e222f"
    g = shade(cv.rows(), CC_KEY, fixed=fixed)
    wisps = {1: (60, "80"), 2: (30, "60")}.get(f)
    if wisps:                                                           # the fog thinning round the found chest
        lim, a = wisps
        for y in range(16):
            for x in range(24):
                if g[y][x] is not None:
                    continue
                d = ((x - 11.5) / 11) ** 2 + ((y - 9) / 7) ** 2
                n = _h(x, y, 2 + f)
                if 0.35 < d <= 1 and n < lim * (1.2 - d):
                    g[y][x] = (FOG[1] if n % 3 == 0 else FOG[0]) + (a if d < 0.7 else "40")
    return g


# ================================================================ waystone_beam: 64 x 96, 4 frames of 16 x 96
# The beam rising from a lit Waystone into the sky: a white core, pale blue round it, a violet fringe at the edges,
# all see-through and fading out toward the top. Brighter bands climb the beam and a few motes rise with them, a
# slow shimmer over 4 frames. No outline (an effect).
def waystone_beam(f):
    g = [[None] * 16 for _ in range(96)]
    for y in range(96):
        band = (y + 6 * f) % 24 < 4
        for x in range(16):
            dx = abs(x - 7.5)
            if dx <= 2:
                a = "b0" if band else "80"
                if y < 8:
                    a = "40"
                elif y < 18:
                    a = "60"
                g[y][x] = "#ffffff" + a
            elif dx <= 3.5:
                if y < 6:
                    continue
                a = "80" if band else "60"
                if y < 16:
                    a = "40"
                g[y][x] = "#8fd3ff" + a
            elif dx <= 4.5:
                if y < 12 or _h(x, y, 10 + f) % 3 == 0:
                    continue
                g[y][x] = "#a884f3" + "40"
    for k in range(4):                                                  # motes rising
        y = (90 - 24 * k - 6 * f) % 96
        x = 4 if k % 2 == 0 else 11
        if y >= 10:
            g[y][x] = "#ffffff" + "b0"
    return g


PROPS = {
    "big_chest": [(f"big_chest_{f + 1}", big_chest(f), ["Big chest: closed", "Big chest: opening 1",
                   "Big chest: opening 2", "Big chest: opening 3", "Big chest: open"][f]) for f in range(5)],
    "sealed_vault": [(f"sealed_vault_{f + 1}", sealed_vault(f), ["Sealed vault: closed", "Sealed vault: seal cracking 1",
                      "Sealed vault: seal cracking 2", "Sealed vault: seal broken", "Sealed vault: open",
                      "Sealed vault: empty"][f]) for f in range(6)],
    "muffle_cart": [(f"muffle_cart_{f + 1}", muffle_cart(f), ["Muffle cart: covered", "Muffle cart: first cover off",
                     "Muffle cart: second cover off", "Muffle cart: third cover off", "Muffle cart: open"][f])
                    for f in range(5)],
    "cloaked_chest": [(f"cloaked_chest_{f + 1}", cloaked_chest(f), ["Cloaked chest: hidden in fog",
                       "Cloaked chest: found", "Cloaked chest: opening", "Cloaked chest: lid up", "Cloaked chest: open"][f])
                      for f in range(5)],
    "waystone_beam": [(f"waystone_beam_{f + 1}", waystone_beam(f), f"Waystone beam, frame {f + 1} of 4")
                      for f in range(4)],
}
SEE_THROUGH = {"cloaked_chest", "waystone_beam"}                        # written by the effects' writer (alpha steps)

if __name__ == "__main__":
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        writer = write_plan
        if name in SEE_THROUGH:
            from fx_v2 import write_plan as writer
        for n, g, t in fr:
            print(n, writer(n, g, t), "colours")
        preview(name, fr, scale=3 if name == "waystone_beam" else 6)
