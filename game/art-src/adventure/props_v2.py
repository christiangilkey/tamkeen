"""Willow falls' props and decals (game/adventure-art-brief.md 2.2), drawn to game/ART-STYLE.md by the asset chat.

Same method as foes_v2.py and things_v2.py: each picture is typed here by hand as shapes (a silhouette's top edge,
clumps, canes, berries, thorns), turned into a part map and shaded by foes_v2.frame (Resurrect 64 only, light from
the top left, flecks, one #2e222f outline outside only). Like every prop in web/game-art/battle/terrain/ each
picture carries its soft ground shadow, here #2e222f (the palette's darkest) at alpha 110, an ellipse to the lower
right. Writes plans/<name>_<n>.txt, which the Aseprite drawing (through the MCP) must match pixel for pixel, and
preview/<name>.png. Variants and frames sit side by side in one strip.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/props_v2.py [name ...]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, R64, frame  # noqa: E402

SHADOW = "#2e222f6e"                                                # the ground shadow: #2e222f at alpha 110

# Ramps, darkest first, all Resurrect 64
HEDGE = "313638 165a4c 239063 1ebc73 91db69"                        # bramble leaves: deep teal-green to spring
LEAFC = "165a4c 239063 1ebc73 91db69 cddf6c"                        # the lit leaf clumps on top
CANE = "45293f 7a3045 9e4539 cd683d e6904e"                         # the thornhog's canes: wine to amber
BERRY = "2e222f 45293f 6b3e75 905ea9 a884f3"                        # blackberries
DRY = "45293f 4c3e24 694f62 966c6c ab947a"                          # withered bramble: brown going grey
DRYLEAF = "4c3e24 676633 a2a947 b2ba90"                               # the last leaves, yellowed
DRYCANE = "45293f 694f62 966c6c ab947a c7dcd0"
REED = "165a4c 239063 1ebc73 91db69 cddf6c"
BLADE = "313638 165a4c 239063 1ebc73 91db69"
CATTAIL = "45293f 6e2727 9e4539 cd683d e6904e"
THORN, RED = "#fbb954", "#b33831"

BRAMBLE_PARTS = dict(f=(HEDGE, 2, 1.3, 0.6), c=(CANE, 2, 0.6, 0.3), k=(BERRY, 2, 1.0, 0.0), t=THORN, r=RED,
                     **{ch: (LEAFC, 2, 1.2, 0.6) for ch in "abdegijm"})
DRY_PARTS = dict(f=(DRY, 2, 1.3, 0.9), c=(DRYCANE, 2, 0.6, 0.3), t="#c7dcd0",
                 **{ch: (DRYLEAF, 2, 1.2, 0.8) for ch in "abdegijm"})
ORDER = "ktrcabdegijmf"                                             # front to back (cast shade)


def _line(p, q):
    (x0, y0), (x1, y1) = p, q
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x1 > x0 else -1), (1 if y1 > y0 else -1)
    err, out = dx + dy, []
    while True:
        out.append((x0, y0))
        if (x0, y0) == (x1, y1):
            return out
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def bramble(W, H, x0, top, bot, clumps, canes, thorns=(), berries=(), red=(), hole=None, shade=None):
    """A bramble mound: its top edge (one row a column from x0), filled down to row bot; leaf clumps (cx, cy, r,
    letter); canes as polylines; thorns, 2x2 berries, single red (unripe) berries. hole(x, y) -> colour carves an
    opening. shade: the shadow ellipse (cx, cy, rx, ry)."""
    g = [["."] * W for _ in range(H)]

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = ch
    for i, t in enumerate(top):
        if t is not None:
            for y in range(t, bot + 1):
                put(x0 + i, y, "f")
    for cx, cy, r, ch in clumps:
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r and y <= bot:
                    put(x, y, ch)
    fixed = {}
    if hole:
        for y in range(H):
            for x in range(W):
                c = hole(x, y)
                if c:
                    g[y][x], fixed[(x, y)] = "h", c
    for pts in canes:
        for a, b in zip(pts, pts[1:]):
            for x, y in _line(a, b):
                put(x, y, "c")
    for x, y in thorns:
        put(x, y, "t")
    for x, y in berries:
        for dx in (0, 1):
            for dy in (0, 1):
                put(x + dx, y + dy, "k")
    for x, y in red:
        put(x, y, "r")
    return g, fixed, shade


def render(spec, parts):
    g, fixed, shade = spec
    rows = ["".join(r) for r in g]
    grid = frame(rows, dict(parts, h="#000000"), ORDER)
    for (x, y), c in fixed.items():
        grid[y][x] = c
    if shade:
        cx, cy, rx, ry = shade
        for y in range(len(grid)):
            for x in range(len(grid[0])):
                if grid[y][x] is None and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    grid[y][x] = SHADOW
    return grid


# ================================================================ prop_bramble_hedge: 32 x 16, 3 variants. The
# Thornhog's old trails, overgrown into low hedges: a mound of dark leaves, lit clumps on top, its wine canes arching
# out of it with pale thorns, a few blackberries and unripe red ones. Its foot on row 12, the shadow below.
HEDGES = [
    dict(top=[10, 8, 7, 6, 6, 5, 5, 6, 6, 7, 7, 6, 5, 4, 4, 5, 5, 6, 6, 5, 5, 6, 7, 7, 8, 8, 9, 11],
         clumps=[(6, 6, 3, "a"), (14, 5, 3, "b"), (21, 6, 3, "d"), (26, 8, 2, "e"), (10, 9, 2, "g")],
         canes=[[(1, 11), (5, 7), (10, 5), (15, 7), (18, 11)], [(13, 12), (19, 6), (24, 4), (28, 6), (30, 9)]],
         thorns=[(9, 4), (16, 8), (23, 3), (29, 7), (2, 10)], berries=[(8, 10), (17, 9), (25, 10)],
         red=[(12, 8), (20, 10)]),
    dict(top=[11, 9, 8, 8, 7, 7, 7, 8, 8, 7, 6, 6, 6, 7, 7, 8, 8, 7, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11],
         clumps=[(5, 8, 2, "a"), (11, 7, 3, "b"), (19, 7, 3, "d"), (25, 9, 2, "e"), (15, 10, 2, "g")],
         canes=[[(2, 12), (7, 8), (12, 6), (16, 8)], [(14, 12), (18, 7), (22, 5), (27, 8), (29, 12)]],
         thorns=[(11, 5), (22, 4), (6, 7), (28, 9), (17, 6)], berries=[(9, 11), (21, 10)],
         red=[(26, 9), (13, 9), (6, 10)]),
    dict(top=[9, 7, 5, 4, 4, 3, 3, 4, 5, 6, 7, 7, 8, 8, 8, 8, 9, 9, 8, 8, 9, 9, 10, 10, 10, 11, 11, 12],
         clumps=[(6, 5, 3, "a"), (10, 8, 3, "b"), (17, 9, 2, "d"), (22, 10, 2, "e"), (4, 9, 2, "g")],
         canes=[[(1, 9), (4, 4), (9, 2), (13, 5), (15, 12)], [(10, 12), (16, 8), (21, 7), (26, 9), (30, 12)]],
         thorns=[(3, 4), (9, 1), (14, 6), (21, 6), (27, 8)], berries=[(12, 10), (24, 10)],
         red=[(7, 8), (19, 11)]),
]


def hedge(v):
    return render(bramble(32, 16, 2, v["top"], 12, v["clumps"], v["canes"], v["thorns"], v["berries"], v["red"],
                          shade=(17, 13.5, 14.5, 2.2)), BRAMBLE_PARTS)


# ================================================================ prop_bramble_tunnel: 48 x 32, 2 frames. A bramble
# arch over a secret path (the Thornhog's): a dark mouth with a dirt trail running into it, canes framing it. Frame 2,
# "cleared": the thornhogs are beaten and their brambles wither, two low grey-brown heaps either side of the open path,
# broken canes lying on it. Its foot on row 28.
TUN_TOP = [21, 18, 15, 13, 11, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 4, 3, 3, 4, 4, 3, 3, 3, 4, 4, 3, 3, 4, 4, 5, 5, 5, 6, 6,
           7, 8, 9, 9, 10, 11, 12, 14, 16, 18, 20, 22]


def _mouth(x, y):
    """The arch's dark mouth (x 16-31, its round top at row 13) and the dirt trail running into it."""
    dx = abs(x - 23.5)
    inside = (dx <= 7.5 and y >= 21 and y <= 28) or (13 <= y < 21 and (dx / 8) ** 2 + ((y - 21) / 8) ** 2 <= 1)
    if not inside:
        return None
    if y >= 26 and dx <= 3.5 - (28 - y):
        return "#694f62" if (x + y) % 3 else "#4c3e24"           # the trail, narrowing into the dark
    if y >= 25 and dx <= 5.5 - (28 - y):
        return "#4c3e24"
    if dx >= 6.5 and x > 23.5:
        return "#374e4a"                                          # the lit inner wall on the right
    return "#313638"


def tunnel():
    return render(bramble(
        48, 32, 1, TUN_TOP, 28,
        clumps=[(8, 14, 4, "a"), (14, 7, 4, "b"), (22, 5, 4, "d"), (31, 6, 4, "e"), (39, 12, 4, "g"),
                (5, 22, 3, "i"), (42, 21, 3, "j"), (27, 10, 3, "m")],
        canes=[[(0, 26), (5, 15), (12, 8), (19, 5)], [(20, 4), (27, 3), (34, 6), (41, 12), (47, 22)],
               [(14, 28), (15, 20), (18, 14)], [(33, 28), (32, 20), (29, 14)], [(3, 27), (9, 20), (13, 26)]],
        thorns=[(6, 14), (13, 6), (26, 2), (35, 5), (43, 15), (17, 13), (30, 13), (10, 19)],
        berries=[(9, 24), (19, 9), (36, 9), (40, 18), (27, 7)], red=[(12, 13), (33, 11), (44, 24), (4, 19)],
        hole=_mouth, shade=(25, 29.5, 23, 2.5)), BRAMBLE_PARTS)


def tunnel_cleared():
    # two low heaps either side of the open path, dead grey canes standing out of them, broken ones lying across it
    left = [27, 25, 23, 22, 21, 21, 20, 20, 21, 22, 23, 24, 25, 27]                       # x 1-14
    right = [27, 25, 24, 23, 22, 21, 21, 20, 20, 21, 22, 23, 25, 27]                      # x 33-46
    top = left + [None] * 18 + right
    return render(bramble(
        48, 32, 1, top, 28,
        clumps=[(5, 23, 2, "a"), (10, 22, 2, "b"), (38, 22, 2, "e"), (42, 23, 2, "g")],
        canes=[[(3, 26), (4, 16)], [(6, 22), (9, 14), (12, 17)], [(11, 25), (14, 19)], [(35, 24), (36, 15)],
               [(39, 22), (41, 14), (44, 18)], [(44, 26), (46, 21)], [(17, 28), (22, 26)], [(25, 27), (30, 28)]],
        thorns=[(4, 15), (9, 13), (36, 14), (41, 13), (14, 18)], shade=(25, 29.5, 23, 2.5)), DRY_PARTS)


# ================================================================ prop_reeds: 16 x 32, 2 variants. Reeds by the water:
# thin stalks, two with brown cattail heads, long blades leaning out from the foot. Foot on row 28.
REEDS = [
    dict(stalks=[(4, 8), (7, 4), (9, 10), (11, 6), (13, 14)], tails=[7, 11],
         blades=[[(3, 28), (1, 20)], [(6, 28), (5, 17)], [(10, 28), (12, 18)], [(12, 28), (14, 22)]]),
    dict(stalks=[(3, 12), (6, 5), (8, 9), (10, 3), (12, 11)], tails=[6, 10],
         blades=[[(2, 28), (0, 21)], [(5, 28), (3, 16)], [(9, 28), (11, 15)], [(12, 28), (15, 22)]]),
]


def reeds(v):
    g = [["."] * 16 for _ in range(32)]
    for pts in v["blades"]:
        for x, y in _line(*pts):
            g[y][x] = "b"
    for x, t in v["stalks"]:
        for y in range(t, 29):
            g[y][x] = "q"
        if x in v["tails"]:
            for y in range(t + 2, t + 7):
                g[y][x] = g[y][x + 1] = "n"
    return render((g, {}, (8.5, 29.5, 6.5, 1.8)),
                  dict(q=(REED, 2, 0.8, 0.5), b=(BLADE, 2, 0.8, 0.5), n=(CATTAIL, 2, 1.5, 0.3)))



# ---------------------------------------------------------------- Decals (ground scatter, 16x16 cells)
# Like the original decals (decal_mushrooms, decal_flowers): tiny, no outline, a 1-2 px ground shadow, here
# #2e222f at alpha 100 (the originals: off-palette #140a26 at 100). Typed pixel for pixel.
DECAL_SHADOW = "#2e222f64"
SHROOM_KEY = dict(d="#0b5e65", m="#0b8a8f", t="#0eaf9b", l="#30e1b9", h="#8ff8e2", c="#fdcbb0", s="#ab947a",
                  k="#966c6c", S=DECAL_SHADOW)                  # Puffcap's teal caps, cream spots, pale stems

SHROOMS = [
    ["................",
     "................",
     "................",
     "................",
     "................",
     "................",
     ".....lht........",
     "....lctmm.......",
     "....ddddd.......",
     "......cs........",
     "......sk..ltm...",
     ".......SSSddd...",
     "...........c....",
     "...........sS...",
     "............S...",
     "................"],
    ["................",
     "................",
     "................",
     "................",
     "..lt............",
     "..dd............",
     "..sS.....ht.....",
     "........ltm.....",
     "........ddd.....",
     ".........cS.....",
     ".........sS.....",
     "...lt...........",
     "...ddS..........",
     "....sS..........",
     "................",
     "................"],
    ["................",
     "................",
     "................",
     "................",
     "......lhht......",
     ".....lcttmm.....",
     ".....ltcttm.....",
     ".....dddddd.....",
     ".......cs.......",
     ".......csS......",
     ".......skSS.....",
     "..lt.....SS.....",
     "..ddS...........",
     "...sS...........",
     "................",
     "................"],
    ["................",
     "................",
     "................",
     "................",
     "................",
     "................",
     "................",
     "......ht.lt.....",
     ".....lctmddS....",
     ".....ddddcsS....",
     ".......cssS.....",
     "...lt..skS......",
     "...ddS..SS......",
     "....sS..........",
     "................",
     "................"],
]


def typed(rows, key):
    return [[key[ch] if ch != "." else None for ch in r] for r in rows]


def shroom_mini(g, x, y, glow=False):
    """A 3-wide button mushroom with its cap's top row at y (used round the fairy ring)."""
    top, mid = ("h", "l") if glow else ("l", "t")
    for dx, ch in ((0, top), (1, mid), (2, "m")):
        g[y][x + dx] = SHROOM_KEY[ch]
    for dx in range(3):
        g[y + 1][x + dx] = SHROOM_KEY["d"]
    g[y + 2][x + 1] = SHROOM_KEY["c"]
    if g[y + 2][x + 2] is None:
        g[y + 2][x + 2] = DECAL_SHADOW


RING_MOSS = dict(dark="#4c3e24", body="#676633", lit="#a2a947", hi="#d5e04b")
RING_GLOW = dict(dark="#0b5e65", body="#0eaf9b", lit="#30e1b9", hi="#8ff8e2")
RING_N = 10                                                         # mushrooms round the ring


def fairy_ring(glow):
    import math
    W, H, cx, cy, rx, ry = 48, 32, 23.5, 15.5, 19.5, 11.0
    pal = RING_GLOW if glow else RING_MOSS
    g = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            dx, dy = (x - cx) / rx, (y - cy) / ry
            e, th = math.hypot(dx, dy), math.atan2(dy, dx)
            out = 1.0 + 0.06 * math.sin(9 * th + 0.5) + 0.03 * math.sin(17 * th)       # lumpy tufts outside
            inn = out - (0.26 + 0.07 * math.sin(7 * th + 1.0) + 0.04 * math.sin(13 * th + 2))
            if inn <= e <= out:
                f = (e - inn) / (out - inn)                                 # 0 inner edge .. 1 outer edge
                upleft = (dx * 0.8 + dy) < 0.15                             # light from the top left
                h = (x * 7 + y * 13) % 11
                if f > 0.55 and upleft:
                    c = pal["hi"] if h in (0, 6) else pal["lit"]
                elif f < 0.35 and not upleft:
                    c = pal["dark"]
                elif upleft:
                    c = pal["lit"] if h in (1, 5, 8) else pal["body"]
                else:
                    c = pal["dark"] if h in (2, 9) else pal["body"]
                g[y][x] = c
    for i in range(RING_N):
        th = 2 * math.pi * (i + 0.35) / RING_N
        x = round(cx + rx * 0.9 * math.cos(th)) - 1
        y = round(cy + ry * 0.9 * math.sin(th)) - 2
        shroom_mini(g, x, y, glow)
    if glow:                                                            # motes rising inside the healing ring
        for x, y in [(16, 10), (24, 8), (30, 13), (19, 17), (27, 19), (13, 15), (34, 10), (22, 13)]:
            g[y][x] = "#8ff8e2" if (x + y) % 2 else "#ffffff"
    return g


PROPS = {
    "prop_bramble_hedge": [(f"prop_bramble_hedge_{k + 1}", hedge(v), f"Bramble hedge, variant {k + 1} of 3")
                           for k, v in enumerate(HEDGES)],
    "prop_bramble_tunnel": [("prop_bramble_tunnel_1", tunnel(), "Bramble tunnel over the secret path"),
                            ("prop_bramble_tunnel_2", tunnel_cleared(), "Bramble tunnel cleared: withered heaps")],
    "prop_reeds": [(f"prop_reeds_{k + 1}", reeds(v), f"Reeds, variant {k + 1} of 2") for k, v in enumerate(REEDS)],
    "decal_mushroom_cluster": [(f"decal_mushroom_cluster_{k + 1}", typed(r, SHROOM_KEY),
                                f"Puffcap's mushrooms where the spray lands, cell {k + 1} of 4")
                               for k, r in enumerate(SHROOMS)],
    "decal_fairy_ring": [("decal_fairy_ring_1", fairy_ring(False), "Fairy ring: moss and tiny mushrooms"),
                         ("decal_fairy_ring_2", fairy_ring(True), "Fairy ring glowing teal: it heals you")],
}


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:7] not in R64 or (len(c) > 7 and c not in (SHADOW, DECAL_SHADOW))]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


def preview(name, frames, scale=4):
    from PIL import Image
    W, H = len(frames[0][1][0]), len(frames[0][1])
    bg = (42, 106, 60)
    im = Image.new("RGB", (len(frames) * (W + 2) * scale, H * scale), bg)
    for k, (_n, g, _t) in enumerate(frames):
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c:
                    rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
                    a = int(c[7:9], 16) / 255 if len(c) > 7 else 1
                    rgb = tuple(round(v * a + b * (1 - a)) for v, b in zip(rgb, bg))
                    for dy in range(scale):
                        for dx in range(scale):
                            im.putpixel(((k * (W + 2) + x) * scale + dx, y * scale + dy), rgb)
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / f"{name}.png")


if __name__ == "__main__":
    assert len(TUN_TOP) == 46
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr)
