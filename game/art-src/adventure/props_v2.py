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


def render(spec, parts, order=ORDER):
    g, fixed, shade = spec
    rows = ["".join(r) for r in g]
    grid = frame(rows, dict(parts, h="#000000"), order)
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


# ---------------------------------------------------------------- Lily leaper's water: lily pads and footbridges
LILY = dict(d="#165a4c", m="#239063", l="#1ebc73", h="#91db69", y="#cddf6c")
BLOOM = dict(W="#ffffff", w="#eaaded", q="#f68181", p="#f04f78", g="#f9c22b")


def lily(g, cx, cy, rx, ry, notch):
    """A small notched pad (no outline, like the decals): lit rim up-left, dark rim down-right, a 1 px shadow."""
    import math
    pts = set()
    for y in range(len(g)):
        for x in range(len(g[0])):
            dx, dy = (x - cx) / rx, (y - cy) / ry
            e = math.hypot(dx, dy)
            d = (math.atan2(dy, dx) - notch + math.pi) % (2 * math.pi) - math.pi
            if e <= 1 and not (abs(d) < 0.34 and e > 0.15):
                pts.add((x, y))
    for x, y in pts:
        lit = -0.5 * (x - cx) / rx - 0.8 * (y - cy) / ry
        f = (x * 7 + y * 13) % 11
        if (x + 1, y) not in pts or (x, y + 1) not in pts:
            c = "d"
        elif (x - 1, y) not in pts or (x, y - 1) not in pts:
            c = "h" if lit > 0.35 else "l"
        elif lit > 0.2:
            c = "h" if f == 3 else "l"
        else:
            c = "d" if f == 4 else ("l" if f == 7 else "m")
        g[y][x] = LILY[c]
    for x, y in pts:
        if (x, y + 1) not in pts and y + 1 < len(g) and g[y + 1][x] is None:
            g[y + 1][x] = DECAL_SHADOW


def bloom(g, x, y, open_=False):
    """A pink bud (2 x 2) or an open water lily, its top left at x, y."""
    cells = ({(1, 0): "W", (0, 1): "w", (1, 1): "g", (2, 1): "w", (0, 2): "q", (1, 2): "w", (2, 2): "p",
              (-1, 1): "q", (3, 1): "p"} if open_ else {(0, 0): "w", (1, 0): "q", (0, 1): "q", (1, 1): "p"})
    for (dx, dy), ch in cells.items():
        g[y + dy][x + dx] = BLOOM[ch]


LILY_PADS = [
    dict(pads=[(6.5, 7.0, 4.2, 2.8, 0.5), (12.0, 11.5, 2.3, 1.6, 2.6)], blooms=[]),
    dict(pads=[(8.0, 8.0, 4.6, 3.0, -2.4)], blooms=[(8, 6, False)]),
    dict(pads=[(4.0, 4.5, 2.6, 1.8, 1.0), (11.5, 6.0, 2.8, 1.9, 2.2), (7.0, 11.0, 3.2, 2.1, -0.6)], blooms=[]),
    dict(pads=[(7.5, 8.5, 4.5, 3.0, 0.9)], blooms=[(5, 6, True)]),
]


def lily_pads(v):
    g = [[None] * 16 for _ in range(16)]
    for pad in v["pads"]:
        lily(g, *pad)
    for x, y, o in v["blooms"]:
        bloom(g, x, y, o)
    return g


PAD_PARTS = {"P": (LEAFC, 2, 1.2, 0.7), "&": ("0b5e65 0b8a8f 0eaf9b", 0, 0.6, 0.4)}
FOAM = "#8fd3ff"


def big_pad(tip):
    """prop_lily_pad_big, 24 x 16: the Lily leaper's stepping stone. tip 0 still, -1 the left side dips under the
    water, +1 the right side. The sunk part shows teal through the water, with foam at the waterline."""
    import math
    W, H, cx, cy, rx, ry = 24, 16, 11.5, 8.0, 10.2, 4.6
    k = 0.3 * tip
    g = [["."] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            y0 = y - k * (x - cx)
            dx, dy = (x - cx) / rx, (y0 - cy) / ry
            e = math.hypot(dx, dy)
            d = (math.atan2(dy, dx) - 0.8 + math.pi) % (2 * math.pi) - math.pi
            if e <= 1 and not (abs(d) < 0.3 and e > 0.12):
                g[y][x] = "&" if tip and (x - cx) * tip > 4.5 else "P"
    fixed = {}
    for th in (math.pi, -2.3, -1.5, -0.6, 2.0, 2.7):            # veins from the notch's point
        for t in (0.35, 0.5, 0.65, 0.8):
            x = round(cx + rx * t * math.cos(th))
            y = round(cy + ry * t * math.sin(th) + k * (x - cx))
            if g[y][x] == "P" and all(g[y + j][x + i] == "P" for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                fixed[(x, y)] = "#239063"
    for y in range(H):
        for x in range(W):
            nb = [g[y + j][x + i] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + i < W and 0 <= y + j < H]
            if g[y][x] == "&" and "P" in nb:
                fixed[(x, y)] = FOAM
    return render((g, fixed, (13.0, 10.5, 10.0, 4.0)), PAD_PARTS)


WOOD = "45293f 7a3045 9e4539 cd683d e6904e fbb954"
BRIDGE_PARTS = {"w": (WOOD, 2, 1.0, 0.45), "B": (WOOD, 2, 0.8, 0.45), "F": (WOOD, 1, 0.5, 0.45),
                "o": (WOOD, 2, 1.0, 0.45), "g": "#45293f"}
ROPE = ("#c7dcd0", "#ab947a")


def footbridge(rock):
    """prop_footbridge, 48 x 16: a plank footbridge the Muffles built, running east-west. Boards across the deck
    (each a lit left edge, a dark gap after it), a beam each side, two posts with a rope rail on the far side,
    pilings under the near side. rock 1: the middle sags a pixel and the rope swings low (the leaper landed)."""
    W, H = 48, 16
    g = [["."] * W for _ in range(H)]
    sag = lambda x: 1 if rock and 13 <= x <= 34 else 0
    for x0 in (5, 23, 41):                                          # pilings into the water
        for y in (13, 14):
            g[y][x0] = g[y][x0 + 1] = "o"
    edges, x = [], 2
    while x < 46:
        w = 3 + ((x * 5) % 7 == 1)
        edges.append((x, min(x + w, 46)))
        x += w + 1
    for i, (a, b) in enumerate(edges):
        top, bot = 5 - (i % 3 == 1), 11 + (i % 4 == 2)
        for x in range(a, b):
            for y in range(top, bot + 1):
                g[y + sag(x)][x] = "w"
        if b < 46:
            for y in range(5, 12):
                g[y + sag(b)][b] = "g"
    for x in range(1, 47):
        s = sag(x)
        if g[4 + s][x] == ".":
            g[4 + s][x] = "B"
        if g[12 + s][x] == ".":
            g[12 + s][x] = "B"
        g[13 + s][x] = "F"
    for x0 in (3, 43):                                              # posts on the far side
        for y in range(1, 5):
            g[y][x0] = g[y][x0 + 1] = "o"
    fixed = {}
    for x in range(5, 43):
        y = 2 + (1 if 12 <= x <= 35 else 0) + (1 if rock and 16 <= x <= 31 else 0)
        fixed[(x, y)] = ROPE[(x // 2) % 2]
    return render((g, fixed, (25.0, 14.5, 23.0, 1.6)), BRIDGE_PARTS)


def footbridge_v(rock):
    """prop_footbridge_v, 16 x 48: the same bridge running north-south. Boards across (a lit top edge, a dark gap
    under), beams each side, the rope rail on the west side between two posts. rock 1: the middle sways a pixel."""
    W, H = 16, 48
    g = [["."] * W for _ in range(H)]
    sway = lambda y: 1 if rock and 14 <= y <= 33 else 0
    edges, y = [], 2
    while y < 46:
        h = 3 + ((y * 5) % 7 == 1)
        edges.append((y, min(y + h, 46)))
        y += h + 1
    for i, (a, b) in enumerate(edges):
        left, right = 4 - (i % 3 == 1), 11 + (i % 4 == 2)
        for y in range(a, b):
            for x in range(left, right + 1):
                g[y][x + sway(y)] = "w"
        if b < 46:
            for x in range(4, 12):
                g[b][x + sway(b)] = "g"
    for y in range(1, 47):
        s = sway(y)
        if g[y][3 + s] == ".":
            g[y][3 + s] = "B"
        if g[y][12 + s] == ".":
            g[y][12 + s] = "B"
        g[y][13 + s] = "F"
    for x in range(3, 14):
        g[46][x] = "F"
    for y0 in (2, 42):                                              # posts on the west side
        for y in range(y0, y0 + 3):
            g[y][1] = g[y][2] = "o" if g[y][2] == "." else g[y][2]
    fixed = {}
    for y in range(5, 42):
        x = 1 - (1 if 12 <= y <= 35 else 0) * 0 - (1 if rock and 16 <= y <= 31 else 0)
        fixed[(x, y)] = ROPE[(y // 2) % 2]
    return render((g, fixed, (10.0, 25.0, 5.5, 22.5)), BRIDGE_PARTS)


# ================================================================ Inkling's ink trail: dark drips across the area that
# lead to the Collector's caches. Flat wet ink, no outline and no shadow: the darkest violet ink with a lit rim on top
# and a single glint on the bigger drops, so it reads as glossy and fresh on grass or dirt.
INKD = dict(e="#2e222f", b="#323353", r="#45293f", l="#6b3e75", g="#a884f3")


def _blob(ellipses, size=16):
    cells = set()
    for cx, cy, rx, ry in ellipses:
        cells |= {(x, y) for y in range(size) for x in range(size)
                  if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0}
    return cells


def _paint_ink(g, cells):
    for x, y in cells:
        c = INKD["b"]
        if (x + 1, y) not in cells or (x, y + 1) not in cells:
            c = INKD["e"]                                           # the wet edge down-right
        elif (x, y - 1) not in cells and len(cells) > 4:
            c = INKD["l"]                                           # only the top rim catches the light: it lies flat
        g[y][x] = c


def ink_drop(g, cx, cy, rx, ry):
    cells = _blob([(cx, cy, rx, ry)])
    _paint_ink(g, cells)
    if len(cells) >= 12:
        x, y = min(cells, key=lambda p: (p[0] - cx + rx * 0.4) ** 2 + (p[1] - cy + ry * 0.4) ** 2)
        g[y][x] = INKD["g"]


INK_TRAILS = [                                                      # (drops (cx, cy, rx, ry), specks (x, y, colour))
    dict(drops=[(2.5, 9.5, 1.8, 1.4), (8.0, 8.0, 3.0, 2.2), (13.5, 7.0, 1.7, 1.3)],
         specks=[(11, 9, "b"), (5, 7, "r"), (15, 9, "b"), (0, 11, "r"), (6, 11, "b")]),
    dict(drops=[(3.5, 3.5, 1.9, 1.4), (8.5, 8.5, 3.0, 2.3), (13.0, 13.0, 1.7, 1.3)],
         specks=[(6, 6, "b"), (11, 11, "r"), (15, 15, "b"), (1, 1, "r"), (12, 6, "r")]),
    dict(drops=[(8.0, 2.5, 1.7, 1.3), (7.5, 7.5, 2.7, 2.0), (8.5, 13.0, 2.5, 1.8)],
         specks=[(10, 5, "b"), (5, 10, "r"), (11, 15, "r"), (4, 5, "b"), (11, 10, "b")]),
    dict(drops=[(5.0, 5.5, 2.8, 2.0), (11.5, 11.0, 2.4, 1.7)],
         specks=[(9, 3, "b"), (1, 9, "r"), (8, 9, "b"), (14, 6, "r"), (13, 14, "b"), (4, 13, "r")]),
]


def ink_trail(v):
    g = [[None] * 16 for _ in range(16)]
    for d in v["drops"]:
        ink_drop(g, *d)
    for x, y, c in v["specks"]:
        if g[y][x] is None:
            g[y][x] = INKD[c]
    return g


def ink_blot():
    """The end of a long trail: a wide splash the Inkling left by the cache, with runs and drops flung round it."""
    g = [[None] * 16 for _ in range(16)]
    pool = _blob([(8.0, 8.5, 4.8, 3.4), (4.0, 7.5, 2.4, 2.0), (12.0, 10.0, 2.6, 2.0), (8.5, 5.0, 2.0, 1.6),
                  (6.0, 11.5, 2.2, 1.4)])
    pool |= {(1, 7), (0, 7), (14, 11), (15, 12), (9, 2), (9, 3), (3, 12), (2, 13)}   # runs reaching out of the pool
    _paint_ink(g, pool)
    for x, y in [(7, 9), (8, 9), (9, 10)]:                          # a darker dip where the ink is deepest
        g[y][x] = INKD["r"]
    for x, y in [(5, 7), (6, 7), (11, 9)]:                          # the glints
        g[y][x] = INKD["g"]
    for x, y, c in [(1, 3, "b"), (13, 4, "r"), (15, 8, "b"), (0, 11, "r"), (9, 15, "b"), (12, 14, "r"),
                    (4, 2, "r")]:
        if g[y][x] is None:
            g[y][x] = INKD[c]
    ink_drop(g, 13.5, 2.5, 1.4, 1.1)                                # a last drop flicked off
    return g


# ================================================================ prop_paper_nest: 24 x 24, 3 frames. The Page wisps'
# rustling bundle of folded pages, wedged on a willow branch: torn pages folded round a dark hollow, corners sticking
# up, faded writing on the faces, a wisp of the fog's violet inside. Shaking: the top tips a pixel and a page flies
# off. Fallen: it lies on its side on the ground (with a shadow) and its pages spill out. In the tree it casts none.
BARK = "45293f 694f62 966c6c ab947a"
PAPER_R = "625565 7f708a 9babb2 c7dcd0 ffffff"
NEST_PARTS = dict(A=(PAPER_R, 2, 0.6, 0.2), C=(PAPER_R, 2, 0.6, 0.2), D=(PAPER_R, 2, 0.6, 0.2),
                  E=(PAPER_R, 2, 0.6, 0.2), G=(PAPER_R, 2, 0.6, 0.2), I=(PAPER_R, 3, 0.8, 0.2),
                  J=(PAPER_R, 3, 0.8, 0.2), K=(PAPER_R, 3, 0.8, 0.2), M=(PAPER_R, 2, 0.8, 0.2),
                  P=(PAPER_R, 3, 0.6, 0.2), Q=(PAPER_R, 3, 0.6, 0.2), R=(PAPER_R, 3, 0.6, 0.2),
                  o=("2e222f 3e3546 625565", 1, 0.6, 0.3), B=(BARK, 2, 0.8, 0.3), L=(LEAFC, 2, 1.0, 0.5))
NEST_ORDER = "PQRKIJMoGEDCABL"
INKW = "#625565"                                                    # faded writing on the pages
NEST_UP = [
    "........................",
    "........................",
    "........................",
    "..........A.............",
    ".........AA......C......",
    "....D....AAA....CC......",
    "....DD..AAAAE..CCC......",
    "....DDDAAAAEEECCCCG.....",
    "...DDDDoooooooooCCGG....",
    "...DDooooooooooooGGG....",
    "...IIIooooooooooJJJJ....",
    "..IIIIIIooooooJJJJJJ....",
    "..IIIIIIIIKKKKJJJJJJM...",
    "...IIIIIKKKKKKKJJJJMM...",
    "....IIIKKKKKKKKKJJMMM...",
    ".....IIKKKKKKKKKKMMM....",
    "LL.BBBBIKKKKKKKKMMBBB.LL",
    "LLBBBBBBBBBBBBBBBBBBBBLL",
    ".L..BBBBBBBBBBBBBBBB..L.",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
]
NEST_WRITING = [(4, 12), (5, 12), (7, 12), (10, 13), (11, 13), (13, 13), (9, 15), (10, 15), (12, 15), (13, 15),
                (16, 11), (17, 11), (15, 12), (16, 12), (18, 12), (19, 14)]
NEST_FOG = [(12, 9), (11, 10)]
NEST_CREASE = [(12, 12), (11, 13), (11, 14), (10, 15), (5, 11), (5, 12), (4, 13), (17, 11), (18, 12), (18, 13)]
NEST_LOOSE = {(19, 1): "P", (20, 1): "P", (18, 2): "P", (19, 2): "P", (20, 2): "P", (19, 3): "P"}
NEST_FALLEN = [
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    ".........AA.............",
    "......DDAAAAEE..........",
    ".....DDDDAAAEEEEGG......",
    "....DDDDDoooooEEGGG.....",
    "...IIIIIooooooooGGG.....",
    "..IIIIIIooooooooJJJ.....",
    "..IIIIIIIKKoooJJJJJ.PP..",
    "...IIIIKKKKKKKJJJJ.PPPP.",
    "....IIKKKKKKKKKJJ...PP..",
    ".QQ...KKKKKKKK....RR....",
    "QQQ..............RRR....",
    ".Q..............RR......",
    "........................",
    "........................",
]
NEST_FALLEN_WRITING = [(4, 15), (5, 15), (8, 17), (9, 17), (11, 17), (7, 18), (9, 18), (10, 18), (15, 16),
                       (16, 16), (21, 17), (22, 17), (1, 20), (18, 20)]


def _seams(rows, fixed):
    """A darker line where one page overlaps the next, so the folds read as separate sheets."""
    pages = set("ACDEGIJKMPQR")
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pages and x and r[x - 1] in pages and r[x - 1] != ch and (x, y) not in fixed:
                fixed[(x, y)] = "#7f708a"


def paper_nest(state):
    if state == "fallen":
        rows = [list(r) for r in NEST_FALLEN]
        fixed = {p: INKW for p in NEST_FALLEN_WRITING}
        fixed[(11, 15)] = "#6b3e75"
        _seams(rows, fixed)
        return render((rows, fixed, (11.5, 20.0, 10.5, 2.6)), NEST_PARTS, NEST_ORDER)
    rows = [list(r) for r in NEST_UP]
    fixed = {p: "#9babb2" for p in NEST_CREASE}
    fixed.update({p: INKW for p in NEST_WRITING})
    fixed.update({p: "#6b3e75" for p in NEST_FOG})
    if state == "shaking":                                          # the top half tips a pixel right
        for y in range(3, 10):
            row = rows[y]
            rows[y] = ["."] + row[:-1]
        fixed = {(x + (1 if y < 10 else 0), y): c for (x, y), c in fixed.items()}
        for (x, y), ch in NEST_LOOSE.items():
            rows[y][x] = ch
        fixed[(19, 2)] = INKW
    _seams(rows, fixed)
    return render((rows, fixed, None), NEST_PARTS, NEST_ORDER)


# ================================================================ decal_pinned_page: 8 x 8, 3 variants. A torn page a
# Page wisp's dart pinned to a tree trunk: pale paper with faded writing, the violet pin head up top, a soft shadow
# to the lower right where the page stands off the bark. A decal: no outline.
PAGE_KEY = dict(W="#ffffff", c="#c7dcd0", b="#9babb2", m="#7f708a", w="#625565", v="#a884f3", V="#6b3e75",
                S=DECAL_SHADOW)
PINNED_PAGES = [
    ["...vV...",
     ".cWVcc..",
     ".cwwcbS.",
     ".cccwbS.",
     ".cwwcbS.",
     ".ccccbS.",
     "..bbbmS.",
     "...SSS.."],
    ["........",
     "..vcc...",
     ".cVWcc..",
     "cwwccbc.",
     ".ccwwcbS",
     "..ccccbS",
     "...cbmS.",
     "....SS.."],
    ["........",
     ".Vv.....",
     ".cVccc..",
     ".cwwwcS.",
     ".ccccbS.",
     ".cwwcbS.",
     ".c.cb.S.",
     "..S.S..."],
]


# ================================================================ prop_log_bridge (64 x 16) and prop_floating_log
# (32 x 16, 2 frames of bobbing). Old willow logs: grey-brown bark (not the Muffles' orange planks), pale end grain
# with rings, moss on top. The bridge's right end snapped off the tree in splinters; a branch stub sticks up.
MOSS = "313638 165a4c 239063 1ebc73 91db69"
LOG_PARTS = dict(L=(BARK, 2, 1.7, 0.3), E="#ab947a", P=("694f62 966c6c ab947a", 1, 0.8, 0.0),
                 M=(MOSS, 2, 1.2, 0.8), S=(BARK, 2, 0.8, 0.0))
LOG_ORDER = "MSEPL"


def _end_grain(g, fixed, cx, cy, rx, ry):
    """An oval cut end: part E, pale weathered wood with one ring and a dark heart; bark along its right edge."""
    for y in range(len(g)):
        for x in range(len(g[0])):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1:
                g[y][x] = "E"
                fixed[(x, y)] = ("#694f62" if d > 0.55 and x > cx else "#b2ba90" if d > 0.55 else
                                 "#ab947a" if d > 0.2 else "#b2ba90")
    fixed[(round(cx), round(cy))] = "#966c6c"


def log_bridge():
    W, H = 64, 16
    g = [["."] * W for _ in range(H)]
    fixed = {}
    for x in range(4, 58):
        top = 4 - (x % 13 in (5, 6)) + (x % 17 == 9)
        bot = 11 + (x % 19 in (3, 4, 5))
        for y in range(top, bot + 1):
            g[y][x] = "L"
    for x, ys in ((58, range(5, 11)), (59, range(5, 8)), (60, (6,)), (59, (9, 10)), (60, (10,)), (61, (10,)),
                  (58, (4, 11))):
        for y in ys:
            g[y][x] = "P"                                           # the snapped end: pale splinters
    for x, ys in ((57, range(6, 10)),):
        for y in ys:
            fixed[(x, y)] = "#45293f"                               # the break's dark heart
    _end_grain(g, fixed, 4.8, 7.6, 3.0, 4.4)
    for x, y in ((41, 1), (42, 1), (40, 2), (41, 2), (42, 2), (39, 3), (40, 3), (41, 3)):
        g[y][x] = "S"                                               # a branch stub, up and to the right
    fixed[(41, 1)] = fixed[(42, 1)] = "#ab947a"
    for a, b in ((10, 19), (29, 36), (47, 53)):                     # moss along the top, dripping down a little
        for x in range(a, b + 1):
            y = next(y for y in range(H) if g[y][x] == "L")
            deep = 1 + (a < x < b) + ((x - a) % 4 == 2)
            for d in range(deep):
                g[y + d][x] = "M"
    for y, spans in ((6, ((14, 21), (31, 38), (49, 54))), (9, ((9, 13), (24, 33), (42, 48)))):
        for a, b in spans:                                          # bark grooves along the log
            for x in range(a, b + 1):
                if g[y][x] == "L":
                    fixed[(x, y)] = "#694f62"
    for (x, y), c in (((23, 7), "#45293f"), ((22, 7), "#694f62"), ((24, 7), "#694f62"), ((23, 6), "#694f62"),
                      ((23, 8), "#694f62"), ((24, 6), "#ab947a")):
        fixed[(x, y)] = c                                           # a knot
    return render((g, fixed, (32.0, 13.5, 29.5, 1.8)), LOG_PARTS, LOG_ORDER)


def floating_log(f):
    """32 x 16. f 0 high in the water, f 1 bobbed down a pixel: the waterline foam and the wake at its ends move."""
    W, H = 32, 16
    g = [["."] * W for _ in range(H)]
    fixed = {}
    top = 5 + f
    for x in range(5, 27):
        for y in range(top - (x % 11 == 4), 11):
            g[y][x] = "L"
    for x, y in ((27, top + 1), (27, top + 2), (27, top + 3), (28, top + 2)):
        g[y][x] = "P"
    _end_grain(g, fixed, 5.0, (top + 10) / 2, 1.6, (11 - top) / 2)
    for x in range(10, 16):
        g[top - (x % 11 == 4)][x] = "M"
    for x, y in ((19, top - 1), (20, top - 2), (21, top - 2)):
        g[y][x] = "S"
    fixed[(21, top - 2)] = "#ab947a"
    for x in range(4, 30):                                          # the waterline: the log sinks into it
        if x % 3 != f:
            fixed[(x, 11)] = FOAM
    for x, y in (((2, 10), (3, 11), (28, 11), (29, 10)), ((1, 11), (2, 10), (29, 10), (30, 11)))[f]:
        fixed[(x, y)] = FOAM if y == 11 else "#ffffff"
    for x in range(6, 26):
        if x % 4 == f * 2:
            fixed[(x, 12)] = "#0b8a8f"                              # the log's dark under the surface
    return render((g, fixed, None), LOG_PARTS, LOG_ORDER)


# ================================================================ prop_water_wheel: 48 x 48, 4 frames of turning. The
# Muffles' old undershot wheel, side on: their orange wood, 16 boards between two rims, 8 spokes to an iron hub, an
# A-frame trestle behind. The river runs left to right under it, so the wheel turns anticlockwise on screen; 4 frames
# step one eighth of a turn (45 degrees / 4, two boards), so the loop is seamless. Its foot is in the water: the paddles vanish
# under churning foam at row 38, and water drips off the paddles rising on the right. No ground shadow (it stands in
# the river).
WHEEL_PARTS = dict(P=(WOOD, 3, 0.8, 0.0), R=(WOOD, 2, 1.0, 0.3), S=(WOOD, 2, 0.6, 0.0), D="#45293f",
                   H=("2e222f 3e3546 625565 7f708a", 2, 1.0, 0.0), B=(WOOD, 1, 0.8, 0.3))
WHEEL_ORDER = "HPDRSB"


def water_wheel(f):
    import math
    W, H, cx, cy, wl = 48, 48, 23.5, 21.5, 38
    g = [["."] * W for _ in range(H)]
    angles = [math.radians(-11.25 * f + 45 * k) for k in range(8)]
    for x0, x1 in ((23.5, 4.0), (23.5, 42.0)):                    # the trestle behind, hub down to the water
        for t in range(0, 101):
            x = x0 + (x1 - x0) * t / 100
            y = cy + (wl - cy) * t / 100
            for dx in (0, 1):
                g[round(y)][int(x) + dx] = "B"
    boards = [math.radians(-11.25 * f + 22.5 * k) for k in range(16)]
    for y in range(wl):
        for x in range(W):
            vx, vy = x - cx, y - cy
            r = math.hypot(vx, vy)
            ch = None
            if r <= 3.2:
                ch = "H"
            elif r < 14.6:
                if any(3.0 <= vx * math.cos(a) + vy * math.sin(a) and abs(-vx * math.sin(a) + vy * math.cos(a)) <= 0.9
                       for a in angles):
                    ch = "S"
            elif r < 16.2 or 20.0 <= r <= 21.6:
                ch = "R"                                            # the inner and outer rims
            elif r < 20.0:                                          # the buckets: boards with dark gaps between
                ch = "D"
                if any(vx * math.cos(a) + vy * math.sin(a) > 0 and abs(-vx * math.sin(a) + vy * math.cos(a)) <= 1.5
                       for a in boards):
                    ch = "P"
            if ch:
                g[y][x] = ch
    grid = render((g, {}, None), WHEEL_PARTS, WHEEL_ORDER)
    for y in range(H):                                              # no outline inside the rim: water shows through
        for x in range(W):
            if grid[y][x] == "#2e222f" and g[y][x] == "." and math.hypot(x - cx, y - cy) < 14.4:
                grid[y][x] = None
    grid[round(cy)][int(cx)] = "#2e222f"                            # the axle end
    for x in range(W):                                              # churning foam where the paddles go under
        half = math.sqrt(max(0.0, 21.5 ** 2 - (wl - cy) ** 2))
        if abs(x - cx) <= half + 2:
            for y, c in ((wl - 1, "#ffffff"), (wl, FOAM), (wl + 1, FOAM)):
                n = (x * 7 + y * 3 + f * 5) % 9
                if (y == wl - 1 and n < 3 and grid[y][x]) or (y == wl and n != 4) or (y == wl + 1 and n < 4):
                    grid[y][x] = c
    for y, xs in ((wl + 3, (3, 4, 5, 40, 41, 42)), (wl + 5, (8, 9, 33, 34, 35)), (wl + 7, (16, 17, 26, 27))):
        for x in xs:                                                # ripples drifting downstream (right)
            grid[y][(x + 2 * f) % W] = FOAM
    for a in angles:                                                # drips off the rising paddles on the right
        if -1.2 < a % (2 * math.pi) - (2 * math.pi if a % (2 * math.pi) > math.pi else 0) < 0.4:
            px = round(cx + 22 * math.cos(a)) + 1
            py = round(cy + 22 * math.sin(a)) + 1 + f % 2
            for yy in (py, py + 2):
                if 0 <= yy < wl - 1 and 0 <= px < W and grid[yy][px] is None:
                    grid[yy][px] = FOAM if yy == py else "#ffffff"
    return grid


# ================================================================ prop_great_falls: 96 x 128, 4 frames. The
# landmark of Willow Falls: a mossy cliff of rough stone courses, the river sliding over its grassy lip and falling as a
# white curtain into falls_pool. The streaks fall 4 px a frame (a 16 px loop), the foam churns at the foot and flecks
# drift out over the pool (the water has no outline: the pool tile shows round it). prop_great_falls_open: the same
# cliff with the curtain parted round the secret cave mouth, same size and frames.
STONE = "2e222f 3e3546 625565 7f708a 9babb2"
FALLS_PARTS = dict(A=(STONE, 2, 1.0, 0.5), B=(STONE, 2, 1.0, 0.5), C=(STONE, 2, 1.0, 0.5), D=(STONE, 2, 1.0, 0.5),
                   G=(HEDGE, 2, 1.2, 0.6), M=(MOSS, 2, 1.0, 0.8), V=("165a4c 239063 1ebc73", 1, 0.6, 0.0),
                   K=(STONE, 2, 1.2, 0.4), L=(STONE, 2, 1.2, 0.4), N=(MOSS, 3, 0.8, 0.6))
FALLS_ORDER = "VNKLMGABCD"
FW, FH, LIP, FOOT, FCX = 96, 128, 14, 108, 47.5                    # FCX: the curtain's middle
FALLS_COURSES = [9, 17, 26, 33, 43, 51, 60, 71, 79, 89, 97, 105, 112]


def _fh(a, b):
    n = (a * 374761393 + b * 668265263) & 0xFFFFFFFF
    return ((n ^ (n >> 13)) * 1274126177) & 0xFFFF


def _river(y):                                                      # the river's banks above the lip
    return 34 - 3 * y / LIP, 61 + 3 * y / LIP


def _curtain(y):                                                    # the curtain's sides, spreading as it falls
    k = (y - LIP) / (FOOT - LIP)
    return 31 - 3 * k, 64 + 3 * k


def _gap(y):                                                        # how far the curtain is parted (open version)
    return (max(0.0, 12.5 ** 2 - (y - 78.5) ** 2) ** 0.5) if y < 78.5 else 12.5


def _streams(y, open_):
    a, b = _curtain(y)
    if not open_ or _gap(y) < 0.5:
        return [(a, b)]
    g = _gap(y)
    return [(a, FCX - g), (FCX + g, b)]


def _mouth(x, y):                                                   # inside the cave mouth: an arch on the pool
    dx = (x - FCX) / 8.6
    if y > FOOT or abs(dx) > 1:
        return False
    return y >= FOOT - 13 or ((y - (FOOT - 13)) / 13.5) ** 2 + dx * dx <= 1


def great_falls(f, open_=False):
    import math
    W, H = FW, FH
    g = [["."] * W for _ in range(H)]
    rng_j = [[(-_fh(c, 1) % 11) + sum(9 + _fh(c, k + 2) % 9 for k in range(i)) for i in range(12)]
             for c in range(len(FALLS_COURSES))]
    cb = [9 + round(math.sin(x * 0.5) * 1.2 + math.sin(x * 1.3 + 1) * 0.8) + (2 if _fh(x, 11) % 7 == 0 else 0)
          for x in range(W)]
    for y in range(H):
        cl = round(2.2 + 1.2 * math.sin(y * 0.15) + 0.6 * math.sin(y * 0.5))
        cr = W - 1 - round(2.2 + 1.2 * math.sin(y * 0.13 + 2) + 0.6 * math.sin(y * 0.45 + 1))
        for x in range(cl, cr + 1):
            if y > 111 or y < 9:
                continue
            ci = max(c for c in range(len(FALLS_COURSES))
                     if c == 0 or FALLS_COURSES[c] + round(math.sin(x * 0.45 + c * 1.7) * 1.4) <= y)
            top = FALLS_COURSES[ci] + round(math.sin(x * 0.45 + ci * 1.7) * 1.4)
            bi = sum(1 for j in rng_j[ci] if j + round(math.sin(y * 0.8 + j) * 0.8) <= x)
            ch = "ABCD"[(bi % 2) + 2 * (ci % 2)]
            mossy = _fh(ci * 31 + bi, 7) % 5 < 2 or (x < 12 or x > 83) and _fh(ci, bi) % 3 == 0
            depth = 1 + (_fh(x, ci) % 3 == 0) + (3 if _fh(x // 2, ci + 40) % 9 == 0 else 0)
            if mossy and ci > 0 and y - top < depth:
                ch = "M"
            g[y][x] = ch
    for x in range(1, W - 1):                                       # the grassy cap, tufts hanging over the edge
        a, b = _river(0)
        t = 1 + round(1.0 + math.sin(x * 0.55) * 0.9 + math.sin(x * 1.9) * 0.6)
        for y in range(t, cb[x] + 1):
            ra, rb = _river(y)
            if x < ra - 0.5 or x > rb + 0.5:
                g[y][x] = "G"
    for x0, ln in ((6, 14), (13, 24), (21, 9), (74, 11), (82, 26), (90, 15)):   # vines down the face
        for k in range(ln):
            y = cb[x0] + 1 + k
            x = x0 + round(math.sin(y / 3) * 0.8)
            g[y][x] = "V"
            if k % 4 == 2 and k < ln - 1:
                g[y][x + (1 if k % 8 == 2 else -1)] = "V"
    for cx, cy, rx, ry, ch in ((12, 113, 11.5, 8, "K"), (27, 117, 7.5, 5.5, "L"), (84, 113, 11.5, 8, "K"),
                               (69, 117, 7.5, 5.5, "L"), (4, 104, 5, 6, "L"), (92, 104, 5, 6, "L")):
        for y in range(H):                                          # boulders at the foot, moss on their tops
            for x in range(W):
                d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                if d <= 1:
                    g[y][x] = "N" if d > 0.45 and y < cy - ry * 0.45 and _fh(x, 3) % 4 else ch
    if open_:
        for y in range(H):
            for x in range(W):
                if _mouth(x, y):
                    g[y][x] = "."
                elif any(_mouth(x + dx, y + dy) for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2)) \
                        and y <= FOOT:
                    g[y][x] = "L"                                   # the arch stones round the mouth
                elif abs(x - FCX) <= 10 and FOOT < y <= FOOT + 3 and ((x - FCX) / 10.5) ** 2 + (
                        (y - FOOT - 1) / 2.6) ** 2 <= 1:
                    g[y][x] = "K"                                   # a sill to step in from
    grid = render((g, {}, None), FALLS_PARTS, FALLS_ORDER)
    ramp = ["#" + c for c in STONE.split()]
    for y in range(LIP, FOOT + 1):                                  # wet stone darkens beside the water
        for s in _streams(y, open_):
            for x in range(W):
                d = min(abs(x - s[0]), abs(x - s[1]))
                if d <= 2.5 and not (s[0] <= x <= s[1]) and grid[y][x] in ramp[1:] and g[y][x] in "ABCD":
                    grid[y][x] = ramp[ramp.index(grid[y][x]) - 1]
    if open_:
        for y in range(H):                                          # the dark mouth, a few teal glints deep in
            for x in range(W):
                if _mouth(x, y):
                    edge = not _mouth(x - 1, y) or not _mouth(x, y - 1)
                    grid[y][x] = "#3e3546" if edge and y < FOOT - 4 else "#2e222f"
        for x, y, c in ((44, 99, "#30e1b9"), (52, 101, "#0eaf9b"), (48, 95, "#0b8a8f"), (41, 104, "#0b8a8f"),
                        (55, 105, "#0b5e65")):
            grid[y][x] = c
    for y in range(0, LIP + 1):                                     # the river sliding to the lip
        a, b = _river(y)
        for x in range(W):
            if not (a - 0.5 <= x <= b + 0.5):
                continue
            d = min(x - a, b - x)
            k = x // 2
            t = (y - 2 * f + _fh(k, 21)) % 8
            if y >= LIP - 1:
                c = "#ffffff" if (x + f + y) % 3 else "#c7dcd0"     # the crest going over
            elif d < 1:
                c = "#0b5e65"
            elif y >= LIP - 4:
                c = "#8ff8e2" if t < 2 else "#0eaf9b"
            else:
                c = "#0eaf9b" if t == 0 and _fh(k, 22) % 2 else ("#8ff8e2" if t == 1 and _fh(k, 23) % 3 == 0
                                                                  else "#0b8a8f")
            grid[y][x] = c
    for y in range(LIP + 1, FOOT + 1):                              # the curtain
        for a, b in _streams(y, open_):
            for x in range(W):
                if not (a - 0.5 <= x <= b + 0.5) or g[y][x] not in "ABCDM":
                    continue
                d = min(x - a, b - x)
                k = x // 2
                L = 2 + _fh(k, 5) % 5 + (3 if y > FOOT - 8 else 0)
                t = (y - 4 * f + _fh(k, 3)) % 16
                if d < 1:
                    c = "#0b5e65"
                elif d < 2.5:
                    c = "#0b8a8f" if t >= L else "#0eaf9b"
                elif y <= LIP + 3:
                    c = "#8ff8e2" if y == LIP + 1 or (x + y) % 2 else "#30e1b9"   # glassy just past the lip
                elif t < L:
                    c = "#ffffff"
                elif t < L + 2:
                    c = "#c7dcd0"
                elif d < 5:
                    c = "#0eaf9b"
                else:
                    c = ("#8ff8e2", "#30e1b9", "#0eaf9b", "#8ff8e2")[_fh(k, 7) % 4]
                grid[y][x] = c
    feet = [(a, b) for a, b in _streams(FOOT, open_)]
    for x in range(W):                                              # the foam where it lands, churning
        for a, b in feet:
            if not (a - 5 <= x <= b + 5):
                continue
            edge = int(min(x - (a - 5), (b + 5) - x))
            top = FOOT - 1 - round(1.5 + 1.5 * math.sin((x + 3 * f) * 0.7) + 0.8 * math.sin((x - 2 * f) * 1.9))
            top += max(0, 3 - edge)
            bot = FOOT + 4 - max(0, 2 - edge)
            for y in range(top, bot + 1):
                if g[y][x] in "KLN" or (open_ and _mouth(x, y)):
                    continue
                n = _fh(x * 3 + f, y)
                c = "#ffffff" if y < top + 2 or n % 3 else "#c7dcd0"
                if y == bot:
                    c = "#8ff8e2" if n % 2 else "#c7dcd0"
                grid[y][x] = c
    for y in range(FOOT + 3, H):                                    # flecks and ripples drifting out over the pool
        for x in range(W):
            if grid[y][x] is not None:
                continue
            r = math.hypot(x - FCX, (y - FOOT) * 2.0)
            if r > 50:
                continue
            ring = (r - 3 * f) % 12
            n = _fh(x, y * 7 + (int(r - 3 * f) // 12) * 13)
            if ring < 1 and n % 3 == 0:
                grid[y][x] = "#8ff8e2"
            elif n % max(4, int(r / 3)) == 0 and n % 5 < 2:
                grid[y][x] = "#ffffff" if r < 30 else "#8ff8e2"
    return grid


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
    "decal_lily_pads": [(f"decal_lily_pads_{k + 1}", lily_pads(v), f"Lily pads on the water, cell {k + 1} of 4")
                        for k, v in enumerate(LILY_PADS)],
    "prop_lily_pad_big": [("prop_lily_pad_big_1", big_pad(0), "Big lily pad: the Lily leaper's stepping stone"),
                          ("prop_lily_pad_big_2", big_pad(-1), "Big lily pad tipped left (the leaper landed)"),
                          ("prop_lily_pad_big_3", big_pad(1), "Big lily pad tipped right")],
    "prop_footbridge": [("prop_footbridge_1", footbridge(0), "Plank footbridge, east-west"),
                        ("prop_footbridge_2", footbridge(1), "Plank footbridge rocking: the middle sags")],
    "prop_footbridge_v": [("prop_footbridge_v_1", footbridge_v(0), "Plank footbridge, north-south"),
                          ("prop_footbridge_v_2", footbridge_v(1), "Plank footbridge north-south, rocking")],
    "prop_paper_nest": [("prop_paper_nest_1", paper_nest("still"), "Paper nest on a willow branch"),
                        ("prop_paper_nest_2", paper_nest("shaking"), "Paper nest shaking: a page flies off"),
                        ("prop_paper_nest_3", paper_nest("fallen"), "Paper nest fallen: pages spill out")],
    "prop_log_bridge": [("prop_log_bridge_1", log_bridge(), "A fallen willow log across the river")],
    "prop_floating_log": [(f"prop_floating_log_{f + 1}", floating_log(f), f"Floating log, bob frame {f + 1} of 2")
                          for f in (0, 1)],
    "prop_water_wheel": [(f"prop_water_wheel_{f + 1}", water_wheel(f), f"Water wheel, turn frame {f + 1} of 4")
                         for f in range(4)],
    "prop_great_falls": [(f"prop_great_falls_{f + 1}", great_falls(f), f"The great falls, frame {f + 1} of 4")
                         for f in range(4)],
    "prop_great_falls_open": [(f"prop_great_falls_open_{f + 1}", great_falls(f, True),
                               f"The great falls parted round the cave, frame {f + 1} of 4") for f in range(4)],
    "decal_pinned_page": [(f"decal_pinned_page_{k + 1}", typed(r, PAGE_KEY),
                           f"A page pinned to a tree trunk, variant {k + 1} of 3") for k, r in enumerate(PINNED_PAGES)],
    "decal_ink_trail": [(f"decal_ink_trail_{k + 1}", ink_trail(v), f"Inkling's ink drips, cell {k + 1} of 4")
                        for k, v in enumerate(INK_TRAILS)]
                       + [("decal_ink_trail_5", ink_blot(), "The end blot: a pool of ink by the Collector's cache")],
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
