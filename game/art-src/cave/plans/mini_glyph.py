"""A dialect's mini glyph (the owner, 2026-11-28: "for Arabic, maybe they should get little mini glyphs as well for
each dialect"), 14 x 20, two frames: a hand-designed pixel plan (each pixel placed on purpose; nothing random). Writes
mini_glyph_f1.txt (unlit) and mini_glyph_f2.txt (lit), the plans grid.py reads.

A small standing stone like the Wellspring Glyph's (its palette), lit from the upper left: a rounded, slightly lopsided
cap, a darker side face on the right, a chisel line, its shadow on the cave floor. On its face the Wellspring's sign in
little: a ring round a diamond. Unlit, the sign is only carved (dark grooves); lit, it glows cyan with a white heart
and a soft blue halo on the stone round it. Five stand round the Wellspring, one per Arabic dialect course.
"""
from pathlib import Path

W, H = 14, 20
PAL = {"K": "#120c18", "2": "#2e2a40", "3": "#3e3a52", "4": "#524c66", "5": "#6a6280", "6": "#847c98", "7": "#a8a0b8",
       "8": "#c4bcd4", "S": "#16111e", "L": "#5f86b8", "C": "#86fcff", "W": "#e8ffff"}
# the stone's outline span per row (left, right), hand-set: a rough menhir, its top slanting down to the right, tapering
# up from a wider foot (not a rounded slab: no gravestone look)
SPAN = {1: (5, 7), 2: (4, 8), 3: (4, 9), 4: (3, 9), 5: (3, 10)}
SPAN.update({y: (3, 10) for y in range(6, 9)})
SPAN.update({y: (2, 10) for y in range(9, 13)})
SPAN.update({y: (2, 11) for y in range(13, 16)})
SPAN.update({16: (1, 11), 17: (1, 12)})
SIDE = 9  # the side face starts here (columns SIDE..right-1 are in shade)


def base():
    g = [["."] * W for _ in range(H)]
    for y, (l, r) in SPAN.items():
        for x in range(l, r + 1):
            if x in (l, r) or y == 1 or y == 17:
                ch = "K"
            elif y == 2 or (y <= 4 and x == l + 1):
                ch = "8" if x < 7 else "7"   # the cap's lit rim
            elif x >= SIDE:
                ch = "4" if x < r - 1 else "3"  # the side face
            elif x <= l + 1:
                ch = "7"                      # the lit left edge
            else:
                ch = "6" if y < 9 else "5"    # the face, darker lower down
            g[y][x] = ch
    for x in range(2, 13):                    # its shadow on the floor
        g[18][x] = "S"
    for (x, y, ch) in ((8, 12, "4"), (8, 13, "4"), (7, 14, "4"), (3, 15, "4"), (6, 1, "K"), (5, 2, "7")):
        g[y][x] = ch                          # a chisel line, a chip, a notch in the rough top
    for (x, y, ch) in ((12, 15, "K"), (12, 16, "C"), (13, 16, "K"), (11, 16, "L")):
        g[y][x] = ch                          # a tiny crystal at its foot, as the Wellspring has
    return g


RING = [(5, 6), (6, 6), (7, 6), (4, 7), (8, 7), (4, 8), (8, 8), (4, 9), (8, 9), (5, 10), (6, 10), (7, 10)]
HEART = [(6, 7), (5, 8), (6, 8), (7, 8), (6, 9)]
HALO = [(3, 8), (6, 5), (6, 11), (3, 7), (9, 8)]
INSIDE = [(5, 7), (7, 7), (5, 9), (7, 9)]  # between the ring and the diamond: the carved disc's floor


def frame(lit):
    g = base()
    for (x, y) in INSIDE:
        g[y][x] = "L" if lit else "4"  # (unlit, a shade darker than the face: one carved disc, never four holes)
    for (x, y) in RING:
        g[y][x] = "C" if lit else "3"
    for (x, y) in HEART:
        g[y][x] = ("W" if (x, y) == (6, 8) else "C") if lit else "2"
    if lit:
        for (x, y) in HALO:
            g[y][x] = "L"
    return g


def write(name, grid):
    lines = [f"# {name} (planned by hand: game/art-src/cave/plans/mini_glyph.py)", f"SIZE {W} {H}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in grid]
    Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)


if __name__ == "__main__":
    write("mini_glyph_f1", frame(False))
    write("mini_glyph_f2", frame(True))
    print("ok")
