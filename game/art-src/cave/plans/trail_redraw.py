"""The Wellspring Trail's pieces, redrawn (the owner, 2026-11-28, of the first ones: "I really don't like how the
pillars look, the tall ones, and I also don't like how the entrance looks at all. Or the rock that's by the entrance
... They don't really fit the style, and they're not quite detailed enough"). Hand-designed pixel plans in the village
props' own ramps (battle/terrain prop_rock_big, prop_pillar, high.png: the same dark outline, the light from the top
left, the soft see-through shadow at the foot). Every part and every detail is placed on purpose at the coordinates
written here; nothing is random. Writes the plans the checks read (a letter may be #rrggbbaa: the shadow):
- pillar.txt (20 x 52): a weathered carved column for the ruins (and the cave): a capital with a top slab and a
  rounded moulding, a fluted shaft with a crack and a chipped edge, the carved glyph (a groove round a cyan inlay, 26
  px above the foot, where the cave's light falls on it), moss creeping up from a stepped base;
- waystone.txt, waystone_unlit.txt (16 x 32): a standing stone with a weathered top, lichen, a carved ring that glows
  cyan when lit, moss and stones at its foot;
(They replace trail_props.py's waystones and cave_props.py's pillar. The cave mouth and the rocks on the hill above it
were drawn here first, as smooth boulders; the owner didn't like them, and they are cave_granite.py's now.)
"""
from pathlib import Path

PAL = {
    # the village rocks' ramp (prop_rock_big, high.png), dark to light
    "K": "#120c18", "a": "#241c2c", "b": "#342a3c", "c": "#463a4e", "d": "#5a4c60", "e": "#706070", "f": "#8a7a86",
    "g": "#a8989e", "h": "#c8b8b4",
    # the village pillar's warm stone (prop_pillar), dark to light
    "1": "#2c2630", "2": "#403840", "3": "#564c54", "4": "#6e6268", "5": "#887a7e", "6": "#a29496", "7": "#bcaeac",
    "8": "#d6c8c0",
    # moss and grass (the village props' greens), dark to light
    "n": "#24442a", "m": "#33602e", "M": "#4a7c34", "N": "#6a9a40", "P": "#7db756",
    # roots
    "r": "#3e2820", "R": "#6e4a30",
    # the glyph: its groove, its inlay, the bright core
    "G": "#4f6f99", "C": "#86fcff", "W": "#e8ffff",
    # the dark inside the cave, deepest first
    "x": "#07050c", "y": "#0e0a16", "z": "#1a1424",
    # the shadow at the foot (see-through, as the village props')
    "s": "#140a266e",
}


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = ch

    def run(self, y, x0, s):
        """A run of letters along row y from x0 ('.' leaves a pixel as it is)."""
        for i, ch in enumerate(s):
            if ch != ".":
                self.put(x0 + i, y, ch)

    def pts(self, ch, pts):
        for (x, y) in pts:
            self.put(x, y, ch)

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else "."

    def write(self, name):
        rows = ["".join(r) for r in self.g]
        used = {ch for r in rows for ch in r if ch != "."}
        out = [f"# {name} (planned by hand: game/art-src/cave/plans/trail_redraw.py)", f"SIZE {self.w} {self.h}"]
        out += [f"{k}={v}" for k, v in PAL.items() if k in used]
        out += rows
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))


# ---------------------------------------------------------------- the pillar (20 x 52)
def pillar():
    p = Grid(20, 52)
    # the capital's slab: its top face (rows 1-3, pale, moss at its left), its front (rows 4-6), its shadowed edge (7)
    p.run(1, 2, "KKKKKKKKKKKKKKKK")
    p.run(2, 1, "K888888877777766K")
    p.run(3, 0, "K888887777776666655K")
    p.run(4, 0, "K777777666666555544K")
    p.run(5, 0, "K766666655555444433K")
    p.run(6, 0, "K655555544444333322K")
    p.run(7, 0, "K222222222222222221K")
    p.run(7, 19, "K")
    # the rounded moulding under it (rows 8-10), narrowing, its underside dark
    p.run(8, 1, "K87777666655544431K")
    p.run(9, 2, "K877766655544321K")
    p.run(10, 3, "K22222222222211K")
    # the necking ring (rows 11-12)
    p.run(11, 3, "K8778667654543K")
    p.run(12, 3, "K2112111111111K")
    # the fluted shaft (rows 13-41): pale on the left, in shade on the right; the flutes are the darker columns
    for y in range(13, 42):
        p.run(y, 3, "K787576465343K")
    # the bottom of the shaft a shade darker (the base's shadow on it)
    for y in (40, 41):
        p.run(y, 4, "676465354232")
    # the joints between the shaft's drums (rows 19-20 and 33-34): a dark seam, the drum below's pale lip
    for y in (19, 33):
        p.run(y, 4, "564354242121")
        p.run(y + 1, 4, "888687576454")
    # the crack: down from under the necking at x7, wandering right, a pale lip on its upper left
    crack = [(7, 13), (7, 14), (8, 15), (8, 16), (9, 17), (9, 18), (10, 19), (11, 20), (11, 21), (12, 22)]
    p.pts("1", crack)
    p.pts("8", [(6, 14), (7, 16), (8, 18), (9, 19), (10, 21)])
    # a chip out of the right edge (rows 29-31): the outline steps in
    p.run(29, 13, "331K")
    p.run(30, 12, "32K.")
    p.run(31, 13, "331K")
    p.put(16, 30, ".")
    # the carved glyph (rows 23-27, round x9): a groove round a cyan diamond, a dark heart
    p.pts("G", [(9, 23), (8, 24), (10, 24), (7, 25), (11, 25), (8, 26), (10, 26), (9, 27)])
    p.pts("C", [(9, 24), (8, 25), (10, 25), (9, 26)])
    p.put(9, 25, "1")
    # little pits of weathering
    p.pts("3", [(5, 33), (12, 16), (6, 20)])
    p.pts("8", [(4, 34), (11, 15)])
    # moss creeping up the shaft's left from the base, and lichen dots
    p.pts("M", [(4, 35), (4, 36), (5, 37), (4, 38), (5, 38), (6, 39), (4, 40), (5, 40), (6, 40), (7, 41)])
    p.pts("N", [(5, 36), (6, 38), (5, 39), (7, 40)])
    p.pts("m", [(4, 37), (4, 39), (4, 41), (5, 41), (6, 41)])
    p.pts("n", [(5, 42)])
    p.pts("N", [(10, 27 + 7), (14, 18)])  # (two lichen dots)
    # the base: a ring (rows 42-43), a step (44-45), the plinth (46-48), its foot (49)
    p.run(42, 2, "K8777766655544331K")
    p.run(43, 2, "K2222222222222221K")
    p.run(44, 1, "K88777766665554443K")
    p.run(45, 1, "K66666655555444432K")
    p.run(46, 0, "K88887777776666655K")
    p.run(47, 0, "K7777666666555554433K"[:20])
    p.run(48, 0, "K6666555555444443322K"[:20])
    p.run(49, 0, "KK111111111111111KK.")
    for y in (46, 47, 48):
        p.put(19, y, "K")
    # moss on the base's left and on the slab
    p.pts("M", [(3, 42), (2, 44), (3, 44), (2, 46), (1, 46), (3, 46)])
    p.pts("N", [(4, 42), (4, 44), (2, 45), (4, 46)])
    p.pts("m", [(3, 43), (2, 47), (1, 47), (1, 48), (3, 45)])
    p.pts("n", [(1, 49 - 1)])
    p.pts("M", [(2, 2), (3, 2), (2, 3), (1, 3), (3, 4)])
    p.pts("N", [(4, 2), (3, 3), (4, 3)])
    p.pts("m", [(1, 4), (2, 4), (1, 5)])
    p.pts("P", [(3, 1), (4, 1)])
    # moss hanging from the slab's left edge, over the moulding
    p.pts("M", [(1, 7), (2, 8), (2, 9)])
    p.pts("m", [(1, 6), (3, 10)])
    p.pts("N", [(1, 5)])
    # the shadow at its foot, to the right
    p.run(50, 2, "ssssssssssssssssss")
    p.run(51, 5, "ssssssssssssss")
    return p


# ---------------------------------------------------------------- the waystones (16 x 32), lit and unlit
def waystone(lit):
    w = Grid(16, 32)
    # the standing stone: a rounded weathered top (rows 2-5), straight sides down to its foot (row 27); pale on its left
    # where the light comes from, in shade on its right
    w.run(2, 5, "KKKKKK")
    w.run(3, 4, "KhhhggfK")
    w.run(4, 3, "KhhhgggfeK")
    w.run(5, 2, "KhhgggffedcK")
    for y in range(6, 27):
        w.run(y, 2, "KhggfffeedcK")
    w.run(27, 2, "KbbbbbbbbbbK")
    # a chip off its top right, and a crack down its face with a pale lip
    w.pts(".", [(11, 3), (12, 4)])
    w.pts("K", [(10, 3), (11, 4)])
    w.put(10, 4, "e")
    w.pts("a", [(9, 7), (9, 8), (10, 9), (10, 10), (9, 11)])
    w.pts("h", [(8, 7), (9, 9)])
    # the carved ring (round (7, 12), 20 px above the foot): a groove, lit cyan or dark
    ring = [(7, 9), (6, 10), (8, 10), (5, 11), (9, 11), (5, 12), (9, 12), (5, 13), (9, 13), (6, 14), (8, 14), (7, 15)]
    w.pts("C" if lit else "a", ring)
    w.pts("G" if lit else "c", [(7, 10), (6, 11), (8, 11), (6, 13), (8, 13), (7, 14)])
    w.put(7, 12, "W" if lit else "b")
    w.pts("G" if lit else "c", [(6, 12), (8, 12), (7, 11), (7, 13)])
    # two little carved marks under it
    w.pts("a", [(6, 18), (8, 18), (7, 20)])
    w.pts("C" if lit else "b", [(7, 18)])
    # lichen and moss: on its top, and up from its foot
    w.pts("N", [(6, 3), (5, 4), (11, 16)])
    w.pts("M", [(7, 3), (6, 4), (4, 22), (4, 23), (3, 24), (5, 24), (3, 25), (4, 25), (5, 25), (6, 26), (10, 25), (11, 24)])
    w.pts("m", [(4, 5), (3, 26), (4, 26), (5, 26), (11, 25), (11, 26), (10, 26)])
    w.pts("P", [(5, 23), (4, 21)])
    # stones at its foot and the shadow
    w.run(27, 0, "KffK")
    w.run(26, 0, ".KK")
    w.run(27, 12, "KeeK")
    w.run(26, 13, "KK")
    w.run(28, 0, "KKKKKKKKKKKKKKKK")
    w.run(29, 1, "ssssssssssssss")
    w.run(30, 4, "ssssssssss")
    return w


if __name__ == "__main__":
    pillar().write("pillar")
    waystone(True).write("waystone")
    waystone(False).write("waystone_unlit")
    print("written")
