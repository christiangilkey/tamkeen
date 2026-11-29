"""Lantern Cove's houses, redrawn to game/ART-STYLE.md (2026-11-28; the owner on the v2 sketch: the houses "look weird",
"too smooth and uniform", not in the style of the original grass, dirt and water; the house in the river should stand
on the bank with only its waterwheel in the water). The lighthouse he liked stays as cove_art.py drew it.

What the guide asks, and how each part here meets it:
- long ramps copied from the original recipes (game/art-src/terrain: SHAKE, HAY, SLATE, PLANK, WALLSTONE, PLASTER,
  COBBLE, IRON, LEAF, SHALLOW, CANVAS, GLASS_A), never new bright colours;
- every part shaded by planes (lit from the top left), then 1-2 px flecks over it (about a fifth one shade darker,
  a seventh one lighter, a few two away; the lighter ones on the lit side), so no long flat runs;
- shakes, straw, stones and boards each placed one by one, each its own tone, with a lit edge and a dark gap;
- parts told apart by a step in shade and a cast shade on the part behind, never a dark line; holes in the ramp's
  darkest shade; ONE outline (#120c18) round the outside only, added last; a soft see-through shadow at the foot.

The coordinates of every part are written here by hand; `fleck` only applies rule 3 the same way everywhere (a fixed
hash, so a plan never changes between runs). Writes cove2_<name>.txt; each is then drawn through the Aseprite MCP.
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).parent


def ramp(s):
    return s.split()


# ---- the ramps, darkest first, copied from the recipe files (the file each came from in brackets)
SHAKE = ramp("#1c100c #2c1a12 #42271a #5a3622 #72462a #8a5834 #a26c40 #b8824e #cc9c66")       # village_ground
HAY = ramp("#2e1c10 #4a3016 #6a481c #8c6424 #ac802e #c69c3c #dcb652 #ecd074 #f8e8a2")         # props_more
PLANK = ramp("#1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84")       # props_more
WALLSTONE = ramp("#16121c #241e2a #342c38 #463c48 #5a4e58 #6e626a #887a7e #a49494 #c4b4ae")   # terrain
PLASTER = ramp("#6e5e52 #96846e #baa98c #d8caa8 #ece2c6 #f8f2e2")                             # terrain
COBBLE = ramp("#1c1620 #2c242e #40363e #564a50 #6c5e62 #847474 #9e8c88 #b8a69c #d2c2b4")      # terrain
IRON = ramp("#0e0e16 #1a1a26 #2a2a38 #3e3e4e #565666 #727282 #9496a2 #bcbec6 #e4e6ea")        # props_more
SLATE = ramp("#10141e #1a2030 #262e42 #323c54 #3e4a64 #4c5a76 #5e6e88 #76869e #98a8bc #bccad8")  # village_ground
LEAF = ramp("#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c")        # props
SHALLOW = ramp("#0e2c48 #134060 #18587a #1f7290 #2a8ca2 #44a8b4 #72c6c6 #b4e6de #f0fff8")     # terrain
CANVAS = ramp("#4a3e4a #6e6270 #968a92 #bcb2b2 #dcd4cc #f2ece2 #fffaf2")                      # village_props
GLASS_A = ramp("#2e1406 #582a0c #8a4812 #ba6e1c #e09a34 #f8c868 #fff0b8")                     # village_props
CLOTH = ramp("#1a0410 #300818 #4c0c1e #6c1424 #8c1c2a #ac2a30 #c8443a #de6a50")               # props_more
OUTLINE = "#120c18"
SHADOW = "#140a266e"


def h(x, y, s=0):
    """A fixed hash of a pixel (0..999): the same plan every run."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) % 1000


def fleck(x, y, s, lit=0.5):
    """Rule 3: the shade step a pixel takes from its part's body. Flecks come in 1-2 px clumps (a pixel shares its
    roll with its left neighbour on some rows), lighter ones more often on the lit side (`lit` 1 = fully lit)."""
    cx = x // 2 if h(0, y, s + 7) % 2 else (x + 1) // 2
    r = h(cx, y, s) if h(x, y, s + 3) < 550 else h(x, y, s + 1)
    light = 90 + int(110 * lit)     # 9-20% lighter
    dark = 260 - int(110 * lit)     # 15-26% darker
    if r < 35:
        return -2
    if r < 35 + dark:
        return -1
    if r < 35 + dark + light:
        return 1
    if r < 35 + dark + light + 25:
        return 2
    return 0


class Plan:
    def __init__(self, w, h_):
        self.w, self.h = w, h_
        self.c = [[None] * w for _ in range(h_)]
        self.panes = []          # each window's glass pixels, for the night version (lit from inside)

    def ok(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h

    def put(self, x, y, col):
        if self.ok(x, y) and col:
            self.c[y][x] = col

    def get(self, x, y):
        return self.c[y][x] if self.ok(x, y) else None

    def shade(self, x, y, pal, k):
        self.put(x, y, pal[max(0, min(len(pal) - 1, k))])

    def darken(self, x, y, n=1):
        """A cast shade: the pixel goes `n` steps down whatever ramp it is on."""
        col = self.get(x, y)
        if not col:
            return
        for pal in RAMPS:
            if col in pal:
                self.put(x, y, pal[max(0, pal.index(col) - n)])
                return

    def outline(self):
        """One outline round the outside only: transparent pixels reached from the border that touch the piece."""
        out = set()
        stack = [(x, y) for x in range(self.w) for y in (0, self.h - 1)] + [(x, y) for y in range(self.h) for x in (0, self.w - 1)]
        while stack:
            x, y = stack.pop()
            if not self.ok(x, y) or (x, y) in out or self.c[y][x]:
                continue
            out.add((x, y))
            stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
        edge = [(x, y) for (x, y) in out if any(self.ok(a, b) and self.c[b][a] and self.c[b][a] != SHADOW
                                                    for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))]
        for x, y in edge:
            self.c[y][x] = OUTLINE

    def ground_shadow(self, x0, x1, y, rows=3):
        """The soft see-through shadow under the piece, an ellipse shifted to the lower right."""
        cx, half = (x0 + x1) / 2 + 2, (x1 - x0) / 2
        for k in range(rows):
            w = half * math.sqrt(1 - (k / rows) ** 2)
            for x in range(round(cx - w), round(cx + w) + 1):
                if self.ok(x, y + k) and not self.c[y + k][x]:
                    self.c[y + k][x] = SHADOW
            for x in range(round(cx - w), round(cx + w) + 1):
                if self.ok(x, y - 1 - k) and not self.c[y - 1 - k][x] and k == 0:
                    self.c[y - 1 - k][x] = SHADOW

    def write(self, name):
        cols = []
        for row in self.c:
            for col in row:
                if col and col not in cols:
                    cols.append(col)
        keys = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!$%&*+?<>^~"
        if len(cols) > len(keys):
            raise SystemExit(f"{name}: {len(cols)} colours")
        key = {col: keys[i] for i, col in enumerate(cols)}
        out = [f"# cove2_{name} (planned by hand to game/ART-STYLE.md: game/art-src/glyph/plans/cove_houses.py)", f"SIZE {self.w} {self.h}"]
        out += [f"{key[col]}={col}" for col in cols]
        out += ["".join(key[col] if col else "." for col in row) for row in self.c]
        (HERE / f"cove2_{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
        if self.panes and not name.endswith("_lit"):
            # the night version: the same picture, each window's glass lit warm from inside (brightest at its middle)
            lit = Plan(self.w, self.h)
            lit.c = [row[:] for row in self.c]
            for pane in self.panes:
                if not pane:
                    continue
                mx = sum(x for x, _ in pane) / len(pane)
                my = sum(y for _, y in pane) / len(pane)
                for (x, y) in pane:
                    d = abs(x - mx) + abs(y - my)
                    lit.shade(x, y, GLASS_A, 6 if d < 1.5 else 5 if d < 3 else 4)
            lit.write(name + "_lit")
            glows = [[round(sum(x for x, _ in q) / len(q), 1), round(sum(y for _, y in q) / len(q), 1)] for q in self.panes if q]
            (HERE / f"cove2_{name}_glows.json").write_text(json.dumps(glows))
        return len(cols)


WEATHERED = ramp("#2e2a2a #443e3c #5c5550 #746c64 #8c8278 #a2988c")  # village_ground: sea-greyed wood
RAMPS = [WEATHERED, SHAKE, HAY, PLANK, WALLSTONE, PLASTER, COBBLE, IRON, SLATE, LEAF, SHALLOW, CANVAS, GLASS_A, CLOTH]


# ==================================================================================================== materials
def shakes(p, x0, y0, x1, y1, inset=0, s=1):
    """A slope of wooden shakes seen from above and in front (the village's shingle roof): courses 4 px deep from the
    ridge (y0) to the eave (y1), shakes 3-5 px wide set over the joints below, each its own tone, a dark shadow line
    under each course, each shake's butt lit, its left edge lit, the odd one silvered or a pixel longer. `inset`: how
    much narrower each side is at the ridge (a hipped or steep roof). Lit at the left, shaded at the right."""
    n = max(1, y1 - y0)
    for y in range(y0, y1 + 1):
        ins = round(inset * (1 - (y - y0) / n))
        xa, xb = x0 + ins, x1 - ins
        course, r = (y - y0) // 4, (y - y0) % 4
        # the joints of this course: hand-set widths 3-5, shifted each course
        joints, x, k = set(), xa - (course * 2) % 4, 0
        while x <= xb + 5:
            joints.add(x)
            x += 3 + h(k, course, s + 40) % 3
            k += 1
        for x in range(xa, xb + 1):
            rel = (x - xa) / max(1, xb - xa)
            plane = 1 if rel < 0.14 else -1 if rel > 0.86 else 0
            idx = sum(1 for j in joints if j <= x)
            tone = (-1, 0, 1, 0, 0, 1, -1, 0)[h(idx, course, s + 41) % 8]
            if r == 0:
                base = 2                                         # the shadow under the course above
            elif x in joints:
                base = 2 if r == 1 else 3                        # the gap between two shakes
            elif r == 3:
                base = 6 + tone                                  # the butt's lit edge
            else:
                base = 5 + tone + (1 if (x - 1) in joints else 0)
                base += fleck(x, y, s, 1 - rel) // 2 if r in (1, 2) else 0
            p.shade(x, y, SHAKE, base + plane)
        if r == 2:
            for x in range(xa, xb + 1):                          # a silvered shake now and then
                if h(x // 4, course, s + 42) % 23 == 0 and x not in joints:
                    p.put(x, y, "#8c8278")


def thatch(p, x0, y0, x1, y1, inset=0, s=2):
    """Straw thatch from above and in front: courses 5 px deep, each a row of straw ends 1 px wide and 2-4 px long
    (each its own shade), the course's lower edge ragged, a darker band where each course tucks under the next,
    lit at the left, shaded at the right. `inset` as for shakes (a hipped roof)."""
    n = max(1, y1 - y0)
    for y in range(y0, y1 + 1):
        ins = round(inset * (1 - (y - y0) / n))
        xa, xb = x0 + ins, x1 - ins
        course, r = (y - y0) // 5, (y - y0) % 5
        for x in range(xa, xb + 1):
            rel = (x - xa) / max(1, xb - xa)
            plane = 1 if rel < 0.15 else -1 if rel > 0.82 else 0
            strand = (-1, 0, 0, 1, 0, -1, 1, 0)[h(x, course, s + 51) % 8]   # each strand keeps its shade down the course
            hang = (x + course * 2 + h(x // 3, course, s + 50) % 2) % 4 in (1, 2)  # the scalloped lower edge
            if r == 0:
                base = 6 + strand                                # the lit tips just below the tuck
            elif r == 1:
                base = 6 + strand - (1 if h(x, y, s + 52) % 4 == 0 else 0)
            elif r == 2:
                base = 5 + strand
            elif r == 3:
                base = 5 if hang else 4
            else:
                base = 4 if hang else 2                          # the shadow where it tucks under the next course
            if r in (1, 2):
                base += max(-1, min(1, fleck(x, y, s, 1 - rel)))
            weather = 1 if (y - y0) > n * 0.8 and h(x, y, s + 54) % 3 == 0 else 0   # the eave, greyed by the rain
            p.shade(x, y, HAY, base + plane - weather + (1 if y == y0 else 0))


def stones(p, x0, y0, x1, y1, pal=WALLSTONE, s=3, tall=3):
    """A wall of fitted stones: courses `tall`+1 px high, stones 3-7 px wide set over the joints below, each lit along
    its top and left, shaded along its bottom, its own tone, flecked; mortar in the ramp's dark middle (not the
    outline colour). Lit at the left of the wall, shaded at the right."""
    rows = tall + 1
    for y in range(y0, y1 + 1):
        course, r = (y - y0) // rows, (y - y0) % rows
        joints, x, k = [], x0 - (course * 3) % 5, 0
        while x <= x1 + 7:
            joints.append(x)
            x += 3 + h(k, course, s + 60) % 5
            k += 1
        for x in range(x0, x1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            plane = 1 if rel < 0.2 else -1 if rel > 0.8 else 0
            idx = sum(1 for j in joints if j <= x)
            if r == rows - 1 or x in joints:
                p.shade(x, y, pal, 3 + plane)                    # mortar
                continue
            tone = (-1, 0, 0, 1, 0, -1, 1)[h(idx, course, s + 61) % 7]
            left = (x - 1) in joints
            base = 5 + tone + (1 if r == 0 or left else 0) - (1 if r == rows - 2 else 0)
            p.shade(x, y, pal, base + plane + fleck(x, y, s, 1 - rel) // 1 * (1 if r not in (0,) else 0) // 1)


def plaster(p, x0, y0, x1, y1, s=4):
    """Plaster between timbers: the body PLASTER[3], flecked, a touch lighter at the left."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            plane = 1 if rel < 0.18 else -1 if rel > 0.85 else 0
            p.shade(x, y, PLASTER, 3 + plane + fleck(x, y, s, 1 - rel) // 1)


def boards_v(p, x0, y0, x1, y1, pal=PLANK, s=5, width=3):
    """Upright boards `width` px wide: a dark gap at each board's right, its left edge lit, its own tone, grain flecks."""
    for x in range(x0, x1 + 1):
        b, r = (x - x0) // width, (x - x0) % width
        tone = (-1, 0, 1, 0, -1, 0)[h(b, 0, s + 70) % 6]
        for y in range(y0, y1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            plane = 1 if rel < 0.2 else -1 if rel > 0.8 else 0
            if r == width - 1:
                p.shade(x, y, pal, 2 + plane)
            else:
                g = fleck(x // 1, y // 2, s, 1 - rel)            # grain runs up and down: flecks 2 px tall
                p.shade(x, y, pal, 5 + tone + (1 if r == 0 else 0) + plane + max(-1, min(1, g)))


def beam(p, x0, x1, y, pal=PLANK, s=6, rows=2):
    """A horizontal timber: a lit top row, a body row (flecked), its ends worn."""
    for x in range(x0, x1 + 1):
        rel = (x - x0) / max(1, x1 - x0)
        plane = 1 if rel < 0.15 else -1 if rel > 0.85 else 0
        p.shade(x, y, pal, 7 + plane - (1 if h(x, y, s) % 9 == 0 else 0))
        for k in range(1, rows):
            p.shade(x, y + k, pal, 5 + plane - (k == rows - 1) + fleck(x, y + k, s, 1 - rel) // 1 * (k < rows - 1))


def post(p, x, y0, y1, pal=PLANK, s=7):
    """An upright timber 2 px wide: a lit left column, a darker right column, knots now and then."""
    for y in range(y0, y1 + 1):
        p.shade(x, y, pal, 6 - (1 if h(x, y, s) % 7 == 0 else 0))
        p.shade(x + 1, y, pal, 4 - (1 if h(x + 1, y, s) % 6 == 0 else 0))


def glass(p, x0, y0, x1, y1, panes=True):
    """A window's glass by day: dark slate, a sky glint at the top left of each pane, a lighter reflection streak; a
    PLANK frame round it and a lit sill under it (the frame is wood, not the outline colour)."""
    for y in range(y0 - 1, y1 + 2):
        for x in range(x0 - 1, x1 + 2):
            p.shade(x, y, PLANK, 3 if (x == x1 + 1 or y == y1 + 1) else 5)
    for x in range(x0 - 1, x1 + 2):
        p.shade(x, y1 + 2, PLANK, 7)                             # the sill, lit
    midx, midy = (x0 + x1) // 2, (y0 + y1) // 2
    pane = []
    p.panes.append(pane)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if panes and (x == midx + (1 if (x1 - x0) % 2 else 0) and x1 - x0 >= 3 or y == midy and y1 - y0 >= 4):
                p.shade(x, y, PLANK, 4)                          # the glazing bars
                continue
            k = 1 + (1 if (x - x0) + (y - y0) < 2 else 0) + (1 if (x - y) % 5 == 0 else 0)
            p.shade(x, y, SLATE, k)
            pane.append((x, y))
    for (gx, gy) in ((x0, y0), (midx + 1 if x1 - x0 >= 3 else x0, y0), (x0, midy + 1)):
        if gx <= x1 and gy <= y1 and p.get(gx, gy) in SLATE:
            p.shade(gx, gy, SLATE, 7)                            # the glint


def flowerbox(p, x0, x1, y, s=8):
    """A flower box: a plank box (lit top edge), leaves in LEAF and small blooms (CLOTH red, CANVAS white) on top."""
    for x in range(x0, x1 + 1):
        p.shade(x, y + 1, PLANK, 6 if x < x1 else 4)
        p.shade(x, y + 2, PLANK, 4 if x < x1 else 3)
        p.shade(x, y, LEAF, 4 + (h(x, y, s) % 3) - 1)
        if h(x, y, s + 1) % 3 == 0:
            p.shade(x, y - 1, LEAF, 5)
    for x in range(x0 + 1, x1, 2 + 0):
        if h(x, y, s + 2) % 2:
            p.put(x, y - 1, CLOTH[6] if h(x, y, s + 3) % 2 else CANVAS[5])


def cast_right(p, x0, y0, x1, y1, n=1):
    """A cast shade on whatever is behind, at the lower right of a part in front."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            p.darken(x, y, n)


# ==================================================================================================== 1. the timbered house (48 x 61)
def tall_house():
    """The owner, 2026-11-29, of the v3 sketch: the narrow house on the far left "looks weird". Redrawn wider and
    lower (48 x 61, was 32 x 66) in the same style he liked: a shake roof with a dormer, a timber-framed upper floor
    jettied out over a stone ground floor, an arched door, a lantern, a flower box, shutters."""
    p = Plan(48, 61)
    stones(p, 33, 2, 37, 12, s=111, tall=2)                      # the chimney behind the roof, its cap and a pot
    for x in range(32, 39):
        p.shade(x, 1, WALLSTONE, 7 if x < 36 else 5)
        p.shade(x, 2, WALLSTONE, 4)
    for x in (34, 35):
        p.shade(x, 0, IRON, 5 if x == 34 else 4)
    shakes(p, 3, 8, 44, 26, inset=9, s=112)                      # the roof: a broad slope of shakes
    beam(p, 12, 35, 7, s=113, rows=2)                            # the ridge boards
    for x in range(3, 45):                                      # the eave board
        p.shade(x, 27, PLANK, 6 + (1 if x < 8 else 0) - (1 if x > 41 else 0) - (h(x, 27) % 8 == 0))
        p.shade(x, 28, PLANK, 3)
    # the dormer: a little gable of shakes, plaster cheeks, a window; its shade to the right
    for k, y in enumerate(range(11, 16)):
        for x in range(23 - k, 25 + k):
            p.shade(x, y, SHAKE, 6 - (1 if x > 23 else 0) + (1 if y == 11 else 0) + fleck(x, y, 114) // 2)
    for y in range(16, 23):
        for x in range(18, 30):
            p.shade(x, y, PLASTER, 3 + (1 if x < 20 else 0) - (1 if x > 27 else 0) + fleck(x, y, 115) // 2)
    for x in range(17, 31):
        p.shade(x, 15, SHAKE, 3)
    glass(p, 22, 17, 25, 19, panes=True)
    cast_right(p, 30, 15, 31, 23, 2)
    # the upper floor: plaster in a timber frame, two windows, a brace in each of the other bays
    plaster(p, 5, 29, 42, 40, s=116)
    for x in range(5, 43):
        p.darken(x, 29, 2)
        p.darken(x, 30, 1)
    for x in (5, 14, 23, 32, 41):
        post(p, x, 29, 40, s=117)
    for y in range(31, 40):
        p.shade(25 + (y - 31) // 1 * 6 // 9, y, PLANK, 5)       # a brace across the third bay
        p.shade(39 - (y - 31) * 5 // 9, y, PLANK, 4)            # and across the last
    glass(p, 8, 32, 11, 37)
    glass(p, 17, 32, 20, 37)
    # the jetty: a beam over the ground floor, the joists' ends showing under it
    beam(p, 4, 43, 41, s=118, rows=3)
    for x in range(6, 43, 4):
        p.shade(x, 43, PLANK, 1)
        p.shade(x + 1, 43, PLANK, 2)
    # the ground floor: fitted stone in the jetty's shade
    stones(p, 6, 44, 41, 56, s=119, tall=3)
    for x in range(6, 42):
        p.darken(x, 44, 2)
        p.darken(x, 45, 1)
    arched_door(p, 9, 46, 15, 56, s=120)
    lantern(p, 17, 45)
    glass(p, 23, 48, 28, 51)                                     # a window and its flower box
    flowerbox(p, 22, 29, 53, s=121)
    glass(p, 34, 48, 37, 51)                                     # a small window with faded teal shutters
    for y in range(47, 53):
        p.shade(32, y, TEAL, 4 - (y % 3 == 0))
        p.shade(39, y, TEAL, 3 - (y % 3 == 0))
    for y in range(26, 41):                                      # ivy up the right corner, in the house's shade
        if y > 30 or h(0, y, 122) % 2:
            for x in range(42 - (h(1, y, 122) % 2), 44):
                if h(x, y, 123) % 4:
                    p.shade(x, y, LEAF, 3 + (x == 42) + max(-1, min(1, fleck(x, y, 124))))
    footing(p, 5, 42, 57, step=(8, 16))
    p.outline()
    p.ground_shadow(4, 44, 59)
    return p.write("tall_house")


# ==================================================================================================== 2. the long stone house and its waterwheel (72 x 54)
def long_house():
    """It stands on the bank; only the wheel at its east end turns in the stream (the owner, 2026-11-28)."""
    p = Plan(78, 56)
    # two chimneys behind the thatch
    for cx in (14, 41):
        stones(p, cx, 2, cx + 4, 12, s=31 + cx, tall=2)
        for x in range(cx - 1, cx + 6):
            p.shade(x, 1, WALLSTONE, 7 if x < cx + 3 else 5)
    # the hipped thatch, long and low, its ridge bound with darker straw
    thatch(p, 3, 7, 54, 27, inset=9, s=32)
    for x in range(12, 46):
        p.shade(x, 6, HAY, 4 + (x % 3 == 0) - (x > 41))
        p.shade(x, 7, HAY, 3 + (h(x, 7) % 2))
    for x in range(3, 55):                                       # the eave: straw ends, ragged, and their shadow
        hang = h(x, 28, 3) % 3
        for k in range(hang + 1):
            p.shade(x, 28 + k, HAY, 5 - k - (1 if x > 48 else 0) + (1 if x < 9 else 0))
    # the stone wall below, in the eave's shadow at its top
    stones(p, 4, 29, 53, 49, s=33, tall=3)
    for x in range(4, 54):
        y0 = 29 + h(x, 28, 3) % 3
        p.darken(x, y0 + 1, 2); p.darken(x, y0 + 2, 1)
    # three windows with plank shutters
    for wx in (8, 20, 45):
        glass(p, wx, 34, wx + 4, 38)
        for y in range(33, 41):
            p.shade(wx - 3, y, PLANK, 6 - (y % 3 == 0)); p.shade(wx - 2, y, PLANK, 5)
            p.shade(wx + 6, y, PLANK, 5 - (y % 3 == 0)); p.shade(wx + 7, y, PLANK, 3)
    # the porch: a little roof of shakes on two posts, the door in its shade
    for y in range(31, 50):
        for x in range(29, 41):
            p.darken(x, y, 1)
    for y in range(40 - 1, 50):
        for x in range(32, 38):
            p.put(x, y, None)
    boards_v(p, 32, 40, 37, 49, s=34, width=2)
    for x in range(32, 38):
        p.darken(x, 40, 2); p.darken(x, 41, 1)
    p.shade(36, 45, HAY, 6)
    post(p, 29, 33, 49, s=35)
    post(p, 39, 33, 49, s=36)
    shakes(p, 27, 29, 42, 32, s=37)
    for x in range(27, 43):
        p.shade(x, 33, PLANK, 5 + (x < 30) - (x > 40)); p.shade(x, 34, PLANK, 2)
    # a hanging sign under the porch roof, over the door: a small canvas board with a fish painted on it
    for x in (33, 36):
        p.shade(x, 35, IRON, 3)
    for y in range(36, 39):
        for x in range(32, 38):
            p.shade(x, y, CANVAS, 4 + (x < 34) - (x > 36) + max(-1, min(1, fleck(x, y, 38))))
    for (x, y, k) in ((33, 37, 4), (34, 37, 3), (35, 37, 3), (35, 36, 5), (36, 37, 4), (36, 36, 4), (36, 38, 4)):
        p.shade(x, y, SHALLOW, k)
    # a stone step at the door, and the footing
    for x in range(31, 39):
        p.shade(x, 50, COBBLE, 7 if x < 35 else 6)
    for x in range(4, 54):
        if not p.get(x, 50):
            p.shade(x, 50, COBBLE, 4 + (h(x, 50) % 2))
    # the waterwheel at the east end: an axle out of the wall, a rim of two rings of boards, eight spokes, paddles,
    # an iron hub; its lower part goes under the stream's surface
    cx, cy, R = 65, 39, 10
    water = 49                                                   # the stream's surface (the wheel's foot is under it)
    for x in range(52, cx):
        p.shade(x, cy - 1, PLANK, 6 if x < 55 else 5); p.shade(x, cy, PLANK, 3)
    for y in range(cy - R - 2, cy + R + 3):
        for x in range(cx - R - 2, cx + R + 3):
            d = math.hypot(x - cx, y - cy)
            a = math.atan2(y - cy, x - cx)
            lit = -math.cos(a + math.pi / 4)                     # the top left catches the light
            if R - 1.5 <= d < R + 0.5:
                p.shade(x, y, PLANK, 5 + round(lit * 1.6) + max(-1, min(1, fleck(x, y, 39))) // 1 * (h(x, y, 5) % 2))
            elif R - 4.6 <= d < R - 3.6:
                p.shade(x, y, PLANK, 3 + round(lit))             # the inner ring, in the rim's shade
    for k in range(8):                                           # the paddles: short boards standing out at each spoke
        a = k * math.pi / 4 + math.pi / 8
        lit = -math.cos(a + math.pi / 4)
        for r in (R + 1, R + 2):
            for da in (-0.09, 0.09):
                x, y = round(cx + r * math.cos(a + da)), round(cy + r * math.sin(a + da))
                p.shade(x, y, PLANK, 4 + round(lit * 1.5) + (da < 0))
    for k in range(8):
        a = k * math.pi / 4 + math.pi / 8
        for r in range(2, R - 1):
            x, y = round(cx + r * math.cos(a)), round(cy + r * math.sin(a))
            p.shade(x, y, PLANK, 4 + round(-math.cos(a + math.pi / 4) * 1.5))
    for (x, y, k) in ((cx - 1, cy - 1, 7), (cx, cy - 1, 6), (cx + 1, cy - 1, 4), (cx - 1, cy, 6), (cx, cy, 4), (cx + 1, cy, 3),
                      (cx - 1, cy + 1, 4), (cx, cy + 1, 3), (cx + 1, cy + 1, 2)):
        p.shade(x, y, IRON, k)
    # under the surface: gone; foam where the paddles come up out of the stream
    for y in range(water, p.h):
        for x in range(52, p.w):
            if p.get(x, y) in PLANK:
                p.put(x, y, None)
    for x in range(cx - 8, cx + 9):
        if p.get(x, water - 1) in PLANK or h(x, 1) % 3 == 0:
            p.shade(x, water - 1, SHALLOW, 7 if h(x, 2) % 3 else 8)
        if p.get(x, water - 2) in PLANK and h(x, 3) % 3 == 0:
            p.shade(x, water - 2, SHALLOW, 8)
    p.outline()
    p.ground_shadow(3, 50, 52)
    return p.write("long_house")


# ==================================================================================================== more materials
GRASS = ramp("#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c")              # terrain
ROPE = ramp("#3a2a18 #5e4628 #86683c #ac8c54 #ceb072")                                       # props_more
TEAL = ramp("#0a1e24 #10343c #164c56 #1e6870 #2a868a #3ea6a2 #62c6bc #a0e6d8")                # village_props
CLAY = ramp("#2a0c0e #461612 #662218 #86321e #a44426 #be5a30 #d4743e #e69456 #f4b678")        # village_ground
RAMPS += [GRASS, ROPE, TEAL, CLAY]


def slates(p, x0, y0, x1, y1, inset=0, s=9):
    """A slate roof (the village's): courses 3 px deep, slates 4-6 px wide over the joints below, a lit top row on
    each slate, a dark shadow row under each course, each slate its own tone."""
    n = max(1, y1 - y0)
    for y in range(y0, y1 + 1):
        ins = round(inset * (1 - (y - y0) / n))
        xa, xb = x0 + ins, x1 - ins
        course, r = (y - y0) // 3, (y - y0) % 3
        joints, x, k = set(), xa - (course * 3) % 5, 0
        while x <= xb + 6:
            joints.add(x)
            x += 4 + h(k, course, s + 80) % 3
            k += 1
        for x in range(xa, xb + 1):
            rel = (x - xa) / max(1, xb - xa)
            plane = 1 if rel < 0.14 else -1 if rel > 0.86 else 0
            idx = sum(1 for j in joints if j <= x)
            tone = (-1, 0, 1, 0, -1, 0, 1)[h(idx, course, s + 81) % 7]
            if r == 2:
                base = 3
            elif x in joints:
                base = 4
            elif r == 0:
                base = 7 + tone
            else:
                base = 6 + tone + max(-1, min(1, fleck(x, y, s, 1 - rel)))
            p.shade(x, y, SLATE, base + plane)


def tiles(p, x0, y0, x1, y1, s=10):
    """Old clay pantiles, greyed: courses 3 px deep of round tiles 3 px wide (lit left, body, shaded right), a dark
    gap under each course, every so often a tile weathered towards grey, a fleck of moss now and then."""
    for y in range(y0, y1 + 1):
        course, r = (y - y0) // 3, (y - y0) % 3
        for x in range(x0, x1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            plane = 1 if rel < 0.14 else -1 if rel > 0.86 else 0
            k = (x - x0 + course) % 3
            tone = (-1, 0, 0, 1, -1, 0)[h((x - x0 + course) // 3, course, s + 90) % 6]
            if r == 2:
                p.shade(x, y, CLAY, 1 + plane)
                continue
            base = (4, 3, 2)[k] + tone - (1 if r == 1 else 0) + (1 if r == 0 and k == 0 else 0)
            col = CLAY
            if h((x - x0 + course) // 3, course, s + 91) % 5 == 0:
                col, base = WEATHERED, base                  # a tile greyed by the salt
            p.shade(x, y, col, base + plane)
            if h(x, y, s + 92) % 41 == 0:
                p.shade(x, y, LEAF, 3)                           # a fleck of moss


def turf(p, cells, s=11):
    """Turf on a roof or a mound, in the grass's own ramp and texture: body GRASS[3] as the ground, flecks, little
    tufts (a dark root, a lighter stalk, a lit tip), lit towards the top left, a lit rim on top, a dark underside,
    blades poking up past the top edge. `cells`: the (x, y) pixels it covers."""
    cells = set(cells)
    xs = [x for x, _ in cells]
    ys = [y for _, y in cells]
    cx0, cx1, cy0, cy1 = min(xs), max(xs), min(ys), max(ys)
    for (x, y) in cells:
        u = (x - cx0) / max(1, cx1 - cx0)
        v = (y - cy0) / max(1, cy1 - cy0)
        lit = 1 - (u + v) / 2
        plane = 1 if lit > 0.7 else -1 if lit < 0.3 else 0
        if (x, y + 1) not in cells:
            plane -= 1
        if (x, y - 1) not in cells:
            plane += 1
        p.shade(x, y, GRASS, 3 + plane + max(-2, min(2, fleck(x, y, s, lit))))
    for (x, y) in sorted(cells):
        if h(x, y, s + 5) % 13 == 0 and (x, y + 2) in cells and (x + 1, y + 2) in cells:
            p.shade(x, y + 1, GRASS, 1); p.shade(x + 1, y + 1, GRASS, 2)   # a tuft: root and its shadow
            p.shade(x, y, GRASS, 5); p.shade(x, y - 1, GRASS, 6)            # stalk and lit tip
    for (x, y) in sorted(cells):
        if (x, y - 1) not in cells and h(x, y, s + 6) % 4 == 0:
            p.shade(x, y - 1, GRASS, 5 if h(x, y, s + 7) % 2 else 4)


def bloom(p, x, y, kind):
    """A tiny flower: one petal pixel and a dark heart of grass under it."""
    p.put(x, y, {"white": CANVAS[5], "red": CLOTH[6], "yellow": HAY[6]}[kind])
    p.shade(x, y + 1, GRASS, 1)


def wbeams(p, x0, x1, y0, y1, pal=None, s=12):
    """Horizontal weatherboards 3 px deep, sea-greyed: a lit top edge, a flecked body, a dark gap; each its own tone."""
    pal = pal or WEATHERED
    for y in range(y0, y1 + 1):
        b, r = (y - y0) // 3, (y - y0) % 3
        tone = (-1, 0, 1, 0, -1, 0)[h(b, 0, s) % 6]
        for x in range(x0, x1 + 1):
            rel = (x - x0) / max(1, x1 - x0)
            plane = 1 if rel < 0.18 else -1 if rel > 0.82 else 0
            if r == 0:
                base = 5 - (1 if h(x, y, s) % 6 == 0 else 0)
            elif r == 1:
                base = 4 + tone + max(-1, min(1, fleck(x, y, s, 1 - rel)))
            else:
                base = 1 + (1 if h(x, y, s + 1) % 4 == 0 else 0)
            p.shade(x, y, pal, base + plane)


def lantern(p, x, y):
    """A lantern on an iron bracket: the arm, then an iron frame round a warm glass."""
    p.shade(x, y, IRON, 3); p.shade(x + 1, y, IRON, 4); p.shade(x + 1, y + 1, IRON, 2)
    for k, row in enumerate(("234", "565", "454", "232")):
        for i, ch in enumerate(row):
            p.shade(x + i, y + 2 + k, GLASS_A if 0 < k < 3 and i == 1 else IRON, int(ch))


def arched_door(p, x0, y0, x1, y1, s):
    """An arched door in its reveal: boards 2 px wide, the arch's shadow on its top, iron straps, a brass ring."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if not (y == y0 and x in (x0, x1)):
                p.put(x, y, None)
    boards_v(p, x0 + 1, y0 + 1, x1, y1, s=s, width=2)
    for y in range(y0 + 1, y1 + 1):
        p.shade(x0, y, WALLSTONE, 2)
    for x in range(x0 + 1, x1):
        p.shade(x, y0, PLANK, 1)
    for x in range(x0 + 1, x1 + 1):
        p.shade(x, y0 + 4, IRON, 3 + (x == x0 + 1)); p.shade(x, y1 - 2, IRON, 3 + (x == x0 + 1))
    p.shade(x1 - 1, (y0 + y1) // 2 + 1, HAY, 6)


def footing(p, x0, x1, y, step=None):
    for x in range(x0, x1 + 1):
        if not p.get(x, y):
            p.shade(x, y, COBBLE, 4 + (h(x, y) % 2))
    if step:
        for x in range(step[0], step[1] + 1):
            p.shade(x, y, COBBLE, 7 if x < (step[0] + step[1]) // 2 else 6)


# ==================================================================================================== 3. the two-storey house with a balcony (52 x 70)
def balcony_house():
    p = Plan(52, 70)
    stones(p, 38, 2, 42, 12, s=41, tall=2)
    for x in range(37, 44):
        p.shade(x, 1, WALLSTONE, 7 if x < 41 else 5)
    for y in range(0, 8):                                        # a weathervane: a fish on an iron spindle
        p.shade(24, y, IRON, 4)
    for (x, y, k) in ((22, 2, 5), (23, 1, 6), (23, 2, 5), (24, 2, 4), (25, 2, 4), (25, 1, 5), (26, 2, 3), (27, 1, 3), (27, 3, 3)):
        p.shade(x, y, IRON, k)
    slates(p, 4, 8, 47, 26, inset=4, s=42)
    for x in range(8, 44):
        p.shade(x, 7, SLATE, 8 - (x > 40) - (h(x, 7) % 7 == 0))
    for x in range(4, 48):
        p.shade(x, 27, PLANK, 6 + (x < 8) - (x > 44)); p.shade(x, 28, PLANK, 2)
    # the upper floor: plaster in timbers, two tall windows, a door out onto the balcony
    plaster(p, 6, 29, 45, 43, s=43)
    for x in range(6, 46):
        p.darken(x, 29, 2); p.darken(x, 30, 1)
    for x in (6, 16, 34, 44):
        post(p, x, 29, 43, s=44)
    glass(p, 10, 32, 13, 39)
    glass(p, 38, 32, 41, 39)
    for y in range(32, 44):
        for x in range(21, 29):
            p.put(x, y, None)
    boards_v(p, 21, 32, 28, 43, s=45, width=2)
    for x in range(21, 29):
        p.darken(x, 32, 2)
    p.shade(27, 38, HAY, 6)
    # the balcony on two beams: a rail on balusters, a floor of boards, its shade on the wall below
    for x in range(14, 38):
        p.shade(x, 37, PLANK, 7 - (x > 34)); p.shade(x, 38, PLANK, 4)
    for x in range(15, 38, 3):
        for y in range(39, 44):
            p.shade(x, y, PLANK, 6 if x < 30 else 5); p.shade(x + 1, y, PLANK, 3)
    for x in range(14, 38):
        p.shade(x, 44, PLANK, 7 - (x > 34)); p.shade(x, 45, PLANK, 5 + fleck(x, 45, 46) // 2); p.shade(x, 46, PLANK, 2)
    stones(p, 7, 47, 44, 65, s=47, tall=3)
    for x in range(7, 45):
        p.darken(x, 47, 2 if 14 <= x < 38 else 1)
        if 14 <= x < 38:
            p.darken(x, 48, 1)
    for bx in (16, 35):
        p.shade(bx, 47, PLANK, 5); p.shade(bx + 1, 47, PLANK, 3); p.shade(bx + 1, 48, PLANK, 2)
    arched_door(p, 23, 53, 29, 65, s=48)
    lantern(p, 31, 52)
    glass(p, 11, 53, 16, 57)
    flowerbox(p, 10, 17, 60, s=49)
    glass(p, 36, 53, 41, 57)
    flowerbox(p, 35, 42, 60, s=50)
    for y in range(36, 66):                                      # ivy up the left corner
        w = 2 + (h(0, y, 51) % 3 if y > 46 else h(0, y, 51) % 2)
        for x in range(5, 5 + w):
            if h(x, y, 52) % 5:
                p.shade(x, y, LEAF, 4 + (x == 5) - (x == 4 + w) + max(-1, min(1, fleck(x, y, 53))))
    footing(p, 6, 45, 66, step=(22, 30))
    p.outline()
    p.ground_shadow(4, 48, 68)
    return p.write("balcony_house")


# ==================================================================================================== 4. the stilt house at the water's edge (46 x 62)
def stilt_house():
    """Its back on the shore, its front deck on stilts out over the shallows: sea-greyed boards, an old tile roof."""
    p = Plan(46, 62)
    stones(p, 31, 1, 35, 9, s=61, tall=2)
    for x in range(30, 37):
        p.shade(x, 0, WALLSTONE, 7 if x < 34 else 5)
    tiles(p, 3, 6, 42, 22, s=62)
    for x in range(3, 43):
        p.shade(x, 5, CLAY, 6 - (x > 39) - (h(x, 5) % 6 == 0))
        p.shade(x, 23, WEATHERED, 4 + (x < 6) - (x > 40)); p.shade(x, 24, WEATHERED, 1)
    wbeams(p, 6, 39, 25, 39, s=63)
    for x in range(6, 40):
        p.darken(x, 25, 2); p.darken(x, 26, 1)
    for x in (5, 38):
        post(p, x, 25, 39, s=64)
    glass(p, 10, 29, 14, 33)
    for y in range(28, 36):                                      # faded teal shutters
        p.shade(8, y, TEAL, 4 - (y % 3 == 0)); p.shade(16, y, TEAL, 3 - (y % 3 == 0))
    for y in range(28, 40):
        for x in range(25, 31):
            p.put(x, y, None)
    boards_v(p, 25, 29, 30, 39, pal=WEATHERED, s=66, width=2)
    for x in range(25, 31):
        p.shade(x, 28, WEATHERED, 0)
    p.shade(29, 34, HAY, 6)
    for y in range(28, 38):                                      # nets hung on the wall to dry
        for x in range(18, 23):
            if (x + y) % 2 == 0 or (y - 28) % 3 == 0:
                p.shade(x, y, ROPE, 2 + (x < 20) + (y % 3 == 0))
    # the deck rail, then the deck: boards on joists
    for x in range(2, 44):
        p.shade(x, 35, PLANK, 6 - (x > 40)); p.shade(x, 36, PLANK, 3)
    for x in range(3, 44, 5):
        for y in range(37, 40):
            p.shade(x, y, PLANK, 5); p.shade(x + 1, y, PLANK, 3)
    for (x, y, k) in ((34, 38, 3), (35, 38, 4), (36, 38, 3), (34, 39, 2), (35, 39, 3), (36, 39, 2), (35, 37, 4)):
        p.shade(x, y, ROPE, k)                                   # a coil of rope
    for x in range(2, 44):
        p.shade(x, 40, PLANK, 7 - (x > 40)); p.shade(x, 41, WEATHERED, 4 + fleck(x, 41, 67) // 2)
        p.shade(x, 42, WEATHERED, 3 + fleck(x, 42, 68) // 2); p.shade(x, 43, WEATHERED, 1)
    # the stilts down into the water, cross-braced, a ladder, weed on the wet wood, rings where they meet the water
    water = 57
    for k in range(10):
        p.shade(6 + k, 45 + k, PLANK, 3); p.shade(27 - k, 45 + k, PLANK, 3)
    for sx in (4, 16, 28, 40):
        for y in range(44, water):
            p.shade(sx, y, PLANK, 4 - (y > 52)); p.shade(sx + 1, y, PLANK, 2)
        for y in range(water - 4, water):
            if h(sx, y, 69) % 3 == 0:
                p.shade(sx, y, LEAF, 2)
    for y in range(44, water + 1):
        p.shade(31, y, PLANK, 5); p.shade(35, y, PLANK, 3)
        if (y - 44) % 3 == 0:
            for x in range(32, 35):
                p.shade(x, y, PLANK, 6 if x == 32 else 5)
    for sx in (4, 16, 28, 31, 35, 40):
        p.shade(sx - 1, water, SHALLOW, 7); p.shade(sx + 2, water, SHALLOW, 7); p.shade(sx, water + 1, SHALLOW, 6)
    p.outline()
    return p.write("stilt_house")


# ==================================================================================================== 5. the hill house (50 x 44): a stone front dug into a turf mound
def hill_house():
    p = Plan(50, 44)
    cells = []
    for y in range(3, 34):
        for x in range(1, 49):
            dx, dy = (x - 24.5) / 23, (y - 33) / 29
            if dx * dx + dy * dy <= 1 + (h(x, 0, 71) % 3 - 1) * 0.03:
                cells.append((x, y))
    turf(p, cells, s=72)
    for (x, y, k) in ((12, 13, "white"), (19, 8, "yellow"), (31, 9, "white"), (36, 15, "red"), (9, 21, "white"), (27, 13, "yellow"), (40, 22, "white")):
        bloom(p, x, y, k)
    for y in range(0, 7):                                        # an iron chimney pipe, stones round its foot
        p.shade(33, y, IRON, 6 if y else 7); p.shade(34, y, IRON, 4); p.shade(35, y, IRON, 2)
    for (x, k) in ((32, 6), (33, 5), (34, 4), (35, 4), (36, 3)):
        p.shade(x, 7, WALLSTONE, k)
    # the stone front: fieldstones round a round door and two round windows, the turf's lip over it
    stones(p, 10, 20, 39, 33, s=73, tall=2)
    for x in range(10, 40):
        p.darken(x, 20, 2); p.darken(x, 21, 1)
    for x in range(9, 41):
        p.shade(x, 19, GRASS, 2 + (h(x, 19) % 2))
        if h(x, 18, 3) % 3 == 0:
            p.shade(x, 20, GRASS, 2)
    door = [(x, y) for y in range(23, 34) for x in range(20, 29) if ((x - 24) / 4.6) ** 2 + ((y - 28) / 5.6) ** 2 <= 1 or y >= 28]
    ring = [(x, y) for y in range(21, 34) for x in range(19, 30) if (x, y) not in door and ((x - 24) / 5.6) ** 2 + ((y - 28) / 6.6) ** 2 <= 1.02]
    for (x, y) in ring:
        p.shade(x, y, WALLSTONE, (6 if x < 24 else 4) + (h(x, y) % 2) - (y > 30))
    for (x, y) in door:
        b, r = (x - 20) // 3, (x - 20) % 3
        p.shade(x, y, PLANK, (2 if r == 2 else 6 if r == 0 else 5) + (-1, 0, 1)[h(b, 0, 74) % 3] - (1 if y < 25 else 0))
    p.shade(27, 28, HAY, 6)
    for wx in (14, 33):                                          # round windows, a stone ring round each
        for y in range(22, 31):
            for x in range(wx - 4, wx + 5):
                d = math.hypot(x - wx, y - 26)
                if 2.4 < d <= 3.5:
                    p.shade(x, y, WALLSTONE, 6 if x < wx else 4)
                elif d <= 2.4:
                    p.shade(x, y, SLATE, 1 + (1 if (x - wx) + (y - 26) < -1 else 0))
        p.shade(wx - 1, 25, SLATE, 7)
    for x in range(21, 28):                                      # a flat stone step
        p.shade(x, 34, COBBLE, 7 if x < 24 else 6); p.shade(x, 35, COBBLE, 4)
    p.outline()
    p.ground_shadow(3, 47, 36)
    return p.write("hill_house")


# ==================================================================================================== 6. the tiny hut (30 x 36): sea-greyed boards under a crooked turf roof
def tiny_hut():
    p = Plan(30, 36)
    for y in range(1, 7):
        p.shade(21, y, IRON, 6); p.shade(22, y, IRON, 4); p.shade(23, y, IRON, 2)
    cells = []
    for y in range(6, 18):
        lean = (y - 6) // 5
        a = 3 - (y - 6) // 4 + lean
        b = 25 + (y - 6) // 6 + lean
        for x in range(max(0, a), min(29, b) + 1):
            if not (y == 6 and h(x, 0, 81) % 3 == 0):
                cells.append((x, y))
    turf(p, cells, s=82)
    bloom(p, 9, 9, "white"); bloom(p, 17, 11, "yellow"); bloom(p, 22, 13, "white")
    wbeams(p, 5, 24, 19, 31, s=83)
    for x in range(5, 25):
        p.darken(x, 19, 2); p.darken(x, 20, 1)
    for x in range(3, 27):
        p.shade(x, 18, GRASS, 1 + (h(x, 18) % 2))
    for y in range(21, 32):
        for x in range(7, 12):
            p.put(x, y, None)
    boards_v(p, 7, 21, 11, 31, pal=WEATHERED, s=84, width=2)
    p.shade(10, 26, HAY, 6)
    glass(p, 16, 22, 19, 25)
    for y in range(25, 33):                                      # a barrel at its corner
        for x in range(21, 27):
            k = 6 if x == 21 else 5 if x < 24 else 4 if x < 26 else 3
            if y in (26, 31):
                p.shade(x, y, IRON, 3 + (x < 23))
            else:
                p.shade(x, y, PLANK, k + max(-1, min(1, fleck(x, y, 85))) * (h(x, y) % 2))
    for x in range(22, 26):
        p.shade(x, 25, PLANK, 7)
    footing(p, 4, 26, 32)
    p.outline()
    p.ground_shadow(3, 28, 34)
    return p.write("tiny_hut")


# ==================================================================================================== 6b. more houses (the owner, 2026-11-29: "maybe we need more houses")
def round_house():
    """A round house (44 x 46): a cone of straw thatch whose courses curve round it, a round whitewashed wall on a
    footing of fieldstones, shaded as a cylinder (lit at the left), a door, two small windows, a stack of firewood."""
    p = Plan(44, 46)
    CX = 21.5

    def eave(x):                                                  # the thatch's lower edge, curving down at the front
        u = (x - CX) / 22
        return 23 + round(4 * math.sqrt(max(0.0, 1 - u * u)))

    def wall_bottom(x):
        u = (x - CX) / 16.5
        return 37 + round(3 * math.sqrt(max(0.0, 1 - u * u)))

    # the wall first (the roof hangs over its top)
    for x in range(5, 39):
        u = (x - CX) / 16.5
        plane = 1 if u < -0.55 else -2 if u > 0.8 else -1 if u > 0.4 else 0
        for y in range(22, wall_bottom(x) + 1):
            if y >= wall_bottom(x) - 3:                           # the footing: fieldstones
                course = (y - wall_bottom(x) + 3) // 2
                joint = (x + course * 3) % 5 == 0 or (y - wall_bottom(x) + 3) % 2 == 1 and h(x, y, 131) % 3 == 0
                p.shade(x, y, WALLSTONE, (3 if joint else 5 + (h(x // 4, course, 132) % 3 - 1)) + plane)
            else:
                p.shade(x, y, PLASTER, 3 + plane + max(-1, min(1, fleck(x, y, 133, 0.5 - u / 2))))
    # the door (boards in a dark reveal) and two small windows
    for y in range(29, 41):
        for x in range(18, 25):
            if y < wall_bottom(x) + 1:
                p.put(x, y, None)
    boards_v(p, 19, 30, 24, 40, s=134, width=2)
    for y in range(30, 41):
        p.shade(18, y, PLASTER, 0)
    for x in range(19, 24):
        p.shade(x, 29, PLANK, 1)
    p.shade(23, 35, HAY, 6)
    glass(p, 10, 29, 12, 31, panes=False)
    glass(p, 30, 29, 32, 31, panes=False)
    # the thatch: a cone from the apex to the eave, courses 5 px deep that follow the eave's curve
    for y in range(1, 30):
        for x in range(0, 44):
            if abs(x - CX) > (y - 0.5) * 0.95 or y > eave(x):
                continue
            u = (x - CX) / 22
            bend = 4 * math.sqrt(max(0.0, 1 - u * u)) * (y / 28)
            yy = y - bend
            course, r = int(yy // 5), int(yy % 5)
            plane = 1 if u < -0.45 else -2 if u > 0.75 else -1 if u > 0.3 else 0
            strand = (-1, 0, 0, 1, 0, -1, 1, 0)[h(x, course, 135) % 8]
            hang = (x + course * 2 + h(x // 3, course, 136) % 2) % 4 in (1, 2)
            base = (6 + strand, 6 + strand, 5 + strand, 5 if hang else 4, 4 if hang else 2)[r]
            if r in (1, 2):
                base += max(-1, min(1, fleck(x, y, 137, 0.5 - u / 2)))
            if y >= eave(x) - 1 and h(x, y, 138) % 3 == 0:
                base -= 1                                         # the eave, greyed by the rain
            p.shade(x, y, HAY, base + plane)
    for x in range(1, 43):                                        # its shade on the wall under the eave
        for k in (1, 2):
            if p.get(x, eave(x) + k) in PLASTER:
                p.darken(x, eave(x) + k, 3 - k)
    for (x, y, k) in ((21, 0, 6), (22, 0, 4), (21, 1, 5), (22, 1, 3)):
        p.shade(x, y, PLANK, k)                                   # a wooden cap on the apex
    # firewood stacked against the wall at the left: log ends, each a ring round a pale heart
    for (lx, ly) in ((3, 37), (6, 37), (9, 38), (4, 34), (7, 34)):
        for (dx, dy, k) in ((0, 0, 5), (1, 0, 4), (0, 1, 3), (1, 1, 2)):
            p.shade(lx + dx, ly + dy, PLANK, k)
        p.shade(lx, ly, HAY, 6)
    footing(p, 4, 39, 41, step=(18, 25))
    p.outline()
    p.ground_shadow(2, 41, 43)
    return p.write("round_house")


def cottage():
    """A whitewashed cottage (56 x 44) with a lean-to: a slate roof, a plinth of cobbles, a sea-blue door and shutters;
    the lean-to at the right under a shake roof, sea-greyed boards, its doorway open on a stack of logs; a rain
    barrel at the corner."""
    p = Plan(56, 44)
    stones(p, 6, 0, 10, 10, s=141, tall=2)                        # the chimney at the left end
    for x in range(5, 12):
        p.shade(x, 0, WALLSTONE, 7 if x < 9 else 5)
    slates(p, 2, 6, 37, 20, inset=5, s=142)
    for x in range(7, 33):
        p.shade(x, 5, SLATE, 8 - (x > 30) - (h(x, 5) % 7 == 0))
    for x in range(2, 38):
        p.shade(x, 21, PLANK, 6 + (x < 6) - (x > 34))
        p.shade(x, 22, PLANK, 2)
    # the whitewashed wall over a plinth of cobbles
    for y in range(23, 35):
        for x in range(4, 36):
            rel = (x - 4) / 31
            plane = 1 if rel < 0.15 else -1 if rel > 0.86 else 0
            p.shade(x, y, CANVAS, 4 + plane + max(-1, min(1, fleck(x, y, 143, 1 - rel))))
    stones(p, 4, 35, 35, 38, pal=COBBLE, s=144, tall=1)
    for x in range(4, 36):
        p.darken(x, 23, 2)
        p.darken(x, 24, 1)
    # the door: sea-blue boards in a plank frame, a small window over it
    for y in range(26, 39):
        for x in range(14, 21):
            p.shade(x, y, PLANK, 5 if x == 14 or y == 26 else 3 if x == 20 else 4)
    for x in range(15, 20):
        for y in range(29, 39):
            b, r = (x - 15) // 2, (x - 15) % 2
            p.shade(x, y, TEAL, (3 if r == 1 else 5) + (-1, 0, 1)[h(b, 0, 145) % 3] - (y == 29) + max(-1, min(0, fleck(x, y, 146))))
        p.shade(x, 27, SLATE, 2 + (x == 15) * 5)
    p.shade(19, 34, HAY, 6)
    for (x0, sh) in ((7, (5, 12)), (25, (23, 30))):               # two windows with sea-blue shutters
        glass(p, x0, 27, x0 + 3, 31)
        for y in range(26, 33):
            p.shade(sh[0], y, TEAL, 4 - (y % 3 == 0))
            p.shade(sh[1], y, TEAL, 3 - (y % 3 == 0))
    # the lean-to: a shake roof sloping down to the right, sea-greyed boards, an open doorway on stacked logs
    shakes(p, 35, 18, 53, 27, s=147)
    for x in range(35, 54):
        p.shade(x, 28, PLANK, 5 - (x > 50))
    for y in range(18, 29):
        p.darken(35, y, 2)
        p.darken(36, y, 1)                                        # the cottage's shade on it
    wbeams(p, 36, 52, 29, 38, s=148)
    for x in range(36, 53):
        p.darken(x, 29, 2)
    for y in range(31, 39):
        for x in range(41, 48):
            p.shade(x, y, WEATHERED, 0 if y < 33 else 1)
    for (lx, ly) in ((41, 36), (43, 36), (45, 36), (42, 34), (44, 34), (46, 34), (43, 32)):
        p.shade(lx, ly, PLANK, 5)
        p.shade(lx + 1, ly, PLANK, 3)
        p.shade(lx, ly + 1, PLANK, 3)
        p.shade(lx + 1, ly + 1, HAY, 5)
    for y in range(31, 39):
        p.shade(40, y, PLANK, 5)
        p.shade(48, y, PLANK, 3)
    # the rain barrel at the corner, under the gutter's end
    for y in range(32, 40):
        for x in range(32, 37):
            k = 6 if x == 32 else 5 if x < 35 else 4 if x < 36 else 3
            p.shade(x, y, IRON, 3 + (x < 34)) if y in (33, 38) else p.shade(x, y, PLANK, k + max(-1, min(1, fleck(x, y, 149))) * (h(x, y) % 2))
    for x in range(33, 36):
        p.shade(x, 31, SHALLOW, 3)
        p.shade(x, 32, PLANK, 7)
    footing(p, 3, 53, 39, step=(13, 21))
    p.outline()
    p.ground_shadow(2, 54, 41, rows=2)
    return p.write("cottage")


def net_loft():
    """A boathouse with a net loft (44 x 56): a barn roof of shakes (a shallow upper slope over a steep lower one), a
    loft door in a dormer with a hoist beam and its rope, sea-greyed boards, wide braced doors over a plank slip, a
    red and white life ring, crates."""
    p = Plan(44, 56)
    shakes(p, 5, 7, 38, 15, inset=5, s=151)                       # the shallow upper slope, lit
    beam(p, 10, 33, 6, s=152, rows=1)
    shakes(p, 2, 16, 41, 29, inset=2, s=153)                      # the steep lower slope
    for x in range(2, 42):
        p.darken(x, 16, 1)
        for y in range(17, 30):
            if h(x, y, 154) % 5 == 0:
                p.darken(x, y, 1)
    for x in range(3, 41):
        p.shade(x, 15, SHAKE, 7 - (x > 37) - (h(x, 15) % 6 == 0))  # the bend between the two slopes
    for x in range(2, 42):
        p.shade(x, 30, PLANK, 6 + (x < 5) - (x > 39))
        p.shade(x, 31, PLANK, 2)
    # the loft dormer: weatherboard cheeks round a dark open door, a hoist beam over it, its rope and hook
    for k, y in enumerate(range(13, 18)):
        for x in range(21 - k, 23 + k):
            p.shade(x, y, SHAKE, 6 - (x > 21) + (y == 13) + fleck(x, y, 155) // 2)
    wbeams(p, 16, 27, 18, 29, s=156)
    for y in range(20, 30):
        for x in range(19, 25):
            p.shade(x, y, WEATHERED, 0 if y < 23 else 1)
    for y in range(20, 30):
        p.shade(18, y, PLANK, 5)
        p.shade(25, y, PLANK, 3)
    for (x, y, k) in ((20, 26, 3), (21, 26, 4), (22, 27, 3), (20, 28, 2), (23, 28, 2)):
        p.shade(x, y, ROPE, k)                                    # nets heaped inside
    for x in range(20, 30):
        p.shade(x, 17, PLANK, 7 - (x > 27))
        p.shade(x, 18, PLANK, 4)
    for y in range(19, 34):
        p.shade(28, y, ROPE, 3 + (y % 2))
    p.shade(28, 34, IRON, 5)
    p.shade(29, 34, IRON, 3)
    p.shade(28, 35, IRON, 4)
    # the walls: sea-greyed boards
    wbeams(p, 3, 40, 32, 50, s=157)
    for x in range(3, 41):
        p.darken(x, 32, 2)
        p.darken(x, 33, 1)
    for x in (3, 39):
        post(p, x, 32, 50, s=158)
    # the wide doors, braced, one standing ajar on the dark inside
    for y in range(36, 51):
        for x in range(11, 31):
            p.put(x, y, None)
    boards_v(p, 11, 36, 20, 50, pal=WEATHERED, s=159, width=2)
    boards_v(p, 23, 36, 30, 50, pal=WEATHERED, s=160, width=2)
    for y in range(36, 51):
        p.shade(21, y, WEATHERED, 0)
        p.shade(22, y, WEATHERED, 1 if y > 38 else 0)
    for x in range(11, 31):
        p.shade(x, 35, PLANK, 6 - (x > 28))
    for k in range(15):                                           # the braces, a Z on each door
        if k < 10:
            p.shade(11 + k, 49 - k, PLANK, 4)
            p.shade(23 + k * 8 // 10, 49 - k, PLANK, 4)
    for (dx0, dx1) in ((11, 20), (23, 30)):
        for x in range(dx0, dx1 + 1):
            p.shade(x, 38, PLANK, 5)
            p.shade(x, 47, PLANK, 5)
    # a small window, the life ring, crates at the foot
    glass(p, 5, 36, 7, 39, panes=False)
    for y in range(37, 44):
        for x in range(32, 39):
            d = math.hypot(x - 35, y - 40)
            if 1.4 < d <= 3.3:
                quarter = (x >= 35) == (y >= 40)
                p.shade(x, y, CLOTH if quarter else CANVAS, (6 if x < 35 else 4) if quarter else (5 if x < 35 else 3))
    for (cx, cy) in ((1, 45), (5, 45), (2, 40)):
        for y in range(cy, cy + 5):
            for x in range(cx, cx + 4):
                p.shade(x, y, PLANK, (7 if y == cy else 5 if x == cx else 3 if x == cx + 3 else 4) - (y == cy + 2))
    # the slip: planks down to where the boat goes in
    for y in range(51, 54):
        for x in range(10, 32):
            p.shade(x, y, PLANK, (7 if y == 51 else 5 if y == 52 else 3) - ((x - 10) % 5 == 0) + max(-1, min(0, fleck(x, y, 161))))
    footing(p, 2, 41, 51)
    p.outline()
    p.ground_shadow(1, 42, 54, rows=2)
    return p.write("net_loft")


# ==================================================================================================== 7. the shore's pieces
def boat():
    """A rowing boat pulled up on the sand (40 x 18), seen from above and in front: a pointed bow at the right, a
    square stern at the left, the gunwale's lit rim round a dark inside with ribs, two seats, the near side's strakes
    (each lit along its top) with a faded red stripe, and an oar resting across the seats."""
    p = Plan(40, 18)
    cy = 6
    half = {}
    for x in range(2, 38):
        u = (x - 2) / 35
        w = 4.6 * (1 - max(0, u - 0.55) / 0.45) ** 0.7 if u > 0.55 else 4.6 * min(1, 0.82 + u)
        half[x] = w
    for x, w in half.items():
        top, bot = round(cy - w), round(cy + w)
        side = max(1, round(4 * w / 4.6))
        for y in range(top, bot + side + 1):
            rel = (x - 2) / 35
            plane = 1 if rel < 0.2 else -1 if rel > 0.8 else 0
            if y == top or (y == top + 1 and w > 2):
                p.shade(x, y, PLANK, 7 + plane - (y > top))        # the far gunwale, lit
            elif y < bot:
                rib = (x - 4) % 4 == 0
                p.shade(x, y, PLANK, (2 if rib else 1) + (1 if y == top + 2 else 0) + plane + max(-1, min(1, fleck(x, y, 91))) * (h(x, y) % 2))
            elif y == bot:
                p.shade(x, y, PLANK, 7 + plane)                    # the near gunwale's lit top
            else:
                k = y - bot - 1
                if k == 1 and side >= 3:
                    p.shade(x, y, CLOTH, 3 + plane + (h(x, y) % 4 == 0))   # the stripe, faded
                else:
                    p.shade(x, y, PLANK, (5 if k % 2 == 0 else 4) - (k >= 3) + plane + max(-1, min(1, fleck(x, y, 92))) * (k % 2))
    for x in (2, 3):                                             # the square stern board
        for y in range(round(cy - half[x]), round(cy + half[x]) + 4):
            p.shade(x, y, PLANK, 6 if x == 2 else 4)
    for sx in (13, 25):                                          # two seats across
        for y in range(round(cy - half[sx]) + 1, round(cy + half[sx])):
            p.shade(sx, y, PLANK, 6); p.shade(sx + 1, y, PLANK, 5); p.shade(sx + 2, y, PLANK, 3)
    for k in range(22):                                          # the oar across the seats, its blade at the right
        x, y = 8 + k, 4 + k // 7
        p.shade(x, y, PLANK, 8 if k < 16 else 7); p.shade(x, y + 1, PLANK, 5 if k < 16 else 6)
    p.outline()
    p.ground_shadow(2, 38, 16, rows=2)
    return p.write("boat")


def fish_rack():
    """A fish-drying rack (40 x 30): two A-frames of poles, a crossbar, silver fish hung by their tails."""
    p = Plan(40, 30)
    for x0 in (3, 33):
        for k in range(19):
            p.shade(x0 + k // 4, 27 - k, PLANK, 6 - (k % 5 == 0))
            p.shade(x0 + 5 - k // 4, 27 - k, PLANK, 4 - (k % 6 == 0))
    for x in range(3, 39):
        p.shade(x, 9, PLANK, 7 - (x > 34) - (h(x, 9) % 7 == 0)); p.shade(x, 10, PLANK, 3)
    for i, x in enumerate(range(9, 33, 4)):
        drop = (0, 1, 0, 2, 1, 0)[i]                             # each hung at its own length
        p.shade(x + 1, 11, ROPE, 3); p.shade(x + 1, 12, ROPE, 2)
        if drop:
            p.shade(x + 1, 13, ROPE, 2)
        long = i % 3 == 1
        body = [(x + 1, 14), (x, 15), (x + 1, 15), (x + 2, 15), (x, 16), (x + 1, 16), (x + 2, 16), (x, 17), (x + 1, 17), (x + 2, 17)]
        body += [(x, 18), (x + 1, 18), (x + 2, 18)] if long else []
        body += [(x + 1, 18 + long), (x + 1, 19 + long)]
        for (bx, by) in ((x, 13), (x + 2, 13)):
            p.shade(bx, by + drop, IRON, 5)
        for (bx, by) in body:
            p.shade(bx, by + drop, IRON, (7 if bx == x else 6 if bx == x + 1 else 4) - (by > 17) + (h(bx, by, i) % 3 == 0) - (i % 2))
        p.shade(x + 1, 18 + long + drop, IRON, 2)
        if i % 2:
            p.shade(x + 1, 16 + drop, SHALLOW, 6)
    p.outline()
    p.ground_shadow(2, 38, 28, rows=2)
    return p.write("fish_rack")


def laundry():
    """A washing line between two posts (46 x 26): a sagging rope, a shirt, a sheet and small cloths in muted colours,
    each shaded down its folds."""
    p = Plan(46, 26)
    for x in (2, 42):
        for y in range(2, 24):
            p.shade(x, y, PLANK, 6 - (h(x, y) % 6 == 0)); p.shade(x + 1, y, PLANK, 3)
        p.shade(x, 1, PLANK, 7); p.shade(x + 1, 1, PLANK, 5)

    def sag(x):
        return 4 + round(3 * math.sin(math.pi * (x - 4) / 38))
    for x in range(4, 42):
        p.shade(x, sag(x), ROPE, 3 if x % 3 else 2)

    def cloth(x0, x1, depth, pal, top, s):
        for x in range(x0, x1 + 1):
            y0 = sag(x) + 1
            fold = (x - x0) % 3
            for y in range(y0, y0 + depth - (h(x, 0, s) % 2)):
                rel = (x - x0) / max(1, x1 - x0)
                k = top + (1 if rel < 0.25 else -1 if rel > 0.8 else 0) - (1 if fold == 2 else 0) - (1 if y > y0 + depth - 3 else 0)
                p.shade(x, y, pal, k + max(-1, min(1, fleck(x, y, s))) * (h(x, y, s) % 2))
        for x in range(x0, x1 + 1, 4):
            p.shade(x, sag(x), CANVAS, 6)                        # a peg
    cloth(7, 13, 8, CANVAS, 4, 101)                              # a shirt, off-white
    cloth(16, 27, 11, TEAL, 4, 102)                              # a sheet, faded teal
    cloth(30, 34, 6, CLOTH, 4, 103)                              # a small red cloth
    cloth(36, 39, 5, HAY, 5, 104)                                # a dish cloth, straw yellow
    p.outline()
    p.ground_shadow(2, 44, 24, rows=2)
    return p.write("laundry")


if __name__ == "__main__":
    for f in (tall_house, long_house, balcony_house, stilt_house, hill_house, tiny_hut, round_house, cottage, net_loft, boat, fish_rack, laundry):
        print(f.__name__, f(), "colours")
