"""The fishing screen's dock as the village pier (the owner, 2026-11-28: "this dock doesn't really represent the dock in
the overworld"). Hand-designed pixel plan, every pixel placed on purpose, from the village's own pictures: the pier's
planks, seams, trim and posts (battle/terrain/bridge.png: its colours and its 4 px plank pattern), the village's iron
lamp post (battle/terrain/prop_lamp_post.png: its head and base as drawn, the pole shorter) and the pier's chair and
bucket (village/pier_chair.png, without the rod: the creature holds it here). Seen from the side, as the fishing screen
looks: the deck's planks running away from us (their seams upright, as the pier's are from above), the trim along its
far and near edges, the near beam, three posts down into the water and the deck's shadow on it.

Writes dock.txt (78 x 52): its top left stands at fishing-ui.js DOCK, the creature's feet on its row 35.
"""
from pathlib import Path

W, H = 78, 52
PAL = {
    # the pier (bridge.png)
    "A": "#3e221c", "D": "#a06840", "B": "#865234", "C": "#6c402a", "E": "#543022", "F": "#2a1818",
    "G": "#6a5440", "H": "#a88c66", "K": "#bc824e", "I": "#140a2676", "J": "#140a263c",
    # the lamp post (prop_lamp_post.png)
    "O": "#120c18", "b": "#bcbec6", "c": "#9496a2", "d": "#565666", "e": "#3e3e4e", "f": "#727282", "g": "#2a2a38",
    "h": "#ffe88a", "i": "#f07a18", "j": "#ffb83a", "k": "#fffbe6", "l": "#f2ece2", "m": "#dcd4cc", "n": "#140a266e",
    # the chair and bucket (pier_chair.png)
    "p": "#5e3a22", "q": "#966636", "r": "#b28048", "s": "#7a4e2c", "t": "#46291a", "u": "#cc9e62", "v": "#e2bc84",
    "w": "#e4e6ea", "x": "#2a82bc",
}

g = [["."] * W for _ in range(H)]


def put(x, y, ch):
    if 0 <= x < W and 0 <= y < H and ch != ".":
        g[y][x] = ch


def rows(x0, y0, art, key=None):
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            put(x0 + i, y0 + j, (key or {}).get(ch, ch))


# ---- the deck (rows 29-45) ----
PLANK = "ADBC"            # a plank's 4 columns: the seam, its lit edge, its middle, its shaded edge (as the pier's)
KNOT = {0: "ABBC", 2: "ADEC"}  # the pier's two variations, now and then
for y in range(32, 38):  # the planks, seams upright
    for x in range(W):
        k = x // 4
        pat = PLANK
        if (k * 7 + y * 3) % 11 == 0:
            pat = KNOT[0]
        elif (k * 5 + y) % 13 == 0:
            pat = KNOT[2]
        put(x, y, pat[x % 4])
TRIM = "GHDHGHHH"         # the pier's edge trim
# (game/ART-STYLE.md, 2026-11-28: one outline, #120c18, round the outside only; texture in 1-2 px flecks, no long flat
# runs; light from the top left. The deck's planks stay the pier tile's own pattern.)
FLECK_BEAM = "BBDBCBBCBDBBCBBBDCBBCBDBBBCBDBBCB"   # the beam's face: its body, lighter flecks, darker ones, by hand
FLECK_UNDER = "CCECBCCECCBCECCCEBCCECCCBCECCECBC"  # its underside, a shade darker
for x in range(W):
    put(x, 29, "O")           # the deck's outline along its far edge
    put(x, 30, TRIM[x % 8])   # the far edge
    put(x, 31, "K")           # its lit lip
    put(x, 38, "FCEE"[x % 4]) # each plank's end: the gap, its lit left, its shaded rest
    put(x, 39, "F")           # the dark gap under the deck
    put(x, 40, TRIM[x % 8])   # the near beam's lit top
    put(x, 41, FLECK_BEAM[x % len(FLECK_BEAM)])
    put(x, 42, FLECK_UNDER[(x + 11) % len(FLECK_UNDER)])
    put(x, 43, "O")           # its underside's edge: the outline
    put(x, 44, "I")           # its shadow on the water
    put(x, 45, "J")
for x in (9, 27, 45, 63):     # a nail in the beam now and then, its shadow to the lower right
    put(x, 41, "H")
    put(x + 1, 42, "E")
for x in (2, 34, 66):         # the posts' tops along the far edge (as the pier's, from above), outlined above
    put(x, 29, "K")
    put(x, 28, "O")
put(0, 29, ".")
for y in range(29, 44):       # the deck's end on the right: the outline, its corner worn
    put(W - 1, y, "O")
g[29][W - 1] = "."  # (put() skips ".")
put(W - 2, 29, "O")
put(W - 2, 31, "K")

# ---- three posts down into the water (rows 43-51): lit on the left, shaded on the right, darker under the deck ----
POST = ["OEEEO", "ODBCO", "ODBCO", "ODBCO", "OHBCO", "OKBCO", "ODEEO", "OEEAO", ".OOO."]
for x0 in (2, 36, 71):
    rows(x0, 43, POST)

# ---- the lamp post, at the pier's landward end (its foot on the deck's far half) ----
LAMP = [
    ".......A........",
    "......ABA.......",
    "......ACDA......",
    "....AACCEEAA....",
    "...ACCCCEEEEA...",
    "...ACCCCEEEEA...",
    "..ADFFFFFEEEGA..",
    "...ACCCCCDDDA...",
    "...AFHIDJIIEA...",
    "...AFIJDHJIEA...",
    "...AFIJDHKIEA...",
    "...AFIJDHHIEA...",
    "...AFIJDHLIEA...",
    "...AFIIDJMIEA...",
    "...ACCCCCCDDA...",
    "....AFEAAEFA....",
    "...AFAAFFAAFA...",
    "....AEAFEAEA....",
    ".....AAFGAA.....",
    "......AFGA......",
    "......AFGA......",
    "......AFGA......",
    ".....AFCEGA.....",
    ".....AFDEGA.....",
    "......AFGA......",
    "......AFGA......",
    "....ACCCCCGA....",
    "....AFDDEEGA....",
    "....AFDDEEGA....",
    "....AFDDEEGA....",
    "...ACCCCCCCGA...",
    "...AFDDDEEEGAN..",
    "...AFDDDEEEGAN..",
    "....AAAAAAAA....",
]
LAMP_KEY = {"A": "O", "B": "b", "C": "c", "D": "d", "E": "e", "F": "f", "G": "g", "H": "h", "I": "i", "J": "j",
            "K": "k", "L": "l", "M": "m", "N": "n"}
rows(-1, 0, LAMP, LAMP_KEY)

# ---- the pier's chair and its bucket (the rod is in the creature's hands) ----
CHAIR = [
    "..AA.......AA.........",
    ".AECAAAAAAAECA........",
    ".AFFFFFFFFFFFA........",
    ".AGGGGGGGGGGGA........",
    ".AECAAAAAAAECA........",
    ".AFFFFFFFFFFFA........",
    ".AGGGGGGGGGGGA........",
    ".AECAAAAAAAECA........",
    "AEDDDDDDDDDDDFA.......",
    "AHEEEEEEEEEEEDDAAAAAAA",
    "AIIIIIIIIIIIHHDAJJJJJJA",
    ".AECAAAAAAAECDAAKLLLLMA",
    ".AECA.....AECDAAKKNJOMA",
    ".AECA.....AECDAAKKNJOMA",
    ".AECA.....AECA.AKKNJOMA",
    "PAECAPPPPPAECAPAKKNJOMA",
    "PAECAPPPPPAECAPAKKNJOMA",
    "PPAAPPPPPPPAAPPPAAAAAA",
]
CHAIR_KEY = {"A": "O", "B": "y", "C": "p", "D": "q", "E": "r", "F": "s", "G": "t", "H": "u", "I": "v", "J": "c",
             "K": "w", "L": "x", "M": "g", "N": "b", "O": "d", "P": "n"}
rows(14, 18, CHAIR, CHAIR_KEY)

if __name__ == "__main__":
    used = {ch for r in g for ch in r if ch != "."}
    lines = ["# dock (planned by hand: game/art-src/fish/plans/dock_pier.py)", f"SIZE {W} {H}"]
    lines += [f"{k}={PAL[k]}" for k in PAL if k in used]
    lines += ["".join(r) for r in g]
    Path(__file__).with_name("dock.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    print("ok", W, H)
