"""The Adventure shrines and places (game/adventure-areas-art-brief.md, "Shared pieces": shrines and places), drawn to
game/ART-STYLE.md by the asset chat.

Each picture is laid out here as letters (a stone, an iron bowl, an oak board), then shaded the same way as the chests
and the village pieces: light from the top left (a lit rim up-left on every part, a shade rim down-right), a few
flecks, Resurrect 64 only, one #2e222f outline outside only. Fire, sparks, steam, fog and light are drawn after the
shading, so they have no outline (they are effects). Things stand on the bottom edge of their frame, centred, with no
ground shadow (like the chests). Writes plans/<name>_<n>.txt, which the Aseprite drawing (through the MCP) must match
pixel for pixel, and preview/<name>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/shrine_props.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import preview  # noqa: E402
from fx_v2 import write_plan  # noqa: E402  (takes solid colours and the see-through steps)
from village_props import shade  # noqa: E402

GREY = "3e3546 625565 7f708a 9babb2 c7dcd0".split()
WARM = "45293f 694f62 966c6c ab947a c7dcd0".split()
SLATE = "2e222f 3e3546 625565 7f708a".split()
OAK = "45293f 6e2727 9e4539 cd683d e6904e".split()
IRON = "2e222f 3e3546 625565 9babb2".split()
BRASS = "9e4539 f79617 f9c22b fbff86".split()
LEATHER = "45293f 6e2727 9e4539 cd683d".split()
VIOLET = "45293f 6b3e75 905ea9 a884f3 eaaded".split()
ASH = "3e3546 625565 7f708a 9babb2".split()
MOSS = ("#374e4a", "#547e64")
FIRE = ("#fbff86", "#f9c22b", "#f79617", "#fb6b1d", "#e83b3b")       # hottest first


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

    def oval(self, cx, cy, rx, ry, c, keep=None):
        for y in range(self.h):
            for x in range(self.w):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 and (keep is None or keep(x, y)):
                    self.g[y][x] = c

    def rows(self):
        return ["".join(r) for r in self.g]


def _h(x, y, k):
    n = (x * 374761393 + y * 668265263 + k * 977) & 0xFFFFFFFF
    return (((n ^ (n >> 13)) * 1274126177) & 0xFFFF) % 100


def flame(g, cx, base, h, w, ph, over=False):
    """A tongue of fire standing on row `base`, `h` rows tall, `w` half-wide at its widest; ph sways it. Hot at the
    root and the middle, red at the edges and the tip. Paints only empty cells unless `over`."""
    for y in range(base - h, base + 1):
        t = (base - y) / h
        half = w * (1 - t) ** 0.75 * min(1.0, (t + 0.3) / 0.5)
        if half < 0.35:
            continue
        mid = cx + 0.9 * math.sin(ph + t * 4.2) * t
        for x in range(int(mid - half) - 1, int(mid + half) + 2):
            if not (0 <= y < len(g) and 0 <= x < len(g[0])):
                continue
            d = abs(x + 0.5 - mid) / half
            if d > 1 or (g[y][x] is not None and not over):
                continue
            k = d * 0.7 + t * 0.55
            g[y][x] = FIRE[0] if k < 0.35 else FIRE[1] if k < 0.62 else FIRE[2] if k < 0.85 else \
                FIRE[3] if k < 1.05 else FIRE[4]


# ================================================================ word_shrine: 32 x 32, 4 frames
# A small wayside shrine of grey field stone on two steps: a standing slab under a little gabled slate roof, a brass
# word plate set in its face, an offering ledge below. Idle; glowing (the player is in reach: the plate lights, a rim
# of light round it, motes over the roof); used (the light going out, the last motes drifting up); spent (the plate
# dark).
WS_KEY = dict(B=(GREY, 3, 0.3), b=(GREY, 2, 0.6), S=(GREY, 3, 0.2), s=(GREY, 2, 0.5), r=(SLATE, 2, 0.2),
              R=(SLATE, 3, 0.0), p=(BRASS, 1, 0.0), q=(WARM, 1, 0.0), L=(GREY, 3, 0.0))
WORD = ((13, 14), (14, 14), (16, 14), (18, 14), (13, 16), (15, 16), (16, 16), (18, 16))


def word_shrine(f):
    cv = Canvas(32, 32)
    fixed = {}
    cv.rect(4, 28, 27, 30, "b")                                         # the lower step
    cv.rect(4, 28, 27, 28, "B")
    cv.rect(7, 25, 24, 27, "b")                                         # the upper step
    cv.rect(7, 25, 24, 25, "B")
    cv.rect(10, 9, 21, 24, "s")                                         # the slab
    cv.rect(10, 9, 10, 24, "S")
    for (x0, x1), y in zip(((15, 16), (13, 18), (11, 20), (9, 22), (8, 23)), range(4, 9)):
        cv.rect(x0, y, x1, y, "r")                                      # the slate roof
    cv.rect(13, 5, 15, 5, "R")
    cv.rect(11, 6, 13, 6, "R")
    cv.rect(9, 7, 11, 7, "R")
    cv.rect(11, 20, 20, 20, "L")                                        # the offering ledge
    lit = f == 1
    cv.rect(12, 12, 19, 17, "q" if f == 3 else "p")                     # the word plate
    for xy in WORD:
        fixed[xy] = "#45293f" if f == 3 else ("#f79617" if lit else "#9e4539")
    for y in (13, 18, 22):                                              # the slab's courses
        for x in range(11, 21):
            if not 12 <= y <= 17 and cv.g[y][x] == "s" and (x + y) % 7 != 0:
                fixed[(x, y)] = "#625565"
    for x in (6, 13, 19, 25):                                           # the steps' joints
        fixed[(x, 29)] = "#625565"
        fixed[(x, 30)] = "#625565"
    for x in (12, 18):
        fixed[(x, 26)] = "#625565"
        fixed[(x, 27)] = "#625565"
    for x, y in ((5, 29), (6, 30), (7, 30), (8, 27), (10, 24), (21, 25)):   # moss at the foot
        fixed[(x, y)] = MOSS[(x + y) % 2]
    if lit:
        for x in range(12, 20):
            for y in range(12, 18):
                if (x, y) not in fixed:
                    fixed[(x, y)] = "#fbff86" if 13 <= x <= 18 and 13 <= y <= 16 else "#f9c22b"
        for x in range(11, 21):                                         # the rim of light round the plate
            fixed[(x, 11)] = "#fbb954"
            fixed[(x, 18)] = "#fbb954"
        for y in range(12, 18):
            fixed[(11, y)] = "#fbb954"
            fixed[(20, y)] = "#fbb954"
    elif f == 2:
        for x in range(12, 20):
            for y in range(12, 18):
                if (x, y) not in fixed:
                    fixed[(x, y)] = "#f79617" if (x + y) % 3 else "#9e4539"
    g = shade(cv.rows(), WS_KEY, fixed=fixed)
    if f == 3:                                                          # a hairline crack across the dead plate
        for x, y in ((14, 12), (14, 13), (15, 14), (15, 15), (16, 16), (16, 17)):
            g[y][x] = "#2e222f"
    motes = {1: [(9, 2, "#fbff86"), (22, 1, "#f9c22b"), (16, 1, "#fbff86"), (6, 6, "#f9c22b"), (25, 5, "#fbff86")],
             2: [(11, 0, "#f9c22b"), (20, 0, "#fbb954"), (17, 2, "#f9c22b")]}.get(f, [])
    for x, y, c in motes:
        g[y][x] = c
        if c == "#fbff86":
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if g[y + dy][x + dx] is None:
                    g[y + dy][x + dx] = "#f9c22b40"
    return g


# ================================================================ brazier: 16 x 32, 4 frames
# The brazier of challenge: a wide iron bowl on a stem and a squat stone plinth. Cold (grey ash and a few black
# coals), then lit, 3 frames of fire that loop.
BR_KEY = dict(P=(GREY, 3, 0.2), p=(GREY, 2, 0.5), i=(IRON, 2, 0.0), I=(IRON, 3, 0.0), n=(IRON, 1, 0.0),
              a=(ASH, 2, 0.6), c="#2e222f")


def brazier(f):
    cv = Canvas(16, 32)
    fixed = {}
    cv.rect(4, 27, 11, 30, "p")                                         # the plinth
    cv.rect(4, 27, 11, 27, "P")
    cv.rect(5, 26, 10, 26, "P")
    cv.rect(7, 17, 8, 25, "n")                                          # the stem, a collar half way
    cv.rect(6, 21, 9, 21, "i")
    for (x0, x1), y in zip(((1, 14), (1, 14), (2, 13), (3, 12), (5, 10)), range(12, 17)):
        cv.rect(x0, y, x1, y, "i")                                      # the bowl
    cv.rect(1, 12, 14, 12, "I")                                         # its lit rim
    if f == 0:
        cv.rect(3, 11, 12, 11, "a")
        cv.rect(5, 10, 10, 10, "a")
        for xy in ((5, 11), (9, 11), (7, 10)):
            fixed[xy] = "#2e222f"                                       # black coals in the ash
    for x in (2, 13):
        fixed[(x, 13)] = "#9babb2"                                      # rivets
    g = shade(cv.rows(), BR_KEY, fixed=fixed)
    if f:
        ph = (f - 1) * 2 * math.pi / 3
        for x in range(3, 13):                                          # the coals, glowing
            g[11][x] = FIRE[3] if (x + f) % 3 else FIRE[1]
        for x in range(5, 11):
            g[10][x] = FIRE[2]
        flame(g, 7.5, 10, 9, 4.2, ph)
        flame(g, 4.5, 10, 5, 2.0, ph + 2.1)
        flame(g, 10.8, 10, 6, 2.0, ph + 4.0)
        for x, y in (((4, 2), (11, 0)), ((10, 1), (6, 0)), ((3, 0), (12, 3)))[f - 1]:
            g[y][x] = FIRE[1]                                           # sparks
    return g


# ================================================================ muffle_forge: 32 x 32, 4 frames
# A Muffle smith's corner: an iron anvil (its horn to the left) on an oak stump, and a pair of leather bellows on the
# left. Idle: a cold grey bar on the anvil, the bellows full. Working: the bar glows, the bellows squeeze and fill
# again (half, shut with a puff of air, full), sparks fly off the bar.
MF_KEY = dict(A=(IRON, 3, 0.0), a=(IRON, 2, 0.1), d=(IRON, 1, 0.0), T=(OAK, 4, 0.1), t=(OAK, 2, 0.4),
              w=(OAK, 3, 0.2), W=(OAK, 2, 0.2), l=(LEATHER, 2, 0.2), n=(BRASS, 1, 0.0), k=(IRON, 3, 0.0))


def muffle_forge(f):
    cv = Canvas(32, 32)
    fixed = {}
    cv.rect(16, 23, 28, 30, "t")                                        # the stump
    cv.rect(17, 22, 27, 22, "T")
    for y in (24, 27, 29):
        fixed[(18 + (y % 3), y)] = "#6e2727"                            # its bark lines
        fixed[(25 - (y % 2), y)] = "#6e2727"
    for x in range(18, 27):
        fixed[(x, 22)] = "#e6904e" if x not in (21, 22) else "#cd683d"  # the cut top's rings
    cv.rect(13, 14, 29, 14, "A")                                        # the anvil's face
    cv.rect(13, 15, 29, 16, "a")
    cv.rect(10, 15, 12, 15, "a")                                        # the horn
    cv.rect(12, 16, 12, 16, "a")
    cv.put(9, 15, "a")
    cv.rect(19, 17, 25, 19, "d")                                        # the waist
    cv.rect(17, 20, 27, 21, "a")                                        # the foot
    cv.rect(29, 15, 29, 16, "d")
    squeeze = {0: 0, 1: 2, 2: 4, 3: 0}[f]                               # rows the top board has come down
    top = 15 + squeeze                                                  # the top board's left end
    for x in range(1, 11):                                              # a wedge closing toward the nozzle
        yt = round(top + (x - 1) * (21 - top) / 9)
        yb = 25 if x < 7 else 24
        cv.rect(x, yt, x, yt + 1, "w")                                  # the top board
        cv.rect(x, yt + 2, x, yb - 2, "l")                              # the leather
        cv.rect(x, yb - 1, x, yb, "W")                                  # the bottom board
        for y in range(yt + 3, yb - 2, 2):
            fixed[(x, y)] = "#45293f"                                   # the pleats
    cv.rect(0, top - 1, 1, top, "w")                                    # the handles
    cv.rect(0, 25, 1, 26, "W")
    cv.rect(11, 22, 13, 23, "n")                                        # the brass nozzle
    hot = f > 0
    cv.rect(16, 12, 25, 13, "k")                                        # the bar on the anvil
    g = shade(cv.rows(), MF_KEY, fixed=fixed)
    if hot:
        for x in range(16, 26):
            g[12][x] = FIRE[1] if 18 <= x <= 23 else FIRE[2]
            g[13][x] = FIRE[2] if 18 <= x <= 23 else FIRE[3]
        g[12][20] = FIRE[0]
        g[12][21] = FIRE[0]
        sparks = (((21, 9), (24, 7), (17, 8), (27, 10)),
                  ((19, 6), (23, 4), (26, 8), (15, 10), (28, 5)),
                  ((22, 8), (18, 4), (25, 2), (29, 9)))[f - 1]
        for k, (x, y) in enumerate(sparks):
            g[y][x] = FIRE[0] if k % 2 == 0 else FIRE[1]
    if f == 2:                                                          # the puff out of the nozzle
        for x, y in ((14, 22), (15, 21), (15, 23), (16, 22)):
            if g[y][x] is None:
                g[y][x] = "#c7dcd060"
    return g


# ================================================================ scrap_pile: 32 x 16, 2 frames
# A heap of broken bits: a dark rubble mound with snapped oak planks, a bent iron plate, half a brass cog, a pipe and
# loose bolts on it. Whole; taken (a few bits left on the ground).
SP_KEY = dict(m=(WARM, 1, 0.8), M=(WARM, 2, 0.6), o=(OAK, 3, 0.2), O=(OAK, 2, 0.3), i=(IRON, 2, 0.1),
              I=(IRON, 3, 0.0), g=(BRASS, 2, 0.0), G=(BRASS, 1, 0.0), p=(GREY, 2, 0.0), b=(IRON, 3, 0.0))


def scrap_pile(f):
    cv = Canvas(32, 16)
    fixed = {}
    if f == 0:
        cv.oval(16, 16, 14.5, 10, "m", keep=lambda x, y: y <= 14)      # the rubble mound
        cv.oval(15, 15, 9, 7, "M", keep=lambda x, y: y <= 14)
        for y in range(1, 14):                                          # an old cart wheel, half buried
            for x in range(2, 15):
                d = math.hypot(x + 0.5 - 8, y + 0.5 - 8)
                if 4.6 < d <= 5.8:
                    cv.g[y][x] = "i"
                elif d <= 4.6 and (abs(x + 0.5 - 8) < 0.8 or abs(y + 0.5 - 8) < 0.8 or d < 1.3):
                    cv.g[y][x] = "O"
        for k in range(12):                                             # a long plank leaning across
            x, y = 12 + k, 12 - k // 2
            cv.put(x, y, "o")
            cv.put(x, y - 1, "o")
        for y in range(3, 12):                                          # a brass cog with its teeth
            for x in range(19, 30):
                d = math.hypot(x + 0.5 - 24.5, y + 0.5 - 7.5)
                a = math.atan2(y + 0.5 - 7.5, x + 0.5 - 24.5)
                if d <= 2.9 or (d <= 4.2 and math.cos(6 * a) > 0.2):
                    cv.g[y][x] = "G" if d <= 1.2 else "g"
        cv.rect(26, 11, 30, 12, "I")                                    # a bent iron plate
        cv.rect(27, 10, 28, 10, "I")
        cv.rect(16, 13, 20, 13, "p")                                    # a pipe
        cv.put(15, 12, "p")
        for xy in ((4, 14), (21, 14), (11, 13), (29, 14)):
            cv.put(*xy, "b")                                            # loose bolts
        fixed[(24, 7)] = "#9e4539"                                      # the cog's axle hole
        fixed[(8, 8)] = "#2e222f"                                       # the wheel's hub
    else:
        cv.oval(16, 15.5, 11, 3.5, "m", keep=lambda x, y: y <= 14)
        cv.rect(7, 12, 13, 12, "o")                                     # one plank left
        cv.rect(19, 12, 21, 12, "i")
        for xy in ((15, 13), (24, 14), (10, 14)):
            cv.put(*xy, "b")
    return shade(cv.rows(), SP_KEY, fixed=fixed)


# ================================================================ cauldron: 32 x 32, 4 frames (a loop)
# A round black iron cauldron on three short legs over a small log fire, full of a bubbling teal brew: bubbles swell
# and pop on the surface, a wisp of steam curls up, the fire flickers under the pot.
CA_KEY = dict(R=(IRON, 3, 0.0), r=(IRON, 2, 0.0), i=(IRON, 1, 0.2), j=(IRON, 2, 0.1), L=(IRON, 1, 0.0),
              o=(OAK, 2, 0.2), x="#2e222f")
BREW = ("#0b8a8f", "#0eaf9b", "#30e1b9", "#8ff8e2")


def cauldron(f):
    cv = Canvas(32, 32)
    fixed = {}
    cv.rect(9, 28, 22, 29, "o")                                         # the logs
    cv.rect(11, 30, 20, 30, "o")
    for x in (8, 23):
        cv.rect(x, 23, x + 1, 27, "L")                                  # two of the three legs (the third is behind)
    cv.oval(16, 14, 12.5, 11, "i", keep=lambda x, y: y >= 12)          # the pot
    cv.oval(16, 14, 12.5, 11, "j", keep=lambda x, y: y >= 12 and x <= 11 and y <= 19)
    cv.oval(16, 12, 13, 3.6, "r")                                       # the rim, seen from a little above
    cv.oval(16, 12, 13, 3.6, "R", keep=lambda x, y: y <= 10)
    cv.oval(16, 12, 10.5, 2.3, "x")                                     # the brew's place, filled after shading
    g = shade(cv.rows(), CA_KEY, fixed=fixed)
    for y in range(32):
        for x in range(32):
            if g[y][x] == "#2e222f" and cv.g[y][x] == "x":
                g[y][x] = BREW[1] if y <= 11 else BREW[0]
                if y == 10 and 10 <= x <= 16:
                    g[y][x] = BREW[2]
    bub = [(11, 11), (17, 12), (21, 11), (14, 10)]                      # each bubble's place, one phase apart
    for k, (x, y) in enumerate(bub):
        s = (f + k) % 4
        if s == 1:
            g[y][x] = BREW[2]
        elif s == 2:
            g[y][x] = BREW[3]
            g[y][x + 1] = BREW[2]
            g[y - 1][x] = BREW[2]
            g[y - 1][x + 1] = BREW[2]
        elif s == 3:                                                    # popped: a drop jumps up
            g[y - 3][x] = BREW[3]
    for k in range(5):                                                  # a wisp of steam curling up
        y = 7 - k - (f % 2)
        x = 15 + round(2 * math.sin((k + f) * 1.3))
        if 0 <= y and g[y][x] is None:
            g[y][x] = "#c7dcd0" + ("60" if k < 2 else "40")
            if k < 3 and g[y][x + 1] is None:
                g[y][x + 1] = "#c7dcd040"
    ph = f * math.pi / 2
    flame(g, 13, 28, 4, 1.8, ph)
    flame(g, 18, 28, 5, 2.0, ph + 2.5)
    flame(g, 15.5, 28, 3, 1.4, ph + 4.4)
    return g


# ================================================================ fog_altar: 32 x 32, 4 frames
# A low altar of violet stone in the Forgetting's fog: a lit top slab, a carved block with a word-glyph, a stepped
# foot, and a fog orb hanging over it. Idle (the glyph dim, the orb a slow swirl); two frames of pulsing (the glyph
# bright, the orb swelling, the fog round the foot rising); spent (the orb gone, the glyph dark, the fog thinned away).
FA_KEY = dict(T=(VIOLET, 3, 0.2), t=(VIOLET, 2, 0.3), s=(VIOLET, 2, 0.5), f=(VIOLET, 1, 0.4), F=(VIOLET, 2, 0.3))
GLYPH = ((15, 20), (16, 20), (14, 21), (17, 21), (14, 22), (15, 23), (16, 23), (17, 24), (14, 25), (15, 25),
         (16, 25))
SPENT = "45293f 694f62 966c6c ab947a c7dcd0".split()


def fog_altar(f):
    cv = Canvas(32, 32)
    fixed = {}
    cv.rect(6, 28, 25, 30, "f")                                         # the foot
    cv.rect(6, 28, 25, 28, "F")
    cv.rect(9, 17, 22, 27, "s")                                         # the block
    cv.rect(5, 15, 26, 16, "t")                                         # the top slab
    cv.rect(6, 14, 25, 14, "T")
    for xy in GLYPH:
        fixed[xy] = {0: "#a884f3", 1: "#eaaded", 2: "#eaaded", 3: "#45293f"}[f]
    key = dict(FA_KEY)
    if f == 3:
        key = {k: (SPENT, b, fl) for k, (_r, b, fl) in FA_KEY.items()}
    g = shade(cv.rows(), key, fixed=fixed)
    if f in (1, 2):
        for x, y in GLYPH:                                              # light round the glyph
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in GLYPH and 9 < x + dx < 22:
                    g[y + dy][x + dx] = "#a884f3"
    if f < 3:                                                           # the orb
        r = {0: 3.2, 1: 3.8, 2: 4.4}[f]
        for y in range(2, 14):
            for x in range(9, 23):
                d = math.hypot(x + 0.5 - 16, y + 0.5 - 8)
                if d > r:
                    continue
                a = math.atan2(y + 0.5 - 8, x + 0.5 - 16)
                swirl = math.sin(2 * a + d * 1.1 - f * 1.4)
                if d < r * 0.35:
                    c = "#eaaded" if f else "#a884f3"
                elif swirl > 0.3:
                    c = "#a884f3" if f else "#905ea9"
                else:
                    c = "#905ea9" if f else "#6b3e75"
                g[y][x] = c + ("" if d < r - 0.9 else "b0")
        for y in range(2, 14):                                          # its haze
            for x in range(8, 24):
                d = math.hypot(x + 0.5 - 16, y + 0.5 - 8)
                if g[y][x] is None and d <= r + 1.2 and _h(x, y, 5 + f) < 60:
                    g[y][x] = "#a884f340"
        lim = {0: 45, 1: 60, 2: 75}[f]                                  # the fog round the foot
        for y in range(24, 32):
            for x in range(32):
                if g[y][x] is not None:
                    continue
                d = ((x + 0.5 - 16) / 16) ** 2 + ((y + 0.5 - 31) / (5 + f)) ** 2
                n = _h(x, y, 9 + f)
                if d <= 1 and n < lim * (1.15 - d):
                    g[y][x] = ("#a884f3" if n % 3 else "#c7dcd0") + ("60" if d < 0.5 else "40")
    return g


# ================================================================ camp_fire: 16 x 16, 4 frames (a loop)
# A ring of grey stones round two crossed logs and a small fire, a 4-frame flicker.
CF_KEY = dict(s=(GREY, 2, 0.4), u=(GREY, 2, 0.4), v=(WARM, 2, 0.4), o=(OAK, 2, 0.2), O=(OAK, 3, 0.2), e="#2e222f")
STONES = ((1, 12, "s"), (4, 13, "v"), (8, 14, "u"), (12, 13, "s"), (14, 11, "v"), (2, 10, "u"))


def camp_fire(f):
    cv = Canvas(16, 16)
    for x0, y0, c in STONES:                                            # the ring's front stones
        cv.rect(x0, y0, x0 + 1, y0 + 1, c)
    for x, y in ((3, 13), (4, 12), (5, 12), (6, 11), (7, 11), (8, 10), (9, 10), (10, 9)):
        cv.put(x, y, "o")                                               # one log, one way
        cv.put(x, y + 1, "o")
    for x, y in ((5, 9), (6, 9), (7, 10), (8, 11), (9, 11), (10, 12), (11, 12)):
        cv.put(x, y, "O")                                               # the other, across it
        cv.put(x, y - 1, "O")
    g = shade(cv.rows(), CF_KEY)
    ph = f * math.pi / 2
    flame(g, 8, 10, 8, 3.0, ph, over=True)
    flame(g, 6, 10, 5, 1.6, ph + 2.0)
    flame(g, 10.2, 10, 5, 1.6, ph + 3.9)
    for x, y in (((5, 2), (11, 1)), ((10, 0), (4, 3)), ((7, 0), (12, 2)), ((11, 3), (6, 1)))[f]:
        if g[y][x] is None:
            g[y][x] = FIRE[1]
    return g


# ================================================================ portal: 32 x 48, 6 frames (a loop)
# The way on: a round arch of grey stones on two stone legs, a keystone with a glowing glyph, and a swirl of light
# turning slowly inside it (white at the heart, pale blue, deep blue and violet at the edges).
PO_KEY = {**{c: (GREY, 2, 0.4) for c in "ABCD"}, "K": (GREY, 3, 0.2), "b": (GREY, 2, 0.5), "B": (GREY, 3, 0.3)}
SWIRL = ("#ffffff", "#8fd3ff", "#4d9be6", "#4d65b4", "#a884f3")
CX, CY, RO, RI = 16, 18, 14.6, 9.8


def portal(f):
    cv = Canvas(32, 48)
    for y in range(48):
        for x in range(32):
            dx, dy = x + 0.5 - CX, y + 0.5 - CY
            if dy <= 0:
                d = math.hypot(dx, dy)
                if RI < d <= RO:
                    a = math.degrees(math.atan2(-dy, dx))               # 0 right, 90 top, 180 left
                    k = int(a // 20)
                    cv.g[y][x] = "K" if k == 4 else "ABCD"[k % 4]
            elif y <= 43 and RI < abs(dx) <= RO:
                k = int((y - CY) // 5)
                cv.g[y][x] = "ABCD"[(k + (2 if dx > 0 else 0)) % 4]
    cv.rect(0, 44, 7, 46, "b")                                          # the legs' footings
    cv.rect(24, 44, 31, 46, "b")
    cv.rect(0, 44, 7, 44, "B")
    cv.rect(24, 44, 31, 44, "B")
    g = shade(cv.rows(), PO_KEY)
    for x, y in ((15, 5), (16, 5), (15, 6), (16, 7)):                   # the keystone's glyph
        g[y][x] = "#8fd3ff"
    for y in range(48):
        for x in range(32):
            if g[y][x] is not None:
                continue
            dx, dy = x + 0.5 - CX, y + 0.5 - CY
            inside = (dy <= 0 and math.hypot(dx, dy) <= RI) or (0 < dy and y <= 46 and abs(dx) <= RI)
            if not inside:
                continue
            ey = (y + 0.5 - 28) * 0.62                                  # the swirl's heart, in the middle of the way
            r = math.hypot(dx, ey)
            a = math.atan2(ey, dx)
            s = math.sin(2 * a + r * 0.75 - f * math.pi / 3)
            if r < 2.2:
                c = SWIRL[0]
            elif r < 4.5:
                c = SWIRL[0] if s > 0.5 else SWIRL[1]
            elif s > 0.35:
                c = SWIRL[1] if r < 9 else SWIRL[2]
            elif s > -0.4:
                c = SWIRL[2] if r < 11 else SWIRL[3]
            else:
                c = SWIRL[3] if r < 12 else SWIRL[4]
            g[y][x] = c
    for k in range(3):                                                  # motes drifting round the heart
        a = f * math.pi / 3 + k * 2 * math.pi / 3
        x, y = int(CX + 6 * math.cos(a)), int(28 + 9 * math.sin(a))
        g[y][x] = "#ffffff"
    return g


PROPS = {
    "word_shrine": [(f"word_shrine_{f + 1}", word_shrine(f), ["Word shrine: idle", "Word shrine: glowing (in reach)",
                     "Word shrine: used, the light going out", "Word shrine: spent"][f]) for f in range(4)],
    "brazier": [(f"brazier_{f + 1}", brazier(f), ["Brazier: cold", "Brazier: lit 1", "Brazier: lit 2",
                 "Brazier: lit 3"][f]) for f in range(4)],
    "muffle_forge": [(f"muffle_forge_{f + 1}", muffle_forge(f), ["Muffle forge: idle", "Muffle forge: working 1",
                      "Muffle forge: working 2", "Muffle forge: working 3"][f]) for f in range(4)],
    "scrap_pile": [(f"scrap_pile_{f + 1}", scrap_pile(f), ["Scrap pile: whole", "Scrap pile: taken"][f])
                   for f in range(2)],
    "cauldron": [(f"cauldron_{f + 1}", cauldron(f), f"Cauldron, frame {f + 1} of 4") for f in range(4)],
    "fog_altar": [(f"fog_altar_{f + 1}", fog_altar(f), ["Fog altar: idle", "Fog altar: pulsing 1",
                   "Fog altar: pulsing 2", "Fog altar: spent"][f]) for f in range(4)],
    "camp_fire": [(f"camp_fire_{f + 1}", camp_fire(f), f"Camp fire, frame {f + 1} of 4") for f in range(4)],
    "portal": [(f"portal_{f + 1}", portal(f), f"Portal, frame {f + 1} of 6") for f in range(6)],
}

if __name__ == "__main__":
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr, scale=6 if len(fr[0][1][0]) <= 16 else 4)
