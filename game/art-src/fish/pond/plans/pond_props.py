"""The new pieces for the reworked fishing spots, planned by hand to game/ART-STYLE.md (method A; the owner,
2026-11-30: "maybe some new assets need to be made ... a bunch of new types of colorful mushrooms ... the water clearly
needs to look like it would be near a volcano ... Maybe make some more assets for it").

Every pixel is placed by the code below; `speck` is a fixed pattern (the same on every run), so the plan is the drawing.
Writes one <name>.txt beside this file for each piece; each is drawn through the Aseprite MCP (draw_pixels) into
game/art-src/fish/pond/<name>.aseprite, the export matching its plan exactly.

The rules (ART-STYLE.md): long hue-shifted ramps (the terrain recipes' ROCK, WALLSTONE, PLANK, ROPE, IRON, GRASS,
LEAF, MOSS, BARK, GLOW, CRUST; the mushrooms', the basalt's and the volcano's are new 8-9 step ramps built the same
way, dark end towards violet, light end towards warm cream), at least 4 shades a part, 1-2 px specks everywhere, light
from the top left (caps and mounds shaded as balls, stems, posts and the tower as cylinders), stone laid in courses
with staggered joints, one #120c18 outline round the outside only, holes in a ramp's darkest shade, and a see-through
ground shadow to the lower right.

python pond_props.py            writes the plans
python pond_props.py preview D  also writes D/<name>.png (for looking at; not the game's files)
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).parent
OUT = "#120c18"
SHADOW = "#140a266e"
R = lambda s: s.split()
ROCK = R("#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e #c8b8b4")       # terrain.py ROCK
WALL = R("#16121c #241e2a #342c38 #463c48 #5a4e58 #6e626a #887a7e #a49494 #c4b4ae")       # terrain.py WALLSTONE
PLANK = R("#1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84")      # props_more.py PLANK
ROPE = R("#3a2a18 #5e4628 #86683c #ac8c54 #ceb072")                                       # props_more.py ROPE
IRON = R("#0e0e16 #1a1a26 #2a2a38 #3e3e4e #565666 #727282 #9496a2 #bcbec6 #e4e6ea")       # props_more.py IRON
GRASS = R("#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c")              # terrain.py GRASS
LEAF = R("#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c")       # props.py LEAF
MOSS = R("#1a3024 #24442a #33602e #4a7c34 #6a9a40")                                       # props.py MOSS
BARK = R("#1a1014 #2a1a1a #3e2820 #563828 #6e4a30 #885e3a #a2764a")                       # props.py BARK
GLOW = R("#3a0c10 #5a1410 #8e2410 #c8420e #f07a18 #ffb83a #ffe88a #fffbe0")               # terrain.py GLOW (lava)
CRUST = R("#0e0808 #1a0c0c #2a1212 #3a1a16 #4c241c #5e3222")                              # terrain.py CRUST
ASH = R("#141018 #1e1820 #2a222a #382e34 #463a3e #584a4a #6e5e5a #8a7a70")                # terrain.py ASH
# new ramps, built as the others are (dark end towards violet, light end towards warm cream)
STEM = R("#3c3040 #5c4c58 #80706e #a49484 #c6b8a2 #ddd2bc #eee6d2 #faf6ea")               # a mushroom's pale stem
BLUE = R("#1a1240 #2a1c66 #3c2a8e #5240b4 #6c5ad4 #8e7cec #b4a6fa #dcd2ff")               # props.py SHROOM_CAP
AMBER = R("#3a1420 #5e2218 #8a3a14 #b85a16 #dc8420 #f0ac3c #fad070 #fff0b4")
ROSE = R("#3a1030 #641a44 #92285a #bc4070 #dc6488 #f090a4 #fbbcc0 #ffe6dc")
TEAL = R("#0c2030 #103844 #16545a #1e7470 #2e9684 #50b898 #84d8b0 #c4f2d0")
LIME = R("#1a2a1c #2a4420 #44641e #648420 #8aa42a #b0c244 #d4dc74 #f2f2b4")
RED = R("#34101c #5a1420 #861c22 #b02a24 #d2462c #e8703e #f4a064 #fcd4a0")
BASALT = R("#0c0a12 #16121c #221c2a #30283a #40364a #54485c #6c5e72 #887a8c #a89cac")
VOLC = R("#120a12 #1e1016 #2e161a #40201e #542c24 #6a3c2c #84523a #a06e4c")               # the volcano's far, warm rock
PETAL = R("#8a5a78 #c08aa0 #e8bcc4 #fbe4e0 #fffaf4")                                      # a water lily's flower
CAVE = R("#141220 #201e30 #2e2a40 #3e3a52 #524c66 #6a6280 #847c98 #a8a0b8")                # props.py CAVESTONE
CRYST = R("#120c2a #1c1644 #262468 #2c3c96 #3460c0 #4290e0 #6cc4f4 #b4ecff #ffffff")      # props.py CRYST
PINKC = R("#3a1050 #521866 #6a1e80 #862c98 #a03ab0 #bc50c4 #d468d8 #f4a8f0 #ffffff")      # terrain.py PINK, drawn out to 9


def speck(x, y, s=0):
    """A fixed 0..1 value for a pixel (the specks' pattern), the same on every run."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def fleck(ramp, i, x, y, lit=0.5, s=0):
    """Ramp shade i with the texture: 1-2 px clumps a shade darker or lighter (lighter where lit is high)."""
    v = speck(x // 2 if speck(x, y, s + 7) < 0.5 else x, y, s)
    up, down = 0.10 + 0.08 * lit, 0.26 - 0.12 * lit
    if v < 0.035:
        i += 2 if lit > 0.5 else -2
    elif v < 0.035 + down:
        i -= 1
    elif v > 1 - up:
        i += 1
    return ramp[max(0, min(len(ramp) - 1, i))]


def cyl(rel):
    """A cylinder lit from the top left: 0..1 across it -> a shade step, -3 (dark right) .. +1 (the highlight)."""
    return 0 if rel < 0.10 else 1 if rel < 0.38 else 0 if rel < 0.58 else -1 if rel < 0.76 else -2 if rel < 0.90 else -3


def ball(nx, ny):
    """A ball lit from the top left: its surface's lean (-1..1 each way) -> a shade step, -2 .. +2."""
    l = -(nx * 0.62 + ny * 0.72)
    return 2 if l > 0.78 else 1 if l > 0.32 else 0 if l > -0.18 else -1 if l > -0.6 else -2


class Pic:
    def __init__(self, name, w, h):
        self.name, self.w, self.h = name, w, h
        self.img = [[None] * w for _ in range(h)]
        self.bare = set()   # pixels that take no outline beside them (a flat mark on the ground, a cut-off bottom edge)

    def put(self, x, y, c, bare=False):
        if 0 <= x < self.w and 0 <= y < self.h and c:
            self.img[y][x] = c
            if bare:
                self.bare.add((x, y))
            else:
                self.bare.discard((x, y))

    def get(self, x, y):
        return self.img[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def shadow(self, cx, cy, rx, ry=1.4):
        """The ground shadow: a see-through ellipse to the lower right, only where nothing is drawn yet."""
        for y in range(self.h):
            for x in range(self.w):
                if self.img[y][x] is None and ((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1:
                    self.img[y][x] = SHADOW

    def outline(self):
        solid = lambda x, y: self.get(x, y) not in (None, SHADOW) and (x, y) not in self.bare
        edge = [(x, y) for y in range(self.h) for x in range(self.w)
                if self.img[y][x] in (None, SHADOW) and any(solid(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in edge:
            self.img[y][x] = OUT
        return self


PICS = {}


def piece(name, w, h):
    def deco(fn):
        def make():
            p = Pic(name, w, h)
            fn(p)
            return p
        PICS[name] = make
        return make
    return deco


# ------------------------------------------------------------------ mushrooms (Mistmere)
def stem(p, cx, top, foot, w, s=0, lean=0, ramp=STEM, base=4):
    """A stem from row `top` down to `foot`, `w` wide, shaded as a cylinder; it leans `lean` px at its top."""
    for y in range(top, foot + 1):
        k = (foot - y) / max(1, foot - top)
        ox = round(lean * k)
        ww = w + (1 if y >= foot - 1 and w > 1 else 0)   # a little wider at the foot
        x0 = cx - ww // 2 + ox
        for x in range(x0, x0 + ww):
            rel = (x - x0 + 0.5) / ww
            i = base + cyl(rel) - (2 if y <= top + 1 else 1 if y == top + 2 else 0)   # the cap's shade on it
            p.put(x, y, fleck(ramp, i, x, y, lit=1 - rel, s=s))


def cap(p, cx, cy, rx, ry, ramp, s=0, base=4, spots=(), spot=None, under=True):
    """A cap: the top half of a ball, its rim on row cy, a darker row of gills tucked under it."""
    for y in range(cy - ry, cy + 1):
        for x in range(cx - rx, cx + rx + 1):
            nx, ny = (x - cx) / (rx + 0.5), (y - cy) / (ry + 0.5)
            if nx * nx + ny * ny > 1:
                continue
            i = base + ball(nx, ny * 0.9 - 0.15) - (1 if y == cy else 0)
            p.put(x, y, fleck(ramp, i, x, y, lit=0.5 - nx * 0.5, s=s))
    if under:
        for x in range(cx - rx + 2, cx + rx - 1):
            p.put(x, cy + 1, ramp[1] if (x + cx) % 2 else ramp[0])
    for dx, dy, big in spots:
        c = spot or ramp[-1]
        p.put(cx + dx, cy + dy, c)
        if big:
            p.put(cx + dx + 1, cy + dy, c)
            p.put(cx + dx, cy + dy + 1, ramp[-2] if not spot else spot)


@piece("shroom_bluecap", 16, 26)
def _(p):
    """A tall blue cap with pale freckles."""
    stem(p, 8, 11, 22, 3, s=1, lean=-1)
    cap(p, 7, 10, 6, 7, BLUE, s=2, spots=[(-3, -3, True), (1, -5, False), (2, -2, True), (-1, -1, False), (4, -1, False)])
    p.shadow(10, 23, 5)
    p.outline()


@piece("shroom_amber", 20, 18)
def _(p):
    """Three little amber caps in a clump."""
    stem(p, 5, 9, 14, 2, s=3)
    cap(p, 5, 8, 4, 4, AMBER, s=4, spots=[(-1, -2, False), (2, -1, False)])
    stem(p, 14, 11, 15, 2, s=5)
    cap(p, 14, 10, 4, 3, AMBER, s=6, spots=[(-2, -1, False), (1, -2, False)])
    stem(p, 10, 6, 15, 2, s=7, lean=1)
    cap(p, 11, 5, 5, 4, AMBER, s=8, spots=[(-2, -2, True), (2, -1, False), (0, -3, False)])
    p.shadow(12, 16, 8)
    p.outline()


@piece("shroom_parasol", 22, 22)
def _(p):
    """A wide, flat rose parasol on a thin stem, a ring round the stem."""
    stem(p, 11, 8, 18, 2, s=9)
    for x in (9, 10, 11, 12):   # the ring
        p.put(x, 12, STEM[6 if x < 11 else 4])
    cap(p, 10, 7, 9, 5, ROSE, s=10, spots=[(-5, -2, False), (-1, -3, True), (4, -2, False), (2, -1, False), (-3, -1, False), (6, -1, False)])
    p.shadow(13, 19, 7)
    p.outline()


@piece("shroom_bells", 20, 24)
def _(p):
    """Three teal bells nodding on bent stems."""
    for cx, top, lean, s, cy, rx, ry in [(5, 12, 2, 11, 9, 3, 5), (11, 7, -1, 13, 5, 3, 5), (15, 14, -2, 15, 12, 3, 4)]:
        stem(p, cx, top, 20, 1 if cx != 11 else 2, s=s, lean=lean)
        bx = cx + lean
        cap(p, bx, cy, rx, ry, TEAL, s=s + 1, spots=[(-1, -2, False)], under=False)
        for x in range(bx - rx - 1, bx + rx + 2):   # the bell's flared lip
            p.put(x, cy + 1, TEAL[5] if x < bx else TEAL[3] if x < bx + rx else TEAL[2])
        p.put(bx, cy + 2, TEAL[1])
    p.shadow(12, 21, 8)
    p.outline()


@piece("shroom_puff", 20, 14)
def _(p):
    """Cream puffballs freckled violet, round and low, the big one split and puffing a few spores."""
    for cx, cy, r, s in [(6, 7, 4, 17), (13, 8, 3, 18), (16, 5, 2, 19)]:
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                nx, ny = (x - cx) / (r + 0.5), (y - cy) / (r + 0.5)
                if nx * nx + ny * ny <= 1:
                    c = fleck(STEM, 4 + ball(nx, ny), x, y, lit=0.5 - nx * 0.5, s=s)
                    if speck(x, y, s + 40) < 0.16 and ny < 0.5:
                        c = BLUE[5 if nx < 0 else 4]   # its violet freckles
                    p.put(x, y, c)
    p.put(6, 3, BLUE[1]); p.put(7, 3, BLUE[1]); p.put(6, 4, BLUE[2])   # the split in its top
    for x, y in [(4, 1), (8, 0), (10, 2)]:
        p.put(x, y, BLUE[6], bare=True)   # spores in the air: no outline
    p.shadow(12, 12, 8)
    p.outline()


@piece("shroom_shelf", 22, 22)
def _(p):
    """A mossy stump with lime shelf mushrooms growing up its side."""
    for y in range(6, 19):
        for x in range(5, 15):
            rel = (x - 5 + 0.5) / 10
            top = 6 + (1 if x in (5, 14) else 0)
            if y < top:
                continue
            i = 4 + cyl(rel)
            if y <= 8:   # the cut top: rings, lit
                i = 5 if (x + y) % 3 else 4
                if 8 <= x <= 10 and y == 7:
                    i = 3
            elif (x * 3 + y) % 7 == 0:
                i -= 1   # the bark's furrows
            p.put(x, y, fleck(BARK, i, x, y, lit=1 - rel, s=21))
    for x, y in [(4, 18), (3, 19), (15, 18), (16, 19), (9, 19)]:   # roots
        p.put(x, y, BARK[2])
    for x in range(5, 11):   # moss over the cut edge
        if speck(x, 0, 22) < 0.7:
            p.put(x, 6 + (x % 2), MOSS[3 if x < 8 else 2])
            p.put(x, 5 + (x % 2), MOSS[4] if speck(x, 1, 22) < 0.5 else None)
    for cx, cy, rx, s in [(15, 10, 4, 23), (4, 13, 4, 24), (16, 15, 3, 25)]:   # the shelves: half discs
        for y in range(cy - 2, cy + 1):
            for x in range(cx - rx, cx + rx + 1):
                nx, ny = (x - cx) / (rx + 0.5), (y - cy) / 2.5
                if nx * nx + ny * ny <= 1:
                    p.put(x, y, fleck(LIME, 5 + ball(nx, ny) - (1 if y == cy else 0), x, y, lit=0.5 - nx * 0.5, s=s))
        for x in range(cx - rx + 1, cx + rx):
            p.put(x, cy + 1, LIME[1])
    p.shadow(12, 20, 9)
    p.outline()


@piece("shroom_toadstool", 34, 40)
def _(p):
    """The big one: a red toadstool with cream warts, a skirt on its stout stem, a small one at its foot."""
    stem(p, 17, 18, 35, 6, s=27, lean=-1)
    for x in range(12, 22):   # the skirt
        p.put(x, 23, STEM[6 if x < 16 else 5 if x < 19 else 3])
        if x % 2:
            p.put(x, 24, STEM[4 if x < 18 else 2])
    cap(p, 16, 17, 14, 13, RED, s=28, spot=STEM[7],
        spots=[(-9, -3, True), (-5, -8, True), (0, -10, True), (5, -6, True), (-2, -4, True), (8, -2, False), (-11, -1, False),
               (3, -1, False), (10, -4, False), (-6, -1, False)])
    stem(p, 27, 31, 36, 2, s=29)
    cap(p, 27, 30, 4, 4, RED, s=30, spot=STEM[7], spots=[(-1, -2, False), (2, -1, False)])
    for x, y in [(8, 36), (10, 35), (24, 36)]:   # grass at its foot
        p.put(x, y, GRASS[5]); p.put(x, y + 1, GRASS[3])
    p.shadow(20, 37, 12, 2)
    p.outline()


# ------------------------------------------------------------------ Ember springs
@piece("crag", 160, 56)
def _(p):
    """A crag of dark rock for the back of the scene (the owner, 2026-11-30: "it should just be like a crag of rocks as
    the background, not necessarily a full volcano"): broken peaks, their left faces lit, seams of ember glow low down."""
    peaks = [(0, 32), (6, 24), (9, 17), (14, 16), (17, 23), (22, 25), (27, 12), (31, 8), (35, 9), (38, 18), (43, 21), (47, 14),
             (52, 15), (55, 26), (61, 31), (66, 20), (70, 10), (74, 5), (79, 4), (82, 11), (87, 14), (91, 22), (97, 26), (102, 15),
             (106, 9), (111, 10), (114, 19), (120, 21), (124, 13), (129, 14), (133, 24), (140, 29), (145, 21), (150, 20), (154, 28),
             (159, 35)]

    def top(x):
        for (ax, ay), (bx, by) in zip(peaks, peaks[1:]):
            if ax <= x <= bx:
                t = (x - ax) / (bx - ax)
                return round(ay + (by - ay) * t + (1 if (x // 3) % 2 and 0.2 < t < 0.8 else 0))
        return 34
    tops = [top(x) for x in range(160)]
    for x in range(160):
        t = tops[x]
        rise = tops[min(159, x + 2)] - tops[max(0, x - 2)]     # < 0: this face looks up and left, at the light
        for y in range(t, 56):
            d = y - t
            i = 4 + (1 if rise < -1 else -1 if rise > 1 else 0)
            if d < 2:
                i += 1                                         # the edge against the sky
            if (x * 2 + y) % 13 == 0 or (x + y * 3) % 17 == 0:
                i -= 1                                         # cracks down the faces
            ledge = (y + (x // 14) * 4) % 10
            if d > 3 and ledge == 0:
                i += 1                                         # a ledge's lit lip
            elif d > 3 and ledge == 1:
                i -= 1                                         # and the shade under it
            if d > 14:
                i -= 1
            if d > 30:
                i -= 1                                         # the foot, in its own shade
            if speck(x // 4, y // 3, 80) < 0.18:
                i += 1 if rise < 0 else -1                     # slabs catching or losing the light
            p.put(x, y, fleck(BASALT, i, x, y, lit=0.75 if rise < 0 else 0.25, s=81), bare=(y == 55))
    for x0, y0, n, s0 in [(34, 34, 14, 0), (82, 30, 18, 2), (121, 36, 12, 4), (60, 44, 8, 1), (146, 40, 9, 3)]:   # ember seams
        x = x0
        for k in range(n):
            y = y0 + k
            if y > 54:
                break
            x += [0, 1, 0, -1, 0, 0, 1][(k + s0) % 7]
            e = min(k, n - 1 - k)
            p.put(x, y, GLOW[2 if e < 1 else 3 if e < 3 else 4 if (k + s0) % 4 else 5])
            if e > 1 and k % 3 == 0:
                p.put(x + 1, y, GLOW[1])
    p.outline()


@piece("stone_landing", 64, 20)
def _(p):
    """A landing of flat basalt slabs for the shore by the dock (the owner: "lava shouldn't be touching the wood on the
    dock"): six-sided stones fitted together, lying flat, no outline between them, a dark lip on their south side."""
    for y in range(2, 18):
        for x in range(1, 63):
            row = (y - 2) // 5
            cx = (x + (4 if row % 2 else 0)) % 9
            edge_y = (y - 2) % 5
            ragged = (x < 3 or x > 60) and speck(x, y, 90) < 0.5 or (y in (2, 17) and speck(x // 2, y, 91) < 0.35)
            if ragged:
                continue
            if y >= 16:
                i = 2 if y == 16 else 1                         # the lip over the water
            elif edge_y == 4 or cx == 8:
                i = 3                                           # the joints between the stones
            else:
                i = 5 + (1 if edge_y == 0 else 0) + (1 if cx == 0 else 0) - (1 if cx >= 6 else 0)
            p.put(x, y, fleck(BASALT, i, x, y, lit=0.6, s=92 + row))
    for x, y in [(12, 6), (40, 11), (55, 5), (27, 13)]:
        p.put(x, y, MOSS[1]); p.put(x + 1, y, MOSS[2])          # a little moss in the joints
    p.outline()


@piece("basalt", 30, 34)
def _(p):
    """A stand of six-sided basalt columns, an ember glow in the cracks at their feet."""
    cols = [(1, 5, 17), (6, 6, 8), (12, 5, 13), (17, 6, 3), (23, 5, 15)]
    for n, (x0, w, t) in enumerate(cols):
        for y in range(t, 30):
            for x in range(x0, x0 + w):
                rel = (x - x0 + 0.5) / w
                if y < t + 3:   # the flat top: lit, a row narrower at the back
                    if y == t and x in (x0, x0 + w - 1):
                        continue
                    i = 6 if y == t else 5 + (1 if rel < 0.5 else 0)
                else:
                    i = 4 + (1 if rel < 0.25 else 0 if rel < 0.6 else -1 if rel < 0.85 else -2)
                    if (y + n * 3) % 7 == 0:
                        i -= 1   # where a column has cracked across
                    if y == t + 3:
                        i -= 1   # under the top's edge
                p.put(x, y, fleck(BASALT, i, x, y, lit=1 - rel, s=33 + n))
    for x, y, g in [(5, 29, 4), (5, 28, 3), (11, 29, 5), (11, 28, 4), (11, 27, 2), (16, 29, 4), (22, 29, 5), (22, 28, 3)]:
        p.put(x, y, GLOW[g])
    p.shadow(18, 31, 13, 2)
    p.outline()


@piece("vent", 20, 14)
def _(p):
    """A steam vent: a low mound of ash rock, its mouth glowing."""
    for y in range(3, 12):
        for x in range(1, 19):
            nx, ny = (x - 9.5) / 9, (y - 11) / 8.5
            if nx * nx + ny * ny > 1:
                continue
            p.put(x, y, fleck(ASH, 4 + ball(nx, ny), x, y, lit=0.5 - nx * 0.5, s=40))
    for x in range(6, 14):
        for y in range(4, 8):
            nx, ny = (x - 9.5) / 4, (y - 5.5) / 2
            d = nx * nx + ny * ny
            if d <= 1:
                p.put(x, y, GLOW[6] if d < 0.2 else GLOW[4] if d < 0.55 else GLOW[2] if y > 5 else CRUST[1])
    for x, y in [(4, 9), (15, 8), (12, 10)]:
        p.put(x, y, GLOW[3])   # embers in its cracks
    p.shadow(12, 12, 9)
    p.outline()


def crack(p, x0, pts, branch=()):
    """A glowing crack in the ground, flat (no outline): a bright core, the crust dark on each side of it."""
    path = []
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = max(abs(bx - ax), abs(by - ay))
        path += [(round(ax + (bx - ax) * k / n), round(ay + (by - ay) * k / n)) for k in range(n)]
    path.append(pts[-1])
    for x, y in path:
        for dx, dy in ((0, -1), (0, 1), (1, 0), (-1, 0)):
            if p.get(x0 + x + dx, y + dy) is None:
                p.put(x0 + x + dx, y + dy, CRUST[1 if dy < 0 else 2], bare=True)
    for k, (x, y) in enumerate(path):
        e = min(k, len(path) - 1 - k)
        p.put(x0 + x, y, GLOW[3 if e < 1 else 4 if e < 3 else 6 if (x + y) % 5 == 0 else 5], bare=True)


@piece("lava_cracks", 72, 14)
def _(p):
    """Two cracks (36 px each) for the rock beside the spring."""
    crack(p, 0, [(2, 6), (8, 4), (13, 7), (19, 5), (25, 8), (33, 6)])
    crack(p, 0, [(13, 7), (16, 11), (21, 12)])
    crack(p, 36, [(2, 9), (7, 6), (12, 8), (17, 3), (24, 5), (29, 2), (33, 3)])
    crack(p, 36, [(17, 3), (15, 1)])
    crack(p, 36, [(24, 5), (27, 9), (32, 11)])


# ------------------------------------------------------------------ Stormwatch tarn
@piece("watchtower", 48, 80)
def _(p):
    """The ruined watchtower: a round stone tower broken off at an angle, ivy down its lit side, its door a dark arch,
    blocks fallen at its foot."""
    X0, X1, FOOT = 9, 37, 69

    def top(x):   # the broken rim: high on the left, stepping down to the right in whole blocks
        return [8, 8, 6, 6, 6, 9, 9, 9, 12, 12, 15, 15, 15, 19, 19, 23, 23, 23, 27, 27, 27, 30, 30, 30, 33, 33, 36, 36, 36][x - X0]
    for x in range(X0 + 1, 31):   # the far wall, seen over the broken edge: its inside, in shade
        back = round(7 - 4 * math.sqrt(max(0, 1 - ((x - 23) / 14) ** 2)))
        for y in range(back, top(x)):
            p.put(x, y, fleck(WALL, 2 - (1 if y > back + 4 else 0) + (1 if y == back else 0), x, y, lit=0.2, s=50))
    for x in range(X0, X1 + 1):
        rel = (x - X0 + 0.5) / (X1 - X0 + 1)
        for y in range(top(x), FOOT + 1):
            course = (y - 3) // 5
            i = 5 + cyl(rel)
            if (y - 3) % 5 == 0:
                i -= 2            # the gap under a course
            elif (y - 3) % 5 == 1:
                i += 1            # a block's lit top edge
            elif (x + course * 4) % 8 == 0:
                i -= 1            # the joints, staggered course by course
            if y == top(x):
                i += 1            # the broken edge catches the light
            p.put(x, y, fleck(WALL, i, x, y, lit=1 - rel, s=51))
    for y in range(52, FOOT + 1):   # the door: an arch into the dark, a worn step
        for x in range(19, 27):
            if y == 52 and x in (19, 20, 25, 26) or y == 53 and x in (19, 26):
                continue
            p.put(x, y, WALL[0] if x > 20 else WALL[1])
    for x in range(17, 29):
        p.put(x, FOOT + 1, WALL[6 if x < 23 else 5]); p.put(x, FOOT + 2, WALL[4 if x % 3 else 3])
    for x, y0, y1 in [(14, 32, 38), (30, 40, 45)]:   # arrow slits
        for y in range(y0, y1):
            p.put(x, y, WALL[0]); p.put(x + 1, y, WALL[1])
    for y in range(9, 50):   # ivy down the lit side
        x = 10 + (1 if (y // 3) % 2 else 0) + (1 if y > 30 else 0)
        if speck(x, y, 52) < 0.8:
            p.put(x, y, LEAF[5 if y % 2 else 4]); p.put(x + 1, y, LEAF[3 if (y // 2) % 2 else 6])
        if y % 5 == 2:
            p.put(x + 2, y, LEAF[4]); p.put(x - 1, y + 1, LEAF[6] if x - 1 >= X0 else None)
    for x in range(X0, X1 + 1):   # moss on the rim and at the foot
        if speck(x // 2, 3, 53) < 0.45:
            p.put(x, top(x), MOSS[4 if x < 22 else 3])
        if speck(x // 2, 9, 53) < 0.5 and not 19 <= x <= 26:
            p.put(x, FOOT, MOSS[3 if x < 24 else 2]); p.put(x, FOOT - 1, MOSS[2] if speck(x, 4, 53) < 0.5 else None)
    for bx, by, w, h in [(34, 66, 8, 6), (40, 71, 6, 4), (3, 70, 6, 4)]:   # fallen blocks
        for y in range(by, by + h):
            for x in range(bx, bx + w):
                rel = (x - bx + 0.5) / w
                i = 6 if y == by else 5 - (1 if rel > 0.55 else 0) - (1 if y == by + h - 1 else 0)
                p.put(x, y, fleck(WALL, i, x, y, lit=1 - rel, s=54))
    for x, y in [(6, 74), (31, 73), (33, 74), (46, 75)]:
        p.put(x, y, GRASS[5]); p.put(x, y + 1, GRASS[3])
    p.shadow(27, 73, 17, 2.4)
    p.outline()


# ------------------------------------------------------------------ Willow falls
def pad(p, cx, cy, rx, ry, s, flower=False):
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            nx, ny = (x - cx) / (rx + 0.5), (y - cy) / (ry + 0.5)
            if nx * nx + ny * ny > 1 or (x > cx and abs(y - cy) * 2 < (x - cx) and x - cx > 1):   # the notch
                continue
            i = 4 + (1 if nx + ny < -0.5 else -1 if nx + ny > 0.6 else 0)
            if x == cx and y != cy or (y == cy and x < cx and (cx - x) % 2):
                i -= 1   # veins
            p.put(x, y, fleck(GRASS, i, x, y, lit=0.5 - nx * 0.5, s=s))
    if flower:
        fx, fy = cx - 2, cy - 2
        for dx, dy, c in [(0, -1, 3), (-1, 0, 3), (1, 0, 2), (0, 1, 1), (0, 0, None), (-1, -1, 4), (1, -1, 2), (1, 1, 0), (-1, 1, 1)]:
            p.put(fx + dx, fy + dy, PETAL[c] if c is not None else "#f0cc4a")
    for x in range(cx - rx + 2, cx + rx):   # its shade on the water, to the lower right
        if p.get(x, cy + ry + 1) is None:
            p.put(x, cy + ry + 1, SHADOW)


@piece("lily_pads", 48, 12)
def _(p):
    """Three lily pads (16 px each): a big one, one in flower, a small pair."""
    pad(p, 7, 5, 6, 3, 60)
    pad(p, 24, 6, 5, 3, 61, flower=True)
    pad(p, 37, 4, 3, 2, 62)
    pad(p, 43, 8, 3, 2, 63)
    p.outline()


@piece("reeds", 18, 28)
def _(p):
    """A clump of reeds and cattails standing in the shallows."""
    for x0, t, lean, head in [(3, 9, -2, True), (7, 3, 0, True), (10, 11, 1, False), (13, 6, 2, True), (15, 15, 2, False), (5, 14, -1, False)]:
        for y in range(t, 26):
            x = x0 + round(lean * (25 - y) / (25 - t))
            p.put(x, y, LEAF[5 if (y + x0) % 4 else 4] if y < 22 else LEAF[3])
        if head:
            hx = x0 + lean
            for y in range(t, t + 5):
                p.put(hx, y, BARK[5 if y < t + 2 else 4]); p.put(hx + 1, y, BARK[3 if y < t + 4 else 2])
            p.put(hx, t - 1, LEAF[6]); p.put(hx, t - 2, LEAF[5])
    for x0, dirn in [(8, -1), (9, 1), (12, 1)]:   # blades arching out
        for k in range(9):
            x, y = x0 + dirn * (k * k // 9 + k // 3), 25 - k * 2 + (k * k // 10)
            p.put(x, y, LEAF[6 if dirn < 0 else 4]); p.put(x, y + 1, LEAF[5 if dirn < 0 else 3])
    for x in range(2, 16):   # the water's line round their feet
        if p.get(x, 26) is None and x % 3:
            p.put(x, 26, "#b4e6de", bare=True)
    p.outline()


# ------------------------------------------------------------------ Lantern bay
@piece("mooring_post", 12, 22)
def _(p):
    """A mooring post: weathered wood, a rope wound round it with its end hanging, an iron band."""
    for y in range(3, 19):
        for x in range(3, 8):
            rel = (x - 3 + 0.5) / 5
            i = 5 + cyl(rel) + (2 if y == 3 else 1 if y == 4 else 0)
            if (x + y * 2) % 9 == 0:
                i -= 1   # the grain
            p.put(x, y, fleck(PLANK, i, x, y, lit=1 - rel, s=70))
    for y in (8, 9, 10):   # the rope's turns
        for x in range(2, 9):
            p.put(x, y, ROPE[4 if (x + y) % 3 == 0 and x < 6 else 3 if x < 6 else 2 if (x + y) % 2 else 1])
    for y in range(11, 16):
        p.put(8, y, ROPE[3 if y % 2 else 2])
    p.put(9, 15, ROPE[2]); p.put(8, 16, ROPE[4])
    for x in range(3, 8):
        p.put(x, 15, IRON[6 if x == 4 else 5 if x < 6 else 3])
    p.shadow(7, 19, 4)
    p.outline()


@piece("lobster_pot", 20, 15)
def _(p):
    """A lobster pot: a half-barrel of slats, the dark showing between them, a rope handle."""
    for x in range(2, 18):
        t = 4 + round(4 * (1 - math.sqrt(max(0, 1 - ((x - 9.5) / 8.5) ** 2))))
        for y in range(t, 12):
            rel = (x - 2 + 0.5) / 16
            if y == 11:
                c = fleck(PLANK, 4 - (1 if rel > 0.6 else 0), x, y, lit=1 - rel, s=72)     # its base board
            elif y == t:
                c = fleck(PLANK, 7 - (1 if rel > 0.5 else 0), x, y, lit=1 - rel, s=72)     # the hoop's lit top
            elif (x - 2) % 3 == 0 or (y - 4) % 3 == 2:
                c = fleck(PLANK, 5 - (1 if rel > 0.55 else 0) - (1 if y > 8 else 0), x, y, lit=1 - rel, s=72)   # slats
            else:
                c = PLANK[0] if (x + y) % 4 else PLANK[1]                                  # the dark inside
            p.put(x, y, c)
    for x, y in [(7, 3), (8, 2), (9, 2), (10, 2), (11, 3)]:
        p.put(x, y, ROPE[3 if x < 10 else 2])
    p.shadow(11, 12, 8)
    p.outline()


# ------------------------------------------------------------------ Crystal grotto
def crystal(p, cx, foot, w, h, ramp, s=0, lean=0):
    """One crystal: a six-sided column with a pointed top, its left face lit, its right in shade, a glint down its edge."""
    tip = max(2, w)                                           # rows of the point
    for y in range(foot - h, foot + 1):
        k = y - (foot - h)
        half = (w / 2) * min(1, (k + 0.6) / tip)
        ox = round(lean * (foot - y) / h)
        for x in range(round(cx + ox - half), round(cx + ox + half) + 1):
            rel = (x - (cx + ox - half)) / max(1, 2 * half)
            i = 5 + (2 if rel < 0.3 else 0 if rel < 0.62 else -2)
            if k < tip and rel < 0.5:
                i += 1                                        # the point's lit facet
            if y > foot - 2:
                i -= 1                                        # where it meets the rock
            c = fleck(ramp, i, x, y, lit=1 - rel, s=s)
            if rel < 0.3 and (y + s) % 5 == 0:
                c = ramp[-1]                                  # a glint
            p.put(x, y, c)
    for y in range(foot - h + tip, foot - 1, 3):              # the ridge between its two front faces
        p.put(round(cx + round(lean * (foot - y) / h) - w * 0.2), y, ramp[-2])


def rock_base(p, cx, foot, rx, ry, s=0, ramp=None):
    ramp = ramp or CAVE
    for y in range(foot - ry, foot + 1):
        for x in range(cx - rx, cx + rx + 1):
            nx, ny = (x - cx) / (rx + 0.5), (y - foot) / (ry + 0.5)
            if nx * nx + ny * ny <= 1:
                p.put(x, y, fleck(ramp, 4 + ball(nx, ny), x, y, lit=0.5 - nx * 0.5, s=s))


@piece("crystal_spire", 34, 50)
def _(p):
    """A great cluster of blue crystals on a foot of cave rock: one tall spire, four lesser round it."""
    rock_base(p, 17, 46, 14, 6, s=100)
    crystal(p, 8, 43, 5, 16, CRYST, s=101, lean=-3)
    crystal(p, 27, 44, 5, 13, CRYST, s=102, lean=3)
    crystal(p, 22, 42, 6, 24, CRYST, s=103, lean=2)
    crystal(p, 15, 43, 8, 38, CRYST, s=104)
    crystal(p, 11, 45, 4, 9, CRYST, s=105, lean=-1)
    p.shadow(20, 47, 14, 2)
    p.outline()


@piece("crystal_spire_pink", 28, 38)
def _(p):
    """A cluster of rose crystals, shorter and stouter."""
    rock_base(p, 14, 34, 11, 5, s=110)
    crystal(p, 6, 32, 5, 12, PINKC, s=111, lean=-2)
    crystal(p, 21, 33, 6, 16, PINKC, s=112, lean=2)
    crystal(p, 13, 32, 8, 27, PINKC, s=113)
    crystal(p, 17, 34, 4, 8, PINKC, s=114, lean=1)
    p.shadow(17, 35, 11, 2)
    p.outline()


@piece("geode", 34, 24)
def _(p):
    """A geode split open: a grey boulder, its hollow lined with violet crystal."""
    for y in range(3, 21):
        for x in range(2, 32):
            nx, ny = (x - 16.5) / 15, (y - 13) / 9.5
            if nx * nx + ny * ny > 1:
                continue
            hx, hy = (x - 17.5) / 9, (y - 11.5) / 5.5
            hollow = hx * hx + hy * hy
            if hollow <= 1:                                    # the hollow: dark at its heart, crystal teeth round it
                if hollow > 0.62:
                    c = PINKC[7 if (x + y) % 3 == 0 else 6 if hy < 0 else 4]
                elif hollow > 0.3:
                    c = PINKC[5 if (x * 3 + y) % 4 == 0 else 3 if hy < 0.2 else 2]
                else:
                    c = PINKC[1 if (x + y) % 5 else 3]
                if speck(x, y, 120) < 0.06:
                    c = PINKC[8]
            elif hollow <= 1.35:
                c = "#e8dcc8" if hy < 0 else "#b8a89c"         # the pale rind between rock and crystal
            else:
                c = fleck(ROCK, 4 + ball(nx, ny), x, y, lit=0.5 - nx * 0.5, s=121)
            p.put(x, y, c)
    p.shadow(19, 21, 14, 2)
    p.outline()


@piece("stalactites", 96, 26)
def _(p):
    """Stalactites for the cave's back wall, hanging from the picture's top edge (96 px, laid side by side): no outline
    along the top, where they join the wall; a wet glint on the longest."""
    hangs = [(4, 5, 14), (12, 4, 9), (19, 7, 22), (29, 4, 8), (36, 6, 17), (45, 5, 11), (53, 8, 24), (63, 4, 10), (70, 6, 15),
             (79, 5, 19), (87, 4, 8), (92, 5, 13)]
    for x in range(96):                                        # the roof they hang from: a ragged band
        for y in range(0, 3 + (1 if speck(x // 3, 0, 130) < 0.5 else 0)):
            p.put(x, y, fleck(CAVE, 3 - (1 if y > 1 else 0), x, y, lit=0.3, s=131), bare=(y == 0))
    for cx, w, h in hangs:
        for y in range(2, 2 + h):
            k = (y - 2) / h
            half = (w / 2) * (1 - k) ** 0.8
            for x in range(round(cx - half), round(cx + half) + 1):
                if not 0 <= x < 96:
                    continue
                rel = (x - (cx - half)) / max(1, 2 * half)
                i = 4 + (1 if rel < 0.35 else 0 if rel < 0.65 else -2) - (1 if y < 5 else 0)
                if (y + cx) % 6 == 0:
                    i -= 1                                     # rings where it grew
                p.put(x, y, fleck(CAVE, i, x, y, lit=1 - rel, s=132 + cx))
        if h > 16:
            p.put(cx, 2 + h, "#b4ecff", bare=True)             # a drop about to fall
            p.put(cx - 1, h - 3, CAVE[7])
    p.outline()


POOL = "ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!$%&*+-/:;<>?^_~|()[]{}',`"


def write(p):
    colours = sorted({c for r in p.img for c in r if c})
    free = iter(POOL)
    pal = {c: "K" if c == OUT else next(free) for c in colours}
    lines = ["".join(pal[c] if c else "." for c in r) for r in p.img]
    out = [f"# {p.name} (planned by hand: game/art-src/fish/pond/plans/pond_props.py)", f"SIZE {p.w} {p.h}"]
    out += [f"{pal[c]}={c}" for c in sorted(colours, key=lambda c: pal[c])] + lines
    (HERE / f"{p.name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
    return len(colours)


if __name__ == "__main__":
    only = [a for a in sys.argv[1:] if a in PICS]
    prev = Path(sys.argv[sys.argv.index("preview") + 1]) if "preview" in sys.argv else None
    for name in (only or PICS):
        p = PICS[name]()
        n = write(p)
        px = sum(1 for r in p.img for c in r if c)
        print(f"{name}: {p.w}x{p.h}, {n} shades, {px} px")
        if prev:
            from PIL import Image
            prev.mkdir(parents=True, exist_ok=True)
            im = Image.new("RGBA", (p.w, p.h), (0, 0, 0, 0))
            for y, r in enumerate(p.img):
                for x, c in enumerate(r):
                    if c:
                        h = c.lstrip("#")
                        im.putpixel((x, y), tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (int(h[6:8], 16) if len(h) == 8 else 255,))
            im.save(prev / f"{name}.png")
