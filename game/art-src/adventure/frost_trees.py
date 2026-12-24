"""High pass's frosted trees (the owner, 2026-12-23: "the trees need to be frosted trees ... I want like new assets"),
drawn to game/ART-STYLE.md by the asset chat.

Same method as props_v2.py: each picture is typed here by hand as a part map, one letter a part (needles, the snow
lying on the boughs, the rime on the needle tips, bark, icicles), one row a line as (first column, the letters), and
shaded by foes_v2.frame (Resurrect 64 only, light from the top left, flecks, one #2e222f outline outside only), with
the soft ground shadow (#2e222f at alpha 110, an ellipse to the lower right). Writes plans/<name>_1.txt, which the
Aseprite drawing (through the MCP) must match pixel for pixel, and preview/frost_trees.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/frost_trees.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, R64, frame  # noqa: E402

SHADOW = "#2e222f6e"

# Ramps, darkest first, all Resurrect 64: cold blue-green needles, violet-shaded snow, icy rime, grey-brown bark
NEEDLE = "323353 313638 165a4c 0b5e65 239063 547e64"
SNOW = "484a77 7f708a c7dcd0 ffffff ffffff"
RIME = "4d65b4 4d9be6 8fd3ff c7dcd0 ffffff"
BARK = "45293f 694f62 966c6c ab947a"
WOOD = "694f62 966c6c ab947a c7dcd0"

PARTS = dict(
    **{ch: (NEEDLE, 3, 1.2, 0.7) for ch in "abceghj"}, d=(NEEDLE, 1, 0.8, 0.6), s=(SNOW, 3, 1.0, 0.3), S=(SNOW, 2, 0.6, 0.3), f=(RIME, 3, 0.8, 0.4),
    t=(BARK, 2, 1.0, 0.8), r=(WOOD, 2, 1.0, 0.5), k="#966c6c", K="#45293f", i="#8fd3ff", I="#ffffff",
)
ORDER = "iIsSfabceghjdkKrt"                                                   # front to back (cast shade)


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:7] not in R64 or (len(c) > 7 and c != SHADOW)]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


def grid_of(W, H, rows):
    """rows: {y: (first column, letters)} -> H strings of W."""
    g = [["."] * W for _ in range(H)]
    for y, (x0, body) in rows.items():
        for i, ch in enumerate(body):
            if ch != ".":
                assert 0 <= x0 + i < W, (y, x0, body)
                g[y][x0 + i] = ch
    return ["".join(r) for r in g]


def render(W, H, rows, shade, parts=PARTS, order=ORDER):
    grid = frame(grid_of(W, H, rows), parts, order)
    cx, cy, rx, ry = shade
    for y in range(H):
        for x in range(W):
            if grid[y][x] is None and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                grid[y][x] = SHADOW
    return grid


def tiers(W, H, spec, trunk, ground):
    """A conifer from bough tiers typed by hand, drawn bottom tier first so each tier above overhangs the one below.
    spec: [(letter, apex x, apex y, bottom y, left x, right x, tips, snow)]: the tier's apex, its bottom row and the
    columns its two lower corners reach; tips: columns where a bough tip droops 2 px below the bottom row, rimed;
    snow: how deep the snow lies on its upper slope (deeper on the lit left). trunk: (x0, x1, y0, y1).
    ground: (x0, x1, y): the snow drift at the foot."""
    g = [["."] * W for _ in range(H)]

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = ch
    tx0, tx1, ty0, ty1 = trunk
    for y in range(ty0, ty1 + 1):
        for x in range(tx0, tx1 + 1):
            put(x, y, "t")
    gx0, gx1, gy = ground
    for x in range(gx0, gx1 + 1):
        put(x, gy, "s")
    for x in range(gx0 + 2, gx1 - 1):
        if not (tx0 <= x <= tx1):
            put(x, gy - 1, "s")
    for k, (ch, ax, ay, by, lx, rx, tips, snow, rime) in enumerate(reversed(spec)):
        for y in range(ay, by + 1):
            t = (y - ay) / max(1, by - ay)
            xl = round(ax - (ax - lx) * t) - (1 if (y - ay) % 3 == 2 else 0)
            xr = round(ax + (rx - ax) * t) + (1 if (y - ay) % 3 == 0 and y > ay else 0)
            for x in range(xl, xr + 1):
                put(x, y, ch)
            depth_l, depth_r = snow, max(1, snow - 2)
            for x in range(xl, xr + 1):
                top = next(yy for yy in range(ay, y + 1) if (round(ax - (ax - lx) * (yy - ay) / max(1, by - ay)) - 1) <= x
                           <= (round(ax + (rx - ax) * (yy - ay) / max(1, by - ay)) + 1))
                d = depth_l if x <= ax else depth_r
                if y - top < d:
                    put(x, y, "s")
        if k < len(spec) - 1:                                       # the snow shelf under the tier above's tips
            ub = list(reversed(spec))[k + 1][3]
            for x in range(lx, rx + 1):
                d = snow - (1 if x > ax else 0) - (1 if (x * 7 + k) % 5 == 0 else 0)
                for y in range(ub + 1, min(by, ub + 1 + d)):
                    if g[y][x] == ch:
                        put(x, y, "S" if y == ub + 1 and x > ax - 2 else "s")
        for x in tips:
            put(x - 1, by + 1, ch)
            put(x, by + 1, ch)
            put(x, by + 2, "f")
            put(x - 1, by + 1, "f" if (x + k) % 2 else ch)
        for x in rime:
            if g[by][x] == ch:
                put(x, by, "f")
    return g


# ================================================================ prop_frost_pine: 32 x 64, the pass's everyday tree.
# A fir in five tiers, each bough tier loaded with snow on its top, its drooping tips furred with blue rime; a slim
# grey-brown trunk with a drift of snow at its foot. Its foot on row 60.
FROST_PINE = dict(
    spec=[("a", 15, 3, 13, 10, 21, (11, 15, 20), 3, (13, 18)),
          ("b", 15, 10, 22, 7, 24, (8, 13, 18, 23), 4, (10, 16, 21)),
          ("c", 15, 17, 32, 4, 27, (5, 10, 16, 21, 26), 4, (7, 13, 19, 24)),
          ("e", 15, 26, 42, 2, 29, (3, 8, 13, 19, 24, 28), 5, (5, 11, 16, 22, 26)),
          ("g", 15, 35, 51, 1, 30, (2, 7, 12, 18, 23, 29), 5, (4, 9, 15, 21, 26))],
    trunk=(14, 17, 51, 59), ground=(10, 22, 59),
)


# ================================================================ prop_frost_spruce: 32 x 80, the tall one. A narrow
# spruce in seven tiers, the snow lying deeper the lower it goes. Its foot on row 75.
FROST_SPRUCE = dict(
    spec=[("a", 15, 2, 11, 11, 20, (12, 19), 3, (14,)),
          ("b", 15, 8, 19, 10, 21, (10, 15, 20), 3, (12, 18)),
          ("c", 15, 15, 27, 8, 23, (9, 14, 19, 23), 4, (11, 17, 21)),
          ("e", 15, 23, 36, 7, 24, (7, 12, 17, 22), 4, (9, 15, 20)),
          ("g", 15, 31, 45, 5, 26, (6, 11, 16, 21, 25), 5, (8, 13, 19, 23)),
          ("h", 15, 40, 55, 4, 27, (4, 9, 15, 20, 26), 5, (6, 12, 17, 23)),
          ("j", 15, 49, 65, 3, 28, (3, 8, 14, 19, 24, 28), 5, (5, 11, 16, 22, 26))],
    trunk=(14, 17, 65, 75), ground=(9, 23, 75),
)

# ================================================================ prop_snow_ghost: 32 x 48. A fir buried so deep in
# rime and snow that only a few dark gaps of green show: the shape the pass's oldest trees take. Its foot on row 44.
SNOW_GHOST = dict(
    spec=[("a", 15, 4, 14, 9, 22, (10, 16, 21), 6, ()),
          ("b", 15, 9, 24, 5, 26, (6, 12, 19, 25), 7, (9, 22)),
          ("c", 15, 16, 34, 3, 28, (4, 10, 16, 22, 27), 8, (7, 19)),
          ("e", 15, 25, 42, 2, 29, (3, 9, 15, 21, 28), 8, (6, 12, 24))],
    trunk=(14, 17, 42, 44), ground=(6, 25, 44),
)

# ================================================================ prop_frost_sapling: 16 x 32, the small one. A young
# fir in three tiers, snow on each. Its foot on row 29.
FROST_SAPLING = dict(
    spec=[("a", 7, 8, 15, 5, 10, (6, 9), 2, ()),
          ("b", 7, 12, 21, 3, 12, (4, 8, 11), 3, (6,)),
          ("c", 7, 17, 26, 2, 13, (3, 6, 10, 12), 3, (4, 8, 11))],
    trunk=(7, 8, 26, 29), ground=(4, 11, 29),
)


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


# ================================================================ prop_hoarfrost_tree: 48 x 64. An old bare tree
# furred all over with hoarfrost: every branch and twig carries a white-blue coat of rime on its upper side, crystal
# tips, a few icicles; snow drifted at its foot. Branches typed as polylines (points, thickness). Its foot on row 60.
HOARFROST = dict(
    trunk=[((22, 60), (23, 46), (23, 38), (23, 31), 5, 3)],
    branches=[
        ([(21, 38), (17, 35), (14, 31), (10, 27), (8, 24), (5, 22)], 2),
        ([(22, 33), (19, 28), (17, 24), (14, 19), (13, 15), (11, 11)], 2),
        ([(23, 31), (24, 25), (23, 20), (22, 15), (22, 12), (23, 7)], 2),
        ([(24, 33), (27, 28), (29, 24), (32, 19), (33, 15), (35, 11)], 2),
        ([(25, 39), (29, 35), (32, 32), (36, 28), (39, 24), (42, 22)], 2), ([(21, 47), (16, 44), (13, 42)], 1),
        ([(25, 45), (30, 42), (33, 42)], 1),
        ([(9, 26), (7, 20)], 1), ([(15, 32), (13, 27)], 1), ([(13, 16), (9, 13)], 1), ([(17, 24), (15, 19)], 1),
        ([(22, 12), (19, 8)], 1), ([(23, 20), (27, 14)], 1), ([(29, 24), (30, 18)], 1), ([(33, 16), (38, 13)], 1),
        ([(37, 27), (39, 21)], 1), ([(31, 33), (35, 30), (39, 30)], 1), ([(11, 11), (10, 7)], 1),
        ([(35, 10), (36, 6)], 1), ([(5, 22), (3, 19)], 1), ([(42, 22), (44, 19)], 1), ([(19, 8), (18, 4)], 1),
        ([(27, 14), (28, 9)], 1),
    ],
    icicles=[(14, 43, 2), (31, 43, 3), (16, 33, 2), (33, 34, 2), (10, 27, 1)],
    ground=(15, 31, 60),
)


def hoarfrost(W, H, t):
    g = [["."] * W for _ in range(H)]

    def put(x, y, ch, only_empty=False):
        if 0 <= x < W and 0 <= y < H and (not only_empty or g[y][x] == "."):
            g[y][x] = ch
    for pts in [b for b, _ in t["branches"]]:
        pass
    for p0, p1, p2, p3, w0, w1 in t["trunk"]:
        path = _line(p0, p1)[:-1] + _line(p1, p2)[:-1] + _line(p2, p3)
        for i, (x, y) in enumerate(path):
            w = round(w0 + (w1 - w0) * i / max(1, len(path) - 1))
            for dx in range(-(w // 2), w - w // 2):
                put(x + dx, y, "t")
        for dx in (-4, -3, 3, 4):                                    # the root flare
            put(p0[0] + dx, p0[1], "t")
    tips = []
    for pts, w in t["branches"]:
        path = []
        for a, b in zip(pts, pts[1:]):
            path += _line(a, b)[:-1]
        path.append(pts[-1])
        for i, (x, y) in enumerate(path):
            put(x, y, "t")
            if w > 1 and i < len(path) * 0.7:
                put(x + 1, y, "t")
        tips.append(pts[-1])
    bark = [(x, y) for y in range(H) for x in range(W) if g[y][x] == "t"]
    for x, y in bark:                                                # the rime coat on the upper side, 2 px deep
        put(x, y - 1, "f", True)
        put(x - 1, y - 1, "f", True)
        if (x * 3 + y) % 4:
            put(x, y - 2, "s", True)
    for x, y in tips:                                                # a frosted tuft at every twig's end
        for dx, dy in ((0, -1), (-1, -1), (1, -1), (0, -2), (-1, 0), (1, 0), (0, -3), (-1, -2)):
            put(x + dx, y + dy, "s", True)
        put(x, y - 1, "I")
    for x, y, n in t["icicles"]:
        for k in range(1, n + 1):
            put(x, y + k, "i", True)
    gx0, gx1, gy = t["ground"]
    for x in range(gx0, gx1 + 1):
        put(x, gy, "s")
        if gx0 + 2 <= x <= gx1 - 2:
            put(x, gy - 1, "s")
    for x in (gx0 + 4, gx0 + 5, gx1 - 5, gx1 - 4, gx1 - 3):
        put(x, gy - 2, "s")
    return g


# ================================================================ prop_frost_log: 48 x 32, the fallen one. A fallen
# fir trunk lying across the snow: its broken end on the left, the sawn-clean face on the right with its rings, a
# lumpy cap of snow along its top, a snowy branch stub sticking up, icicles under it. Its underside on row 26.
FROST_LOG = dict(
    left=[8, 6, 5, 5, 4, 5, 4, 6, 7],                                # the broken end's column, rows 17-25
    snow_top={**{x: 14 for x in range(6, 12)}, **{x: 13 for x in range(12, 22)}, **{x: 14 for x in range(22, 31)},
              **{x: 13 for x in range(31, 38)}, 38: 14, 39: 15, 40: 15, 41: 16, 42: 17, 5: 15, 4: 16},
    lumps=[(7, 13), (8, 12), (9, 13), (14, 12), (15, 11), (16, 11), (17, 12), (25, 13), (26, 12), (27, 13), (32, 12),
           (33, 11), (34, 12), (36, 12)],
    grain=[(9, 20, 6), (19, 20, 9), (31, 19, 6), (6, 23, 5), (14, 22, 7), (26, 23, 9), (36, 22, 3)],
    stub=(18, 9, 16), icicles=[(11, 26, 2), (12, 26, 1), (23, 26, 3), (32, 26, 2), (38, 26, 1)],
    face=(42, 21, 3.2, 4.6),
    rings=[(41, 19), (42, 19), (43, 20), (43, 22), (42, 23), (41, 23), (40, 22), (40, 20), (42, 21)],
)


def frost_log(W, H, t):
    g = [["."] * W for _ in range(H)]

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = ch
    for i, x0 in enumerate(t["left"]):
        for x in range(x0, 41):
            put(x, 17 + i, "t")
    cx, cy, rx, ry = t["face"]
    for y in range(H):
        for x in range(W):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                put(x, y, "r")
    for x, y in t["rings"]:
        put(x, y, "k")
    for x0, y, n in t["grain"]:
        for x in range(x0, x0 + n):
            put(x, y, "K")
    sx, sy0, sy1 = t["stub"]
    for y in range(sy0, sy1 + 1):
        put(sx, y, "t")
        put(sx + 1, y, "t")
    put(sx, sy0 - 1, "s")
    put(sx + 1, sy0 - 1, "s")
    put(sx - 1, sy0, "s")
    for x, top in t["snow_top"].items():
        for y in range(top, 18):
            put(x, y, "s")
    for x, y in t["lumps"]:
        put(x, y, "s")
    for x in range(5, 40):
        if (x * 5) % 7 < 3:
            put(x, 18, "S")
        elif (x * 3) % 5 == 0:
            put(x, 18, "s")
    for x, y, n in t["icicles"]:
        for k in range(n):
            put(x, y + k, "i")
    return g


def tree(W, H, t, shade):
    rows = ["".join(r) for r in t["draw"](W, H, t)] if "draw" in t else \
        ["".join(r) for r in tiers(W, H, t["spec"], t["trunk"], t["ground"])]
    grid = frame(rows, PARTS, ORDER)
    cx, cy, rx, ry = shade
    for y in range(H):
        for x in range(W):
            if grid[y][x] is None and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                grid[y][x] = SHADOW
    return grid


def build():
    out = []
    for name, W, H, rows, shade, title in [
        ("prop_frost_pine", 32, 64, FROST_PINE, (18, 60.5, 11, 2.4), "Frosted pine"),
        ("prop_frost_spruce", 32, 80, FROST_SPRUCE, (18, 76.5, 11, 2.4), "Frosted spruce, tall"),
        ("prop_snow_ghost", 32, 48, SNOW_GHOST, (18, 45.5, 12, 2.4), "Snow ghost: a fir buried in rime"),
        ("prop_frost_sapling", 16, 32, FROST_SAPLING, (9, 30.3, 6, 1.8), "Frosted sapling"),
        ("prop_hoarfrost_tree", 48, 64, dict(HOARFROST, draw=hoarfrost), (25, 60.5, 13, 2.4), "Hoarfrost tree"),
        ("prop_frost_log", 48, 32, dict(FROST_LOG, draw=frost_log), (25, 26.5, 20, 2.6), "Fallen frosted log"),
    ]:
        grid = tree(W, H, rows, shade)
        edge = [(x, y) for y, r in enumerate(grid) for x, c in enumerate(r)
                if c and c not in ("#2e222f", SHADOW) and (x in (0, W - 1) or y in (0, H - 1))]
        assert not edge, (name, edge[:4])
        out.append((name, grid, write_plan(name + "_1", grid, title)))
    return out


def preview(items, scale=6):
    from PIL import Image
    pad = 10
    Wt = sum(len(g[0]) * scale + pad for _, g, _ in items) + pad
    Ht = max(len(g) for _, g, _ in items) * scale + 2 * pad
    snow = Image.open(HERE.parents[1] / "web/game-art/battle/terrain/snow_fill.png").convert("RGBA") \
        if (HERE.parents[1] / "web/game-art/battle/terrain/snow_fill.png").exists() else None
    im = Image.new("RGBA", (Wt, Ht), (220, 228, 238, 255))
    x = pad
    for name, g, n in items:
        f = Image.new("RGBA", (len(g[0]), len(g)), (0, 0, 0, 0))
        for yy, r in enumerate(g):
            for xx, c in enumerate(r):
                if c:
                    a = int(c[7:9], 16) if len(c) > 7 else 255
                    f.putpixel((xx, yy), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (a,))
        big = f.resize((f.width * scale, f.height * scale), Image.NEAREST)
        im.alpha_composite(big, (x, Ht - pad - big.height))
        print(name, f.size, n, "colours")
        x += big.width + pad
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / "frost_trees.png")


if __name__ == "__main__":
    preview(build())
