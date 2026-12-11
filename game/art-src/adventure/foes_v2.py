"""Willow falls' foes redrawn to game/ART-STYLE.md by the asset chat (the owner, 2026-12-10: "Ensure that all of our
new assets are going to get made in our asset making chat, so that way it maintains our style that we set").

Each frame is typed here by hand as a 32 x 32 part map: one letter a part (head, bramble cane, leaf, ...), facing left,
feet on row 29. A part is shaded from its ramp (Resurrect 64 only, darkest first) as a rounded form lit from the top
left: its up-left rim one step lighter, its down-right rim one step darker, 1-2 px flecks (placed from the part's own corner, so they move with it between frames), and a cast shade on a part
behind where a part in front overlaps it. Digits and the FIXED letters are exact colours (eyes, glints, berries).
The one outline (#2e222f) rings the outside only. Writes plans/<kind>_<anim>_<n>.txt (SIZE, letter=#colour, rows),
which the Aseprite drawing (through the MCP) must match pixel for pixel, and preview/<kind>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/foes_v2.py [kind ...]
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = "#2e222f"                                                   # ART-STYLE.md: the outline for every sprite
R64 = set("""2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334
e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73
91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff
45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0""".split())

# Ramps, darkest first, all Resurrect 64 (mixed across its rows for hue-shifted shade: violet below, warm above)
HIDE = "45293f 3e3546 625565 966c6c ab947a c7dcd0"                  # warm grey: fur, hide
CANE = "45293f 7a3045 9e4539 cd683d e6904e"                  # bramble canes: wine to amber
SHADE = "2e222f 313638 374e4a 547e64"
QUILL = "313638 4c3e24 676633 a2a947"                               # deep foliage between canes
LEAF = "165a4c 239063 1ebc73 91db69 cddf6c"
MOSS = "4c3e24 676633 a2a947 d5e04b"
BERRY = "45293f 6b3e75 905ea9 a884f3 eaaded"


SOFT = "~^"                                                       # the fog's wisp: no outline round it


def frame(rows, parts, order=""):
    """rows: 32 strings; parts: letter -> (ramp, base, spread) or '#rrggbb'. order: letters front to back (for cast
    shade). Returns a 32 x 32 grid of '#rrggbb' or None."""
    H, W = len(rows), len(rows[0])
    assert all(len(r) == W for r in rows), [len(r) for r in rows]
    grid = [[None] * W for _ in range(H)]
    at = lambda x, y: rows[y][x] if 0 <= x < W and 0 <= y < H else "."
    rank = {ch: i for i, ch in enumerate(order)}
    boxes = {}
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != ".":
                b = boxes.setdefault(ch, [x, y, x, y])
                b[0], b[1], b[2], b[3] = min(b[0], x), min(b[1], y), max(b[2], x), max(b[3], y)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == ".":
                continue
            p = parts[ch]
            if isinstance(p, str):
                grid[y][x] = p
                continue
            ramp, base, spread, fleck = p if len(p) == 4 else p + (1.0,)
            cols = ramp.split()
            x0, y0, x1, y1 = boxes[ch]
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            w, h = max(1, x1 - x0) / 2, max(1, y1 - y0) / 2
            lit = -0.5 * (x - cx) / w - 0.8 * (y - cy) / h
            k = base + round(lit * spread)
            if at(x - 1, y) != ch or at(x, y - 1) != ch:                  # the lit rim, up-left
                k += 1
            if at(x + 1, y) != ch or at(x, y + 1) != ch:                  # the shade rim, down-right
                k -= 1
            if ch in rank and any(at(x + dx, y + dy) in rank and rank[at(x + dx, y + dy)] < rank[ch]
                                  for dx, dy in ((-1, 0), (0, -1), (-1, -1))):
                k -= 1                                                    # cast shade from a part in front
            n = ((x - x0) * 374761393 + (y - y0) * 668265263 + ord(ch) * 977) & 0xFFFFFFFF
            n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFF
            n = (n % 100) / fleck if fleck else 100
            if n < 18:
                k -= 1
            elif n < 32 and lit > -0.2:
                k += 1
            elif n < 35:
                k -= 2
            grid[y][x] = "#" + cols[max(0, min(len(cols) - 1, k))]
    ring = [(x, y) for y in range(H) for x in range(W) if grid[y][x] is None and any(
        0 <= x + dx < W and 0 <= y + dy < H and grid[y + dy][x + dx] and rows[y + dy][x + dx] not in SOFT
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        grid[y][x] = OUT
    return grid


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:] not in R64]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


FOES = {}

# ================================================================ Thornhog: a hedgehog that kept the willows' roots
# clear. Olive quills swept back, a bramble stem wound through them (thorns, a leaf, blackberries); a long pale snout
# with a dark nose, the fog's violet glaze in its eye and a wisp of fog off its back, short legs with pale claws.
# Peak at the shoulders, a long low slope behind.
TH = dict(
    b=(QUILL, 2, 1.3, 0.45), z=(SHADE, 1, 0.5, 0.5), B=(CANE, 3, 0.8, 0.2), T="#cd683d", f="#a884f3", F="#eaaded",
    v="#905ea9", **{"~": "#a884f3", "^": "#eaaded"}, h=(HIDE, 3, 1.6), s=(HIDE, 4, 1.0), u=(HIDE, 2, 1.0), g=(HIDE, 2, 1.0),
    l=(LEAF, 2, 1.5), t="#d5e04b", c="#9babb2", n="#2e222f", N="#753c54",
    E="#a884f3", e="#eaaded", q="#45293f", V="#6b3e75", W="#905ea9", w="#eaaded", r="#ae2334", R="#e83b3b",
)
TH_IDLE_1 = [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................t...............",
    "..............tbbt...t..........",
    "............t.bbbbbbbt..........",
    "............bbbbbbbbbbbt.t......",
    "...........bzzbbbllbbbbbbt......",
    "..........bbbbzzzbbllzbbbbbt....",
    "..........bbbbbbbzzzzbbbbbbbb...",
    ".........hhbbbbbbbbbbzzzbbbbbbt.",
    "........hhhhzzbbbbbbbbbbzzzbbbb.",
    "......hhhhhhbbzzzzbbbbbbbbbzzbbt",
    ".....hhhhhhhhbbbbbzzzzzbbbbbbzbb",
    ".....hhEehhhhhbbbbbbbbbzzzzbbbbb",
    "....shqEqhhhhhhbbllbWVbbbbbzzbbt",
    "..sssshhhhhhhhhbbllVwWVWbbbbbzbb",
    ".NssssshhhhhhhhhbbbzqVVbbbbllbzT",
    "nNsssssshhhhhhhhhbzzRrbbzllbbb..",
    "..ssqsshhhhhhhhhhbbbbbbbbbbzbbb.",
    "...sssshhhhhhhhhhhbbbbbbbbbbbbt.",
    ".....uuhhhhhhhhhhhhzbbbzbbbzbb..",
    ".....uuuuuuuuuuuuuuubbbuuubbb...",
    "......uuuuuuuuuuuuuuuuuuuuuu....",
    "......ggg.ggg.........ggg.ggg...",
    ".....cgg..cgg........cgg.cgg....",
    ".....c.c..c.c........c.c.c.c....",
    "................................",
    "................................",
]


def sink(rows, cut, dy=1):
    """The body above row `cut` dropped by dy (a breath, a step's bob); the rows from `cut` down stay put."""
    body = ["." * len(rows[0])] * dy + rows[:cut - dy]
    return body + rows[cut:]


def rise(rows, dy):
    """The whole picture lifted dy rows (a hop)."""
    return rows[dy:] + ["." * len(rows[0])] * dy


def swap(rows, changes):
    """Rows replaced by number: {row: new string}."""
    return [changes.get(i, r) for i, r in enumerate(rows)]


def line(rows, pts, ch):
    """A 1 px line through the points (each step one pixel, diagonal where it can be: no doubled corners)."""
    g = [list(r) for r in rows]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            g[y][x] = ch
    return ["".join(r) for r in g]


def put(rows, pts):
    """Single pixels: [(x, y, letter)]."""
    g = [list(r) for r in rows]
    for x, y, ch in pts:
        g[y][x] = ch
    return ["".join(r) for r in g]


def wisp(rows, x, y, drift=0):
    """The fog's wisp curling up off a muddled local's back from (x, y); drift moves its top a pixel (it floats)."""
    return put(rows, [(x, y, "~"), (x + 1, y, "~"), (x + 1, y - 1, "~"), (x + 2, y - 1, "~"), (x + 1, y - 2, "~"),
                      (x + 2, y - 2, "^"), (x + drift, y - 3, "~"), (x + 1 + drift, y - 3, "^"), (x - 1 + drift, y - 4, "^")])


def legs(rows, cut, new):
    """The rows from `cut` down replaced by `new` (a stride)."""
    return rows[:cut] + new + rows[cut + len(new):]


# Columns taken out of a foe's map so its outline fits inside the 32 px frame (typed a little wide), then how far right
# to set it: (columns, left).
FIT = {"thornhog": ([27, 28], 1), "inkling": ([13, 18], 1), "lily_leaper": ([14], 1), "page_wisp": ([15], 1),
       "puffcap": ([0], 0)}


def fit(rows, drop, left):
    rows = ["".join(c for x, c in enumerate(r) if x not in drop) for r in rows]
    return ["." * left + r + "." * (32 - left - len(r)) for r in rows]


def build(kind):
    spec = FOES[kind]
    out = []
    for name, (rows, parts, order, title) in spec.items():
        if kind in FIT:
            rows = fit(rows, *FIT[kind])
        grid = frame(rows, parts, order)
        edge = [(x, y) for y, r in enumerate(grid) for x, c in enumerate(r) if c and c != OUT and (x in (0, 31) or y in (0, 31))]
        assert not edge, (name, edge[:4])
        out.append((name, grid, write_plan(name, grid, title)))
    return out


def preview(kind, frames, scale=8):
    from PIL import Image
    pad = 8
    im = Image.new("RGBA", (len(frames) * (32 * scale + pad) + pad, 32 * scale + 2 * pad), (84, 126, 100, 255))
    for i, (_name, grid, _n) in enumerate(frames):
        f = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        for y, r in enumerate(grid):
            for x, c in enumerate(r):
                if c:
                    f.putpixel((x, y), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
        im.alpha_composite(f.resize((32 * scale, 32 * scale), Image.NEAREST), (pad + i * (32 * scale + pad), pad))
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / f"{kind}.png")


TH_STRIDE = [
    "....ggg.....ggg......ggg...ggg..",
    "...cgg.....cgg......cgg...cgg...",
    "...c.c.....c.c......c.c...c.c...",
]
TH_TOGETHER = [
    ".......gggggg.........gggggg....",
    "......cggcggg........cggcggg....",
    "......c.cc.c.........c.cc.c.....",
]
_ORD = "lRrWVwtTBbsh"


def thornhog(rows, drift=0):
    """The bramble stem wound through the quills (berries hang off it, thorns on it), and the fog's wisp."""
    top = next(i for i, r in enumerate(rows) if "b" in r) - 6        # the body's offset from frame 1
    rows = line(rows, [(12, 11 + top), (16, 14 + top), (19, 17 + top)], "B")
    rows = line(rows, [(12, 12 + top), (16, 15 + top)], "B")                # the stem 2 px thick where it's near
    rows = line(rows, [(23, 18 + top), (27, 20 + top), (30, 20 + top)], "B")
    rows = put(rows, [(14, 11 + top, "T"), (26, 19 + top, "T"), (29, 19 + top, "T")])
    return wisp(rows, 24, 9 + top, drift)
FOES["thornhog"] = {
    "thornhog_idle_1": (thornhog(TH_IDLE_1), TH, _ORD, "Thornhog idle 1 (32x32, faces left; feet on row 29)"),
    "thornhog_idle_2": (thornhog(sink(TH_IDLE_1, 27), 1), TH, _ORD, "Thornhog idle 2: a breath, the body down a pixel"),
    "thornhog_move_1": (thornhog(legs(TH_IDLE_1, 27, TH_STRIDE)), TH, _ORD, "Thornhog walk 1: legs apart"),
    "thornhog_move_2": (thornhog(sink(legs(TH_IDLE_1, 27, TH_TOGETHER), 27), 1), TH, _ORD, "Thornhog walk 2: legs under, body down"),
}


# ================================================================ Puffcap: a walking toadstool that plants itself and
# grows a healing ring of moss. A lumpy teal cap, lower on the left, its pale spots all different sizes and a tuft of
# moss on top; a frilled rim of gills; a stout cream stem with a sleepy face (the fog's violet in its eyes, rosy
# cheeks); two root feet.
TEAL = "0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2"
STEM = "625565 966c6c ab947a fdcbb0"
PC = dict(
    c=(TEAL, 2, 1.5, 0.7), k=("45293f 694f62 7f708a 9babb2", 1, 0.8), s=(STEM, 3, 0.7, 0.6), d=(STEM, 1, 0.4, 0.5), m=(MOSS, 2, 1.0),
    r=("45293f 3e3546 625565 966c6c", 2, 1.0), S="#c7dcd0", P="#fdcbb0", E="#a884f3", e="#eaaded", q="#45293f",
    M="#753c54", **{"~": "#a884f3", "^": "#eaaded"},
)
PC_IDLE_1 = [
    "................................",
    "................................",
    "................................",
    "................................",
    "...............mm...............",
    "............cccmmmc.............",
    "..........ccccccmcccc...........",
    "........cccSSScccccccccc........",
    ".......ccccSSScccccccPPcc.......",
    "......ccccccSccccccccPccccc.....",
    ".....cccccccccccccSSScccccc.....",
    ".....cPPcccccccccSSSScccccccc...",
    "....ccPccccccccccccSScccccccc...",
    "....cccccccSSccccccccccccPPccc..",
    "...ccccccccSSccccccccccccPPccc..",
    "...cccccccccccccccccccccccccccc.",
    "....ccccccccccccccccccccccccccc.",
    ".....kkkkkkkkkkkkkkkkkkkkkkkkk..",
    "......kkk.kkkkkkkkkkkkkkk.kkk...",
    "..........dddddddddddd..........",
    "..........sssssssssssss.........",
    ".........sqEqsssqEqssss.........",
    ".........ssEssssEssssss.........",
    ".........sssssMssssssss.........",
    ".........sssssssssssssss........",
    "........ssssssssssssssss........",
    "........sssssssssssssssss.......",
    "......rrrrsss.....ssssrrrr......",
    ".....rrrr...........rr.rrrr.....",
    "....rr.r..............r...rr....",
    "................................",
    "................................",
]
PC_STEP = [
    ".......rrrrss......sssrrr.......",
    "......rrr.r..........rrrrr......",
    ".....rr...............r..rr.....",
]
_PO = "mSPEeqMckdsr"
FOES["puffcap"] = {
    "puffcap_idle_1": (wisp(PC_IDLE_1, 22, 6), PC, _PO, "Puffcap idle 1 (32x32, faces left; feet on row 29)"),
    "puffcap_idle_2": (wisp(sink(PC_IDLE_1, 19), 22, 7, 1), PC, _PO, "Puffcap idle 2: the cap settles a pixel"),
    "puffcap_move_1": (wisp(PC_IDLE_1, 22, 6), PC, _PO, "Puffcap walk 1: roots spread"),
    "puffcap_move_2": (wisp(sink(legs(PC_IDLE_1, 27, PC_STEP), 27), 22, 7, 1), PC, _PO, "Puffcap walk 2: roots drawn in, body down"),
}


# ================================================================ Lily leaper: a squat olive frog wearing a lily pad
# (notched, a pink bud on it). A bulging eye at the front of its head with the fog's violet in it, a wide mouth, a pale
# throat; a front arm with a shoulder, an elbow and splayed fingers; a big folded hind leg (thigh, shin, long toes).
FROG = "313638 374e4a 547e64 92a984 b2ba90"
LL = dict(
    g=(FROG, 2, 1.6, 0.7), h=(FROG, 3, 1.5, 0.7), a=(FROG, 2, 1.2, 0.5), F=(FROG, 2, 1.0, 0.5),
    t=("547e64 92a984 b2ba90 cddf6c", 2, 0.8, 0.4), L=(LEAF, 2, 1.5, 0.7), e=(FROG, 3, 0.8, 0.3), v="#239063",
    E="#a884f3", q="#45293f", w="#eaaded", M="#374e4a", f="#f04f78", b="#f68181", d="#676633", **{"~": "#a884f3", "^": "#eaaded"},
)
LL_IDLE_1 = [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "...........LLLLLLL..............",
    ".........LLLLLvLLLLLb...........",
    "...eee..LLLLLvLLLLLLff..........",
    "..eEEEe.LLLLvLLLLLLLLLL.........",
    "..eEqwEeLLLvLLLLvLLLLLL.........",
    "..eEEEEgLL.vLLvLLLLLLL..........",
    "..geeegggggvggggLLLggg..........",
    ".gggggggggggggggggggggggg.......",
    ".ggggggggggggggdggggggggggg.....",
    ".gggggggggggggggggggdgggggggg...",
    ".MMMMMggggggggdggggggggggggggg..",
    "..ttttMMggggggggggghhhhhhggggg..",
    "..tttttagggggggghhhhhhhhhhgggg..",
    "...tttaaaggggghhhhhhhhhhhhhhgg..",
    "...ttaaaagggghhhhhhhhhhhhhhhhg..",
    "....taaaagggghhhhhhhhhhhhhhhhg..",
    ".....aaaagggghhhhhhhhhhhhhhhg...",
    ".....aaa.ggggghhhhhhhhhhhhhg....",
    ".....aaa..gggghhhhhhhhhhhhg.....",
    ".....aaa...ggg.hhhhhhhhhgg......",
    "....aaaa........hhhhh...........",
    "...aaaaa.....FFFFFFFFFFF........",
    "..a.a.a.....F.F.F.FFFFFF........",
    "................................",
    "................................",
    "................................",
    "................................",
]
_LO = "EqwebfvLMtahgdF"
LL_1 = sink(LL_IDLE_1, 32, 2)                                       # feet on row 29, like the others
LL_PUFF = swap(LL_1, {                                              # the throat swells (a croak's breath)
    18: ".tttttMMggggggggggghhhhhhggggg..",
    19: ".ttttttagggggggghhhhhhhhhhgggg..",
    20: "..ttttaaaggggghhhhhhhhhhhhhhgg..",
    21: "..tttaaaagggghhhhhhhhhhhhhhhhg..",
})
FOES["lily_leaper"] = {
    "lily_leaper_idle_1": (wisp(LL_1, 23, 13), LL, _LO, "Lily leaper idle 1 (32x32, faces left; feet on row 29)"),
    "lily_leaper_idle_2": (wisp(LL_PUFF, 23, 13, 1), LL, _LO, "Lily leaper idle 2: the throat swells"),
    "lily_leaper_move_1": (wisp(sink(LL_1, 27), 23, 14), LL, _LO, "Lily leaper hop 1: crouched"),
    "lily_leaper_move_2": (wisp(rise(LL_1, 3), 23, 10, 1), LL, _LO, "Lily leaper hop 2: off the ground"),
}


# ================================================================ Inkling: one of the Word Collector's makings, a
# glossy blot of ink that scuttles on four thin jointed legs. A splash crown on top, drips hanging under it, a wet
# gloss up-left, two pale eyes glazed with the fog's violet.
INK = "323353 45293f 6b3e75 905ea9 a884f3"
IN = dict(
    i=(INK, 1, 1.8, 0.3), k=("323353 45293f 6b3e75 905ea9", 1, 0.6, 0.3), d=(INK, 1, 0.8, 0.2), G="#eaaded", g="#a884f3",
    W="#c7dcd0", E="#a884f3", e="#905ea9",
)
IN_BODY = [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..........i.....................",
    "..........ii...i....i...........",
    "...........ii.iii..ii...........",
    ".........iiiiiiiiiiiii..........",
    ".......iiGgiiiiiiiiiiiii........",
    "......iiGgiiiiiiiiiiiiiiii......",
    ".....iiggiiiiiiiiiiiiiiiiii.....",
    ".....iiiiiiiiiiiiiiiiiiiiiiii...",
    "....iiiWWWiiiiWWWiiiiiiiiiiiii..",
    "....iiiWEeiiiiWEeiiiiiiiiiiiiii.",
    "....iiiiiiiiiiiiiiiiiiiiiiiiiii.",
    ".....iiiiiiiiiiiiiiiiiiiiiiiiiii",
    ".....iiiiiiiiiiiiiiiiiiiiiiiiidd",
    "......iiiiiiiiiiiiiiiiiiiiiiidd.",
    "......iiiiiiiiiiiiiiiiiiiiiiid..",
    ".......iiiidiiiiiiiiiiiiiiiid...",
    "...........dd.iiiiiiii..iiii....",
    "...........dd...iiii............",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
]
IN_LEGS_1 = [((6, 18), (3, 17), (1, 20), (2, 28)), ((10, 19), (8, 21), (8, 28)),
             ((21, 19), (24, 21), (24, 28)), ((26, 18), (29, 17), (30, 20), (30, 28))]
IN_LEGS_2 = [((6, 18), (3, 18), (2, 21), (4, 28)), ((10, 19), (9, 22), (6, 28)),
             ((21, 19), (23, 22), (26, 28)), ((26, 18), (29, 18), (30, 22), (28, 28))]


def inkling(legset, drop=0):
    rows = sink(IN_BODY, 32, drop) if drop else IN_BODY
    for pts in legset:
        rows = line(rows, [(x, y + (drop if j == 0 else 0)) for j, (x, y) in enumerate(pts)], "k")
    return rows


IN_IDLE_1 = inkling(IN_LEGS_1)
_IO = "GgWEeidk"
FOES["inkling"] = {
    "inkling_idle_1": (IN_IDLE_1, IN, _IO, "Inkling idle 1 (32x32, faces left; feet on row 28)"),
    "inkling_idle_2": (inkling(IN_LEGS_1, 1), IN, _IO, "Inkling idle 2: the blot sags a pixel"),
    "inkling_move_1": (inkling(IN_LEGS_2), IN, _IO, "Inkling scuttle 1"),
    "inkling_move_2": (inkling(IN_LEGS_1, 1), IN, _IO, "Inkling scuttle 2"),
}


# ================================================================ Page wisp: the Word Collector's other making, a page
# torn from a book and folded into a bird. Ragged torn edges, a fold crease down each wing, lines of faded writing
# on them, a fanned tail, a folded beak and the fog's violet in its eye. Flaps: wings up, wings down.
PAPER = "625565 7f708a 9babb2 c7dcd0"
PW = dict(
    N=(PAPER, 3, 1.0, 0.3), F=(PAPER, 1, 0.8, 0.3), b=(PAPER, 2, 1.0, 0.3), h=(PAPER, 3, 1.0, 0.3),
    T=(PAPER, 2, 1.0, 0.4), k="#7f708a", E="#a884f3", w="#625565", c="#9babb2",
)
PW_UP = [
    "................................",
    "................................",
    "................................",
    "....N.................F.........",
    "....NN...............FF.........",
    ".....Nw.............FFF.........",
    ".....NNw...........FFFF.........",
    "......wNw.........FFFF..........",
    "......NwNw.......FFFFF..........",
    ".......wNwN.....FFFFF...........",
    ".......NwNwN...FFFFF............",
    "..hh....wNwNN.FFFFF.............",
    ".hhhh...NNwNwNFFFF......T.......",
    "khEhh....NNNwNbbb......TT.......",
    ".hhhh.....cNNNbbbb....TTT.......",
    "...hhh...bbbcbbbbbbb.TTTT.......",
    ".....hh.bbbbbbbbbbbbbTTT........",
    "......hhbbwwbwwwbbwwbbT.........",
    "........bbbwwwbwwbbbb...........",
    ".........bbbbbbbbbb.............",
    "...........bbbbb................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
]
PW_DOWN = [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..hh....................T.......",
    ".hhhh..................TT.......",
    "khEhh.................TTT.......",
    ".hhhh.......bbbb.....TTTT.......",
    "...hhh...bbwwwbwwbbbbTTT........",
    ".....hh.bbbbwwbwwwbbbTT.........",
    "......hhbbbcNNNbbbbbbFF.........",
    "........bbNNwNNNbbbbFFFF........",
    ".........NNwNwNNNbbFFFFF........",
    "........NwNwNwNNN...FFFFF.......",
    ".......NNwNwNwNN.....FFFF.......",
    ".......NwNwNwNN.......FFF.......",
    "......NNwNwNN..........FF.......",
    "......NwNwNN............F.......",
    ".....NNwNN......................",
    ".....NwNN.......................",
    "....NNN.........................",
    "....N...........................",
    "................................",
    "................................",
    "................................",
]
_PWO = "kEwcNhbTF"
FOES["page_wisp"] = {
    "page_wisp_idle_1": (PW_UP, PW, _PWO, "Page wisp flap 1: wings up (32x32, faces left)"),
    "page_wisp_idle_2": (PW_DOWN, PW, _PWO, "Page wisp flap 2: wings down"),
}

if __name__ == "__main__":
    for kind in sys.argv[1:] or FOES:
        fr = build(kind)
        preview(kind, fr)
        for name, _g, n in fr:
            print(name, n, "colours")
