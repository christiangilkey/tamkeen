"""Lantern bay shore's foes (game/adventure-foes-art-brief.md section 1), drawn by the asset chat to game/ART-STYLE.md.

Same method as foes_v2.py (its frame(), build() and preview() do the shading, outline, plans and preview): each frame
is a 32 x 32 part map, facing left, feet on row 29. Here the maps are put together from a few placed shapes (the
lampshell's lantern glass, its body, claws, legs and eyestalks) so the 22 frames of a foe are poses of one creature.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/shore_v2.py [kind ...]
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import foes_v2 as F  # noqa: E402
from foes_v2 import FX, wisp  # noqa: E402

W = 32


def blank():
    return [["."] * W for _ in range(W)]


def rows_of(g):
    return ["".join(r) for r in g]


def cells(g, pts, ch):
    for x, y in pts:
        if 0 <= x < W and 0 <= y < W:
            g[y][x] = ch


def span(g, y, x0, x1, ch):
    cells(g, [(x, y) for x in range(x0, x1 + 1)], ch)


def stamp(g, ox, oy, pattern):
    """A small typed pattern; '.' leaves what is there."""
    for j, r in enumerate(pattern):
        for i, ch in enumerate(r):
            if ch != ".":
                cells(g, [(ox + i, oy + j)], ch)


def seg(g, a, b, ch):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0)) or 1
    cells(g, [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)], ch)


def moved(g, dx=0, dy=0, floor=29):
    """The whole picture moved; anything pushed below the floor row is under the sand and not drawn."""
    out = blank()
    for y in range(W):
        for x in range(W):
            if g[y][x] != "." and 0 <= x + dx < W and 0 <= y + dy <= floor:
                out[y + dy][x + dx] = g[y][x]
    return out


# ================================================================ Lampshell: a hermit crab wearing one of the
# lighthouse's broken lantern glasses as its shell. A faceted lamp housing (brass cap, bands and mullions; the panes
# dark and empty, one cracked), copper-orange legs and claws, violet eyes on stalks, a fog wisp from the cap's vent.
BRASS = "6e2727 9e4539 cd683d e6904e fbb954"
GLASS = "2e222f 313638 374e4a 547e64"
GLOW = "9e4539 e6904e fbb954 f9c22b fbff86"                         # the old lamp-light, as it leaves
CRAB = "6e2727 9e4539 b33831 ea4f36 f57d4a"
BARN = "625565 9babb2 c7dcd0"
SAND = "694f62 966c6c ab947a fdcbb0"
LS = dict(c=(BRASS, 2, 1.0, 0.3), v="#2e222f", B=(BRASS, 2, 0.8, 0.3), m=(BRASS, 1, 0.5, 0), G=(GLASS, 1, 1.0, 0.4),
          H=(GLASS, 1, 0.8, 0.4), g="#547e64", k="#9babb2", b=(CRAB, 2, 1.0, 0.5), C=(CRAB, 3, 1.2, 0.4),
          K=(CRAB, 2, 1.0, 0.4), l=(CRAB, 2, 0.6, 0), s=(CRAB, 2, 0.3, 0), E="#a884f3", e="#eaaded", q="#45293f",
          n=(BARN, 1, 1.0, 0.5), N="#45293f", d=(SAND, 2, 1.0, 0.4), u=(CRAB, 3, 0.8, 0.3), w=(CRAB, 2, 0.8, 0.3),
          j="#6e2727", **FX)
LS_CLEAR = dict(LS, E="#3e3546", e="#c7dcd0", q="#2e222f")
LS_GLOW = dict(LS_CLEAR, G=(GLOW, 2, 1.0, 0.3), H=(GLOW, 1, 0.8, 0.3), g="#fbff86", k="#fbff86", m=(BRASS, 3, 0.5, 0))
LS_WARM = dict(LS_CLEAR, G=(GLOW, 0, 0.8, 0.3), H=(GLASS, 2, 0.8, 0.4), g="#e6904e", k="#e6904e")
_LSO = "eEqujwCKsbldnBmgkGHc"

# The claws, facing left: a thick palm (C, K), the upper finger (u) hooked down at its tip, the lower finger (w);
# open, the gap between the fingers takes the outline, so the pincer reads as a mouth.
CLAW_OPEN = ["..uuuu....",
             ".uuuuuuC..",
             "u.....CCC.",
             "......CCCC",
             "w.....CCCC",
             ".wwwwwCCC.",
             "..wwwwCC.."]
CLAW_SHUT = ["...uuu....",
             ".uuuuuuC..",
             "uuuuuuCCC.",
             ".jjjjjCCCC",
             "wwwwwwCCCC",
             "..wwwwCCC.",
             "....wwCC.."]
SMALL_OPEN = [".uuuKK.",
              "u...KKK",
              "w...KKK",
              ".wwwKK."]
SMALL_SHUT = [".uuuKK.",
              "uuuuKKK",
              "wwwwKKK",
              ".wwwKK."]
BALL = [".nn.",
        "nnNn",
        ".nn."]
# The walking legs: (root, knee, tip) for four legs; a lifted leg's tip is a row up.
LEGS = {
    0: [((11, 25), (9, 27), (8, 29)), ((16, 24), (15, 26), (14, 29)), ((21, 24), (22, 26), (23, 29)),
        ((25, 24), (27, 26), (28, 29))],
    1: [((11, 25), (10, 27), (9, 28)), ((16, 24), (14, 26), (13, 29)), ((21, 24), (23, 26), (24, 28)),
        ((25, 24), (26, 26), (27, 29))],
    2: [((11, 25), (9, 27), (7, 29)), ((16, 24), (16, 26), (15, 28)), ((21, 24), (21, 26), (22, 29)),
        ((25, 24), (28, 26), (29, 28))],
    3: [((11, 25), (10, 26), (10, 28)), ((16, 24), (15, 26), (14, 29)), ((21, 24), (23, 26), (24, 29)),
        ((25, 24), (26, 26), (27, 28))],
}


def lantern(g, crack=True):
    span(g, 6, 19, 21, "c")
    g[6][20] = "v"                                              # the vent the fog leaks from
    span(g, 7, 18, 22, "c")
    span(g, 8, 16, 24, "c")
    span(g, 9, 15, 25, "c")
    span(g, 10, 14, 26, "B")
    for y in range(11, 22):
        span(g, y, 14, 16, "H")
        g[y][17] = "m"
        span(g, y, 18, 22, "G")
        g[y][23] = "m"
        span(g, y, 24, 26, "H")
    span(g, 22, 14, 26, "B")
    span(g, 23, 13, 27, "B")
    cells(g, [(18, 12), (18, 13), (19, 12), (15, 12), (15, 13)], "g")     # the glass's dull sheen, up-left
    if crack:
        cells(g, [(22, 13), (21, 14), (21, 15), (20, 16), (21, 17), (20, 18), (25, 15), (24, 16)], "k")


def crab(g, pose=0, claw="open", sway=0, claw_dy=0, eyes=True, legs=True, ball=False):
    if legs:
        for root, knee, tip in LEGS[pose]:
            seg(g, root, knee, "l")
            seg(g, (root[0] + 1, root[1]), (knee[0] + 1, knee[1]), "l")   # 2 px thick down to the knee
            seg(g, knee, tip, "l")
    for y, (x0, x1) in zip(range(19, 26), [(9, 13), (8, 13), (8, 13), (8, 13), (8, 13), (8, 13), (9, 12)]):
        span(g, y, x0, x1, "b")
    stamp(g, 1, 19 + claw_dy, CLAW_OPEN if claw == "open" else CLAW_SHUT)
    stamp(g, 3, 25 + max(claw_dy // 2, -6), SMALL_OPEN if claw == "open" else SMALL_SHUT)
    if ball:
        stamp(g, 2, 16 + claw_dy, BALL)
        stamp(g, 3, 21 + max(claw_dy // 2, -6), BALL)
    if eyes:
        seg(g, (9, 18), (9, 16), "s")
        seg(g, (12, 18), (12, 15), "s")
        a, b = (sway, -sway)
        cells(g, [(9 + a, 15)], "s")
        cells(g, [(12 + b, 14)], "s")
        stamp(g, 8 + a, 13, ["eE", "Eq"])
        stamp(g, 11 + b, 12, ["eE", "Eq"])


def lampshell(pose=0, claw="open", sway=0, claw_dy=0, eyes=True, legs=True, ball=False, crack=True, dy=0, dx=0,
              fog=True, drift=0, mound=0):
    g = blank()
    lantern(g, crack)
    crab(g, pose, claw, sway, claw_dy, eyes, legs, ball)
    g = moved(g, dx, dy)
    if mound:                                                   # the sand heaped round where it dug in
        for x in range(3, 31):
            edge = min(x - 3, 30 - x)
            h = min(mound, 1 + edge // 2)
            for y in range(30 - h, 30):
                g[y][x] = "d"
    r = rows_of(g)
    if fog:
        r = wisp(r, 20, 5 + dy, drift)
    return r


# The fog leaving the vent: no room above the cap, so it drifts off up and to the right, thinning.
LIFT = {1: [(21, 4, "~"), (22, 4, "~"), (22, 3, "~"), (23, 3, "^"), (22, 2, "~"), (23, 2, "^"), (24, 1, "^")],
        2: [(25, 3, "~"), (26, 3, "~"), (26, 2, "^"), (27, 1, "^"), (25, 1, "~")],
        3: [(28, 2, "^"), (29, 1, "^")]}
F.FOES["lampshell"] = {
    "lampshell_idle_1": (lampshell(), LS, _LSO, "Lampshell idle 1 (32x32, faces left; feet on row 29)"),
    "lampshell_idle_2": (lampshell(claw="shut", sway=1), LS, _LSO, "Lampshell idle 2: claws click shut, eyestalks sway"),
    "lampshell_idle_3": (lampshell(drift=1), LS, _LSO, "Lampshell idle 3: claws open"),
    "lampshell_idle_4": (lampshell(claw="shut", sway=-1, drift=1), LS, _LSO, "Lampshell idle 4: click, sway back"),
    "lampshell_move_1": (lampshell(pose=1), LS, _LSO, "Lampshell scuttle 1 (sideways)"),
    "lampshell_move_2": (lampshell(pose=2, dy=1, sway=1), LS, _LSO, "Lampshell scuttle 2: bobs down"),
    "lampshell_move_3": (lampshell(pose=3, drift=1), LS, _LSO, "Lampshell scuttle 3"),
    "lampshell_move_4": (lampshell(pose=2, dy=1, sway=-1, drift=1), LS, _LSO, "Lampshell scuttle 4: bobs down"),
    "lampshell_warn_1": (lampshell(claw="shut", dy=2, mound=2, claw_dy=-2), LS, _LSO,
                         "Lampshell warn 1: digs in, sinking into the sand"),
    "lampshell_warn_2": (lampshell(claw="shut", dy=4, mound=3, claw_dy=-5, ball=True, legs=False), LS, _LSO,
                         "Lampshell warn 2: half sunk, claws come up with barnacle balls"),
    "lampshell_warn_3": (lampshell(claw="shut", dy=5, mound=3, claw_dy=-8, ball=True, legs=False, sway=1), LS, _LSO,
                         "Lampshell warn 3: claws raised high, loaded"),
    "lampshell_attack_1": (lampshell(claw="open", dy=5, mound=3, claw_dy=-9, legs=False, sway=-1), LS, _LSO,
                           "Lampshell attack 1: flings the balls up", {"puts": [(1, 3, "n"), (2, 3, "n"), (2, 2, "n"),
                                                                                (6, 5, "n"), (7, 5, "N"), (7, 4, "n")]}),
    "lampshell_attack_2": (lampshell(claw="open", dy=5, mound=3, claw_dy=-5, legs=False), LS, _LSO,
                           "Lampshell attack 2: the balls fly off", {"puts": [(2, 1, "n"), (3, 1, "n"), (9, 2, "n")]}),
    "lampshell_attack_3": (lampshell(claw="shut", dy=6, mound=3, claw_dy=-2, legs=False), LS, _LSO,
                           "Lampshell attack 3: claws come down"),
    "lampshell_attack_4": (lampshell(claw="shut", dy=7, mound=4, legs=False, eyes=False), LS, _LSO,
                           "Lampshell attack 4: half buried"),
    "lampshell_hurt_1": (lampshell(eyes=False, legs=False, claw="shut", claw_dy=3, dx=1), LS, _LSO,
                         "Lampshell hurt 1: pulls into the glass"),
    "lampshell_hurt_2": (lampshell(eyes=False, legs=False, claw="shut", claw_dy=3), LS, _LSO,
                         "Lampshell hurt 2: tucked in"),
    "lampshell_leave_1": (lampshell(fog=False), LS_GLOW, _LSO, "Lampshell leave 1: the glass glows warm gold, the old lamp-light",
                          {"puts": LIFT[1]}),
    "lampshell_leave_2": (lampshell(fog=False, claw="shut", sway=1), LS_GLOW, _LSO,
                          "Lampshell leave 2: the violet clears, the fog lifts away", {"puts": LIFT[2]}),
    "lampshell_leave_3": (lampshell(fog=False, pose=1), LS_WARM, _LSO, "Lampshell leave 3: the glow settles; it turns for home",
                          {"puts": LIFT[3]}),
    "lampshell_leave_4": (lampshell(fog=False, pose=2, dy=1), LS_WARM, _LSO, "Lampshell leave 4: scuttles off sideways"),
    "lampshell_leave_5": (lampshell(fog=False, pose=3), LS_WARM, _LSO, "Lampshell leave 5: scuttles off"),
}

ANIMS = ("idle", "move", "warn", "attack", "hurt", "leave")

if __name__ == "__main__":
    for kind in sys.argv[1:] or ["lampshell"]:
        fr = F.build(kind)
        F.preview(kind, fr)
        for name, _g, n in fr:
            print(name, n, "colours")
