"""The four battle break strips (prototype `breakable_props`): a prop an attack broke bursts into its bits.
Brief: side-session-notes art-brief-breaks-and-village-gate.md section 1, via the asset chat (2026-12-12).

One generic strip per family (and a pink crystal strip for the grotto's pink crystal), 6 frames of 48 x 48 in one row, played over 0.45 s: 1 the shape cracks, 2-4 it bursts
outward, 5-6 the bits settle and fade to almost nothing (the decals already on the ground keep the rubble).
The burst's foot is the bottom centre of each frame (x 24, solids rest on row 46, their outline on row 47).

Each frame is laid out here by hand as a list of pieces at chosen spots:
  chunk  - a solid bit (rock chunk, wood piece, leaf clump, crystal shard): its own 1 px #2e222f outline ring, shaded
           from its ramp lit from the top left (up-left rim lightest, down-right rim darkest, lower third darker);
  stick  - a splinter or stalk, a 1 px line with its own outline;
  puff   - dust, no outline (like the foes' steam), a sparse ring of light greys;
  glint  - the crystal's flash, no outline.
Order: puffs behind, then chunks back to front (a front chunk's ring cuts the one behind), then glints.
Writes plans/breaks/break_<family>_<n>.txt (same format as the foes' plans), which the Aseprite drawing through the MCP
must match pixel for pixel, and preview/breaks.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/breaks_v2.py
"""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from foes_v2 import R64, OUT  # noqa: E402  (the palette and the outline colour)

S = 48
STONE = "3e3546 625565 7f708a 9babb2"          # darkest rim, lower third, body, lit rim
WOOD = "4c3e24 694f62 966c6c ab947a"
LEAF = "165a4c 547e64 1ebc73 91db69"
GEM = "4d65b4 4d9be6 8fd3ff ffffff"
GEM_LIT = "4d9be6 8fd3ff 8fd3ff ffffff"         # the shards on the ground: pale bodies, white edges (owner, decision 7)
SHARD = ("8fd3ff", "ffffff", "4d9be6", "4d65b4")  # big shards: fill, lit top-left edge, shaded edge, one deep pixel
PINK = "905ea9 a884f3 eaaded ffffff"             # the grotto's pink crystal (prop_crystal_pink) in Resurrect 64
PINK_SHARD = ("eaaded", "ffffff", "a884f3", "905ea9")
DUST = ("c7dcd0", "9babb2")                    # inner, outer
WDUST = ("c7dcd0", "ab947a")


def blob(cx, cy, w, h, p=1.7, cut=None):
    """A rounded (p 2) to faceted (p < 2) or boxy (p > 2) mask, w x h, centred on (cx, cy). cut: corner to clip."""
    x0, y0 = cx - w // 2, cy - h // 2
    m = set()
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            dx = abs((x + 0.5 - (x0 + w / 2)) / (w / 2))
            dy = abs((y + 0.5 - (y0 + h / 2)) / (h / 2))
            if dx ** p + dy ** p <= 1.0:
                m.add((x, y))
    if cut:
        k, corner = cut
        for (x, y) in list(m):
            ux, uy = x - x0, y - y0
            if corner == "tl" and ux + uy < k: m.discard((x, y))
            if corner == "tr" and (w - 1 - ux) + uy < k: m.discard((x, y))
            if corner == "bl" and ux + (h - 1 - uy) < k: m.discard((x, y))
            if corner == "br" and (w - 1 - ux) + (h - 1 - uy) < k: m.discard((x, y))
    return m


def poly(pts):
    """Pixels whose centres fall inside the polygon pts (x, y)."""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    m = set()
    for y in range(min(ys), max(ys) + 1):
        for x in range(min(xs), max(xs) + 1):
            px, py, inside = x + 0.5, y + 0.5, False
            for i in range(len(pts)):
                (ax, ay), (bx, by) = pts[i], pts[i - 1]
                if (ay > py) != (by > py) and px < (bx - ax) * (py - ay) / (by - ay) + ax:
                    inside = not inside
            if inside:
                m.add((x, y))
    return m


def shard(cx, cy, s, d="u"):
    """A small crystal shard, a triangle of size s pointing d (u, d, l, r, ul, ur)."""
    tri = {"u": [(-s, s), (0, -s - 1), (s + 1, s)], "d": [(-s, -s), (s + 1, -s), (0, s + 1)],
           "l": [(s, -s), (s, s + 1), (-s - 1, 0)], "r": [(-s, -s), (s + 1, 0), (-s, s + 1)],
           "ul": [(-s, -s), (s + 1, 0), (0, s + 1)], "ur": [(s + 1, -s), (0, s + 1), (-s, 0)]}[d]
    return poly([(cx + a, cy + b) for a, b in tri])


def line_px(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0))
    return [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)]


def h(x, y):
    return ((x * 73856093) ^ (y * 19349663) ^ 0x5bd1) % 100


class F:
    def __init__(self):
        self.g = {}

    def put(self, x, y, c):
        assert 0 <= x < S and 0 <= y < S, (x, y)
        self.g[(x, y)] = "#" + c

    def ring(self, m):
        for (x, y) in m:
            for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if n not in m:
                    self.put(*n, OUT[1:])

    def chunk(self, m, ramp, facet=False):
        r = ramp.split()
        self.ring(m)
        ys = [y for _, y in m]
        cxs = sorted(x for x, _ in m)
        mid_x = (cxs[0] + cxs[-1]) / 2
        low = min(ys) + (max(ys) - min(ys) + 1) * 2 / 3
        for (x, y) in m:
            if facet:                                              # a crystal: lit left face, shaded right face
                if (x - 1, y) not in m or (x, y - 1) not in m and x <= mid_x: c = r[3]
                elif (x + 1, y) not in m or (x, y + 1) not in m: c = r[0]
                elif x <= mid_x: c = r[2]
                else: c = r[1]
            elif (x - 1, y) not in m or (x, y - 1) not in m: c = r[3]
            elif (x + 1, y) not in m or (x, y + 1) not in m: c = r[0]
            elif y >= low: c = r[1]
            else: c = r[2]
            self.put(x, y, c)

    def crack(self, pts, c=OUT[1:]):
        for a, b in zip(pts, pts[1:]):
            for p in line_px(a, b):
                self.put(*p, c)

    def stick(self, a, b, ramp):
        r = ramp.split()
        px = line_px(a, b)
        self.ring(set(px))
        for i, p in enumerate(px):
            self.put(*p, r[3] if i < len(px) / 2 else r[2])

    def puff(self, cx, cy, r0, r1, dens, cols=DUST):
        for y in range(max(1, cy - r1), min(46, cy + r1) + 1):
            for x in range(max(1, cx - r1), min(46, cx + r1) + 1):
                d = ((x - cx) ** 2 + ((y - cy) * 1.6) ** 2) ** 0.5   # flattened: dust hugs the ground
                if r0 <= d <= r1 and h(x, y) < dens:
                    self.put(x, y, cols[0] if d < (r0 + r1) / 2 else cols[1])

    def shard(self, m, cols):
        """A big shard that reads at 1x: outline, a 1 px white edge top-left, a light fill, the bottom-right edge
        shaded and only its lowest right pixel deep."""
        fill, lit, shade, deep = cols
        self.ring(m)
        for (x, y) in m:
            if (x - 1, y) not in m or (x, y - 1) not in m: c = lit
            elif (x + 1, y) not in m or (x, y + 1) not in m: c = shade
            else: c = fill
            self.put(x, y, c)
        x, y = max(m, key=lambda q: (q[0] + q[1], q[1]))
        if self.g[(x, y)] != "#" + lit:
            self.put(x, y, deep)

    def glint(self, cx, cy, arm, tip="8fd3ff"):
        self.put(cx, cy, "ffffff")
        for i in range(1, arm + 1):
            c = "ffffff" if i < arm else tip
            for dx, dy in ((i, 0), (-i, 0), (0, i), (0, -i)):
                self.put(cx + dx, cy + dy, c)
        if arm >= 3:
            for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                self.put(cx + dx, cy + dy, tip)

    def sparkle(self, x, y):
        self.put(x, y, "ffffff")


# ---- stone: cracks, splits into four, the chunks tumble and settle, dust ----
def stone():
    fs = []
    f = F()                                                        # 1 a boulder cracks
    f.puff(24, 45, 13, 15, 22)
    f.chunk(blob(24, 39, 24, 15, 1.7), STONE)
    f.crack([(25, 32), (23, 35), (26, 38), (24, 41), (25, 44)])
    f.crack([(26, 38), (30, 39)])
    fs.append(f)
    f = F()                                                        # 2 it splits
    f.puff(24, 44, 9, 14, 30)
    for m in (blob(18, 34, 10, 8, 1.3, (3, "tr")), blob(31, 33, 10, 8, 1.3, (3, "tl")),
              blob(17, 43, 10, 7, 1.3), blob(31, 43, 10, 7, 1.3, (2, "bl"))):
        f.chunk(m, STONE)
    fs.append(f)
    f = F()                                                        # 3 the chunks fly
    f.puff(24, 42, 4, 13, 34)
    for m in (blob(12, 26, 9, 8, 1.3, (3, "br")), blob(36, 24, 9, 8, 1.3, (3, "bl")), blob(8, 38, 8, 7, 1.3),
              blob(40, 37, 8, 7, 1.3, (2, "tr")), blob(21, 18, 4, 4, 1.3), blob(29, 16, 5, 4, 1.3),
              blob(24, 30, 5, 4, 1.3)):
        f.chunk(m, STONE)
    fs.append(f)
    f = F()                                                        # 4 they fall
    f.puff(24, 43, 7, 16, 22)
    for m in (blob(9, 33, 8, 7, 1.3, (2, "tl")), blob(39, 31, 8, 7, 1.3, (2, "tr")), blob(6, 43, 7, 6, 1.3),
              blob(42, 43, 7, 6, 1.3), blob(16, 29, 4, 3, 1.3), blob(32, 27, 4, 3, 1.3), blob(24, 41, 5, 4, 1.3)):
        f.chunk(m, STONE)
    fs.append(f)
    f = F()                                                        # 5 settled, smaller
    f.puff(24, 44, 11, 18, 10)
    for m in (blob(8, 44, 6, 4, 1.3), blob(40, 44, 6, 4, 1.3), blob(17, 45, 4, 3, 1.3), blob(31, 45, 4, 3, 1.3),
              blob(24, 45, 5, 3, 1.3)):
        f.chunk(m, STONE)
    fs.append(f)
    f = F()                                                        # 6 almost nothing
    f.puff(24, 44, 14, 19, 5)
    f.chunk(blob(9, 45, 3, 2, 2), STONE)
    f.chunk(blob(39, 45, 3, 2, 2), STONE)
    fs.append(f)
    return fs


# ---- wood: the trunk snaps, the top breaks into splinters and leaves, the stump lingers, gone ----
def leaf(f, cx, cy):
    f.chunk(blob(cx, cy, 4, 3, 1.25), LEAF)


def wood():
    fs = []
    f = F()                                                        # 1 a trunk cracks
    f.chunk(blob(24, 37, 10, 18, 4.0) | blob(24, 44, 14, 5, 2.0), WOOD)
    for x, y0, y1 in ((22, 31, 34), (27, 30, 32), (25, 40, 42), (21, 39, 42)):   # bark grain
        for y in range(y0, y1 + 1):
            f.put(x, y, "694f62")
    f.crack([(19, 35), (21, 36), (23, 34), (25, 36), (27, 35), (28, 36)])
    leaf(f, 20, 25)
    leaf(f, 28, 24)
    fs.append(f)
    f = F()                                                        # 2 it snaps
    f.puff(24, 45, 10, 13, 26, WDUST)
    f.chunk(blob(24, 42, 8, 9, 3.0, (2, "tr")), WOOD)
    f.chunk(poly([(21, 25), (28, 22), (32, 33), (25, 36)]), WOOD)
    f.stick((18, 36), (15, 33), WOOD)
    f.stick((31, 39), (35, 37), WOOD)
    leaf(f, 17, 24)
    leaf(f, 33, 19)
    fs.append(f)
    f = F()                                                        # 3 splinters and leaves fly
    f.puff(24, 40, 4, 11, 30, WDUST)
    f.chunk(blob(24, 43, 8, 7, 3.0, (2, "tl")), WOOD)
    f.chunk(blob(14, 24, 7, 4, 2.5), WOOD)
    f.chunk(blob(35, 22, 7, 4, 2.5), WOOD)
    for a, b in (((10, 33), (6, 30)), ((38, 32), (42, 29)), ((20, 17), (18, 13)), ((29, 16), (31, 12))):
        f.stick(a, b, WOOD)
    for p in ((8, 21), (41, 17), (25, 10), (17, 30), (33, 29)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 4 the bits fall, the stump stays
    f.puff(24, 43, 8, 15, 16, WDUST)
    f.chunk(blob(24, 44, 8, 5, 3.0, (2, "tr")), WOOD)
    f.chunk(blob(12, 34, 6, 4, 2.5), WOOD)
    f.chunk(blob(37, 33, 6, 4, 2.5), WOOD)
    for a, b in (((5, 41), (9, 39)), ((39, 41), (43, 38)), ((19, 26), (17, 23)), ((30, 25), (32, 22))):
        f.stick(a, b, WOOD)
    for p in ((6, 28), (42, 25), (22, 18), (28, 20), (15, 40), (33, 40)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 5 down on the ground
    f.puff(24, 44, 12, 18, 7, WDUST)
    f.chunk(blob(24, 45, 7, 3, 3.0), WOOD)
    f.stick((8, 45), (12, 45), WOOD)
    f.stick((36, 45), (40, 44), WOOD)
    for p in ((7, 39), (41, 37), (19, 33), (30, 35)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 6 almost nothing
    leaf(f, 12, 44)
    leaf(f, 37, 43)
    fs.append(f)
    return fs


# ---- plant: leaves and stalks burst outward and drift down ----
def plant():
    fs = []
    f = F()                                                        # 1 a bush shudders and tears
    f.chunk(blob(17, 41, 13, 11, 2.0) | blob(31, 41, 13, 11, 2.0) | blob(24, 36, 13, 12, 2.0), LEAF)
    for x, y in ((20, 34), (24, 33), (15, 39), (29, 38), (21, 41), (26, 42), (33, 41), (18, 44)):
        f.put(x, y, "91db69")
    f.crack([(24, 37), (23, 40), (25, 44)], "165a4c")
    leaf(f, 11, 33)
    leaf(f, 37, 32)
    fs.append(f)
    f = F()                                                        # 2 it bursts into clumps
    f.chunk(blob(16, 41, 10, 9, 1.3), LEAF)
    f.chunk(blob(32, 41, 10, 9, 1.3), LEAF)
    f.chunk(blob(24, 31, 10, 7, 1.3), LEAF)
    f.stick((11, 35), (8, 31), LEAF)
    f.stick((37, 34), (40, 30), LEAF)
    leaf(f, 7, 26)
    leaf(f, 41, 25)
    fs.append(f)
    f = F()                                                        # 3 leaves and stalks scatter
    f.chunk(blob(12, 30, 7, 6, 1.3), LEAF)
    f.chunk(blob(36, 29, 7, 6, 1.3), LEAF)
    f.chunk(blob(24, 20, 7, 5, 1.3), LEAF)
    for a, b in (((8, 40), (5, 36)), ((40, 40), (43, 36)), ((18, 27), (16, 23)), ((30, 26), (32, 22))):
        f.stick(a, b, LEAF)
    for p in ((6, 21), (42, 19), (16, 13), (32, 11), (24, 30), (14, 40), (34, 41), (24, 7)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 4 they drift down
    f.chunk(blob(10, 38, 5, 4, 1.3), LEAF)
    f.chunk(blob(38, 37, 5, 4, 1.3), LEAF)
    f.chunk(blob(24, 30, 5, 4, 1.3), LEAF)
    for a, b in (((4, 44), (8, 42)), ((40, 44), (44, 42)), ((17, 35), (15, 32)), ((31, 34), (33, 31))):
        f.stick(a, b, LEAF)
    for p in ((5, 30), (43, 28), (15, 22), (33, 20), (21, 40), (27, 44)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 5 low
    f.stick((8, 45), (12, 45), LEAF)
    f.stick((36, 45), (40, 45), LEAF)
    for p in ((6, 40), (42, 38), (16, 34), (32, 32), (24, 44)):
        leaf(f, *p)
    fs.append(f)
    f = F()                                                        # 6 almost nothing
    leaf(f, 14, 44)
    leaf(f, 35, 42)
    fs.append(f)
    return fs


# ---- crystal: cracks with light, shatters into a few big shards with a short glint ----
# One layout for both crystals: the blue (break_crystal) and the grotto's pink (break_crystal_pink, asset chat
# 2026-12-12). Frames 3-6 use fewer, bigger shards (about twice the old area) so they read at 1x on a phone.
def crystal(body=GEM, cols=SHARD):
    tip = cols[0]
    fs = []
    f = F()                                                        # 1 a crystal cracks, light leaks
    f.chunk(poly([(13, 46), (13, 39), (16, 35), (19, 39), (19, 46)]), body, facet=True)
    f.chunk(poly([(20, 46), (20, 30), (24, 22), (29, 30), (29, 46)]), body, facet=True)
    f.crack([(25, 27), (23, 32), (26, 37), (23, 42)], "ffffff")
    fs.append(f)
    f = F()                                                        # 2 it splits, a glint at the heart
    f.chunk(poly([(11, 46), (11, 40), (14, 36), (17, 40), (17, 46)]), body, facet=True)
    f.chunk(poly([(18, 45), (18, 30), (22, 21), (23, 45)]), body, facet=True)
    f.chunk(poly([(27, 46), (27, 22), (32, 31), (32, 46)]), body, facet=True)
    f.glint(25, 34, 3, tip)
    fs.append(f)
    f = F()                                                        # 3 five big shards burst, the big glint
    for c in ((10, 27, 4, "ul"), (38, 25, 4, "ur"), (17, 13, 3, "u"), (32, 12, 3, "u"), (7, 39, 3, "l"),
              (41, 38, 3, "r")):
        f.shard(shard(*c), cols)
    f.glint(24, 34, 5, tip)
    fs.append(f)
    f = F()                                                        # 4 they fall, the glint shrinks
    for c in ((8, 34, 4, "l"), (40, 33, 4, "r"), (16, 25, 3, "d"), (33, 23, 3, "d"), (24, 17, 3, "d")):
        f.shard(shard(*c), cols)
    f.glint(24, 40, 2, tip)
    fs.append(f)
    f = F()                                                        # 5 four shards on the ground, sparkles
    for c in ((8, 42, 2, "u"), (40, 42, 2, "u"), (18, 43, 2, "u"), (30, 43, 2, "u")):
        f.shard(shard(*c), cols)
    for p in ((14, 35), (34, 34), (24, 31)):
        f.sparkle(*p)
    f.glint(24, 41, 1, tip)
    fs.append(f)
    f = F()                                                        # 6 almost nothing: one shard, its glint
    f.sparkle(13, 38)
    f.sparkle(35, 37)
    f.shard(shard(24, 43, 2, "u"), cols)
    f.glint(24, 37, 1, tip)
    fs.append(f)
    return fs


def write(fam, i, f):
    cols = sorted(set(f.g.values()))
    for c in cols:
        assert c[1:] in R64, (fam, i, c)
    for (x, y), c in f.g.items():                                  # nothing but outline/effects on the frame edge
        if x in (0, S - 1) or y in (0, S - 1):
            assert c == OUT, (fam, i, x, y, c)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    pal = {c: letters[k] for k, c in enumerate(cols)}
    rows = ["".join(pal.get(f.g.get((x, y)), ".") for x in range(S)) for y in range(S)]
    lines = [f"# Break {fam} {i} (48x48, foot at bottom centre)", f"SIZE {S} {S}"]
    lines += [f"{l}={c}" for c, l in pal.items()] + rows
    out = HERE / "plans" / "breaks"
    out.mkdir(parents=True, exist_ok=True)
    (out / f"break_{fam}_{i}.txt").write_text("\n".join(lines) + "\n", newline="\n")
    clumps = sum(1 for (x, y) in f.g if all(f.g.get(p) == OUT for p in ((x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1))))
    return len(f.g), clumps


def main():
    from PIL import Image
    fams = {"stone": stone(), "wood": wood(), "plant": plant(), "crystal": crystal(), "crystal_pink": crystal(PINK, PINK_SHARD)}
    sheet = Image.new("RGBA", (S * 6 * 6, S * 5 * 6), (90, 120, 80, 255))
    for r, (fam, fs) in enumerate(fams.items()):
        for i, f in enumerate(fs, 1):
            n, clumps = write(fam, i, f)
            print(f"{fam} {i}: {n} px, 2x2 outline clumps {clumps}")
            for (x, y), c in f.g.items():
                rgb = tuple(int(c[k:k + 2], 16) for k in (1, 3, 5))
                for dy in range(6):
                    for dx in range(6):
                        sheet.putpixel(((i - 1) * S * 6 + x * 6 + dx, r * S * 6 + y * 6 + dy), rgb + (255,))
    (HERE / "preview").mkdir(exist_ok=True)
    sheet.save(HERE / "preview" / "breaks.png")


if __name__ == "__main__":
    main()
