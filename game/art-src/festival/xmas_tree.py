"""The village's Christmas tree for the winter festival: web/game-art/festival/xmas_tree.png, 144 x 80 = three 48 x 80
frames side by side (the plain one first, then two with the lights twinkling; the game adds the glow at night).

Everything here is typed by hand: each row of the tree as runs of colour ("h5" = five light-green pixels), then the
garlands, baubles and bulbs pixel by pixel. This script only spells the runs out, checks them and writes the plan
(plans/xmas_tree.txt) that is drawn in Aseprite through the MCP. Resurrect 64 colours, light from the top left, a
1 px outline outside only.

A fir in three tiers under a gold star, a bead garland swagged over each tier, red, blue and gold baubles, two sets
of bulbs, in a wooden tub with gold bands, a present on each side. It sits at the right-hand edge of the square
between the bread stall and the tavern, foot at the bottom middle; 48 wide so it doesn't cover the baker.
"""
import re
from pathlib import Path

W, H, FRAMES = 48, 80, 3
PAL = {
    "O": "#2e222f",                                              # outline
    "G": "#165a4c", "g": "#239063", "h": "#1ebc73", "H": "#91db69",  # fir, dark to lit
    "w": "#ffffff", "s": "#c7dcd0",                              # snow, ribbon
    "Y": "#f9c22b", "y": "#fbff86", "j": "#f79617",              # gold: star, garland, bands
    "R": "#e83b3b", "r": "#ae2334",                              # red bauble
    "B": "#4d9be6", "b": "#4d65b4",                              # blue bauble
    "u": "#cd683d", "T": "#9e4539", "t": "#6e2727", "k": "#4c3e24",  # wood, soil
    "P": "#f04f78", "p": "#c32454",                              # pink present
    "C": "#0eaf9b", "c": "#0b8a8f",                              # teal present
    "_": "#2e222f6e",                                            # soft shadow
}
# The two sets of bulbs: unlit, then lit in their own frame (set 1 in frame 2, set 2 in frame 3).
BULB_OFF = {"1": "#ae2334", "2": "#0b8a8f"}
BULB_ON = {"1": "#fbff86", "2": "#8ff8e2"}

# y: [(x, runs), ...]. "." in the runs is see-through.
ROWS = {
    # the star
    0: [(23, "O2")], 1: [(22, "O y Y O")], 2: [(22, "O y Y O")],
    3: [(18, "O4 y2 Y j O4")], 4: [(18, "O y5 Y2 j3 O")], 5: [(18, "O4 y Y j2 O4")],
    6: [(22, "O Y j O")], 7: [(22, "O j2 O")],
    # top tier
    8: [(22, "O H g O")], 9: [(21, "O H h g G O")], 10: [(21, "O h2 g G O")],
    11: [(20, "O H h2 g G2 O")], 12: [(20, "O h3 g G2 O")], 13: [(19, "O H h3 g2 G2 O")],
    14: [(18, "O H h4 g3 G2 O")], 15: [(18, "O h5 g3 G2 O")], 16: [(17, "O H h5 g4 G2 O")],
    17: [(16, "O H h5 g5 G3 O")], 18: [(15, "O H h6 g5 G4 O")], 19: [(14, "O h7 g6 G5 O")],
    20: [(11, "O3 h3 G h3 g2 G g3 G g2 G4 O3")],                  # its last row; the middle tier's top edge
    21: [(10, "O H h G h2 g G2 h g2 G2 g3 G2 g2 G4 g G O")],      # its tufts over the middle tier
    # middle tier
    22: [(10, "O H h3 g G4 g2 G3 g G4 g G4 G2 O")], 23: [(9, "O H h5 g4 G2 g5 G4 g3 G4 O")],
    24: [(9, "O h6 g3 G2 g6 G11 O")], 25: [(9, "O H h7 g10 G10 O")], 26: [(9, "O h8 g10 G10 O")],
    27: [(8, "O H h8 g11 G10 O")], 28: [(8, "O h9 g11 G10 O")], 29: [(8, "O H h9 g10 G10 O")],
    30: [(8, "O h9 g12 G9 O")], 31: [(7, "O H h10 g11 G10 O")], 32: [(7, "O h11 g11 G10 O")],
    33: [(7, "O H h10 g12 G9 O")], 34: [(7, "O h11 g11 G10 O")], 35: [(7, "O H h11 g11 G9 O")],
    36: [(6, "O H h11 g12 G10 O")], 37: [(6, "O h12 g12 G10 O")], 38: [(6, "O H h11 g13 G9 O")],
    39: [(6, "O h12 g12 G10 O")], 40: [(5, "O H h12 g13 G10 O")], 41: [(5, "O h13 g13 G10 O")],
    42: [(5, "O H h13 g12 G10 O")],
    43: [(4, "O2 h4 G h4 g G h4 g4 G g4 G g4 G7 O2")],            # its last row; the bottom tier's top edge
    44: [(3, "O H G h3 g G2 h3 g2 G2 h2 g3 G2 g4 G3 g3 G3 g G2 g G O")],  # its tufts
    # bottom tier
    45: [(3, "O H h3 g G6 g4 G4 g G6 g2 G12 O")], 46: [(3, "O H h6 g4 G4 g6 G6 g G12 O")], 47: [(3, "O h10 g4 G2 g11 G13 O")],
    48: [(2, "O h14 g15 G13 O")], 49: [(2, "O H h13 g15 G13 O")], 50: [(2, "O h14 g15 G13 O")],
    51: [(2, "O H h14 g14 G13 O")], 52: [(2, "O h15 g14 G13 O")],
    53: [(1, "O H h14 g15 G14 O")], 54: [(1, "O h15 g15 G14 O")], 55: [(1, "O H h15 g14 G14 O")],
    56: [(1, "O h16 g14 G14 O")], 57: [(1, "O H h15 g15 G13 O")], 58: [(1, "O h16 g15 G13 O")],
    59: [(1, "O H h15 g15 G13 O")], 60: [(1, "O h16 g14 G14 O")], 61: [(1, "O H h16 g14 G13 O")],
    62: [(1, "O h6 G h5 g G h2 g4 G g6 G g4 G3 g2 G7 O")],         # the hem: six tufts
    63: [(2, "O h3 g O3 h2 g2 O3 g4 O3 g4 O3 g2 G2 O3 G3 O3 G O")],
    64: [(3, "O4"), (10, "O4"), (17, "O4"), (21, "t3"), (24, "O4"), (31, "O4"), (38, "O3"), (44, "O")],
    # trunk and tub
    65: [(20, "O t T2 t3 O")], 66: [(20, "O t T2 t3 O")],
    67: [(13, "O8 t T2 t3 O8")],
    68: [(12, "O u2 T5 k t T2 t3 k T5 t2 O")], 69: [(12, "O u2 k6 t T2 t3 k6 t2 O")],
    70: [(12, "O u3 T16 t3 O")], 71: [(12, "O y2 Y15 j5 O")],
    72: [(13, "O u2 T13 t5 O")], 73: [(13, "O u T14 t5 O")], 74: [(13, "O u T13 t6 O")],
    75: [(14, "O y Y13 j4 O")], 76: [(14, "O u T12 t5 O")], 77: [(15, "O18")],
    78: [(2, "_44")], 79: [(7, "_34")],
}
# The presents, drawn over the tub's sides (y: [(x, runs)]).
PRESENTS = {
    68: [(5, "O2 . O2")], 69: [(4, "O y Y O Y j O")],
    70: [(2, "O5 Y O5"), (38, "O2 . O2")],
    71: [(2, "O w P3 y P3 p O"), (37, "O w s O w s O")],
    72: [(2, "O P4 Y P3 p O"), (36, "O4 w O4")],
    73: [(2, "O y5 Y3 j O"), (36, "O C3 w C2 c O")],
    74: [(2, "O P4 Y p4 O"), (36, "O w4 s3 O")],
    75: [(2, "O P3 p Y p4 O"), (36, "O C3 w c3 O")],
    76: [(2, "O p4 j p4 O"), (36, "O c3 s c3 O")],
    77: [(2, "O11"), (36, "O9")],
}
# Bead garlands, one swag per tier: the left half by hand (x: y), the right half its mirror (x -> 47 - x).
SWAGS = [
    {19: 15, 20: 16, 21: 16, 22: 17, 23: 17},
    {10: 25, 11: 26, 12: 26, 13: 27, 14: 27, 15: 28, 16: 28, 17: 29, 18: 29, 19: 29, 20: 30, 21: 30, 22: 30, 23: 30},
    {4: 48, 5: 49, 6: 49, 7: 50, 8: 50, 9: 51, 10: 51, 11: 51, 12: 52, 13: 52, 14: 52, 15: 53, 16: 53, 17: 53,
     18: 53, 19: 54, 20: 54, 21: 54, 22: 54, 23: 54},
]
# Baubles: top-left corner and colour (lit corner, body, shade).
BAUBLES = [(19, 18, "R"), (13, 33, "R"), (27, 35, "B"), (33, 32, "Y"), (22, 38, "R"),
           (8, 57, "R"), (16, 47, "B"), (30, 47, "Y"), (36, 57, "R"), (22, 58, "B")]
BAUBLE = {"R": "wRRr", "B": "wBBb", "Y": "yYYj"}
BULBS = {"1": [(23, 11), (22, 20), (31, 18), (16, 24), (24, 27), (36, 30), (11, 38), (27, 41),
               (40, 47), (25, 50), (5, 53), (33, 60), (19, 61), (44, 60)],
         "2": [(25, 13), (28, 19), (30, 25), (10, 30), (18, 34), (31, 37), (38, 40), (15, 41),
               (10, 47), (15, 56), (29, 57), (42, 55), (3, 59)]}
# Needle clumps: small downward "v"s, each a step darker than what it lies on (centre by hand; the two arms are
# the pixels up-left and up-right of it).
NEEDLES = [(22, 11), (25, 14), (20, 17), (29, 18),
           (13, 28), (20, 26), (27, 27), (34, 28), (10, 33), (17, 32), (24, 33), (31, 33), (37, 34),
           (13, 39), (20, 40), (27, 38), (34, 40), (40, 41),
           (7, 51), (14, 49), (21, 51), (28, 50), (35, 50), (42, 51), (5, 57), (12, 55), (19, 57), (26, 56),
           (33, 56), (40, 57), (10, 60), (17, 60), (30, 60), (38, 60)]
DARKER = {"H": "h", "h": "g", "g": "G", "G": "G"}
SNOW = [(11, 22, "w"), (12, 22, "w"), (13, 22, "s"), (4, 45, "w"), (5, 45, "w"), (6, 45, "s")]
STAR_TWINKLE = {1: (22, 2), 2: (23, 4)}                       # one star pixel goes white in each twinkle frame
FOLIAGE = set("GghH")


def spell(runs):
    out = ""
    for tok in runs.split():
        m = re.fullmatch(r"(.)(\d*)", tok)
        out += m.group(1) * int(m.group(2) or 1)
    return out


def lay(g, table):
    for y, segs in table.items():
        for x0, runs in segs:
            for i, c in enumerate(spell(runs)):
                assert 0 <= x0 + i < W, (y, x0, runs)
                if c != ".":
                    g[y][x0 + i] = c


def tree():
    g = [["."] * W for _ in range(H)]
    lay(g, ROWS)
    lay(g, PRESENTS)
    for half in SWAGS:
        for x, y in half.items():
            for xx in (x, W - 1 - x):
                assert g[y][xx] in FOLIAGE, ("swag", xx, y, g[y][xx])
                g[y][xx] = "Y" if xx < 30 else "j"
    for x, y, c in BAUBLES:
        for (dx, dy), k in zip(((0, 0), (1, 0), (0, 1), (1, 1)), BAUBLE[c]):
            assert g[y + dy][x + dx] in FOLIAGE, ("bauble", x + dx, y + dy, g[y + dy][x + dx])
            g[y + dy][x + dx] = k
    for k, spots in BULBS.items():
        for x, y in spots:
            assert g[y][x] in FOLIAGE, ("bulb", x, y, g[y][x])
            g[y][x] = k
    for cx, cy in NEEDLES:
        for x, y in ((cx - 1, cy - 1), (cx, cy), (cx + 1, cy - 1)):
            if g[y][x] in FOLIAGE:
                g[y][x] = DARKER[g[y][x]]
    for x, y, c in SNOW:
        assert g[y][x] in FOLIAGE, ("snow", x, y)
        g[y][x] = c
    return g


def sheet():
    g = tree()
    keys = dict(PAL)
    keys.update({"1": BULB_OFF["1"], "2": BULB_OFF["2"], "3": BULB_ON["1"], "4": BULB_ON["2"], "Z": "#ffffff"})
    rows = []
    for y in range(H):
        line = ""
        for f in range(FRAMES):
            for x in range(W):
                c = g[y][x]
                if f == 1 and c == "1": c = "3"
                if f == 2 and c == "2": c = "4"
                if f in STAR_TWINKLE and STAR_TWINKLE[f] == (x, y): c = "Z"
                line += c
        rows.append(line)
    used = sorted(set("".join(rows)) - {"."})
    head = ["# The Christmas tree, three frames (planned by hand: game/art-src/festival/xmas_tree.py)",
            f"SIZE {W * FRAMES} {H}"] + [f"{k}={keys[k]}" for k in used]
    return "\n".join(head + rows) + "\n"


if __name__ == "__main__":
    out = Path(__file__).parent / "plans" / "xmas_tree.txt"
    out.write_text(sheet(), encoding="utf-8", newline="\n")
    print(out, "written")
