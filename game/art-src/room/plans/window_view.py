"""The view through the cottage window and doorway, redrawn to game/ART-STYLE.md (the owner, 2026-11-30: "I don't like
how outside the window of the cottage looks. I think it's a little too basic looking. Not the day-night cycle, but
specifically the trees and the grass. It just looks kind of boring."). It was drawn by code: three flat green bands and
five square blob trees.

Now it has depth, back to front, all in the room's own coordinates (the window is x 119-197, y 21-58; the doorway,
seen when the door is open, x 262-299, y 20-83):

  view_far     192 x 68 at (112, 18)  far hills, hazy blue-green, a forest along their crest      (backdrop, method B)
  view_village  16 x 7                two village roofs and a chimney on the far hill, lit windows at night (method A)
  view_mid     192 x 68 at (112, 18)  a nearer green hill with a hedgerow, and the meadow          (backdrop, method B)
  view_oak      20 x 22               a broad tree, its crown in clumps lit from the top left        (method A)
  view_pine     12 x 24               a fir, in tiers                                               (method A)
  view_apple    18 x 20               a round fruit tree with a few red apples                      (method A)
  view_bush     12 x 8                a flowering bush                                              (method A)
  view_fence    12 x 9                a length of post-and-rail fence (repeats; the first 3 columns are a post)
  view_near    192 x 68 at (112, 18)  the near grass: tufts and flowers, and the dirt path from the door (backdrop, method B)

The sky, the sun and moon, the clouds, the rain and the night are as before (habitat.js); roomview.js lays these out.

The rules: the terrain recipes' ramps (GRASS, LEAF, BARK, DIRT, PLANK, ROOF, HAY, PLASTER, STONE, FLOWER), at least 4
shades a part, 1-2 px specks, light from the top left. Things farther away are paler and bluer (the air between), with
fewer specks; the #120c18 outline goes only round the trees and the bush (props), as in the yard; hills, ground, the
fence and the far village have none (the ground never has one, the village is too far off). Every pixel is placed by
the code below (`speck` is a fixed pattern), so the plan is the drawing.
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
OUT = "#120c18"
SHADOW = "#140a266e"
R = lambda s: s.split()
GRASS = R("#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c")              # terrain.py GRASS
LEAF = R("#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c")         # props.py LEAF
BARK = R("#1a1014 #2a1a1a #3e2820 #563828 #6e4a30 #885e3a #a2764a")                         # props.py BARK
PINE = R("#0a1a22 #0e2a2c #143c34 #1c503a #266640 #347c48 #4a9454 #6aac64")                  # a fir's blue-green
DIRT = R("#24161e #3a2228 #52302c #6c4232 #88583c #a4724a #bf8f5e #d8ae7a")                  # terrain.py DIRT
PLANK = R("#1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84")         # props_more.py PLANK
ROOF = R("#260c10 #3e1414 #5c1e18 #7c2c1e #9a3e26 #b45430 #cc6e40 #e08e58")                  # props_more.py ROOF
HAY = R("#2e1c10 #4a3016 #6a481c #8c6424 #ac802e #c69c3c #dcb652 #ecd074 #f8e8a2")           # props_more.py HAY
PLASTER = R("#6e5e52 #96846e #baa98c #d8caa8 #ece2c6 #f8f2e2")                               # terrain.py PLASTER
STONE = R("#2a2436 #433c4e #605868 #847a86 #aaa0a4 #d0c8c4")                                  # terrain.py STONE
# the far hills: the grass's greens seen through the air, paler and bluer (towards the day sky's #cfeaff)
FAR = R("#2c4e5a #375e66 #446e70 #527e78 #628e80 #76a08a #8cb296 #a6c4a4")
MIDG = R("#1a4038 #23523e #2e6442 #3c7646 #4e884c #66a052 #86b860 #a8cc72")                  # the nearer hill
FLOWER = {"r": R("#5a0c1e #9a1a2e #d8344a #ff6a7a #ffb0b8"), "y": R("#6a4a08 #a87c10 #e0b420 #fcdc4a #fff4a0"),
          "p": R("#3a1250 #66208a #9a3ec0 #c870e4 #ecb4fa"), "w": R("#7a7488 #aaa4b4 #d2ccd8 #eeeaf2 #ffffff"),
          "o": R("#6a2008 #a8400c #e86c1a #ffa040 #ffd090")}                                   # village_props.py FLOWER
APPLE = R("#3a0a14 #6a1420 #a01e24 #d0342e #f0604a #ffa088")                                 # village_props.py APPLE

X0, Y0, BW, BH = 112, 18, 192, 68          # the backdrops' place and size in the room
VILLAGE_X = 160                            # where the cottages stand (roomview.js VILLAGE), in the evening dip


def speck(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def fleck(ramp, i, x, y, lit=0.5, s=0, amount=1.0):
    """Shade i with 1-2 px clumps a shade darker or lighter (more lighter ones where lit is high)."""
    xx = x // 2 if speck(x, y, s + 7) < 0.5 else x
    v = speck(xx, y, s)
    up, down = (0.10 + 0.08 * lit) * amount, (0.26 - 0.12 * lit) * amount
    if v < 0.035 * amount:
        i += 2 if lit > 0.5 else -2
    elif v < 0.035 * amount + down:
        i -= 1
    elif v > 1 - up:
        i += 1
    return ramp[max(0, min(len(ramp) - 1, i))]


class Pic:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = [[None] * w for _ in range(h)]

    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h and c:
            self.px[y][x] = c

    def get(self, x, y):
        return self.px[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def outline(self, skip_rows=()):
        edge = [(x, y) for y in range(self.h) for x in range(self.w) if self.px[y][x] is None and y not in skip_rows
                and any(self.get(x + a, y + b) not in (None, OUT, SHADOW) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in edge:
            self.put(x, y, OUT)

    def shadow(self, cx, cy, rx, ry):
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x] is None and ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.px[y][x] = SHADOW


# ---------------------------------------------------------------- the backdrops (scene coordinates, then shifted)

def valley(x):
    """The two dips in the hills where the sun comes up (the window's left) and goes down (right of its middle), so it
    shows there as low in the sky as it did over the old hills (habitat.js: it crosses the window, x 118-178)."""
    return math.exp(-((x - 127) / 11) ** 2) + math.exp(-((x - 175) / 12) ** 2)


def far_base(x):
    return 36 + 8.5 * valley(x) + 1.2 * math.sin(x / 19 + 0.4) + 0.8 * math.sin(x / 7.3 + 1.0)


def far_crowns():
    """The forest along the far crest: crowns of 3-6 px, 1-3 px high, now and then a fir's point, each its own."""
    out, x = {}, X0 - 3
    while x < X0 + BW + 3:
        w = 3 + int(speck(x, 1, 11) * 4)
        fir = speck(x, 2, 12) > 0.82
        h = (3.6 if fir else 1.2 + speck(x, 3, 13) * 2) * (1 - 0.6 * min(1, valley(x)))  # (lower in the dips)
        for dx in range(w):
            t = (dx + 0.5) / w
            lift = h * (1 - abs(2 * t - 1)) if fir else h * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2))
            out[x + dx] = (round(far_base(x + dx) - lift), t)
        x += w - (1 if speck(x, 4, 14) > 0.6 else 0)                                  # crowns overlap now and then
    return out


CROWNS = far_crowns()


def far_top(x):
    return CROWNS[x][0]


def mid_top(x):
    return round(43 + 4 * valley(x) + 1.2 * math.sin(x / 27 + 2.1) + 0.7 * math.sin(x / 9 + 0.5))


def far():
    p = Pic(BW, BH)
    for lx in range(BW):
        x = lx + X0
        top = far_top(x)
        for y in range(top, 58):
            d = y - top
            if d == 0:
                c = FAR[6] if CROWNS[x][1] < 0.6 else FAR[5]                           # the crest, lit by the sky
            elif d < 6:
                # the forest on the crest: each crown lit at its top left, its right side and foot in shade
                t = CROWNS[x][1]
                i = 5 if (t < 0.5 and d < 3) else 4 if d < 4 else 3
                if t > 0.75 and d > 1:
                    i -= 1
                c = fleck(FAR, i, x, y, lit=0.6 if t < 0.5 else 0.3, s=3, amount=0.8)
            else:
                # the hillside below the forest, and a pale mist along its foot
                i = 3 if d < 9 else 4 if d < 12 else 5
                c = fleck(FAR, i, x, y, lit=0.5, s=5, amount=0.6)
            p.put(lx, y - Y0, c)
    return p


def mid():
    p = Pic(BW, BH)
    # the hedgerow along the nearer hill: round shrubs every few pixels
    hedge = {}
    x = X0
    while x < X0 + BW:
        w = 4 + int(speck(x, 1, 21) * 3)
        hedge[x] = w
        x += w
    for lx in range(BW):
        x = lx + X0
        top = mid_top(x)
        for y in range(top, BH + Y0):
            d = y - top
            if d == 0:
                c = MIDG[7] if speck(x, y, 4) > 0.4 else MIDG[6]
            elif d == 1:
                c = MIDG[6] if speck(x, y, 6) > 0.5 else MIDG[5]
            elif y < 47:
                c = fleck(MIDG, 4, x, y, lit=0.6, s=7, amount=0.8)
            else:
                # the meadow: the grass's own greens, darker towards the front, flecked; a few far flowers
                i = 5 if y < 50 else 4
                c = fleck(GRASS, i, x, y, lit=0.5, s=9)
                v = speck(x, y, 13)
                if v > 0.985:
                    c = FLOWER["y"][3]
                elif v > 0.975:
                    c = FLOWER["w"][3]
            p.put(lx, y - Y0, c)
    # the hedgerow: a row of shrubs along the hill, 3-4 px tall, lit top left, a shade below them
    for hx0, w in hedge.items():
        if speck(hx0, 2, 23) < 0.35 or VILLAGE_X - 3 <= hx0 <= VILLAGE_X + 18:
            continue                                                                  # gaps in the hedge (and none before the village)
        base = mid_top(hx0 + w // 2) + 3
        h = 3 + (speck(hx0, 3, 25) > 0.5)
        for dx in range(w):
            x = hx0 + dx
            t = (dx + 0.5) / w
            hh = h * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2)) + 0.5
            for dy in range(int(hh)):
                y = base - dy
                lit = (1 - t) * 0.6 + dy / max(1, hh) * 0.6
                i = 2 + round(lit * 3)
                if dy == int(hh) - 1:
                    i += 1
                p.put(x - X0, y - Y0, fleck(LEAF, i, x, y, lit=lit, s=27, amount=0.7))
            p.put(x - X0, base + 1 - Y0, MIDG[2])                                     # its shade on the grass
    return p


def path_edges(y):
    """The dirt path out of the door, wider as it comes near: its left and right edges at row y (from 55 down)."""
    t = (y - 55) / 31
    c = 281 + 2.5 * math.sin(t * math.pi * 0.9)
    half = 2.5 + 11.5 * t ** 1.15
    return c - half, c + half


def near_top(x):
    return round(54.5 + 1.2 * math.sin(x / 13 + 0.7) + 0.6 * math.sin(x / 5 + 2))


def near():
    p = Pic(BW, BH)
    for lx in range(BW):
        x = lx + X0
        top = near_top(x)
        for y in range(top, BH + Y0):
            d = y - top
            lit = 0.75 if d < 2 else 0.5
            i = 6 if d == 0 else 5 if d == 1 else 4 if y < 70 else 3
            p.put(lx, y - Y0, fleck(GRASS, i, x, y, lit=lit, s=31))
    # the path: dirt, its far (north and west) rims in shade, its near (east) rim lit, pebbles
    for y in range(55, BH + Y0):
        l, r = path_edges(y)
        for x in range(math.floor(l), math.ceil(r) + 1):
            if not (l - 0.3 <= x + 0.5 <= r + 0.3):
                continue
            u = (x + 0.5 - l) / max(1, r - l)
            if y == 55:
                i = 2
            elif u < 0.12:
                i = 3                                                                 # the west rim, in shade
            elif u > 0.88:
                i = 5                                                                 # the east rim, lit
            else:
                i = 4 + (y > 74)
            c = fleck(DIRT, i, x, y, lit=0.3 + u * 0.4, s=37)
            p.put(x - X0, y - Y0, c)
        # the grass edging the path: a dark lip where the grass overhangs it on the left, a lit lip on the right
        p.put(math.floor(l) - X0, y - Y0, GRASS[2])
        p.put(math.ceil(r) + 1 - X0, y - Y0, GRASS[5])
    for k, (px, py) in enumerate([(279, 63), (285, 68), (276, 72), (283, 77), (290, 80), (272, 82), (287, 84)]):
        p.put(px - X0, py - Y0, STONE[4])                                              # pebbles, each with a shade
        p.put(px + 1 - X0, py - Y0, STONE[3])
        p.put(px + 1 - X0, py + 1 - Y0, DIRT[2])
    # grass tufts: a dark root with its shadow to the right, a stalk, a lit tip; along the top they poke above the line
    tufts = []
    for x in range(X0, X0 + BW, 3):
        if speck(x, 41, 0) < 0.55:
            tufts.append((x + int(speck(x, 42, 0) * 2), near_top(x) + 1))
    for x in range(X0, X0 + BW, 5):
        for y in range(60, BH + Y0, 6):
            if speck(x, y, 43) < 0.5:
                tufts.append((x + int(speck(x, y, 44) * 4), y + int(speck(x, y, 45) * 4)))
    for tx, ty in tufts:
        l, r = path_edges(ty) if ty >= 55 else (999, -999)
        if l - 1 <= tx <= r + 1:
            continue
        h = 3 if ty < 58 else 4
        for k in range(h):
            p.put(tx - X0, ty - k - Y0, GRASS[3] if k == 0 else GRASS[5] if k < h - 1 else GRASS[7])
        p.put(tx - 1 - X0, ty - 1 - Y0, GRASS[4] if speck(tx, ty, 46) > 0.5 else None)
        p.put(tx + 1 - X0, ty - Y0, GRASS[2])
    # flowers: little heads of 2-5 px, petals lit top left, a heart, a shade to the lower right; more by the path
    spots = []
    for x in range(X0 + 2, X0 + BW, 4):
        if speck(x, 51, 0) < 0.5:
            spots.append((x + int(speck(x, 52, 0) * 3), near_top(x) + 2 + int(speck(x, 53, 0) * 2)))
    for x in range(X0, X0 + BW, 6):
        for y in range(61, BH + Y0, 7):
            if speck(x, y, 54) < 0.45:
                spots.append((x + int(speck(x, y, 55) * 5), y + int(speck(x, y, 56) * 5)))
    kinds = "rywpo"
    for fx, fy in spots:
        l, r = path_edges(fy) if fy >= 55 else (999, -999)
        if l - 1 <= fx <= r + 2:
            continue
        f = FLOWER[kinds[int(speck(fx, fy, 57) * 5)]]
        big = fy > 64
        p.put(fx - X0, fy + 1 - Y0, GRASS[3])                                          # the stalk
        p.put(fx - X0, fy - Y0, f[3])
        p.put(fx + 1 - X0, fy - Y0, f[2])
        p.put(fx - X0, fy - 1 - Y0, f[4])
        if big:
            p.put(fx - 1 - X0, fy - Y0, f[3])
            p.put(fx + 1 - X0, fy - 1 - Y0, f[3])
            p.put(fx - X0, fy - Y0, FLOWER["y"][4] if f is not FLOWER["y"] else FLOWER["o"][3])  # its heart
            p.put(fx + 2 - X0, fy + 1 - Y0, GRASS[2])
        p.put(fx + 1 - X0, fy + 1 - Y0, GRASS[2])                                      # its shade
    return p


# ---------------------------------------------------------------- the pieces

def crown(p, clumps, ramp, s, lo=2, hi=None):
    """Clumps of leaves, back ones first: each a ball lit from the top left, its lower right in shade."""
    hi = hi or len(ramp) - 1
    for k, (cx, cy, rx, ry) in enumerate(clumps):
        for y in range(p.h):
            for x in range(p.w):
                dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
                rr = dx * dx + dy * dy
                if rr > 1:
                    continue
                v = -dx * 0.45 - dy * 0.6 + (1 - rr) * 0.25
                i = lo + round((v + 0.9) / 1.8 * (hi - lo))
                if rr > 0.72 and dy > 0:
                    i -= 1                                                            # the clump's shaded underside
                p.put(x, y, fleck(ramp, max(lo - 1, min(hi, i)), x, y, lit=max(0, -dx - dy) * 0.6, s=s + k))


def oak():
    p = Pic(20, 22)
    p.shadow(10.5, 20.5, 7.5, 1.6)
    for y in range(12, 21):                                                           # the trunk, a cylinder
        for x, i in ((8, 5), (9, 4), (10, 3), (11, 2)):
            if y >= 19 and x in (8, 11):
                pass
            p.put(x, y, fleck(BARK, i, x, y, lit=0.5 if x < 10 else 0.2, s=61, amount=0.6))
    p.put(7, 20, BARK[4]); p.put(12, 20, BARK[2])                                     # its roots
    p.put(7, 13, BARK[4]); p.put(6, 12, BARK[4]); p.put(12, 13, BARK[2]); p.put(13, 12, BARK[2])  # two branches
    crown(p, [(10, 6, 5.5, 4.5), (5.5, 9, 4.5, 4), (14.5, 8.5, 4.5, 4), (8, 12, 5, 3.2), (13.5, 12.5, 4.2, 3)], LEAF, 63)
    for x, y in ((6, 4), (9, 2), (3, 8), (12, 4)):                                    # lit sprigs on the upper left
        p.put(x, y, LEAF[8]); p.put(x + 1, y + 1, LEAF[7])
    for x in range(8, 12):                                                            # the crown's shade on the trunk
        if p.get(x, 15) not in (None,) and p.get(x, 15) in BARK:
            p.put(x, 15, BARK[1])
    p.outline(skip_rows=(21,))
    return p


def pine():
    p = Pic(12, 24)
    p.shadow(6.5, 22.6, 5, 1.4)
    for y in range(19, 23):
        for x, i in ((5, 4), (6, 2)):
            p.put(x, y, BARK[i])
    tiers = [(1, 7, 2.2), (4, 12, 3.6), (8, 16, 4.6), (12, 20, 5.4)]
    for k, (top, bot, hw) in enumerate(tiers):
        for y in range(top, bot + 1):
            t = (y - top) / max(1, bot - top)
            half = 0.8 + (hw - 0.8) * t
            for x in range(12):
                dx = (x + 0.5 - 6) / half
                if abs(dx) > 1:
                    continue
                if y == bot and abs(dx) > 0.7 and speck(x, y, 70 + k) < 0.5:
                    continue                                                          # a ragged bough line
                v = -dx * 0.6 + (0.4 - t * 0.7)
                i = 3 + round(v * 2.2)
                if y == bot:
                    i -= 1
                p.put(x, y, fleck(PINE, max(1, min(7, i)), x, y, lit=max(0, -dx) * 0.7, s=71 + k, amount=0.7))
    p.put(5, 0, PINE[6]); p.put(6, 0, PINE[4])                                        # the tip
    p.outline(skip_rows=(23,))
    return p


def apple():
    p = Pic(18, 20)
    p.shadow(9.5, 18.5, 6.5, 1.5)
    for y in range(12, 19):
        for x, i in ((8, 5), (9, 3), (10, 2)):
            p.put(x, y, fleck(BARK, i, x, y, lit=0.4, s=81, amount=0.5))
    p.put(7, 18, BARK[4]); p.put(11, 18, BARK[2])
    crown(p, [(9, 7.5, 7.2, 6.2), (6, 10, 4, 3.2), (12.5, 10.5, 4, 3)], LEAF, 83)
    for x, y in ((5, 4), (8, 2), (3, 7)):
        p.put(x, y, LEAF[8]); p.put(x + 1, y + 1, LEAF[7])
    for x, y in ((6, 6), (11, 5), (13, 9), (8, 10), (4, 10), (10, 12)):               # the apples, lit top left
        p.put(x, y, APPLE[4]); p.put(x + 1, y, APPLE[3]); p.put(x, y + 1, APPLE[3]); p.put(x + 1, y + 1, APPLE[2])
    p.outline(skip_rows=(19,))
    return p


def bush():
    p = Pic(12, 8)
    p.shadow(6.5, 6.8, 5.5, 1.2)
    crown(p, [(6, 4.2, 5, 3.3), (3.5, 5, 2.8, 2.2), (8.5, 5, 2.8, 2.2)], LEAF, 91)
    for x, y, k in ((3, 3, "p"), (6, 2, "w"), (8, 4, "p"), (5, 5, "w"), (9, 2, "w")):  # its flowers
        p.put(x, y, FLOWER[k][4]); p.put(x + 1, y, FLOWER[k][2])
    p.outline(skip_rows=(7,))
    return p


def fence():
    """A post (columns 0-2) and the two rails to the next post; laid end to end, with one more post at the end."""
    p = Pic(12, 9)
    for y in range(0, 8):                                                             # the post, lit on its left
        p.put(0, y, PLANK[6] if y > 0 else PLANK[7])
        p.put(1, y, fleck(PLANK, 5, 1, y, lit=0.4, s=95, amount=0.6) if y > 0 else PLANK[6])
        p.put(2, y, PLANK[3] if y > 0 else PLANK[4])
    p.put(1, 3, PLANK[3])                                                              # a nail
    for ry in (2, 5):                                                                 # the rails: a lit top, a dark underside
        for x in range(3, 12):
            p.put(x, ry, PLANK[6] if speck(x, ry, 97) > 0.25 else PLANK[7])
            p.put(x, ry + 1, PLANK[4] if speck(x, ry, 98) > 0.3 else PLANK[3])
        p.put(3, ry + 1, PLANK[2])                                                     # the post's shade on the rail
    for x in range(0, 3):
        p.put(x, 8, SHADOW)                                                            # the post's foot shade
    return p


def village():
    """Two cottages far off on the hill: a red-tiled roof and a thatched one, a chimney; tiny dark windows (lit by code
    at night: roomview.js WINDOWS, at (2, 5), (4, 5) and (11, 5) here)."""
    p = Pic(16, 7)
    for y in range(4, 7):                                                             # the left cottage's plaster walls
        for x in range(1, 7):
            p.put(x, y, fleck(PLASTER, 3 if x < 5 else 2, x, y, lit=0.5, s=101, amount=0.5))
    for y, (l, r) in zip(range(1, 4), ((2, 5), (1, 6), (0, 7))):                       # its red roof, the ridge lit
        for x in range(l, r + 1):
            i = 6 if y == 1 else (5 if x < 4 else 4) if y == 2 else 3
            p.put(x, y, fleck(ROOF, i, x, y, lit=0.6 if x < 4 else 0.3, s=103, amount=0.5))
    p.put(2, 5, STONE[1]); p.put(4, 5, STONE[1]); p.put(3, 6, PLANK[2])                # windows, a door
    p.put(5, 0, STONE[4]); p.put(6, 0, STONE[2]); p.put(6, 1, STONE[2])               # the chimney
    for y in range(4, 7):                                                             # the right cottage, lower, thatched
        for x in range(9, 15):
            p.put(x, y, fleck(PLASTER, 3 if x < 13 else 2, x, y, lit=0.5, s=105, amount=0.5))
    for y, (l, r) in zip(range(2, 4), ((9, 14), (8, 15))):
        for x in range(l, r + 1):
            p.put(x, y, fleck(HAY, (6 if x < 12 else 5) if y == 2 else 3, x, y, lit=0.5, s=107, amount=0.6))
    p.put(11, 5, STONE[1]); p.put(13, 6, PLANK[2])
    p.put(7, 6, MIDG[4]); p.put(8, 6, MIDG[3]); p.put(7, 5, LEAF[4])                   # a little garden between them
    return p


PIECES = {"view_far": far, "view_mid": mid, "view_near": near, "view_oak": oak, "view_pine": pine, "view_apple": apple,
          "view_bush": bush, "view_fence": fence, "view_village": village}


def write(name, p):
    cols = []
    for row in p.px:
        for c in row:
            if c and c not in cols:
                cols.append(c)
    keys = "ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    assert len(cols) <= len(keys), (name, len(cols))
    key = {c: keys[i] for i, c in enumerate(cols)}
    lines = [f"# {name} (planned by hand: game/art-src/room/plans/window_view.py)", f"SIZE {p.w} {p.h}"]
    lines += [f"{key[c]}={c}" for c in cols]
    lines += ["".join(key[c] if c else "." for c in row) for row in p.px]
    (HERE / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(cols)


if __name__ == "__main__":
    for name, make in PIECES.items():
        print(name, write(name, make()), "colours")
