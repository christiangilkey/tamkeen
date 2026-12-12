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
    for name, entry in spec.items():
        rows, parts, order, title = entry[:4]
        opt = entry[4] if len(entry) > 4 else {}              # the action frames: placed after the fit (see ACTIONS)
        if kind in FIT and opt.get("fit", True):
            rows = fit(rows, *FIT[kind])
        if opt.get("flip"):
            rows = [r[::-1] for r in rows]
        if opt.get("dx") or opt.get("dy"):
            rows = shift(rows, opt.get("dx", 0), opt.get("dy", 0))
        if opt.get("puts"):
            rows = put(rows, opt["puts"])
        grid = frame(rows, parts, order)
        if opt.get("glow"):
            glow_ring(grid, opt["glow"])
        edge = [(x, y) for y, r in enumerate(grid) for x, c in enumerate(r) if c and c != OUT and (x in (0, len(r) - 1) or y in (0, len(grid) - 1))]
        assert not edge, (name, edge[:4])
        out.append((name, grid, write_plan(name, grid, title)))
    return out


def preview(kind, frames, scale=8):
    from PIL import Image
    pad = 8
    n = len(frames[0][1])                                           # 32, or 48 for a medium foe
    im = Image.new("RGBA", (len(frames) * (n * scale + pad) + pad, n * scale + 2 * pad), (84, 126, 100, 255))
    for i, (_name, grid, _n) in enumerate(frames):
        f = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        for y, r in enumerate(grid):
            for x, c in enumerate(r):
                if c:
                    f.putpixel((x, y), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
        im.alpha_composite(f.resize((n * scale, n * scale), Image.NEAREST), (pad + i * (n * scale + pad), pad))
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


# ================================================================ ACTIONS (brief 1.1): warn (3 frames), attack (3-4),
# hurt (2), leave (5). Most are the idle and walk maps moved, crouched, lifted or turned; the new shapes (the thornhog's
# rolling ball, the inkling's splat and burst of letters, the page wisp's blank page) are typed below. An entry's fifth
# item places the frame after the fit: flip (turned to go home, facing right), dx/dy, puts (single pixels in the frame's
# own coordinates) and glow (a soft ring round the outline). Locals leaving shake off the fog: the wisp lifts away and
# the violet leaves their eyes (the "clear" eye colours below).
SOFT = "~^%&"                                                     # + the Remembered teal's motes: no outline either
FX = {"~": "#a884f3", "^": "#eaaded", "%": "#8ff8e2", "&": "#30e1b9", "Y": "#a884f3", "J": "#eaaded", "O": "#8ff8e2", "D": "#c7dcd0"}


def shift(rows, dx, dy=0):
    W, H = len(rows[0]), len(rows)
    out = []
    for y in range(H):
        src = rows[y - dy] if 0 <= y - dy < H else "." * W
        out.append("." * dx + src[:W - dx] if dx >= 0 else src[-dx:] + "." * -dx)
    return out


def glow_ring(grid, colour):
    """A soft 1 px ring outside the outline (the page wisp's edges glowing as it aims)."""
    H, W = len(grid), len(grid[0])
    ring = [(x, y) for y in range(1, H - 1) for x in range(1, W - 1) if grid[y][x] is None and any(
        grid[y + dy][x + dx] == OUT for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        grid[y][x] = colour


def wisp_off(x, y, k):
    """The fog's wisp leaving a local's back: k=1 lifted clear of it, k=2 higher and thinning, k=3 a last glint."""
    if k == 1:
        return [(x + 1, y - 2, "~"), (x + 2, y - 2, "~"), (x + 2, y - 3, "~"), (x + 1, y - 4, "~"), (x + 2, y - 4, "^"),
                (x, y - 5, "~"), (x + 1, y - 5, "^"), (x - 1, y - 6, "^")]
    if k == 2:
        return [(x + 2, y - 5, "~"), (x + 3, y - 6, "~"), (x + 2, y - 7, "^"), (x + 1, y - 8, "^"), (x + 3, y - 8, "~")]
    return [(x + 2, y - 9, "^"), (x + 4, y - 8, "^")]


# The loose letters are the Muffles' own forgotten script (web/game-art/muffle/glyphs.png), never our letters: the owner
# had that script drawn so no symbol looks like a real letter, and the game is played in 18 languages. These are its
# glyphs cut down to 5 x 5, one stroke a pixel wide: the eye (0), the step (5), the reticle (7), the key (10), the heart (4).
GLYPHS = [("..Y..", ".Y.Y.", "Y.J.Y", ".Y.Y.", "..Y.."),
          ("JY...", "Y.Y..", "YYYYY", "..Y.Y", "...YY"),
          (".J.Y.", "YY.YY", "..Y..", "YY.YY", ".Y.Y."),
          ("JYYYY", "Y...Y", "Y.Y.Y", "Y.YYY", "Y...."),
          (".J.Y.", "Y.Y.Y", "Y...Y", ".Y.Y.", "..Y..")]


def glyph(x, y, n):
    """One loose letter (a small Muffle glyph glowing violet) with its top left at (x, y)."""
    return [(x + i, y + j, c) for j, r in enumerate(GLYPHS[n % len(GLYPHS)]) for i, c in enumerate(r) if c != "."]


# ---------------------------------------------------------------- Thornhog
TH_CLEAR = dict(TH, E="#2e222f", e="#ffffff", **FX)               # the violet gone from its eye: a dark bright eye
TH_SHUT = dict(TH, E="#45293f", e="#966c6c", **FX)
THX = dict(TH, **FX)


def th_ball(rot):
    """Curled into a ball of quills (the bramble stem round it, its pale belly and snout tucked in), turned rot
    quarter-turns anticlockwise: rolling left. Light stays at the top left as it turns."""
    import math
    cx, cy = 15.5, 18.5
    rows = []
    for y in range(32):
        r_ = ""
        for x in range(32):
            dx, dy = x - cx, y - cy
            for _ in range(rot):
                dx, dy = -dy, dx
            r = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            R = 10.3 + 0.55 * math.sin(5 * a + 1) + 0.35 * math.sin(3 * a + 2)
            if r > R:
                r_ += "."
                continue
            ch = "b"
            if math.sin(4 * a + 0.55 * r) > 0.8 and r > 2.5:
                ch = "z"
            if r > R - 1.1 and math.sin(9 * a) > 0.75:
                ch = "t"
            if abs(a - 2.25) < 0.62 and r > R - 4.2:
                ch = "s"
                if abs(a - 2.25) < 0.22 and R - 3.6 < r < R - 1.6:
                    ch = "h"
                if abs(a - 2.25) < 0.2 and r >= R - 1.6:
                    ch = "n"
            if abs(r - 6.6) < 0.55 and -2.7 < a < 0.9:
                ch = "B"
            for ta in (-2.1, -0.95, 0.25):
                if math.hypot(dx - 7.5 * math.cos(ta), dy - 7.5 * math.sin(ta)) < 0.6:
                    ch = "T"
            bx, by = 3.6 * math.cos(-0.5), 3.6 * math.sin(-0.5)
            d = math.hypot(dx - bx, dy - by)
            if d < 1.6:
                ch = "W" if dx - bx < 0 and dy - by < 0 else "V"
                if d < 0.75 and dx - bx < 0:
                    ch = "w"
            lx, ly = 7.2 * math.cos(1.25), 7.2 * math.sin(1.25)
            if math.hypot(dx - lx, dy - ly) < 1.1:
                ch = "l"
            r_ += ch
        rows.append(r_)
    return wisp(rows, 18, 8)


def th_stem(rows):
    """The bramble stem through the quills, without the fog's wisp (a local that has shaken it off)."""
    top = next(i for i, r in enumerate(rows) if "b" in r) - 6
    rows = line(rows, [(12, 11 + top), (16, 14 + top), (19, 17 + top)], "B")
    rows = line(rows, [(12, 12 + top), (16, 15 + top)], "B")
    rows = line(rows, [(23, 18 + top), (27, 20 + top), (30, 20 + top)], "B")
    return put(rows, [(14, 11 + top, "T"), (26, 19 + top, "T"), (29, 19 + top, "T")])


_TB = "lwWVTBtnhsbz"
TH_WALK = thornhog(legs(TH_IDLE_1, 27, TH_STRIDE))
TH_LOW = thornhog(sink(legs(TH_IDLE_1, 27, TH_TOGETHER), 27, 2), 1)
TH_BARE = thornhog(TH_IDLE_1)
FOES["thornhog"].update({
    "thornhog_warn_1": (TH_WALK, THX, _ORD, "Thornhog warn 1: scrapes the ground"),
    "thornhog_warn_2": (TH_LOW, THX, _ORD, "Thornhog warn 2: head down, hunched"),
    "thornhog_warn_3": (th_ball(0), THX, _TB, "Thornhog warn 3: curled into a ball", {"fit": False}),
    "thornhog_attack_1": (th_ball(1), THX, _TB, "Thornhog roll 1 (a quarter turn each frame)", {"fit": False}),
    "thornhog_attack_2": (th_ball(2), THX, _TB, "Thornhog roll 2", {"fit": False}),
    "thornhog_attack_3": (th_ball(3), THX, _TB, "Thornhog roll 3", {"fit": False}),
    "thornhog_attack_4": (th_ball(0), THX, _TB, "Thornhog roll 4", {"fit": False}),
    "thornhog_hurt_1": (thornhog(sink(TH_IDLE_1, 27), 1), TH_SHUT, _ORD, "Thornhog hurt 1: flinches, eye shut"),
    "thornhog_hurt_2": (thornhog(TH_IDLE_1), THX, _ORD, "Thornhog hurt 2"),
    "thornhog_leave_1": (thornhog(TH_IDLE_1, 1), THX, _ORD, "Thornhog leave 1: the fog stirs off its back"),
    "thornhog_leave_2": (th_stem(TH_IDLE_1), TH_CLEAR, _ORD, "Thornhog leave 2: the wisp lifts away, the violet leaves its eye",
                         {"puts": wisp_off(25, 9, 1)}),
    "thornhog_leave_3": (th_stem(TH_IDLE_1), TH_CLEAR, _ORD, "Thornhog leave 3: the fog thins away", {"puts": wisp_off(25, 9, 2)}),
    "thornhog_leave_4": (th_stem(legs(TH_IDLE_1, 27, TH_STRIDE)), TH_CLEAR, _ORD, "Thornhog leave 4: walks off home (the game faces it the way it goes)",
                         {"puts": wisp_off(25, 11, 3)}),
    "thornhog_leave_5": (th_stem(sink(legs(TH_IDLE_1, 27, TH_TOGETHER), 27)), TH_CLEAR, _ORD, "Thornhog leave 5: trundles off"),
})


# ---------------------------------------------------------------- Puffcap
PCX = dict(PC, **FX)
PC_CLEAR = dict(PC, E="#3e3546", **FX)
PC_SHUT = dict(PC, E="#ab947a", **FX)
PC_GLOW = dict(PC, c=(TEAL, 3, 1.5, 0.7), S="#8ff8e2", P="#ffffff", m=(MOSS, 3, 1.0), **FX)
PC_ROOTS_IN = [                                                     # roots dug in: they reach below the feet
    "......rrrrsss.....ssssrrrr......",
    ".....rrrr...........rr.rrrr.....",
    "....rr.rr.............rr..rr....",
    "....r...r.............r....r....",
]
PC_ROOTS_DEEP = [
    "......rrrrsss.....ssssrrrr......",
    ".....rrrrr.........rrr.rrrr.....",
    "....rr.rr.r.......r.rr..rrr.....",
    "...rr...r.r.......r..r...r.r....",
]
_PW1 = wisp(PC_IDLE_1, 22, 6)
FOES["puffcap"].update({
    "puffcap_warn_1": (wisp(sink(PC_IDLE_1, 27), 22, 7), PCX, _PO, "Puffcap warn 1: plants its feet"),
    "puffcap_warn_2": (wisp(legs(sink(PC_IDLE_1, 27), 27, PC_ROOTS_IN), 22, 7, 1), PCX, _PO, "Puffcap warn 2: roots dig in"),
    "puffcap_warn_3": (wisp(legs(sink(PC_IDLE_1, 27), 27, PC_ROOTS_DEEP), 22, 7), PC_GLOW, _PO,
                       "Puffcap warn 3: roots deep, the cap starts to glow"),
    "puffcap_attack_1": (wisp(legs(sink(PC_IDLE_1, 27), 27, PC_ROOTS_DEEP), 22, 7, 1), PC_GLOW, _PO,
                         "Puffcap moss ring 1: it glows", {"puts": [(3, 14, "%"), (28, 12, "&"), (6, 8, "&")]}),
    "puffcap_attack_2": (wisp(legs(PC_IDLE_1, 27, PC_ROOTS_DEEP), 22, 6), PC_GLOW, _PO, "Puffcap moss ring 2: brightest",
                         {"puts": [(2, 11, "%"), (29, 9, "%"), (5, 5, "&"), (26, 4, "&"), (1, 20, "&"), (30, 18, "&")]}),
    "puffcap_attack_3": (wisp(legs(sink(PC_IDLE_1, 27), 27, PC_ROOTS_DEEP), 22, 7, 1), PCX, _PO,
                         "Puffcap moss ring 3: the glow sinks into the ring", {"puts": [(2, 7, "%"), (29, 5, "&")]}),
    "puffcap_hurt_1": (wisp(sink(PC_IDLE_1, 19), 22, 7, 1), PC_SHUT, _PO, "Puffcap hurt 1: squashed, eyes shut"),
    "puffcap_hurt_2": (wisp(PC_IDLE_1, 22, 6), PCX, _PO, "Puffcap hurt 2"),
    "puffcap_leave_1": (PC_IDLE_1, PCX, _PO, "Puffcap leave 1: the fog lifts off its cap", {"puts": wisp_off(21, 9, 1)}),
    "puffcap_leave_2": (PC_IDLE_1, PC_CLEAR, _PO, "Puffcap leave 2: the violet clears from its eyes",
                        {"puts": wisp_off(21, 9, 2)}),
    "puffcap_leave_3": (sink(PC_IDLE_1, 19, 2), PC_CLEAR, _PO, "Puffcap leave 3: a little bow", {"puts": wisp_off(21, 10, 3)}),
    "puffcap_leave_4": (PC_IDLE_1, PC_CLEAR, _PO, "Puffcap leave 4: waddles off home (the game faces it the way it goes)"),
    "puffcap_leave_5": (sink(legs(PC_IDLE_1, 27, PC_STEP), 27), PC_CLEAR, _PO, "Puffcap leave 5: waddles off"),
})


# ---------------------------------------------------------------- Lily leaper
LLX = dict(LL, **FX)
LL_CLEAR = dict(LL, E="#f9c22b", **FX)                             # a frog's own gold eye
LL_SHUT = dict(LL, E="#547e64", q="#313638", w="#547e64", **FX)
LL_SING = dict(LL_CLEAR, t=("0eaf9b 30e1b9 8ff8e2 ffffff", 2, 0.8, 0.4))
NOTE = [(0, 3, "O"), (1, 3, "O"), (0, 4, "O"), (1, 4, "O"), (2, 0, "O"), (2, 1, "O"), (2, 2, "O"), (2, 3, "O"),
        (3, 0, "O"), (4, 1, "O")]


def note(x, y):
    return [(x + i, y + j, c) for i, j, c in NOTE]


LL_LEAP = put(rise(LL_1, 6), [(25, 21, "F"), (26, 22, "F"), (27, 23, "F"), (28, 24, "F"), (24, 22, "F"), (25, 23, "F"),
                              (26, 24, "F")])
FOES["lily_leaper"].update({
    "lily_leaper_warn_1": (wisp(LL_PUFF, 23, 13, 1), LLX, _LO, "Lily leaper warn 1: the throat puffs (a croak)"),
    "lily_leaper_warn_2": (wisp(sink(LL_PUFF, 27), 23, 14), LLX, _LO, "Lily leaper warn 2: crouches"),
    "lily_leaper_warn_3": (wisp(sink(LL_PUFF, 27, 2), 23, 15, 1), LLX, _LO, "Lily leaper warn 3: crouched low"),
    "lily_leaper_attack_1": (wisp(rise(LL_1, 3), 23, 10), LLX, _LO, "Lily leaper leap 1: springs up"),
    "lily_leaper_attack_2": (wisp(LL_LEAP, 23, 7, 1), LLX, _LO, "Lily leaper leap 2: stretched out, legs trailing"),
    "lily_leaper_attack_3": (wisp(sink(LL_1, 27, 2), 23, 15), LLX, _LO, "Lily leaper leap 3: lands squat"),
    "lily_leaper_hurt_1": (wisp(LL_PUFF, 23, 13, 1), LL_SHUT, _LO, "Lily leaper hurt 1: gulps, eye shut"),
    "lily_leaper_hurt_2": (wisp(LL_1, 23, 13), LLX, _LO, "Lily leaper hurt 2"),
    "lily_leaper_leave_1": (LL_PUFF, LLX, _LO, "Lily leaper leave 1: the fog lifts off its back",
                            {"puts": wisp_off(22, 13, 1)}),
    "lily_leaper_leave_2": (LL_PUFF, LL_SING, _LO, "Lily leaper leave 2: one clear sung note, the throat glowing",
                            {"puts": wisp_off(22, 13, 2) + note(2, 2)}),
    "lily_leaper_leave_3": (LL_1, LL_CLEAR, _LO, "Lily leaper leave 3: the note rises", {"puts": note(4, 1)}),
    "lily_leaper_leave_4": (sink(LL_1, 27), LL_CLEAR, _LO, "Lily leaper leave 4: crouches to hop home (the game faces it the way it goes)"),
    "lily_leaper_leave_5": (rise(LL_1, 3), LL_CLEAR, _LO, "Lily leaper leave 5: hops away"),
})


# ---------------------------------------------------------------- Inkling: a making, so it bursts into loose letters
INX = dict(IN, **FX)
IN_SHUT = dict(IN, E="#45293f", e="#45293f", **FX)
IN_SPLAY = [((6, 18), (2, 19), (0, 23), (0, 28)), ((10, 19), (7, 23), (5, 28)),
            ((21, 19), (25, 23), (27, 28)), ((26, 18), (30, 19), (31, 23), (31, 28))]
IN_TUCK = [((6, 18), (4, 20), (5, 23)), ((10, 19), (9, 22)), ((21, 19), (23, 22)), ((26, 18), (28, 20), (27, 23))]
IN_SPLAT = [
    "................................",
] * 17 + [
    "........d...............d.......",
    ".....d..............d.......d...",
    "................................",
    "...d.......iiiiiiiiii........d..",
    ".......iiiiiiiiiiiiiiiiiii......",
    "....iiiiGgiiiiiiiiiiiiiiiiiii...",
    "..iiiiiGgiiiWWWiiiiWWWiiiiiiiii.",
    ".iiiiiiiiiiiWEeiiiiWEeiiiiiiiiii",
    ".iiiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
    "..iiiiiiiiiiiiiiiiiiiiiiiiiiiiii",
    "...dddiiiiiiiiiiiiiiiiiiiiiiiidd",
    ".....ddd..iiiiiiiiii.iiiiiiii.dd",
    "................................",
    "................................",
    "................................",
]
IN_CORE = [                                                         # what's left of the blot as the letters burst out
    "................................",
] * 12 + [
    "................................",
    "...........ii...................",
    "..........iiiiiii..i............",
    ".........iiiiiiiiiiii...........",
    "........iiiiWWWiiiiiii..........",
    "........iiiiWEeiiiiiiii.........",
    ".........iiiiiiiiiiiii..........",
    "..........iiiiiiiiiii...........",
    "............iii..ii.............",
    "............dd..................",
] + ["................................"] * 10
BLANK = ["." * 32] * 32
FOES["inkling"].update({
    "inkling_warn_1": (inkling(IN_LEGS_1, 1), INX, _IO, "Inkling warn 1: sags"),
    "inkling_warn_2": (inkling(IN_SPLAY, 2), INX, _IO, "Inkling warn 2: squashes flat, legs splay"),
    "inkling_warn_3": (inkling(IN_SPLAY, 3), INX, _IO, "Inkling warn 3: flattest"),
    "inkling_attack_1": (rise(inkling(IN_TUCK), 2), INX, _IO, "Inkling hop 1: springs, legs tucked"),
    "inkling_attack_2": (rise(inkling(IN_TUCK), 4), INX, _IO, "Inkling hop 2: stretched mid-hop"),
    "inkling_attack_3": (IN_SPLAT, INX, _IO, "Inkling hop 3: splat"),
    "inkling_hurt_1": (inkling(IN_LEGS_1, 1), IN_SHUT, _IO, "Inkling hurt 1: sags, eyes squeezed"),
    "inkling_hurt_2": (IN_IDLE_1, INX, _IO, "Inkling hurt 2"),
    "inkling_leave_1": (IN_IDLE_1, INX, _IO, "Inkling leave 1: a letter glints through the ink",
                        {"puts": glyph(10, 15, 0)}),
    "inkling_leave_2": (IN_IDLE_1, INX, _IO, "Inkling leave 2: more letters show through",
                        {"puts": glyph(6, 16, 1) + glyph(13, 14, 0) + glyph(21, 16, 3)}),
    "inkling_leave_3": (IN_IDLE_1, INX, _IO, "Inkling leave 3: the letters press out of its sides",
                        {"puts": glyph(1, 15, 1) + glyph(13, 14, 0) + glyph(26, 15, 3)}),
    "inkling_leave_4": (IN_CORE, INX, _IO, "Inkling leave 4: it bursts into loose letters",
                        {"puts": glyph(2, 11, 1) + glyph(23, 10, 3) + glyph(4, 21, 2) + glyph(23, 21, 4) + glyph(13, 5, 0)}),
    "inkling_leave_5": (BLANK, INX, _IO, "Inkling leave 5: the letters fly apart",
                        {"fit": False, "puts": glyph(1, 6, 1) + glyph(26, 5, 3) + glyph(2, 23, 2) + glyph(26, 22, 4)
                         + glyph(13, 1, 0) + [(14, 24, "d"), (17, 26, "d")]}),
})


# ---------------------------------------------------------------- Page wisp: unfolds and floats down, blank
PWX = dict(PW, **FX)
PW_SHUT = dict(PW, E="#625565", **FX)
PW_BLANK = dict(PW, w=(PAPER, 2, 0.6, 0.3), E="#7f708a", **FX)     # the writing faded off it, the fog gone
PG = dict(PWX, N=(PAPER, 3, 1.0, 0.3), c="#9babb2", f=(PAPER, 2, 0.8, 0.3))
def page(flip=False):
    """The blank page the wisp unfolds into: a thin sheet tipped down at the left, its left edge torn where it came out
    of the book, the fold it was creased along, and one corner still turned over."""
    torn = {8: 1, 9: 0, 10: 2, 11: 1, 12: 0, 13: 1, 14: 2, 15: 0, 16: 1}
    rows = [["."] * 32 for _ in range(32)]
    for x in range(4, 29):
        top = round(13 - (x - 4) * 5 / 24)
        for y in range(top, top + 7):
            if x - 4 < torn.get(y - top + 8, 0):
                continue
            rows[y][x] = "N"
    for y in range(8, 21):                                           # the old fold
        x = 16 + (y - 11) // 3
        if rows[y][x] == "N":
            rows[y][x] = "c"
    for x, y in ((28, 8), (27, 8), (28, 9), (26, 8), (27, 9), (28, 10)):   # the turned-over corner
        if rows[y][x] == "N":
            rows[y][x] = "f"
    rows = ["".join(r) for r in rows]
    return [r[::-1] for r in rows] if flip else rows


PAGE_A, PAGE_B = page(), page(True)
PAGE_TORN = ["".join("." if x >= 20 else c for x, c in enumerate(r)) for r in PAGE_A]   # its right end gone to letters
FOES["page_wisp"].update({
    "page_wisp_warn_1": (PW_UP, PWX, _PWO, "Page wisp warn 1: aims, wings up"),
    "page_wisp_warn_2": (PW_UP, PWX, _PWO, "Page wisp warn 2: its edges glow", {"glow": "#6b3e75"}),
    "page_wisp_warn_3": (PW_UP, PWX, _PWO, "Page wisp warn 3: glowing bright", {"glow": "#a884f3"}),
    "page_wisp_attack_1": (PW_DOWN, PWX, _PWO, "Page wisp paper cuts 1: wings snap down, three darts fly",
                           {"glow": "#a884f3", "puts": [(2, 3, "D"), (3, 3, "D"), (4, 4, "D"), (1, 6, "D"), (2, 6, "D"),
                                                         (3, 6, "D"), (2, 9, "D"), (3, 8, "D"), (4, 8, "D")]}),
    "page_wisp_attack_2": (PW_DOWN, PWX, _PWO, "Page wisp paper cuts 2: the darts away"),
    "page_wisp_attack_3": (PW_UP, PWX, _PWO, "Page wisp paper cuts 3: wings up again"),
    "page_wisp_hurt_1": (PW_DOWN, PW_SHUT, _PWO, "Page wisp hurt 1: buffeted, eye shut"),
    "page_wisp_hurt_2": (PW_UP, PWX, _PWO, "Page wisp hurt 2"),
    "page_wisp_leave_1": (PW_DOWN, PW_BLANK, _PWO, "Page wisp leave 1: the writing fades off it"),
    "page_wisp_leave_2": (PAGE_A, PG, "cfN", "Page wisp leave 2: it unfolds into a blank page", {"fit": False}),
    "page_wisp_leave_3": (PAGE_A, PG, "cfN", "Page wisp leave 3: floats down", {"fit": False, "dy": 3}),
    "page_wisp_leave_4": (PAGE_TORN, PG, "cfN", "Page wisp leave 4: the page tears into loose letters",
                          {"fit": False, "dy": 5, "puts": glyph(22, 9, 3) + glyph(25, 17, 0) + [(20, 22, "D")]}),
    "page_wisp_leave_5": (BLANK, PG, "cfN", "Page wisp leave 5: the letters fly off; a scrap of page drifts",
                          {"fit": False, "puts": glyph(3, 9, 4) + glyph(24, 4, 3) + glyph(26, 19, 0) + glyph(12, 21, 2)
                           + [(15, 12, "D"), (16, 12, "D"), (16, 13, "D")]}),
})


if __name__ == "__main__":
    for kind in sys.argv[1:] or FOES:
        fr = build(kind)
        preview(kind, fr)
        for name, _g, n in fr:
            print(name, n, "colours")
