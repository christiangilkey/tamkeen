"""The village wall, its gate, the gate's posts and the signpost (the engine lead's brief, 2026-12-12: the way out of
the village into Adventure), drawn to game/ART-STYLE.md by the asset chat.

Each picture is laid out here by hand as letters (one letter a stone, a plank, an iron strap), then shaded: light from
the top left (a lit rim up-left on every stone or plank, a shade rim down-right), a few flecks, Resurrect 64 only, one
#2e222f outline outside only. The wall tiles have no ground shadow (they sit on the tile line like the battle walls);
the signpost has the props' soft shadow to the lower right. Writes plans/<name>_<n>.txt, which the Aseprite drawing
(through the MCP) must match pixel for pixel, and preview/<name>.png.

Wall tiles: every horizontal tile has a dark joint in column 0, and every vertical one in row 0, so tiles repeat with
no seam. Gate frames are 32 x 32: the closed gate fills the bottom 16 rows (the wall's own height), and the leaves
swing outward (up the screen, away from the village) into the top half.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/village_props.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import write_plan, preview, SHADOW  # noqa: E402

OUT = "#2e222f"
GREY = "3e3546 625565 7f708a 9babb2 c7dcd0".split()        # the wall's grey field stone (as the waystones)
WARM = "45293f 694f62 966c6c ab947a c7dcd0".split()        # warmer stones mixed in, a dry-stone wall's odd colours
OAK = "45293f 6e2727 9e4539 cd683d e6904e".split()         # the gate's and the sign's oak planks
IRON = "2e222f 3e3546 625565 9babb2".split()
JOINT = "#3e3546"                                          # the dark joints between dry stones
MOSS = ("#374e4a", "#547e64")


def _h(x, y, c):
    n = (x * 374761393 + y * 668265263 + ord(c) * 977) & 0xFFFFFFFF
    return (((n ^ (n >> 13)) * 1274126177) & 0xFFFF) % 100


def shade(rows, key, shadow=None, fixed=None):
    """rows: strings, '.' empty. key: letter -> (ramp, base, fleck) or '#rrggbb'. Returns a grid of '#rrggbb' or None."""
    H, W = len(rows), len(rows[0])
    assert all(len(r) == W for r in rows), [len(r) for r in rows]
    at = lambda x, y: rows[y][x] if 0 <= x < W and 0 <= y < H else "."
    grid = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            c = rows[y][x]
            if c == ".":
                continue
            p = key[c]
            if isinstance(p, str):
                grid[y][x] = p
                continue
            ramp, base, fleck = p
            k = base
            if at(x - 1, y) != c or at(x, y - 1) != c:
                k += 1
            if at(x + 1, y) != c or at(x, y + 1) != c:
                k -= 1
            n = _h(x, y, c)
            if n < 9 * fleck:
                k -= 1
            elif n < 16 * fleck:
                k += 1
            grid[y][x] = "#" + ramp[max(0, min(len(ramp) - 1, k))]
    for (x, y), c in (fixed or {}).items():
        grid[y][x] = c
    ring = [(x, y) for y in range(H) for x in range(W) if grid[y][x] is None and any(
        0 <= x + dx < W and 0 <= y + dy < H and grid[y + dy][x + dx] and grid[y + dy][x + dx] != SHADOW
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        grid[y][x] = OUT
    if shadow:
        cx, cy, rx, ry = shadow
        for y in range(H):
            for x in range(W):
                if grid[y][x] is None and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    grid[y][x] = SHADOW
    return grid


# ================================================================ village_wall: 16 x 16 tiles. A low dry-stone wall
# (about knee high to a Muffle): a course of rounded capstones on top (their lit tops, then their faces), a dark joint
# under them, then two courses of field stones, grey and warm mixed, with dark joints between. Letters: A-F capstone
# tops, a-f their faces, 1-9 field stones, V-Z the capstones of a wall running north-south (seen from above), # joint.
CAP = {ch: (GREY, 3, 0.6) for ch in "ABCDEFVWXYZ"}
CAPF = {ch: (GREY, 2, 0.8) for ch in "abcdef"}
STONES = {"1": (GREY, 2, 1), "2": (WARM, 2, 1), "3": (GREY, 2, 1), "4": (WARM, 2, 1), "5": (GREY, 2, 1),
          "6": (GREY, 1, 1), "7": (WARM, 2, 1), "8": (GREY, 2, 1), "9": (WARM, 1, 1)}
WALL_KEY = {**CAP, **CAPF, **STONES, "#": JOINT, "m": MOSS[0], "M": MOSS[1]}

WALL_TILES = [
    ("left end", [
        "................",
        "....AA...BBB..CC",
        "...AAAA.BBBBB.CC",
        "...AAAA#BBBBB#CC",
        "...aaaa#bbbbb#cc",
        "...aaaa#bbbbb#cc",
        "..##############",
        "..#1111#22222#33",
        "..11111#22222#33",
        "..11111#222222#3",
        "..#####1###222##",
        "..444444#5555#66",
        "..444444#5555#66",
        "..#44444#55555#6",
        "...4444#555555#6",
        "................"]),
    ("middle", [
        "................",
        "..AA...BBB...CC.",
        ".AAAA.BBBBB.CCCC",
        "#AAAA#BBBBB#CCCC",
        "#aaaa#bbbbb#cccc",
        "#aaaa#bbbbb#cccc",
        "################",
        "#11111#2222#3333",
        "#11111#2222#3333",
        "#11111#22222#333",
        "####1###222#####",
        "#444#55555#66666",
        "#444#55555#66666",
        "#4444#5555#66666",
        "#4444#5555#66666",
        "................"]),
    ("middle, mossy", [
        "................",
        "..AAA...BB..CCC.",
        ".AAAAA.BBBB.CCCC",
        "#AAAAA#BBBB#CCCC",
        "#aaaaa#bbbb#cccc",
        "#aaaaa#bbbb#cccc",
        "################",
        "#7777#888888#999",
        "#7777#888888#999",
        "#77777#88888#999",
        "###77###8888####",
        "#1111111#222#333",
        "#1111111#222#333",
        "#111111#2222#333",
        "#111111#2222#333",
        "................"]),
    ("right end", [
        "................",
        "..AA...BBB......",
        ".AAAA.BBBBB.....",
        "#AAAA#BBBBB#C...",
        "#aaaa#bbbbb#c...",
        "#aaaa#bbbbb#cc..",
        "##############..",
        "#1111#22222#33..",
        "#1111#22222#33..",
        "#11111#2222#33..",
        "###1####222###..",
        "#44444#5555#66..",
        "#44444#5555#66..",
        "#4444#55555#66..",
        "#4444#55555#6...",
        "................"]),
    ("corner, turning south on the left", [
        "................",
        "......VVVV...CC.",
        ".....VVVVVV.CCCC",
        ".....VVVVVV#CCCC",
        ".....VVVVVV#cccc",
        ".....VVVVVV#cccc",
        ".....###########",
        ".....WWWWWW#3333",
        ".....WWWWWW#3333",
        ".....WWWWWW#3333",
        ".....WWWWWW#####",
        ".....######66666",
        ".....XXXXXX#6666",
        ".....XXXXXX#6666",
        ".....XXXXXX#6666",
        ".....XXXXXX....."]),
    ("corner, turning south on the right", [
        "................",
        "..AA..VVVV......",
        ".AAAAVVVVVV.....",
        "#AAAAVVVVVV.....",
        "#aaaaVVVVVV.....",
        "#aaaaVVVVVV.....",
        "###########.....",
        "#1111WWWWWW.....",
        "#1111WWWWWW.....",
        "#1111WWWWWW.....",
        "#####WWWWWW.....",
        "#4444######.....",
        "#4444XXXXXX.....",
        "#4444XXXXXX.....",
        "#4444XXXXXX.....",
        ".....XXXXXX....."]),
    ("running north-south", [
        ".....######.....",
        ".....VVVVVV.....",
        ".....VVVVVV.....",
        ".....VVVVVV.....",
        ".....VVVVVV.....",
        ".....######.....",
        ".....WWWWWW.....",
        ".....WWWWWW.....",
        ".....WWWWWW.....",
        ".....WWWWWW.....",
        ".....WWWWWW.....",
        ".....######.....",
        ".....XXXXXX.....",
        ".....XXXXXX.....",
        ".....XXXXXX.....",
        ".....XXXXXX....."]),
    ("north-south end", [
        ".....######.....",
        ".....VVVVVV.....",
        ".....VVVVVV.....",
        ".....VVVVVV.....",
        ".....vvvvvv.....",
        ".....vvvvvv.....",
        ".....######.....",
        ".....1111#2.....",
        ".....1111#2.....",
        ".....11111#.....",
        ".....##1###.....",
        ".....44#555.....",
        ".....44#555.....",
        ".....444#55.....",
        "......44#5......",
        "................"]),
]
WALL_KEY["v"] = (GREY, 2, 0.8)
# a little moss in the joints of the mossy middle and on the corners' capstones
WALL_FIX = {
    2: {(6, 1): MOSS[1], (6, 2): MOSS[0], (7, 3): MOSS[0], (12, 6): MOSS[1], (13, 6): MOSS[0], (8, 10): MOSS[0]},
    4: {(6, 2): MOSS[1], (7, 2): MOSS[0], (11, 5): MOSS[0]},
    5: {(9, 1): MOSS[1], (9, 2): MOSS[0]},
}


def wall(k):
    return shade(WALL_TILES[k][1], WALL_KEY, fixed=WALL_FIX.get(k))


# ================================================================ village_gate: 32 x 32, 5 frames. A wooden double
# gate, oak planks with pointed tops, two iron straps with rivets, a Z brace, an iron ring on the left leaf. Closed,
# then the leaves swing outward (up the screen) in 4 frames: each leaf turns about its hinge (left leaf on x 0, right
# leaf on x 31), getting narrower and its free edge rising, until both stand edge-on at the posts.
LEAF = [                                   # the left leaf, 16 x 14, hinge at column 0; the right leaf is its mirror
    ".pp.qq..pp.qq.p.",
    "pppqqqqppppqqqqp",
    "pppqqqqppppqqqqp",
    "iiiiiiiiiiiiiiii",
    "pppqqqqppppqqqqp",
    "pppqqqqpzzpqqqop",
    "pppqqqqzzppqqoqo",
    "pppqqzzppppqqqop",
    "pppzzqqppppqqqqp",
    "pzzqqqqppppqqqqp",
    "iiiiiiiiiiiiiiii",
    "pppqqqqppppqqqqp",
    "pppqqqqppppqqqqp",
    "pppqqqqppppqqqqp",
]
GATE_TOP, GATE_H = 17, 14
ANGLES = [0, 30, 55, 75, 90]


def gate(f):
    W = H = 32
    rows = [["."] * W for _ in range(H)]
    th = math.radians(ANGLES[f])
    d = round(10 * math.sin(th))
    for side in (0, 1):
        tex = LEAF if side == 0 else [r[::-1] for r in LEAF]
        if f == 4:                                          # edge-on: the leaf's thick edge, 2 px, up from the hinge
            for k, x in enumerate((0, 1) if side == 0 else (31, 30)):
                for y in range(GATE_TOP - d, GATE_TOP + GATE_H):
                    rows[y][x] = "E" if k == 0 else "e"
            continue
        w = round(16 * math.cos(th))
        for i in range(w):
            u = min(15, int((i + 0.5) * 16 / w))
            s = round(d * (i + 0.5) / w)
            x = i if side == 0 else 31 - i
            for v in range(GATE_H):
                ch = tex[v][u] if side == 0 else tex[v][15 - u]
                if side == 1 and ch == "o":                    # (the ring is on the left leaf only)
                    ch = "q"
                if ch != ".":
                    rows[GATE_TOP + v - s][x] = ch if side == 0 else ch.upper() if ch in "pqz" else ch
    rows = ["".join(r) for r in rows]
    turn = [0, 0, -1, -1, 0][f]                              # the left leaf turns its face east, away from the light
    key = dict(p=(OAK, 3 + turn, 0.8), q=(OAK, 2 + turn, 0.8), z=(OAK, 2 + turn, 0.4),
               P=(OAK, 3 + (f >= 2), 0.8), Q=(OAK, 2 + (f >= 2), 0.8), Z=(OAK, 2, 0.4),
               i=(IRON, 1, 0), o=(IRON, 2, 0), E=(OAK, 3, 0.5), e=(OAK, 1, 0.5))
    fixed = {}
    for y, r in enumerate(rows):                            # rivets on the straps, one a plank
        for x, ch in enumerate(r):
            if ch == "i" and (x % 4 == 1 or (f == 3 and x % 2 == 0)) and f < 4:
                fixed[(x, y)] = "#9babb2"
    return shade(rows, key, fixed=fixed)


# ================================================================ village_post: 16 x 32, 2 looks. A dressed-stone gate
# post, taller than the wall: a wide capstone with a lit top, a shaft of three stacked blocks, a plinth. Look 2 has an
# iron lantern hanging on its front, lit, warming the stone round it.
POST = [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "..TTTTTTTTTTTT..",
    ".TTTTTTTTTTTTTT.",
    ".tttttttttttttt.",
    ".tttttttttttttt.",
    "..############..",
    "..111111111111..",
    "..111111111111..",
    "..111111111111..",
    "..111111111111..",
    "..111111111111..",
    "..##########2#..",
    "..222222222#22..",
    "..222222222#22..",
    "..222222222#22..",
    "..222222222#22..",
    "..222222222#22..",
    "..############..",
    "..333333333333..",
    "..333333333333..",
    "..333333333333..",
    "..333333333333..",
    "..333333333333..",
    ".##############.",
    ".44444444444444.",
    ".44444444444444.",
    "................",
]
POST_KEY = {"T": (GREY, 3, 0.5), "t": (GREY, 2, 0.7), "1": (GREY, 2, 1), "2": (WARM, 2, 1), "3": (GREY, 2, 1),
            "4": (WARM, 1, 1), "#": JOINT}


def post(look):
    rows = [list(r) for r in POST]
    fixed = {}
    if look == 1:
        L = {(7, 11): "h", (8, 11): "h", (8, 12): "h",                      # the iron hook from the capstone
             **{(x, 13): "k" for x in range(6, 10)},                          # the lantern's cap
             **{(x, 14): "f" for x in (6, 9)}, (7, 14): "g", (8, 14): "G",
             **{(x, 15): "f" for x in (6, 9)}, (7, 15): "Y", (8, 15): "g",
             **{(x, 16): "f" for x in (6, 9)}, (7, 16): "y", (8, 16): "Y",
             **{(x, 17): "k" for x in range(6, 10)}}
        key2 = {"h": "#3e3546", "k": "#2e222f", "f": "#3e3546", "g": "#f9c22b", "G": "#fbff86", "Y": "#fbb954",
                "y": "#e6904e"}
        for (x, y), ch in L.items():
            fixed[(x, y)] = key2[ch]
        for x, y in ((5, 14), (10, 14), (5, 15), (10, 15), (5, 16), (10, 16), (6, 18), (9, 18), (7, 18), (8, 18)):
            fixed[(x, y)] = "#cd683d" if y < 18 else "#966c6c"                # lamplight on the stone
        for x, y in ((4, 15), (11, 15), (7, 19), (8, 19)):
            fixed[(x, y)] = "#966c6c"
    return shade(["".join(r) for r in rows], POST_KEY, fixed=fixed)


# ================================================================ village_sign: 16 x 32. A wooden signpost by the
# gate: an oak post, a board cut to a point at the top (pointing out, up the road), two iron nails, a scratch of paint
# where words would be (the words themselves are drawn by the game), a tuft of grass and a stone at its foot.
SIGN = [
    "................",
    "................",
    "................",
    "................",
    ".......bb.......",
    "......bbbb......",
    ".....bbbbbb.....",
    "....bbbbbbbb....",
    "...bbbbbbbbbb...",
    "...bbbbbbbbbb...",
    "...bbbbbbbbbb...",
    "...bbbbbbbbbb...",
    "...bbbbbbbbbb...",
    "...BBBBBBBBBB...",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "......ppp.......",
    "....g.ppp.......",
    "...gGgppps......",
    "..gGgGppppss....",
    "................",
    "................",
    "................",
]
SIGN_KEY = {"b": (OAK, 3, 0.7), "B": (OAK, 1, 0.5), "p": (OAK, 2, 0.6), "g": "#239063", "G": "#1ebc73",
            "s": (GREY, 2, 0.3)}


def sign():
    fixed = {(5, 7): "#625565", (10, 7): "#625565",                            # nails
             **{(x, 9): "#45293f" for x in (5, 6, 7, 9, 10)},                 # paint strokes, like words
             **{(x, 11): "#45293f" for x in (5, 6, 8, 9)}}
    return shade(SIGN, SIGN_KEY, shadow=(10.0, 29.4, 3.8, 1.3), fixed=fixed)


PROPS = {
    "village_wall": [(f"village_wall_{k + 1}", wall(k), f"Village wall: {WALL_TILES[k][0]}") for k in range(len(WALL_TILES))],
    "village_gate": [(f"village_gate_{f + 1}", gate(f), ["Village gate: closed", "Village gate: opening 1",
                      "Village gate: opening 2", "Village gate: opening 3", "Village gate: open"][f]) for f in range(5)],
    "village_post": [(f"village_post_{k + 1}", post(k), ["Gate post", "Gate post with a lit lantern"][k]) for k in (0, 1)],
    "village_sign": [("village_sign_1", sign(), "Signpost by the gate")],
}

if __name__ == "__main__":
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr, scale=8 if len(fr[0][1]) <= 16 else 6)
