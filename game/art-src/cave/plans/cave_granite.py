"""The cave mouth and the rocks on the hill above it, in the hill's own granite (the owner, 2026-11-28, of the first
redraw: "I still don't like the entrance redesign to the cave. The smoothness of the rocks just doesn't fit the style
that we had"; he picked option A of two, cave-mouth-redo-options.png in the side-session notes). The model is the
trail's own hillside (battle/terrain high.png, high_fill.png): its granite speckle (the hill tile's own pattern of short
light and dark dashes, copied tile for tile, not random), its crisp outline, the pale rim on the edges the light from
the top left catches, the dark blocky faces under its ledges. Writes:
- cave_mouth.txt (64 x 56): the hill's rock face, broken by ledges and cracks, round a doorway of cut stones: an arch
  of the ruins' warm stone (the pillars'), textured, with clear joints and a keystone carrying the glyph (row 15, where
  the trail's light falls on it); the dark going down, the steps fading, the cyan glow deep inside (row 41); roots and
  a little moss hanging from the arch; small tufts of the hill's grass; fallen granite and the soft shadow at its foot;
- hill_rocks.txt (32 x 24): two angular rocks of the same granite half sunk in the hilltop above it, a ledge and a
  crack on each, the hilltop's grass at their foot.
(They replace trail_redraw.py's smooth cave_mouth and hill_rocks.)
"""
import math
from pathlib import Path

PAL = {
    "K": "#16111e", "a": "#241c2c",  # the hill's outline, its darkest crevice
    "b": "#342a3c", "c": "#463a4e", "d": "#5a4c60", "e": "#706070", "f": "#8a7a86", "g": "#a8989e", "h": "#c8b8b4",
    "1": "#2c2630", "2": "#403840", "3": "#564c54", "4": "#6e6268", "5": "#887a7e", "6": "#a29496", "7": "#bcaeac",
    "8": "#d6c8c0",  # the ruins' warm cut stone (the pillars')
    "n": "#24442a", "m": "#33602e", "M": "#4a7c34", "N": "#6a9a40", "P": "#7db756",
    "r": "#3e2820", "R": "#6e4a30",
    "G": "#4f6f99", "C": "#86fcff",
    "x": "#07050c", "y": "#0e0a16", "z": "#1a1424",
    "s": "#140a266e",
}
RAMP = "bcdefgh"  # dark to light; the hill's ground is 'e' (index 3)
WARM = "12345678"  # the ruins' warm stone, dark to light
# the hill tile's own speckle (high_fill.png, tile 0): offsets from its ground tone
TEX = """aaaaabbbaaaaacaa
aaaaaaabdaddaadd
aaaaaaaadddddadd
aaaaabbadaaaaaaa
ccaaaaaadaaaaaaa
aaaaaaddaadddaaa
aaaaeaaacaaddaaa
aaaaffaaaaaaabbb
caaaddfbbbbcbbda
aaaddaabaabaaaaa
abbdaaaaaaddaadd
dddaaaaaaaaaaaea
aaaaaaadbbaaaeac
addabbadaaaaaccf
aaaaaabaaacaaaaa
aabbaabaddabbdaa""".split("\n")
OFF = {"a": 0, "b": 1, "d": -1, "c": -2, "e": 2, "f": -3}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def tex(x, y):
    return OFF[TEX[y % 16][x % 16]]


def stone(x, y, shade):
    return RAMP[max(0, min(6, 3 + shade + tex(x, y)))]


def cut(x, y, level):
    """The warm cut stone at `level` (0-7), with the hill's speckle softened to one step."""
    o = tex(x + 5, y + 3)
    return WARM[max(0, min(7, level + (1 if o > 0 else -1 if o < -1 else 0)))]


def inside_poly(x, y, poly):
    px, py = x + 0.5, y + 0.5
    n, c = len(poly), False
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
            c = not c
    return c


class Plan:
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
            if ch != ".":
                self.put(x0 + i, y, ch)

    def area(self, poly, bottom):
        return {(x, y) for y in range(bottom) for x in range(self.w) if inside_poly(x, y, poly)}

    def write(self, name):
        rows = ["".join(r) for r in self.g]
        used = {ch for r in rows for ch in r if ch != "."}
        out = [f"# {name} (planned: game/art-src/cave/plans/cave_granite.py)", f"SIZE {self.w} {self.h}"]
        out += [f"{k}={v}" for k, v in PAL.items() if k in used] + rows
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))


def granite(p, mask, shade_of):
    """Fill `mask` with the hill's speckled granite, shaded by `shade_of(x, y)`; then its edges: the outline outside, a
    pale rim where the light from the top left catches it, a darker edge low and right."""
    for (x, y) in mask:
        p.put(x, y, stone(x, y, shade_of(x, y)))
    for (x, y) in mask:
        up, left = (x, y - 1) not in mask, (x - 1, y) not in mask
        down, right = (x, y + 1) not in mask, (x + 1, y) not in mask
        if up:
            p.put(x, y, "h" if shade_of(x, y) >= 0 else "g")
        elif left:
            p.put(x, y, "g" if shade_of(x, y) >= -1 else "f")
        elif down or right:
            p.put(x, y, "c" if shade_of(x, y) >= -1 else "b")
    for (x, y) in mask:
        for dx, dy in N4:
            q = (x + dx, y + dy)
            if q not in mask and p.get(*q) == ".":
                p.put(q[0], q[1], "K")


def ledge(p, mask, pts, shade_of):
    """A ledge across the rock face (pts: its rim, left to right, stepping): the pale rim, then a dark face two pixels
    tall with blocky vertical strokes, as the hill's own cliff edges; a notch of outline here and there under it."""
    for (x, y) in pts:
        if (x, y) in mask:
            p.put(x, y, "h" if shade_of(x, y) >= 0 else "g")
        for k, (even, odd) in ((1, ("c", "b")), (2, ("b", "a"))):
            if (x, y + k) in mask:
                p.put(x, y + k, even if (x // 2) % 2 == 0 else odd)
        if (x, y + 3) in mask and x % 5 == 0:
            p.put(x, y + 3, "K")


def crack(p, mask, pts):
    """A crack down the rock (pts: its pixels, top to bottom): the outline colour, a soft lip on its left."""
    for (x, y) in pts:
        if (x, y) in mask:
            p.put(x, y, "K")
            if (x - 1, y) in mask and p.get(x - 1, y) != "K":
                p.put(x - 1, y, "f")


def seam(p, masks):
    """The dark crevice where rock masses meet."""
    for i, m in enumerate(masks):
        others = set().union(*[o for j, o in enumerate(masks) if j != i])
        for (x, y) in m:
            if any((x + dx, y + dy) in others for dx, dy in N4):
                p.put(x, y, "K")


def steps(x0, y0, x1, y1):
    """A stepped line from (x0, y0) to (x1, y1): runs of whole pixels, as the hill's ledges step."""
    out, n = [], max(abs(x1 - x0), 1)
    for i in range(n + 1):
        out.append((x0 + (x1 - x0) * i // n, round(y0 + (y1 - y0) * i / n)))
    return out


def tufts(p, spots):
    """Grass and moss tufts on top edges (the hill's own greens, small)."""
    for (x, y, kind) in spots:
        if kind == 1:
            p.put(x, y, "N"); p.put(x + 1, y - 1, "P"); p.put(x + 1, y, "M"); p.put(x + 2, y, "N")
        elif kind == 2:
            p.put(x, y, "M"); p.put(x, y - 1, "N"); p.put(x + 1, y, "m")
        else:
            p.put(x, y, "M"); p.put(x + 1, y, "N")


# ---------------------------------------------------------------- the cave mouth (64 x 56)
W, H, FOOT = 64, 56, 53  # FOOT: the outline's bottom row; the shadow below


def SHADE(x, y):
    """The light from the top left across the whole piece: 1 (lit) to -2 (deep shade)."""
    return max(-2, min(1, round(0.45 - 1.55 * x / 63 - 0.55 * (y - 4) / 48)))


def doorway(p, inside):
    """The way in: the dark going down, its walls, the steps fading, the cyan glow deep inside (row 41, x 32)."""
    for (x, y) in inside:
        p.put(x, y, "x")
    for (x, y) in inside:
        l1, r1 = (x - 1, y) not in inside, (x + 1, y) not in inside
        l2, r2 = (x - 2, y) not in inside, (x + 2, y) not in inside
        if l1 or r1 or (x, y - 1) not in inside:
            p.put(x, y, "z")
        elif l2 or r2 or (x, y - 2) not in inside:
            p.put(x, y, "y")
    for y, inset in ((44, 4), (47, 3), (50, 2)):  # the steps, nearer ones wider
        xs = [x for x in range(W) if (x, y) in inside]
        if xs:
            for x in range(min(xs) + inset, max(xs) - inset + 1):
                p.put(x, y, "z")
    p.run(40, 31, "GCG")
    p.run(41, 29, "GGCCCGG")
    p.run(42, 31, "GGG")


def glyph(p, cx, cy, groove):
    """The carved glyph (the trail's sign: a diamond ring round a bright core), cut into the keystone."""
    p.run(cy - 2, cx, "G")
    p.run(cy - 1, cx - 1, "GCG")
    p.run(cy, cx - 2, "GCaCG")
    p.run(cy + 1, cx - 1, "GCG")
    p.run(cy + 2, cx, "G")
    for (x, y) in ((cx, cy - 3), (cx - 3, cy), (cx + 3, cy), (cx, cy + 3)):
        p.put(x, y, groove)


def cave_mouth():
    p = Plan(W, H)
    rock = [(1, 52), (1, 36), (3, 34), (3, 30), (5, 28), (6, 24), (8, 22), (9, 19), (12, 17), (13, 14), (16, 12), (19, 11),
            (20, 8), (24, 6), (27, 6), (29, 4), (36, 4), (38, 5), (41, 5), (43, 8), (46, 10), (48, 13), (51, 14), (53, 17),
            (55, 19), (56, 23), (59, 25), (60, 29), (62, 31), (62, 52)]
    mask = p.area(rock, FOOT)
    cx, cy, ri, ro = 32, 29, 11, 15  # the arch: inner and outer radius about (32, 29)
    arch = {(x, y) for (x, y) in mask if y <= cy and ri < math.hypot(x - cx + 0.5, y - cy + 0.5) <= ro}
    jambs = {(x, y) for y in range(cy, FOOT) for x in list(range(17, 21)) + list(range(44, 48))}
    keystone = {(x, y) for y in range(11, 20) for x in range(29, 36)}
    arch -= keystone
    inside = {(x, y) for y in range(15, FOOT) for x in range(21, 44)
              if (y > cy or math.hypot(x - cx + 0.5, y - cy + 0.5) <= ri)}
    face = mask - arch - jambs - keystone - inside
    granite(p, face, SHADE)
    for pts in (steps(3, 31, 15, 29), steps(7, 22, 14, 20), steps(16, 13, 23, 10), steps(49, 23, 59, 27),
                steps(45, 12, 52, 15), steps(49, 38, 61, 40), steps(2, 43, 14, 41)):
        ledge(p, face, pts, SHADE)
    for pts in ([(10, y) for y in range(24, 29)], [(6, y) for y in range(33, 40)], [(13, y) for y in range(44, 50)],
                [(53, y) for y in range(28, 35)], [(57, y) for y in range(42, 49)], [(24, y) for y in range(10, 13)],
                [(41, y) for y in range(9, 13)]):
        crack(p, face, pts)
    # the cut stones: textured warm blocks, lit from the top left, with clear joints
    for (x, y) in arch:
        d = math.hypot(x - cx + 0.5, y - cy + 0.5)
        ang = math.degrees(math.atan2(cy - y - 0.5, x - cx + 0.5))
        lv = (5 if x < 32 else 3) + (2 if d > ro - 1 else -2 if d <= ri + 1 else 0)
        p.put(x, y, cut(x, y, lv))
        if any(abs(ang - a) < 4.0 for a in (18, 42, 138, 162)):
            p.put(x, y, "1")
    for (x, y) in jambs:
        course, row = (y - cy) // 6, (y - cy) % 6
        lv = (5 if x < 32 else 3) + (1 if row == 0 else 0) - (1 if x in (20, 44) else 0)
        p.put(x, y, cut(x, y, lv))
        if row == 5 or (row in (1, 2, 3, 4) and x == (18 if x < 32 else 45) + course % 2):
            p.put(x, y, "1")
    for (x, y) in keystone:
        lv = (6 if x < 32 else 4) + (1 if (x == 29 or y == 11) else -2 if (x == 35 or y == 19) else 0)
        p.put(x, y, cut(x, y, lv))
    for (x, y) in arch | jambs | keystone:
        for dx, dy in N4:
            q = (x + dx, y + dy)
            if q in face or (q not in mask and q not in inside and p.get(*q) == "."):
                p.put(q[0], q[1], "K")
    for y in range(10, 20):  # the keystone's own sides
        for x in (28, 36):
            if (x, y) in arch or (x, y) in face:
                p.put(x, y, "K")
    for x in range(28, 37):
        if (x, 10) in face or (x, 10) in arch:
            p.put(x, 10, "K")
    glyph(p, 32, 15, groove="2")
    doorway(p, inside)
    for (x, y0, n, ch) in ((24, 20, 4, "r"), (27, 18, 3, "R"), (37, 18, 5, "r"), (40, 20, 3, "R"), (34, 18, 2, "M")):
        for k in range(n):  # roots and a little moss hanging from the arch's lip
            if (x, y0 + k) in inside:
                p.put(x, y0 + k, ch)
    tufts(p, [(24, 6, 1), (32, 4, 2), (46, 10, 3), (11, 17, 1), (54, 18, 2), (4, 30, 3), (58, 25, 1)])
    for x in range(1, 63):  # the foot: the outline along the ground
        if p.get(x, FOOT - 1) != ".":
            p.put(x, FOOT, "K")
    for (sx, sy, w) in ((6, 50, 5), (52, 50, 6), (13, 51, 3)):  # fallen granite at the foot
        small = {(x, y) for y in range(sy, FOOT) for x in range(sx, sx + w) if not (y == sy and x in (sx, sx + w - 1))}
        granite(p, small, lambda x, y: 0)
    for x in range(3, 61):  # the soft shadow at the foot
        if p.get(x, FOOT) != ".":
            p.put(x, FOOT + 1, "s")
    for x in range(8, 56):
        p.put(x, FOOT + 2, "s")
    return p


# ---------------------------------------------------------------- the rocks on the hill (32 x 24)
def hill_rocks():
    p = Plan(32, 24)
    back = p.area([(13, 20), (13, 10), (15, 8), (17, 6), (21, 5), (25, 6), (27, 8), (29, 11), (30, 15), (29, 20)], 20)
    front = p.area([(3, 20), (3, 16), (4, 13), (7, 11), (11, 10), (15, 11), (17, 14), (18, 17), (17, 20)], 20)
    back -= front
    shade_b = lambda x, y: max(-2, min(1, round(0.2 - 1.6 * (x - 13) / 17 - 0.4 * (y - 5) / 15)))
    shade_f = lambda x, y: max(-2, min(1, round(0.7 - 1.6 * (x - 3) / 15 - 0.4 * (y - 10) / 10)))
    granite(p, back, shade_b)
    granite(p, front, shade_f)
    seam(p, [back, front])
    ledge(p, back, steps(24, 13, 29, 14), shade_b)
    ledge(p, front, steps(4, 16, 8, 15), shade_f)
    crack(p, back, [(21, y) for y in range(7, 10)])
    crack(p, front, [(14, y) for y in range(16, 19)])
    tufts(p, [(18, 6, 1), (8, 11, 2), (25, 6, 3)])
    # the hilltop's grass at their foot and the shadow, as the first drawing had them
    p.run(20, 2, "mMNMmmMNMmmMNMMmmNMMmmMNMmmM")
    p.run(21, 1, "nmMmnnmMmnnmMmmnnmMmnnmMmnnmn")
    p.run(22, 3, "s" * 26)
    p.run(23, 7, "s" * 18)
    for x in range(p.w):  # the outline meets the grass
        if p.get(x, 19) not in (".", "K") and p.get(x, 20) == ".":
            p.put(x, 20, "M")
    return p


if __name__ == "__main__":
    cave_mouth().write("cave_mouth")
    hill_rocks().write("hill_rocks")
    print("written")
