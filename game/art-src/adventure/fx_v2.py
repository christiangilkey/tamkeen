"""Willow falls' effects (game/adventure-art-brief.md 2.4 and 2.6), drawn to game/ART-STYLE.md by the asset chat.

Same method as props_v2.py: each picture is typed here by hand (or placed from a short hand-typed list) and shaded
on Resurrect 64 only, light from the top left. Water, light and ground effects carry no outline (like the decals);
the things that stand or fly (bramble pieces, the paper dart) carry the one #2e222f outline. Spray, the firefly's
glow and the rainbow are partly see-through (a few fixed alpha steps). Writes plans/fx_<name>_<n>.txt, which the
Aseprite drawing (through the MCP) must match pixel for pixel, and preview/fx_<name>.png. Frames and variants sit
side by side in one strip: web/game-art/adventure/fx/<name>.png, source game/art-src/adventure/fx_<name>.aseprite.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/fx_v2.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, R64  # noqa: E402
from props_v2 import (BRAMBLE_PARTS, DECAL_SHADOW, DRY_PARTS, INKD, SHROOM_KEY, _blob, _paint_ink,  # noqa: E402
                      bramble, preview, render, shroom_mini)

OUT = "#2e222f"
ALPHAS = {"80", "b0", "60", "40", "64"}                             # the see-through steps (64: the decal shadow)


def blank(W, H):
    return [[None] * W for _ in range(H)]


def put(g, x, y, c):
    if 0 <= y < len(g) and 0 <= x < len(g[0]):
        g[y][x] = c


# ================================================================ spray: 32 x 32, 6 frames, a loop. White spray
# drifting up from the falls: twelve droplets, each born low as a 2 x 2 puff, rising 3 px a frame and leaning right
# on the breeze, thinning to one pixel and fading out; each starts at its own frame, so the cloud never empties.
SPRAY = [(6, 28, 0.3, 0), (11, 29, 0.5, 2), (16, 28, 0.2, 4), (21, 29, 0.6, 1), (25, 27, 0.4, 3), (9, 25, 0.5, 5),
         (14, 26, 0.4, 1), (19, 25, 0.3, 3), (4, 24, 0.2, 2), (27, 24, 0.5, 4), (12, 22, 0.6, 0), (23, 22, 0.3, 5)]


def spray(f):
    g = blank(32, 32)
    for x0, y0, dx, k in SPRAY:
        a = (f + k) % 6
        x, y = x0 + round(dx * a), y0 - 3 * a
        if a <= 2:                                                  # a soft see-through mist round the young puffs
            for mx, my in [(-1, 0), (0, -1), (1, -1), (2, 0), (-1, 1), (2, 1), (0, 2), (1, 2)]:
                if g[y + my][x + mx] is None if 0 <= y + my < 32 and 0 <= x + mx < 32 else False:
                    g[y + my][x + mx] = "#c7dcd040"
        if a <= 1:                                                  # a fresh puff: lit top left, its foot pale teal
            put(g, x, y, "#ffffff")
            put(g, x + 1, y, "#ffffff" if a == 0 else "#c7dcd0")
            put(g, x, y + 1, "#c7dcd0")
            put(g, x + 1, y + 1, "#8ff8e2b0")
        elif a == 2:
            put(g, x, y, "#ffffff")
            put(g, x + 1, y, "#c7dcd0b0")
        elif a == 3:
            put(g, x, y, "#ffffff")
        elif a == 4:
            put(g, x, y, "#c7dcd0b0")
        else:
            put(g, x, y, "#c7dcd060")
    return g


# ================================================================ firefly: 4 x 4, 4 frames: dim, warming, full glow
# (a soft see-through halo round a white-hot heart), fading. Shown at dusk.
def firefly(f):
    g = blank(4, 4)
    if f == 0:
        g[1][1] = "#a2a947"
    elif f == 1:
        g[1][1], g[1][2], g[2][1], g[2][2] = "#d5e04b", "#a2a947", "#a2a947", "#676633"
    elif f == 2:
        g[1][1], g[1][2], g[2][1], g[2][2] = "#ffffff", "#fbff86", "#fbff86", "#d5e04b"
        for x, y in [(1, 0), (2, 0), (0, 1), (3, 1), (0, 2), (3, 2), (1, 3), (2, 3)]:
            g[y][x] = "#d5e04b80"
    else:
        g[1][1], g[1][2], g[2][1], g[2][2] = "#fbff86", "#d5e04b", "#d5e04b", "#a2a947"
    return g


# ================================================================ rainbow: 64 x 32, 1 frame. One soft arc in the
# spray: six 1 px bands, red outside to violet inside, see-through, fading out towards its two feet.
BANDS = ["e83b3b", "fb6b1d", "f9c22b", "91db69", "4d9be6", "a884f3"]


def rainbow():
    g = blank(64, 32)
    cx, cy, r_out = 32.0, 33.5, 31.0
    for y in range(32):
        for x in range(64):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            i = math.floor(r_out - d)
            if 0 <= i < len(BANDS):
                a = "80" if y < 14 else "60" if y < 22 else "40"
                g[y][x] = f"#{BANDS[i]}{a}"
    return g


# ================================================================ ink_puddle: 32 x 32, 4 frames. The Inkling's
# puddle, about 30 x 16 on the ground: 1 the splash as it lands (a small pool, a crown of drops in the air, spatter),
# 2 wet (the top rim catches the light), 3 wet with the fog's violet glint sliding over it, 4 drying (a dull ring,
# the middle breaking up so the ground shows through).
POOL = [(16.0, 16.5, 13.0, 6.5), (9.0, 15.0, 5.0, 4.0), (23.0, 18.0, 6.0, 4.0), (16.0, 12.5, 5.0, 3.0)]
SPATTER = [(2, 13, "b"), (29, 21, "r"), (5, 22, "r"), (27, 11, "b"), (13, 25, "b"), (21, 8, "r"), (31, 16, "b"),
           (0, 18, "r")]


def ink_puddle(f):
    g = blank(32, 32)
    if f == 0:
        _paint_ink(g, _blob([(16.0, 17.0, 6.5, 3.5), (12.5, 18.0, 3.0, 2.0)], 32))
        for cx, cy, rx, ry in [(8.0, 10.0, 1.4, 1.2), (24.5, 9.0, 1.4, 1.2), (12.5, 6.0, 1.0, 1.0),
                               (20.5, 5.5, 1.0, 1.0), (27.5, 14.0, 1.2, 1.0), (4.5, 15.0, 1.2, 1.0)]:
            _paint_ink(g, _blob([(cx, cy, rx, ry)], 32))
        for x, y in [(15, 15), (17, 16)]:
            g[y][x] = INKD["g"]
        for x, y, c in [(10, 21, "b"), (23, 21, "r"), (6, 19, "r"), (26, 18, "b")]:
            put(g, x, y, INKD[c])
        return g
    pool = _blob(POOL, 32)
    if f == 3:
        pool = _blob([(16.0, 17.0, 11.5, 5.5), (10.0, 15.5, 4.0, 3.0), (22.5, 18.0, 5.0, 3.0)], 32)
        for x, y in pool:
            edge = any((x + dx, y + dy) not in pool for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if edge:
                g[y][x] = INKD["b"]
            elif (x * 37 + y * 91 + x * y) % 9 not in (0, 4) and not (13 <= x <= 18 and 16 <= y <= 18):
                g[y][x] = INKD["r"]                                 # cracked and patchy, the ground in the middle
        for x, y, c in SPATTER[::2]:
            put(g, x, y, INKD["r"])
        return g
    _paint_ink(g, pool)
    for x, y in [(15, 18), (16, 18), (17, 19), (14, 17), (18, 17), (22, 19)]:     # deepest where it pooled
        g[y][x] = INKD["r"]
    if f == 2:
        for x, y in [(9, 13), (10, 13), (11, 14), (20, 15), (21, 15)]:
            g[y][x] = INKD["g"]
    for x, y, c in SPATTER:
        put(g, x, y, INKD[c])
    return g


# ================================================================ bramble: 16 x 16, 4 variants. A short piece of the
# Thornhog's trail, laid every 7 px along its roll (so the pieces overlap): a low mound of leaves, a wine cane arching
# over it with pale thorns, a berry. No shadow, since the pieces overlap. bramble_wither: 3 frames as they die once
# their thornhog is beaten: browned, slumped, crumbled to a few dry bits.
PIECES = [
    dict(top=[9, 7, 6, 5, 5, 4, 5, 5, 6, 6, 7, 9], clumps=[(5, 6, 2, "a"), (10, 6, 2, "b")],
         canes=[[(2, 10), (5, 5), (9, 4), (12, 7), (14, 10)]], thorns=[(4, 5), (9, 3), (13, 8)], berries=[(7, 8)],
         red=[(11, 9)]),
    dict(top=[10, 8, 7, 6, 6, 6, 5, 5, 6, 7, 8, 10], clumps=[(6, 7, 2, "d"), (10, 6, 2, "e")],
         canes=[[(1, 9), (4, 7), (8, 5), (11, 5), (13, 9)], [(6, 11), (9, 8)]], thorns=[(3, 7), (11, 4), (14, 9)],
         berries=[(9, 9)], red=[(5, 9)]),
    dict(top=[8, 6, 5, 5, 6, 7, 7, 6, 5, 5, 7, 9], clumps=[(5, 5, 2, "g"), (11, 6, 2, "i")],
         canes=[[(2, 9), (4, 4), (7, 6)], [(8, 10), (11, 4), (14, 8)]], thorns=[(3, 4), (11, 3), (14, 7), (7, 7)],
         berries=[(8, 8)], red=[]),
    dict(top=[11, 9, 8, 7, 6, 6, 6, 6, 7, 8, 9, 11], clumps=[(6, 7, 2, "j"), (9, 7, 2, "m")],
         canes=[[(1, 10), (5, 6), (10, 5), (14, 10)]], thorns=[(5, 5), (10, 4), (2, 9), (13, 8)],
         berries=[(6, 9), (10, 9)], red=[(8, 10)]),
]


def piece(v):
    return render(bramble(16, 16, 2, v["top"], 11, v["clumps"], v["canes"], v["thorns"], v["berries"], v["red"]),
                  BRAMBLE_PARTS)


def wither(f):
    v = PIECES[0]
    if f == 0:
        spec = bramble(16, 16, 2, v["top"], 11, v["clumps"], v["canes"], v["thorns"])
    elif f == 1:                                                    # slumped: 2 px lower, the cane snapped
        spec = bramble(16, 16, 2, [t + 3 for t in v["top"]], 11, [(5, 9, 2, "a"), (10, 9, 1, "b")],
                       [[(2, 11), (5, 8), (8, 7)], [(10, 8), (13, 10)]], [(4, 8), (13, 9)])
    else:                                                           # crumbled: a few dry bits on the ground
        spec = bramble(16, 16, 3, [11, 10, 10, 11, None, None, 11, 10, 10, 10, 11], 11, [], [[(5, 12), (8, 11)]],
                       [(9, 10)])
    return render(spec, DRY_PARTS)


# ================================================================ moss_tuft: 16 x 16, 4 variants. The tufts the
# Puffcap rings round itself (radius 46 px): a low lumpy cushion of moss, blades poking up, some with a tiny button
# mushroom, a soft shadow at its foot. No outline (it grows out of the ground, like the fairy ring). moss_tuft_mine:
# the same tufts in teal, once its Puffcap is beaten and the ring heals you, a mote rising off each.
TUFT_GREEN = dict(dark="#165a4c", body="#239063", lit="#1ebc73", hi="#91db69")
TUFT_TEAL = dict(dark="#0b5e65", body="#0eaf9b", lit="#30e1b9", hi="#8ff8e2")
TUFTS = [
    dict(blobs=[(8.0, 10.5, 5.0, 3.0), (6.0, 9.5, 3.0, 2.5)], blades=[(4, 6), (7, 5), (10, 7)], shroom=None,
         mote=(9, 3)),
    dict(blobs=[(7.0, 10.5, 4.5, 2.8), (10.5, 11.5, 3.0, 2.0)], blades=[(4, 7), (12, 9)], shroom=(8, 6),
         mote=(5, 3)),
    dict(blobs=[(8.0, 11.5, 6.0, 2.5)], blades=[(3, 9), (7, 8), (11, 8), (13, 9)], shroom=(3, 7), mote=(10, 4)),
    dict(blobs=[(6.0, 10.5, 3.5, 2.5), (10.0, 9.5, 3.5, 3.0)], blades=[(9, 5), (12, 6), (4, 7)], shroom=None,
         mote=(7, 2)),
]


def tuft(v, teal):
    pal = TUFT_TEAL if teal else TUFT_GREEN
    g = blank(16, 16)
    cells = _blob(v["blobs"], 16)
    mid = sum(x for x, _ in cells) / len(cells)
    for x, y in cells:
        h = (x * 7 + y * 13) % 11
        if (x + 1, y) not in cells or (x, y + 1) not in cells:
            c = pal["dark"]                                         # the shaded rim, down-right
        elif (x, y - 1) not in cells:
            c = pal["hi"] if x < mid and h % 3 == 0 else pal["lit"]  # the top, lit from the top left
        else:
            c = pal["lit"] if h in (1, 5) and x < mid else pal["dark"] if h in (2, 9) else pal["body"]
        g[y][x] = c
    for x, y in cells:                                              # its soft shadow just below, to the right
        if (x, y + 1) not in cells and g[y + 1][x + 1] is None:
            g[y + 1][x + 1] = DECAL_SHADOW
    for x, y in v["blades"]:                                        # blades poking up out of the cushion
        g[y][x] = pal["hi"]
        for yy in range(y + 1, 16):
            if (x, yy) in cells:
                break
            g[yy][x] = pal["lit"]
    if v["shroom"]:
        shroom_mini(g, *v["shroom"], glow=teal)
    if teal:
        x, y = v["mote"]
        g[y][x] = "#ffffff"
        g[y + 1][x] = "#8ff8e280"
    return g


# ================================================================ paper_dart: 8 x 8, 2 frames: the Page wisp's
# dart in flight, pointing east, folded from a torn page (lit wing, shaded fold, a violet glint of the fog at its
# tail). Frame 2: the wings flex and a pale streak trails behind.
DART_KEY = dict(O=OUT, W="#ffffff", c="#c7dcd0", b="#9babb2", m="#7f708a", v="#a884f3", s="#c7dcd060")
DARTS = [
    ["........",
     "OO......",
     "OWOO....",
     ".OWWWOO.",
     ".ObccWWO",
     ".OmbOOO.",
     "OvO.....",
     "OO......"],
    ["........",
     "........",
     "OOOO....",
     "sOWWWOO.",
     "sObccWWO",
     ".OmbOOO.",
     ".OvO....",
     ".OO....."],
]


def typed(rows, key):
    return [[key[ch] if ch != "." else None for ch in r] for r in rows]


FX = {
    "spray": [(f"fx_spray_{f + 1}", spray(f), f"Spray drifting up from the falls, frame {f + 1} of 6")
              for f in range(6)],
    "firefly": [(f"fx_firefly_{f + 1}", firefly(f), f"Firefly blink, frame {f + 1} of 4") for f in range(4)],
    "rainbow": [("fx_rainbow_1", rainbow(), "A soft rainbow in the spray")],
    "ink_puddle": [(f"fx_ink_puddle_{f + 1}", ink_puddle(f), t) for f, t in
                   enumerate(["Ink puddle: the splash as it lands", "Ink puddle: wet",
                              "Ink puddle: wet, the violet glint", "Ink puddle: drying"])],
    "bramble": [(f"fx_bramble_{k + 1}", piece(v), f"Bramble trail piece, variant {k + 1} of 4")
                for k, v in enumerate(PIECES)],
    "bramble_wither": [(f"fx_bramble_wither_{f + 1}", wither(f), t) for f, t in
                       enumerate(["Bramble withering: browned", "Bramble withering: slumped",
                                  "Bramble withering: crumbled"])],
    "moss_tuft": [(f"fx_moss_tuft_{k + 1}", tuft(v, False), f"Moss tuft, variant {k + 1} of 4")
                  for k, v in enumerate(TUFTS)],
    "moss_tuft_mine": [(f"fx_moss_tuft_mine_{k + 1}", tuft(v, True), f"Moss tuft gone teal (heals you), {k + 1} of 4")
                       for k, v in enumerate(TUFTS)],
    "paper_dart": [(f"fx_paper_dart_{f + 1}", typed(r, DART_KEY), f"Paper dart in flight, frame {f + 1} of 2")
                   for f, r in enumerate(DARTS)],
}


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:7] not in R64 or (len(c) > 7 and c[7:9] not in ALPHAS)]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


if __name__ == "__main__":
    for name in sys.argv[1:] or FX:
        fr = FX[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(f"fx_{name}", fr, scale=8 if len(fr[0][1]) <= 16 else 4)
