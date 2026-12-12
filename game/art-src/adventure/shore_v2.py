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

# ================================================================ Tide jelly: a jellyfish that rode the tide in to rest
# under the lighthouse's beam. A pink-to-teal bell (the far rim showing through it, for its see-through look: no pixel is
# half see-through), a faint inner glow, violet eye spots inside the bell, ribbon tentacles trailing back as it drifts
# left, and a wisp of fog trailing off it like one more tentacle. A flier: drawn centred, no shadow.
JPINK = "831c5d a24b6f cf657f ed8099 fca790"
JTEAL = "0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2"
JGLOW = "cf657f ed8099 fca790 fdcbb0 ffffff"
JBELL = "0b5e65 0b8a8f 0eaf9b cf657f ed8099 fca790"          # teal low in the bell, pink up top
JCLEAN = "0b8a8f 0eaf9b 30e1b9 8ff8e2 ffffff"
POOL = "0b5e65 0b8a8f 0eaf9b 30e1b9"
TJ = dict(P=(JBELL, 3, 2.2, 0), T=(JTEAL, 1, 1.0, 0.3), i="#0b5e65", o=(JGLOW, 2, 0.8, 0.3), E="#6b3e75", e="#a884f3",
          q="#45293f", h="#fdcbb0", r=(JPINK, 2, 0.4, 0), a=(JTEAL, 2, 0.4, 0), R=(JPINK, 3, 0.6, 0.3),
          W=(POOL, 1, 0.6, 0.3), **FX)
TJ_W1 = dict(TJ, P=(JBELL, 4, 2.0, 0), T=(JTEAL, 2, 1.0, 0.3), o=(JGLOW, 3, 0.8, 0.3), i="#0b8a8f")
TJ_W2 = dict(TJ_W1, o=(JGLOW, 4, 0.4, 0.3), R=(JPINK, 4, 0.4, 0.3), h="#ffffff")
TJ_SHUT = dict(TJ, E="#45293f", e="#6b3e75", q="#45293f", o=(JGLOW, 0, 0.8, 0.3))
TJ_CLEAN = dict(TJ, P=(JTEAL, 3, 1.2, 0), o=(JCLEAN, 3, 0.8, 0.3), E="#0b5e65", e="#ffffff", q="#0b5e65",
                r=(JTEAL, 3, 0.4, 0), R=(JTEAL, 3, 0.6, 0.3), h="#ffffff")
_TJO = "eEqhoiPTRraW"

# The bell's half-widths row by row, from the top of the dome; the scallops of its skirt hang under the last row.
BELL = {"relax": [3, 5, 6, 7, 7, 8, 8, 8], "squeeze": [2, 4, 5, 6, 6, 6, 6, 6, 6], "half": [3, 4, 6, 6, 7, 7, 7, 7],
        "swell": [4, 6, 7, 8, 8, 9, 9, 9], "swell2": [4, 6, 8, 9, 9, 10, 10, 10],
        "tight": [2, 3, 4, 5, 5, 5, 5, 5, 5, 5], "flat": [5, 7, 8, 9, 10, 10],
        "crumple": [3, 4, 6, 5, 7, 6, 7, 6]}
WAVE = [0, 1, 1, 0, 0, -1, -1, 0]
C = 16                                                           # the bell's middle: columns C - hw .. C - 1 + hw


def jelly(pose="relax", top=6, phase=0, trail=0.3, fog=True, spread=0, pull=0, dx=0, pool=False):
    g = blank()
    hws = BELL[pose]
    n = len(hws)
    pink = max(3, round(n * 0.55))
    for j, hw in enumerate(hws):
        span(g, top + j, C - hw + dx, C - 1 + hw + dx, "P")
    bot = top + n                                                # the skirt's scallops
    x0, x1 = C - hws[-1] + dx, C - 1 + hws[-1] + dx
    cells(g, [(x, bot) for x in range(x0, x1 + 1) if (x - x0) % 4 in (0, 1, 2)], "T")
    span(g, bot - 2, x0 + 2, x1 - 2, "i")                        # the far rim of the bell, seen through it
    hw4 = hws[min(4, n - 1)]
    stamp(g, C + dx, bot - 4, [".oo.", "oooo", ".oo."] if hw4 >= 6 else [".o.", "ooo"])   # the inner glow, deep in
    stamp(g, C - hw4 + 2 + dx, top + 3, ["eE", "Eq"])            # the violet eye spots, to the front
    stamp(g, C - hw4 + 5 + dx, top + 3, ["eE", "Eq"])
    cells(g, [(C - hws[1] + 1 + dx, top + 1), (C - hws[1] + 2 + dx, top + 1), (C - hws[2] + 1 + dx, top + 2)], "h")
    # Two frilled mouth arms down the middle, then four ribbons trailing back (to the right) as it drifts left.
    for k, ax in enumerate((C - 2, C)):
        for t in range(7 - pull):
            x = ax + dx + round(trail * t * 0.6) + WAVE[(t + phase + 3 * k) % 8]
            cells(g, [(x, bot + 1 + t), (x + 1, bot + 1 + t)], "R")
    for k, (off, ch, ln) in enumerate(((-6, "r", 10), (-3, "a", 11), (3, "r", 10), (6, "a", 9))):
        ax = C + off + dx + (spread if off > 0 else -spread)
        for t in range(ln - pull):
            x = ax + round(trail * t) + WAVE[(t + phase + 2 * k) % 8] + (round(spread * t / 4) * (1 if off > 0 else -1))
            cells(g, [(x, bot + 1 + t)], ch)
    if pool:                                                     # the rock pool it sinks into: under its surface
        for y in range(27, W):                                   # nothing of the jelly shows
            for x in range(W):
                if g[y][x] != ".":
                    g[y][x] = "."
        for y, (a, b) in zip(range(26, 30), [(7, 24), (5, 26), (6, 25), (9, 22)]):
            for x in range(a, b + 1):
                if y > 26 or g[y][x] == ".":
                    g[y][x] = "W"
    r = rows_of(g)
    if fog:                                                      # the fog trailing off its back like a tentacle
        f, last = [], None
        for t in range(9):
            x = min(29, x1 + 1 + round(t * 0.5) + WAVE[(t + phase) % 8])
            y = bot - 2 + t
            if last is not None and abs(x - last) > 1:             # keep the wisp one unbroken thread
                f.append(((x + last) // 2, y, "~"))
            f.append((x, y, "^" if t in (6, 8) else "~"))
            last = x
        r = F.put(r, [p for p in f if r[p[1]][p[0]] == "."])
    return r


F.FOES["tide_jelly"] = {
    "tide_jelly_idle_1": (jelly(), TJ, _TJO, "Tide jelly idle 1 (32x32, faces left; a flier, centred, no shadow)"),
    "tide_jelly_idle_2": (jelly("squeeze", 5, 2), TJ, _TJO, "Tide jelly idle 2: the bell pulses in"),
    "tide_jelly_idle_3": (jelly("half", 5, 4), TJ, _TJO, "Tide jelly idle 3: opening"),
    "tide_jelly_idle_4": (jelly("relax", 6, 6), TJ, _TJO, "Tide jelly idle 4: open, the tentacles trail"),
    "tide_jelly_move_1": (jelly("squeeze", 5, 0, 0.6), TJ, _TJO, "Tide jelly drift 1: a pulse pushes it on"),
    "tide_jelly_move_2": (jelly("half", 4, 2, 0.7), TJ, _TJO, "Tide jelly drift 2"),
    "tide_jelly_move_3": (jelly("relax", 5, 4, 0.5), TJ, _TJO, "Tide jelly drift 3: open, gliding"),
    "tide_jelly_move_4": (jelly("relax", 6, 6, 0.4), TJ, _TJO, "Tide jelly drift 4: sinking a little"),
    "tide_jelly_warn_1": (jelly("relax", 6, 0), TJ_W1, _TJO, "Tide jelly warn 1: Tide Pulse; it glows brighter"),
    "tide_jelly_warn_2": (jelly("swell", 6, 1), TJ_W1, _TJO, "Tide jelly warn 2: the bell swells, glowing",
                          {"glow": "#30e1b9"}),
    "tide_jelly_warn_3": (jelly("swell2", 6, 2, 0.2), TJ_W2, _TJO, "Tide jelly warn 3: swollen, as bright as it gets",
                          {"glow": "#8ff8e2"}),
    "tide_jelly_attack_1": (jelly("tight", 4, 3, 0, pull=2), TJ_W2, _TJO, "Tide jelly attack 1: it squeezes hard"),
    "tide_jelly_attack_2": (jelly("flat", 9, 5, 0, spread=2, pull=1), TJ_W1, _TJO,
                            "Tide jelly attack 2: the pulse of water bursts out (the ring is drawn by the game)",
                            {"puts": [(4, 9, "D"), (3, 11, "%"), (27, 9, "D"), (28, 11, "%"), (6, 6, "%"), (25, 6, "D"),
                                      (16, 4, "D"), (14, 5, "%")]}),
    "tide_jelly_attack_3": (jelly("half", 7, 6, 0.2), TJ, _TJO, "Tide jelly attack 3: it opens again"),
    "tide_jelly_attack_4": (jelly("relax", 6, 0), TJ, _TJO, "Tide jelly attack 4"),
    "tide_jelly_hurt_1": (jelly("crumple", 7, 3, -0.2, dx=1), TJ_SHUT, _TJO, "Tide jelly hurt 1: it crumples"),
    "tide_jelly_hurt_2": (jelly("half", 6, 5, 0.1), TJ, _TJO, "Tide jelly hurt 2: filling out again"),
    "tide_jelly_leave_1": (jelly("relax", 7, 0, fog=False), TJ_CLEAN, _TJO,
                           "Tide jelly leave 1: the glow turns clean teal, the fog lifts off", {"puts": F.wisp_off(24, 9, 1)}),
    "tide_jelly_leave_2": (jelly("half", 10, 2, 0.1, fog=False, pool=True), TJ_CLEAN, _TJO,
                           "Tide jelly leave 2: it sinks towards a rock pool", {"puts": F.wisp_off(25, 11, 2)}),
    "tide_jelly_leave_3": (jelly("squeeze", 14, 4, 0, fog=False, pool=True), TJ_CLEAN, _TJO,
                           "Tide jelly leave 3: into the water", {"puts": F.wisp_off(25, 12, 3)}),
    "tide_jelly_leave_4": (jelly("relax", 20, 6, 0, fog=False, pool=True), TJ_CLEAN, _TJO,
                           "Tide jelly leave 4: only its bell above the water"),
    "tide_jelly_leave_5": (jelly("relax", 30, 0, 0, fog=False, pool=True), TJ_CLEAN, _TJO,
                           "Tide jelly leave 5: gone under; rings on the pool",
                           {"puts": [(10, 26, "%"), (11, 26, "%"), (20, 26, "%"), (21, 26, "%"), (15, 25, "D")]}),
}

# ================================================================ Fog gull: a gull that called the harbour's names from
# the mooring posts so the boats knew where to land; its calls are gone. Grey-white, a grey mantle and long narrow wings
# with dark tips (a white mirror spot in each), a yellow bill with the red gonys spot, violet eyes under a low brow, a
# ragged wisp of fog trailing off its back. Sharp and lean. A flier, facing left: drawn centred, no shadow.
GULLW = "3e3546 625565 9babb2 c7dcd0 ffffff"
MANTLE = "3e3546 625565 7f708a 9babb2 c7dcd0"
TIPS = "313638 3e3546 625565"
BILL = "cd683d e6904e f9c22b fbff86"
FG = dict(B=(GULLW, 3, 1.4, 0.3), M=(MANTLE, 3, 1.0, 0.3), N=(MANTLE, 3, 1.6, 0.5), F=(MANTLE, 1, 1.0, 0.3),
          K=(TIPS, 2, 0.6, 0), k=(TIPS, 1, 0.4, 0), T=(GULLW, 3, 0.8, 0.3), b=(BILL, 2, 0.6, 0), y="#e6904e",
          r="#ea4f36", e="#a884f3", E="#6b3e75", w="#ffffff", L="#f68181", **FX)
FG_CLEAR = dict(FG, e="#ffffff", E="#2e222f")
FG_SHUT = dict(FG, e="#625565", E="#3e3546")
_FGO = "eEbyrwNKBTMLFk"

GULL_BODY = {                                                    # row: (letter, x0, x1), several spans a row
    12: [("B", 9, 11)],
    13: [("B", 8, 12)],
    14: [("b", 4, 6), ("B", 7, 12)],
    15: [("y", 3, 3), ("r", 4, 4), ("b", 5, 6), ("B", 7, 12), ("M", 13, 17)],
    16: [("B", 7, 11), ("M", 12, 19), ("T", 20, 23)],
    17: [("B", 8, 20), ("T", 21, 25)],
    18: [("B", 9, 19), ("T", 20, 23)],
    19: [("B", 11, 17)],
}
# The near wing's spine (leading edge, shoulder to tip) and its width at the shoulder; the far wing is the same pose
# set a little forward and up, darker, and shows only where the body and the near wing leave room. Seen a little from
# above, so a spread wing stands clear of the back as a crescent.
WINGS = {"up": [(14, 16), (16, 10), (21, 3)], "hi": [(13, 15), (17, 9), (24, 4)], "half": [(13, 15), (18, 10), (26, 6)],
         "lo": [(13, 15), (19, 12), (27, 10)], "down": [(14, 16), (17, 21), (21, 27)],
         "swept": [(13, 15), (20, 13), (27, 13)], "tight": [(13, 15), (19, 15), (25, 16)],
         "fling": [(14, 15), (14, 8), (18, 2)]}
FAR = {"up": (-3, 0), "hi": (-3, 0), "half": (-3, 0), "lo": (-3, -1), "down": (-3, -1), "swept": (-1, -2),
       "tight": (-1, -1), "fling": (-4, 1)}


def blade(g, pts, w0, ch, tip_ch, tip=0.38, behind=False, mirror=True):
    """A wing along its spine: each step filled back (to the right where the spine climbs, down where it runs flat),
    tapering to the tip; the last part of it in the dark tip colour, with one white mirror spot."""
    s = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        vert = abs(y1 - y0) >= abs(x1 - x0)
        s += [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), vert) for i in range(n)]
    s.append(pts[-1] + (s[-1][2],))
    n = len(s)
    for i, (x, y, vert) in enumerate(s):
        w = max(1, round(w0 * (1 - i / n) ** 0.85 + 0.2))
        c = tip_ch if i >= n * (1 - tip) else ch
        for k in range(w):
            px, py = (x + k, y) if vert else (x, y + k)
            if 0 <= px < W and 0 <= py < W and (not behind or g[py][px] == "."):
                g[py][px] = c
    if mirror:
        x, y, vert = s[round(n * 0.8)]
        cells(g, [(x + 1, y) if vert else (x, y + 1)], "w")


def tilt_down(g, deg, cx=16, cy=16):
    """Turned nose down by deg (each pixel taken from where it sat before the turn): the dive."""
    import math
    c, sn = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    out = blank()
    for y in range(W):
        for x in range(W):
            dx, dy = x - cx, y - cy
            xs, ys = round(cx + dx * c - dy * sn), round(cy + dx * sn + dy * c)
            if 0 <= xs < W and 0 <= ys < W:
                out[y][x] = g[ys][xs]
    return out


def gull(wing="half", dy=0, dx=0, tilt=0.0, fog=True, phase=0, far=True, ruffle=False, call=False, w0=5):
    g = blank()
    for y, spans in GULL_BODY.items():
        for ch, a, b in spans:
            span(g, y, a, b, ch)
    if call:                                                     # the bill opened in one clear call
        cells(g, [(3, 15), (4, 15), (5, 15)], ".")
        cells(g, [(5, 16), (6, 16)], "b")
        cells(g, [(4, 16)], "y")
    cells(g, [(9, 14)], "e")                                    # the violet eye, under a low brow
    cells(g, [(10, 14), (10, 13)], "E")
    pts = WINGS[wing]
    if far:
        fx, fy = FAR[wing]
        blade(g, [(x + fx, y + fy) for x, y in pts], w0 - 1, "F", "k", behind=True, mirror=False)
    blade(g, pts, w0, "N", "K")
    if fog:                                                      # the ragged fog trailing off its back
        path = [(19, 15), (20, 15), (21, 14), (22, 14), (23, 13), (24, 13), (25, 12), (26, 12), (27, 11), (28, 11)]
        for t, (x, y) in enumerate(path):
            y += WAVE[(t + phase) % 8] if t >= 4 else 0
            if g[y][x] == ".":
                g[y][x] = "^" if t in (5, 8, 9) else "~"
    if ruffle:                                                   # feathers knocked up off the back and the head
        cells(g, [(10, 11), (12, 12), (16, 14), (19, 15), (21, 15)], "B")
    if tilt:
        g = tilt_down(g, tilt)
    if dx or dy:
        g = moved(g, dx, dy, floor=30)
    return rows_of(g)


NOTE = [(0, 4, "&"), (1, 4, "&"), (0, 3, "&"), (1, 3, "%"), (1, 2, "%"), (1, 1, "%"), (1, 0, "%"), (2, 0, "%"), (3, 1, "%")]


def note(x, y, n=9):
    """The small note of its one clear call, teal (a remembered thing)."""
    return [(x + i, y + j, c) for i, j, c in NOTE[:n]]


FAR_4 = [".....KK", "....NK.", "...NN..", "bBBBMTT", ".BBBB.."]     # a small side view, far off
FAR_5 = ["K...K", ".NBN."]                                      # a speck


def far_off(pattern, ox, oy):
    g = blank()
    stamp(g, ox, oy, pattern)
    return rows_of(g)


F.FOES["fog_gull"] = {
    "fog_gull_idle_1": (gull("half"), FG, _FGO, "Fog gull idle 1 (32x32, faces left; a flier, centred, no shadow)"),
    "fog_gull_idle_2": (gull("hi", 0, 0, phase=2), FG, _FGO, "Fog gull idle 2: a slow beat up"),
    "fog_gull_idle_3": (gull("half", 1, 0, phase=4), FG, _FGO, "Fog gull idle 3: gliding"),
    "fog_gull_idle_4": (gull("lo", 1, 0, phase=6), FG, _FGO, "Fog gull idle 4: the wing comes down a little"),
    "fog_gull_move_1": (gull("up", 0, 0), FG, _FGO, "Fog gull fly 1: wings up"),
    "fog_gull_move_2": (gull("half", 0, 0, phase=2), FG, _FGO, "Fog gull fly 2"),
    "fog_gull_move_3": (gull("down", -1, 0, phase=4), FG, _FGO, "Fog gull fly 3: the downstroke lifts it"),
    "fog_gull_move_4": (gull("lo", 0, 0, phase=6), FG, _FGO, "Fog gull fly 4"),
    "fog_gull_warn_1": (gull("up", 0, 0), FG, _FGO, "Fog gull warn 1: Gull Dive; it rises, wings high"),
    "fog_gull_warn_2": (gull("swept", 0, 0, tilt=10, phase=2), FG, _FGO, "Fog gull warn 2: the wings fold back"),
    "fog_gull_warn_3": (gull("tight", -1, 0, tilt=20, phase=4, w0=3), FG, _FGO,
                        "Fog gull warn 3: folded, tilted down (its shadow line is drawn by the game)"),
    "fog_gull_attack_1": (gull("tight", 0, 0, tilt=32, phase=0, w0=3), FG, _FGO,
                          "Fog gull attack 1: a steep dive, wings swept, bill first"),
    "fog_gull_attack_2": (gull("tight", 1, -1, tilt=42, phase=2, w0=3), FG, _FGO, "Fog gull attack 2: the strike"),
    "fog_gull_attack_3": (gull("swept", 1, -1, tilt=16, phase=4), FG, _FGO, "Fog gull attack 3: pulling out of it"),
    "fog_gull_attack_4": (gull("half", 0, 0, phase=6), FG, _FGO, "Fog gull attack 4"),
    "fog_gull_hurt_1": (gull("fling", 0, 1, phase=1, ruffle=True), FG_SHUT, _FGO, "Fog gull hurt 1: feathers ruffle",
                        {"puts": [(24, 6, "D"), (25, 7, "D"), (27, 10, "D"), (12, 8, "D"), (11, 9, "D")]}),
    "fog_gull_hurt_2": (gull("hi", 0, 0, phase=3), FG, _FGO, "Fog gull hurt 2: settling its feathers",
                        {"puts": [(26, 3, "D"), (27, 4, "D"), (10, 5, "D")]}),
    "fog_gull_leave_1": (gull("half", 0, 0, fog=False, call=True), FG_CLEAR, _FGO,
                         "Fog gull leave 1: the fog lifts off; it opens its bill in one clear call",
                         {"puts": F.wisp_off(21, 13, 1) + note(1, 7)}),
    "fog_gull_leave_2": (gull("up", 0, 0, fog=False, call=True), FG_CLEAR, _FGO, "Fog gull leave 2: the call rings out",
                         {"puts": F.wisp_off(22, 13, 2) + note(1, 5)}),
    "fog_gull_leave_3": (gull("down", -2, -1, fog=False), FG_CLEAR, _FGO, "Fog gull leave 3: it flaps away",
                         {"puts": F.wisp_off(22, 13, 3) + note(2, 3)}),
    "fog_gull_leave_4": (far_off(FAR_4, 7, 6), FG_CLEAR, _FGO, "Fog gull leave 4: off over the harbour, small with distance",
                         {"puts": note(3, 1, 5)}),
    "fog_gull_leave_5": (far_off(FAR_5, 4, 3), FG_CLEAR, _FGO, "Fog gull leave 5: a speck going"),
}

# ================================================================ Jar keeper (48 px, a making): a walking glass jar
# carrying a stolen word back to the Archive, slowly. The word is a trapped glow, pale blue-white light swirling inside
# the glass (its only "eye"; no face). A cork-and-wax lid, a label half torn, stubby legs of rolled parchment. Leaving,
# the glass cracks and the glow fades out of it as loose letters: dim ones, never a word set free.
S = 48
JCX = 25                                                         # the jar's middle: columns JCX - hw .. JCX + hw - 1
JPROF = dict([(9, 7), (10, 7), (11, 6), (12, 6), (13, 8), (14, 9), (15, 10)] + [(r, 11) for r in range(16, 36)]
             + [(36, 10), (37, 10), (38, 9)])
GLW = "484a77 4d65b4 4d9be6 8fd3ff"
CORK = "694f62 966c6c ab947a fdcbb0"
WAX = "6e2727 b33831 ea4f36 f57d4a"
PARCH = "694f62 966c6c ab947a fdcbb0"
JLEVEL = ["#323353", "#484a77", "#4d65b4", "#4d9be6", "#8fd3ff", "#ffffff"]
JK = dict(w=(GLW, 1, 1.2, 0), r=(GLW, 2, 1.0, 0), b=(GLW, 1, 1.0, 0), s=(GLW, 2, 1.2, 0), c=(CORK, 2, 1.0, 0.6),
          C=("45293f 694f62 966c6c", 1, 0.6, 0.6), x=(WAX, 1, 1.2, 0.3), l=("966c6c ab947a fdcbb0", 1, 0.8, 0.4),
          m="#966c6c", h="#ffffff", H="#c7dcd0", K="#ffffff", k="#313638", p=(PARCH, 2, 1.0, 0.15), P="#694f62",
          q=(PARCH, 1, 1.0, 0.15), Q="#45293f", y="#6b3e75", j="#905ea9", **FX,
          **{str(i): c for i, c in enumerate(JLEVEL)}, **{"*": "#ffffff", "+": "#8fd3ff", "!": "#4d9be6"})
_JKO = "lmxcrwbspq"
F.SOFT += "*+!"                                                  # the jar's light outside the glass: no outline


def blank48():
    return [["."] * S for _ in range(S)]


def put48(g, pts):
    for x, y, ch in pts:
        if 0 <= x < S and 0 <= y < S:
            g[y][x] = ch


def jar(ph=0.0, glow=0.0, slosh=0.0, gather=None, lid=(0, 0), cracks=(), dark=False):
    """The jar standing upright (no legs), base on row 38. ph turns the swirl; glow brightens (+) or dims (-) the
    light; slosh moves it sideways in the glass; gather=(x, y, tight) draws it into a point; lid rattles the lid."""
    import math
    g = blank48()
    body = {(x, r) for r, hw in JPROF.items() for x in range(JCX - hw, JCX + hw)}
    for (x, r) in body:
        if r in (9, 10):
            g[r][x] = "r"
        elif r >= 36:
            g[r][x] = "b"
        elif any((x + dx, r + dy) not in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            g[r][x] = "w"
        elif r in (11, 12):
            g[r][x] = "C"                                        # the cork's plug, seen through the neck
        else:
            if dark:
                g[r][x] = "0"
                continue
            gx, gy, tight = (JCX - 0.5 + slosh, 22.5, 0.5) if gather is None else gather
            dx, dy = x + 0.5 - gx, (r + 0.5 - gy) / 1.15
            d = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            lv = 5.0 - d * tight + 1.2 * math.cos(2 * (a - ph) + 0.5 * d) * min(1.0, d / 4) + glow
            g[r][x] = str(max(0, min(5, round(lv))))
    if not dark:                                                 # the gleam down the glass, lit from the top left
        put48(g, [(16, y, "h") for y in range(17, 27)] + [(17, y, "H") for y in range(18, 22)]
              + [(33, 15, "H"), (34, 16, "H"), (34, 17, "H")])
    # the label, half torn away up its right side, with lines of the Archive's writing (no real letters)
    for r, (x0, x1) in {27: (16, 22), 28: (16, 23), 29: (16, 25), 30: (16, 27), 31: (16, 27), 32: (16, 27),
                        33: (16, 27), 34: (17, 27)}.items():
        for x in range(x0, x1 + 1):
            g[r][x] = "l"
    put48(g, [(x, 29, "m") for x in (18, 19, 20, 21)] + [(x, 31, "m") for x in (18, 19, 20, 22, 23, 24, 25)]
          + [(x, 33, "m") for x in (18, 19, 21, 22, 23)])
    # the lid: a cork in the neck, sealed over with red wax that has run down it
    ldx, ldy = lid
    lidp = [(x, r, "c") for r in (6, 7, 8) for x in range(20, 30)]
    lidp += [(x, 2, "x") for x in range(22, 28)] + [(x, 3, "x") for x in range(20, 30)]
    lidp += [(x, r, "x") for r in (4, 5) for x in range(19, 31)]
    lidp += [(x, 6, "x") for x in (19, 20, 21, 25, 26, 27, 28, 29, 30)]
    lidp += [(20, 7, "x"), (20, 8, "x"), (21, 7, "x"), (27, 7, "x"), (28, 7, "x"), (28, 8, "x")]
    put48(g, [(x + ldx, r + ldy, ch) for x, r, ch in lidp])
    if not ldx and not ldy:
        put48(g, [(20, 9, "x"), (19, 9, "x")])                   # the drip has run onto the rim
    for pts in cracks:                                           # a crack: a bright line with a dark edge
        for i, (x, r) in enumerate(pts):
            if g[r][x] not in ".lmc":
                g[r][x] = "K" if i % 3 != 2 else "k"
    return g


def turned(g, deg, cx=JCX, cy=38.5):
    """The jar leaning by deg (each pixel taken from where it sat before the turn); positive leans it to the left."""
    import math
    c, sn = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    out = blank48()
    for y in range(S):
        for x in range(S):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            xs, ys = math.floor(cx + dx * c - dy * sn), math.floor(cy + dx * sn + dy * c)
            if 0 <= xs < S and 0 <= ys < S:
                out[y][x] = g[ys][xs]
    return out


# A leg: a roll of parchment standing on end, its loose edge winding round it, the foot flaring where it unrolls.
LEG = ["ppppp", "Ppppp", "pPPpp", "pppPP", "ppppp"]
FOOT = [".ppppp", "Pppppp"]


def keeper(ph=0.0, lean=0.0, dy=0, dx=0, lift=(0, 0), **kw):
    """The whole jar keeper: legs on the ground (feet on row 45), the jar set on them."""
    g = blank48()
    for (x0, lf, part, wrap) in ((27, lift[1], "q", "Q"), (17, lift[0], "p", "P")):   # far leg first, then near
        rows = LEG + FOOT
        top = 39 - lf + 0                                        # a lifted leg's foot is off the ground
        for j, r in enumerate(rows):
            y = top + j
            if y > 45:
                continue
            ox = x0 - 1 if j >= len(LEG) else x0
            for i, ch in enumerate(r):
                if ch != ".":
                    g[y][ox + i] = part if ch == "p" else wrap
    j = jar(ph, **kw)
    if lean:
        j = turned(j, lean)
    for y in range(S):
        for x in range(S):
            if j[y][x] != "." and 0 <= x + dx < S and 0 <= y + dy < S:
                g[y + dy][x + dx] = j[y][x]
    return g


def rays(ox, oy, angles, reach, flare=0.0, r0=1, k=0):
    """The burst of light out of the glass, leftwards from (ox, oy): straight rays (white near the glass, pale blue
    out along them, blue at their ends) round a bright flare where the light leaves the jar."""
    import math
    pts = {}
    for i, deg in enumerate(angles):
        n = reach + (0, -2, 1, -1, 2, -3, 0, 1, -2)[(i + k) % 9]
        for r in range(r0, n + 1):
            x = round(ox - r * math.cos(math.radians(deg)))
            y = round(oy + r * math.sin(math.radians(deg)))
            t = r / n
            pts[(x, y)] = "*" if t < 0.4 else "+" if t < 0.8 else "!"
    for y in range(oy - 4, oy + 5):
        for x in range(ox - 5, ox + 1):
            d = math.hypot((x - ox) * 0.9, y - oy)
            if d < flare:
                pts[(x, y)] = "*"
            elif d < flare + 1.2 and pts.get((x, y)) != "*":
                pts[(x, y)] = "+"
    return [(x, y, c) for (x, y), c in pts.items()]


def ring(cx, cy, r, ch="+"):
    """A ringing arc either side of the glass."""
    import math
    return sorted({(round(cx + r * math.cos(a) * s), round(cy + r * math.sin(a)), ch)
                   for s in (-1, 1) for a in [i * 0.03 - 0.36 for i in range(25)]})


def glyph48(x, y, n, dim=False):
    return [(px, py, ("y" if c == "Y" else "j") if dim else c) for px, py, c in F.glyph(x, y, n)]


CRACK1 = [(17, 14), (18, 15), (18, 16), (19, 17), (20, 17), (20, 18), (21, 19), (22, 20), (22, 21)]
CRACK2 = [(31, 17), (30, 18), (30, 19), (29, 20), (29, 21), (30, 22), (31, 23), (31, 24), (32, 25)]
CRACK3 = [(22, 21), (23, 22), (24, 23), (24, 24), (25, 25), (26, 26), (27, 26)]

# The broken jar on the ground: shards of glass, the cork and its wax, the label, and the legs come unrolled.
HEAP = ["..............xx......................",
        ".........s...xccx.....................",
        "......s.sss..xccc....ss...............",
        "....rrr.ssss..cc...lll.sss....s.......",
        "...wrr.ssbbs.....llll..sss...sss......",
        "..pppppppp.bbb.......pppppPpppppp.....",
        ".ppPppppppp.........pPpppppppppp......"]


def heap(ox, oy, part=1.0):
    g = blank48()
    for j, r in enumerate(HEAP):
        for i, ch in enumerate(r):
            if ch != "." and (part >= 1 or ch in "pPlb" or (i * 13 + j * 7) % 10 < part * 10):
                g[oy + j][ox + i] = ch
    return g


def with_puts(g, pts):
    g = [list(r) for r in g]
    put48(g, [(x, y, c) for x, y, c in pts if c not in "*+!" or (0 <= x < S and 0 <= y < S and g[y][x] == ".")])
    return rows_of(g)


F.FOES["jar_keeper"] = {
    "jar_keeper_idle_1": (rows_of(keeper(0.0)), JK, _JKO, "Jar keeper idle 1 (48x48, faces left; feet on row 45)"),
    "jar_keeper_idle_2": (rows_of(keeper(0.8)), JK, _JKO, "Jar keeper idle 2: the glow swirls"),
    "jar_keeper_idle_3": (rows_of(keeper(1.6, glow=0.3)), JK, _JKO, "Jar keeper idle 3"),
    "jar_keeper_idle_4": (rows_of(keeper(2.4)), JK, _JKO, "Jar keeper idle 4"),
    "jar_keeper_move_1": (rows_of(keeper(0.0, lean=3, lift=(2, 0), slosh=2.0)), JK, _JKO,
                          "Jar keeper walk 1: the near leg lifts, the jar leans, the light sloshes"),
    "jar_keeper_move_2": (rows_of(keeper(0.5, dy=1, slosh=0.5)), JK, _JKO, "Jar keeper walk 2: down heavily"),
    "jar_keeper_move_3": (rows_of(keeper(1.0, lean=-3, lift=(0, 2), slosh=-2.0)), JK, _JKO,
                          "Jar keeper walk 3: the far leg lifts, the jar leans back"),
    "jar_keeper_move_4": (rows_of(keeper(1.5, dy=1, slosh=-0.5)), JK, _JKO, "Jar keeper walk 4"),
    "jar_keeper_warn_1": (rows_of(keeper(0.4, lid=(0, -1), glow=0.4, gather=(21.5, 22.0, 0.55))), JK, _JKO,
                          "Jar keeper warn 1: Jar-light; the lid rattles, the glow gathers"),
    "jar_keeper_warn_2": (rows_of(keeper(0.8, lid=(1, 0), glow=0.8, gather=(19.5, 21.5, 0.7))), JK, _JKO,
                          "Jar keeper warn 2: the glow draws into a point at the front of the glass"),
    "jar_keeper_warn_3": (with_puts(keeper(1.2, lid=(-1, -1), glow=1.2, gather=(17.5, 21.5, 0.8)), [(13, 21, "*"), (12, 21, "+"), (11, 21, "!"),
                          (13, 20, "+"), (13, 22, "+"), (12, 19, "!"), (12, 23, "!")]), JK, _JKO,
                          "Jar keeper warn 3: a bright point aimed out of the glass (the red line is the game's)"),
    "jar_keeper_attack_1": (with_puts(keeper(1.6, glow=1.4, gather=(16.5, 21.5, 0.45)), rays(14, 21, range(-28, 29, 8), 11, 2.2)),
                            JK, _JKO, "Jar keeper attack 1: a burst of light out of the jar"),
    "jar_keeper_attack_2": (with_puts(keeper(2.0, glow=0.9, lean=-3, dx=1), rays(15, 21, range(-40, 41, 8), 13, 3.0, k=3)), JK, _JKO,
                            "Jar keeper attack 2: the burst at its widest; the jar rocks back"),
    "jar_keeper_attack_3": (with_puts(keeper(2.4, glow=-0.6, lean=-1), [p for p in rays(15, 21, range(-36, 37, 12), 13, 0, r0=7, k=5)
                            if (p[0] + p[1]) % 2 == 0]), JK, _JKO, "Jar keeper attack 3: the light breaks up"),
    "jar_keeper_attack_4": (rows_of(keeper(2.8, glow=-0.3)), JK, _JKO, "Jar keeper attack 4: settling"),
    "jar_keeper_hurt_1": (with_puts(keeper(0.6, glow=-1.0, lean=-2, dx=1), ring(26, 24, 15) + ring(26, 24, 17, "!")),
                          JK, _JKO, "Jar keeper hurt 1: the glass rings"),
    "jar_keeper_hurt_2": (with_puts(keeper(1.0, glow=-0.5, lean=1), ring(25, 24, 16, "!")), JK, _JKO,
                          "Jar keeper hurt 2: the ringing dies away"),
    "jar_keeper_leave_1": (with_puts(keeper(0.4, glow=-0.8, cracks=(CRACK1,)), glyph48(9, 9, 1)), JK, _JKO,
                           "Jar keeper leave 1: the glass cracks; the glow begins to go out of it as letters"),
    "jar_keeper_leave_2": (with_puts(keeper(0.8, glow=-1.8, cracks=(CRACK1, CRACK2)), glyph48(6, 4, 1) + glyph48(35, 6, 3)),
                           JK, _JKO, "Jar keeper leave 2: more cracks; the light fades as letters drift off"),
    "jar_keeper_leave_3": (with_puts(keeper(1.2, dark=True, cracks=(CRACK1, CRACK2, CRACK3), lean=2, dy=2),
                                     glyph48(4, 1, 1, True) + glyph48(37, 2, 3) + glyph48(10, 12, 0, True)
                                     + [(12, 36, "s"), (13, 36, "s"), (11, 42, "s"), (38, 34, "s"), (39, 41, "s"),
                                        (40, 41, "s")]), JK, _JKO,
                           "Jar keeper leave 3: dark and empty, the glass gives"),
    "jar_keeper_leave_4": (with_puts(heap(5, 39), glyph48(38, 1, 3, True) + glyph48(9, 8, 0, True)), JK, _JKO,
                           "Jar keeper leave 4: it comes apart; the last letters fade"),
    "jar_keeper_leave_5": (with_puts(heap(5, 39, 0.5), glyph48(10, 5, 0, True)), JK, _JKO,
                           "Jar keeper leave 5: shards and loose parchment"),
}

# ================================================================ Hush moth (32 px, a making, a flier): a moth of grey
# dust bred on the dust of forgotten things; where it settles, writing fades. Soft grey wings with faded letter-marks
# smudged out on them, feathery antennae, and dust always sifting off it (motes, no outline). No fog wisp and no violet
# eyes: it is the Collector's. Facing left, drawn centred, no shadow. Leaving, it comes apart into dust and letters.
DUSTW = "3e3546 625565 7f708a 9babb2 c7dcd0"
DUSTB = "2e222f 3e3546 625565 7f708a 9babb2"
HM = dict(W=(DUSTW, 3, 1.0, 0.15), V=(DUSTW, 2, 0.8, 0.15), a=(DUSTB, 2, 0.6, 0.15), A=(DUSTB, 1, 0.6, 0.15),
          f=(DUSTW, 1, 0.6, 0.2), c="#c7dcd0", b=(DUSTB, 3, 1.0, 0.7), t=(DUSTB, 2, 1.0, 0.2), T="#3e3546",
          h=(DUSTB, 3, 0.8, 0.2), e="#2e222f",
          g="#7f708a", m="#7f708a", M="#625565", n="#2e222f", o=("625565 7f708a 9babb2 c7dcd0", 2, 1.2, 0.4), **FX,
          **{":": "#9babb2", ";": "#7f708a", "'": "#c7dcd0", "|": "#2e222f", "i": "#625565", "y": "#6b3e75", "j": "#905ea9"})
_HMO = "ehcfWVbtaA"
F.SOFT += ":;'|i"                                                 # its sifting dust and its thin antennae: no outline
# The forewing's spine (from the shoulder, degrees: 0 straight back, -90 straight up, positive down) through a beat.
HWING = {"up": -100, "hi": -80, "mid": -55, "lo": -20, "down": 40}


def hash3(x, y, k=0):
    n = (x * 374761393 + y * 668265263 + k * 2246822519) & 0xFFFFFFFF
    return (((n ^ (n >> 13)) * 1274126177) & 0xFFFF) % 100


def moth_wing(g, sx, sy, ang, length, width, ch, tornus=0.62):
    """A moth's wing hinged at (sx, sy): a straight leading edge out to a rounded tip, an outer edge sweeping back to
    the tornus, and the inner edge home to the body; the broad side is towards the tail. Returns its cells."""
    import math
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    px, py = -sa, ca                                             # across the wing ...
    if px < 0:                                                   # ... towards the tail
        px, py = -px, -py
    poly = [(0, -0.6), (length * 0.92, -0.4), (length, 0.6), (length * 0.9, width * 0.55), (length * tornus, width),
            (length * 0.25, width * 0.75), (0, 1.2)]
    pts = [(sx + u * ca + v * px, sy + u * sa + v * py) for u, v in poly]

    def inside(x, y):
        c = False
        for i in range(len(pts)):
            (x0, y0), (x1, y1) = pts[i], pts[i - 1]
            if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
                c = not c
        return c
    got = []
    for y in range(W):
        for x in range(W):
            if sum(inside(x + fx, y + fy) for fx in (0.25, 0.75) for fy in (0.25, 0.75)) >= 2:
                g[y][x] = ch
                dx_, dy_ = x + 0.5 - sx, y + 0.5 - sy
                got.append((x, y, (dx_ * ca + dy_ * sa) / length, (dx_ * px + dy_ * py) / width))
    return got


def smudge(g, cells_, cx, cy, n, ch, keep=55, k=0):
    """A faded letter-mark smudged out on a wing: part of a glyph, only where the wing is."""
    on = {(c[0], c[1]) for c in cells_}
    for x, y, _c in F.glyph(round(cx) - 2, round(cy) - 2, n):
        if (x, y) in on and hash3(x, y, k + n) < keep:
            g[y][x] = ch


def moth(wing="mid", dy=0, dx=0, ph=0, motes=True, marks=True):
    import math
    g = blank()
    sy = 16 + dy                                                 # the shoulder row
    ang = HWING[wing]
    moth_wing(g, 13, sy - 1, ang - 12, 10, 5.0, "A")              # the far forewing, set forward and up
    for x in range(14, 25):                                      # the abdomen: tapering back, banded underneath
        t = (x - 14) / 10
        cy = sy + 2.0 + t * 1.5
        hw = 2.2 * math.sqrt(max(0.0, 1 - t ** 2)) + 0.5
        for y in range(W):
            if abs(y + 0.5 - cy) <= hw:
                g[y][x] = "T" if x in (17, 20) and y + 0.5 > cy else "t"
    for y in range(W):                                           # the thorax, furred
        for x in range(W):
            if ((x + 0.5 - 12.5) / 3.0) ** 2 + ((y + 0.5 - sy - 1.5) / 2.8) ** 2 <= 1:
                g[y][x] = "b"
    for y in range(W):                                           # the head, low at the front
        for x in range(W):
            if math.hypot(x + 0.5 - 8.5, y + 0.5 - sy - 2.5) <= 1.9:
                g[y][x] = "h"
    cells(g, [(7, sy + 2)], "e")                                 # a small dull eye
    cells(g, [(10, sy + 5), (9, sy + 6), (13, sy + 5), (13, sy + 6)], "T")   # legs, tucked up
    far_ant = [(8, sy), (7, sy - 1), (6, sy - 2), (5, sy - 3), (4, sy - 3), (3, sy - 4)]
    near_ant = [(9, sy), (9, sy - 1), (8, sy - 2), (8, sy - 3), (7, sy - 4), (6, sy - 5), (5, sy - 6), (4, sy - 6)]
    cells(g, far_ant, "i")                                       # the feathery antennae: fine lines, a few barbs
    cells(g, near_ant, "|")
    cells(g, [(7, sy - 2), (6, sy - 3), (5, sy - 4)], "|")      # the near one's feathering, forward
    hw_ = moth_wing(g, 15, sy + 1, ang + 24, 7, 4.4, "V", tornus=0.5)     # the near hindwing
    fw = moth_wing(g, 13, sy, ang, 12, 6.2, "W")                 # the near forewing, in front of all
    for x, y, u, v in fw:                                        # its markings: a pale leading edge, a dark fringe
        if u > 0.86 or (v > 0.78 and u > 0.45):
            g[y][x] = "f"
        elif v < 0.14 and 0.15 < u < 0.85:
            g[y][x] = "c"
    for x, y, u, v in hw_:
        if u > 0.8 or v > 0.85:
            g[y][x] = "f"
    if marks:
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        px, py = (-sa, ca) if -sa >= 0 else (sa, -ca)
        smudge(g, fw, 13 + 6.0 * ca + 3.0 * px, sy + 6.0 * sa + 3.0 * py, 3, "m")
    if motes:                                                    # dust always sifting off it, falling
        for i, (x, y) in enumerate(((12, 24), (17, 23), (20, 26), (14, 27), (18, 29), (10, 27))):
            yy = y + dy + (ph + i) % 3
            if 0 <= yy < W - 1 and g[yy][x] == ".":
                g[yy][x] = ":;'"[(i + ph) % 3]
    if dx:
        g = moved(g, dx, 0, floor=30)
    return g


def dust_ball(g, cx, cy, r, ph=0, ring=True):
    """The ball of hush dust: a ragged grey ball, motes round it."""
    import math
    for y in range(W):
        for x in range(W):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            a = math.atan2(y + 0.5 - cy, x + 0.5 - cx)
            if d <= r + 0.45 * math.sin(5 * a + ph):
                g[y][x] = "o"
    if ring:
        for i in range(7):
            a = i * 0.9 + ph
            x, y = round(cx + (r + 1.8) * math.cos(a)), round(cy + (r + 1.8) * math.sin(a))
            if 0 < x < W - 1 and 0 < y < W - 1 and g[y][x] == ".":
                g[y][x] = ":;'"[i % 3]


def puff(g, cx, cy, r, n=12, k=0):
    """Motes thrown out in a ring."""
    import math
    for i in range(n):
        a = i * 2 * math.pi / n + k * 0.4
        rr = r + (hash3(i, k) % 3) - 1
        x, y = round(cx + rr * math.cos(a)), round(cy + rr * math.sin(a))
        if 0 < x < W - 1 and 0 < y < W - 1 and g[y][x] == ".":
            g[y][x] = ":;'"[(i + k) % 3]


def crumble(g, r, k=0, fall=1, keep=35):
    """Coming apart from the wing tips in: everything further than about r from the thorax turns to dust (a few
    motes, falling a little); what is nearer stays whole, so the edge stays clean."""
    import math
    out = blank()
    for y in range(W):
        for x in range(W):
            c = g[y][x]
            if c == ".":
                continue
            d = math.hypot(x + 0.5 - 13, y + 0.5 - 18) + (hash3(x, y, k) % 30) / 10 - 1.5
            if c in ":;'" or d > r:
                if hash3(x, y, k + 7) < keep:
                    ny = y + fall + hash3(x, y, k + 3) % 2
                    if 0 < ny < W - 1 and out[ny][x] == ".":
                        out[ny][x] = ":;'"[hash3(x, y, k + 5) % 3]
            else:
                out[y][x] = c
    return out


def letters(g, pts):
    """Loose letters lifting off it: (x, y, glyph, dim)."""
    for x, y, n, dim in pts:
        for px, py, c in F.glyph(x, y, n):
            if 0 < px < W - 1 and 0 < py < W - 1:
                g[py][px] = ("y" if c == "Y" else "j") if dim else c
    return g


def puffed(g, cx, cy, r, n, k, clouds=()):
    for c in clouds:                                             # small clouds of dust knocked off it
        dust_ball(g, *c, ph=k, ring=False)
    puff(g, cx, cy, r, n, k)
    return g


def with_ball(wing, cx, cy, r, ph=0, dy=0, **kw):
    g = moth(wing, dy=dy, ph=ph, **kw)
    dust_ball(g, cx, cy, r, ph)
    return g


def thrown(wing, dy, ph, ball, trail):
    g = moth(wing, dy=dy, ph=ph)
    if ball:
        dust_ball(g, *ball, ph=ph)
    for x, y, c in trail:
        if g[y][x] == ".":
            g[y][x] = c
    return g


TRAIL1 = [(9, 6, ":"), (10, 4, ";"), (8, 4, "'"), (11, 6, ";")]
TRAIL2 = [(5, 13, ":"), (7, 11, "'"), (9, 9, ";"), (6, 15, ";"), (4, 11, ":"), (8, 13, ":")]
TRAIL3 = [(1, 17, ";"), (2, 15, ":"), (3, 19, "'"), (4, 16, ";"), (2, 21, ":"), (5, 18, ":"), (1, 13, "'"),
          (3, 13, ";"), (6, 14, "'"), (4, 20, ";"), (7, 16, ":"), (2, 18, "'"), (5, 11, ":")]

F.FOES["hush_moth"] = {
    "hush_moth_idle_1": (rows_of(moth("mid", 0, ph=0)), HM, _HMO, "Hush moth idle 1 (32x32, faces left; a flier, centred, no shadow)"),
    "hush_moth_idle_2": (rows_of(moth("hi", 0, ph=1)), HM, _HMO, "Hush moth idle 2: a slow, wobbly beat up"),
    "hush_moth_idle_3": (rows_of(moth("mid", 1, ph=2)), HM, _HMO, "Hush moth idle 3: it sags a little"),
    "hush_moth_idle_4": (rows_of(moth("lo", 1, ph=3)), HM, _HMO, "Hush moth idle 4: the wings come down, dust sifting off"),
    "hush_moth_move_1": (rows_of(moth("up", 0, ph=0)), HM, _HMO, "Hush moth fly 1: wings up"),
    "hush_moth_move_2": (rows_of(moth("mid", 1, ph=1)), HM, _HMO, "Hush moth fly 2"),
    "hush_moth_move_3": (rows_of(moth("down", 0, ph=2)), HM, _HMO, "Hush moth fly 3: the downstroke"),
    "hush_moth_move_4": (rows_of(moth("lo", -1, ph=3)), HM, _HMO, "Hush moth fly 4: it bobs up, wobbling"),
    "hush_moth_warn_1": (rows_of(with_ball("mid", 10.5, 6.5, 1.4, 0, 1)), HM, _HMO,
                         "Hush moth warn 1: Hush Dust; a ball of dust forms over its head"),
    "hush_moth_warn_2": (rows_of(with_ball("lo", 10.5, 6.0, 2.4, 1, 1)), HM, _HMO, "Hush moth warn 2: it grows"),
    "hush_moth_warn_3": (rows_of(with_ball("down", 10.5, 5.5, 3.3, 2, 1)), HM, _HMO,
                         "Hush moth warn 3: the ball at its biggest, ready to throw"),
    "hush_moth_attack_1": (rows_of(thrown("up", 0, 0, (4.5, 8.5, 3.0), TRAIL1)), HM, _HMO,
                           "Hush moth attack 1: it rears, wings up, and flings it"),
    "hush_moth_attack_2": (rows_of(thrown("down", 1, 1, (4.5, 11.5, 2.6), TRAIL2)), HM, _HMO,
                           "Hush moth attack 2: the ball flies forward and down"),
    "hush_moth_attack_3": (rows_of(thrown("lo", 1, 2, None, TRAIL3)), HM, _HMO, "Hush moth attack 3: thrown; a trail of dust"),
    "hush_moth_attack_4": (rows_of(moth("mid", 0, ph=3)), HM, _HMO, "Hush moth attack 4: settling"),
    "hush_moth_hurt_1": (rows_of(puffed(puffed(moth("hi", 1, 1, ph=1, motes=False), 14, 17, 9, 16, 1, [(24.5, 8.5, 1.6), (8.5, 23.5, 1.3)]), 14, 17, 12, 12, 4)),
                         HM, _HMO, "Hush moth hurt 1: a puff of dust; it is knocked back"),
    "hush_moth_hurt_2": (rows_of(puffed(moth("mid", 0, ph=2), 13, 18, 12, 12, 2, [(26.5, 6.5, 1.0)])), HM, _HMO,
                         "Hush moth hurt 2: the dust drifts off"),
    "hush_moth_leave_1": (rows_of(letters(crumble(moth("mid", 0, ph=0), 11, 1), [(4, 6, 1, False)])), HM, _HMO,
                          "Hush moth leave 1: the wing tips come apart into dust; a letter lifts off"),
    "hush_moth_leave_2": (rows_of(letters(crumble(moth("lo", 1, ph=1), 8, 2), [(2, 3, 1, True), (19, 4, 3, False)])),
                          HM, _HMO, "Hush moth leave 2: the wings go to dust; more letters"),
    "hush_moth_leave_3": (rows_of(letters(crumble(moth("lo", 2, ph=2), 5, 3, 2), [(21, 1, 3, True), (6, 7, 4, False)])),
                          HM, _HMO, "Hush moth leave 3: only the body left"),
    "hush_moth_leave_4": (rows_of(letters(crumble(moth("lo", 3, ph=3), 2.2, 4, 3), [(5, 3, 4, True), (17, 9, 0, False)])),
                          HM, _HMO, "Hush moth leave 4: grey dust and loose letters"),
    "hush_moth_leave_5": (rows_of(letters(crumble(moth("lo", 4, ph=0, marks=False), -2, 5, 4, keep=25), [(16, 5, 0, True)])),
                          HM, _HMO, "Hush moth leave 5: a last sifting of dust, a fading letter"),
}

# ================================================================ Wax seal (48 px), wax seal small (32 px) and wax drip
# (32 px), makings: red sealing wax, the Collector's seal of ownership walking about to claim things. A thick glossy
# blob with a stamped face (his jar sign pressed in, as on his banners) and drips run down it. Beaten, the seal splits
# down the middle into two small seals; a small seal splits into two drips; a drip melts into a puddle and letters.
WAXR = "45293f 6e2727 b33831 ea4f36 f57d4a"
HOTW = "6e2727 b33831 ea4f36 f57d4a fca790"                       # the drip: hotter, brighter wax
WS = dict(w=(WAXR, 3, 1.3, 0.04), s=(WAXR, 2, 0.8, 0.1), d=(WAXR, 2, 0.6, 0), R=(WAXR, 3, 1.4, 0),
          f=("45293f 6e2727 b33831", 1, 0.3, 0), e=("ea4f36 f57d4a fca790", 1, 0.8, 0), u="#6e2727", U="#f57d4a",
          g="#fdcbb0", G="#fca790", k=(WAXR, 2, 0.6, 0.2), n="#6e2727", c="#45293f",
          x=(WAXR, 3, 0.5, 0.3), **FX, **{":": "#9babb2", "'": "#c7dcd0", "y": "#6b3e75", "j": "#905ea9"})
WD = dict(WS, w=(HOTW, 2, 1.3, 0.2), s=(HOTW, 1, 0.8, 0.3))
WD_HOT = dict(WS, w=(HOTW, 3, 1.3, 0.2), s=(HOTW, 2, 0.8, 0.3))
_WSO = "eRdkxws"
# His jar sign as a stamp: a lid, the neck, round shoulders, the body.
EMB = {48: [".eeeeee.", "..eeee..", "...ee...", "..eeee..", ".eeeeee.", ".eeeeee.", ".eeeeee.", "..eeee.."],
       32: ["eeeee", ".eee.", "eeeee", "eeeee", ".eee."]}


def wgrid(n):
    return [["."] * n for _ in range(n)]


def wput(g, pts):
    for x, y, ch in pts:
        if 0 <= x < len(g) and 0 <= y < len(g):
            g[y][x] = ch
    return g


def wrot(g, deg, px, py):
    """g turned by deg about (px, py) (each pixel taken from where it sat before); positive tips the top left."""
    import math
    n = len(g)
    c, sn = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    out = wgrid(n)
    for y in range(n):
        for x in range(n):
            dx, dy = x + 0.5 - px, y + 0.5 - py
            xs, ys = math.floor(px + dx * c - dy * sn), math.floor(py + dx * sn + dy * c)
            if 0 <= xs < n and 0 <= ys < n:
                out[y][x] = g[ys][xs]
    return out


def wover(g, h, dx=0, dy=0):
    """h laid over g, moved by (dx, dy)."""
    n = len(g)
    for y in range(n):
        for x in range(n):
            if h[y][x] != "." and 0 <= x + dx < n and 0 <= y + dy < n:
                g[y + dy][x + dx] = h[y][x]
    return g


def seal(n=48, sq=1.0, st=1.0, lean=0.0, face=0.0, dent=0.0, disc=True, gl=0.0, drips=True):
    """The seal standing (base on row n - 3, facing left). sq widens, st heightens; lean tips the top forward (left,
    in pixels at the top); face turns the stamp from the side (0) round to the front (1); dent pushes in the upper
    front; gl slides the gloss."""
    import math
    k = n / 48
    base = n - 3
    cx = 24.0 * k
    a, b = 14.5 * k * sq, 15.0 * k * st
    cy = base - b + 3.0 * k
    shear = lambda y: lean * (base - y) / (2 * b - 3 * k)
    g = wgrid(n)
    body = set()
    for y in range(n):
        for x in range(n):
            if y > base:
                continue
            u, v = (x + 0.5 - shear(y + 0.5) - cx) / a, (y + 0.5 - cy) / b
            if u * u + v * v < 1:
                body.add((x, y))
            elif ((x + 0.5 - cx + 0.6 * k) / (a + 2.6 * k)) ** 2 + ((y + 0.5 - base - 0.3) / (2.3 * k)) ** 2 < 1:
                g[y][x] = "s"                                    # the skirt where it has run out on the ground
    for x, y in body:
        g[y][x] = "w"
    if dent:                                                     # a blow has pushed in the upper front
        dcx, dcy = cx - 0.78 * a + shear(cy - 0.5 * b), cy - 0.52 * b
        dr = (4.6 + 1.4 * dent) * k
        for y in range(n):
            for x in range(n):
                d = math.hypot(x + 0.5 - dcx, y + 0.5 - dcy)
                if d < dr and g[y][x] == "w":
                    g[y][x] = "."
                elif d < dr + 1.3 * k and g[y][x] == "w" and x + 0.5 > dcx - 1:
                    g[y][x] = "n"
    if drips:                                                    # drips run down the sides, the far one in shade
        wd = max(1, round(2 * k))
        for xf, v0, ln in ((0.74, -0.2, 0.55), (-0.84, 0.2, 0.4), (0.4, 0.5, 0.3)):
            y0 = round(cy + v0 * b)
            y1 = min(base - 1, round(y0 + ln * b))
            for y in range(y0, y1 + 1):
                xc = round(cx + xf * a + shear(y + 0.5))
                bulb = 1 if y >= y1 - round(1.5 * k) else 0     # a bead where the run has stopped
                for x in range(xc - bulb, xc + wd + bulb):
                    if y == y1 and bulb and x in (xc - bulb, xc + wd + bulb - 1):
                        continue
                    if (x, y) in body or any((x + ex, y) in body for ex in (-1, 1)):
                        g[y][x] = "d"                         # it runs on the wax, never out from it like an arm
    if disc:                                                     # the stamped face: a raised lip round a sunk floor
        r = 7.8 * k
        sy = cy - 0.12 * b
        sx = cx + (-0.47 + 0.47 * face) * a + shear(sy)
        rx, ry = r * (0.62 + 0.38 * face), r
        emb = EMB[48 if n >= 48 else 32]
        ew, eh = len(emb[0]), len(emb)
        lip = 1.0
        inside = {}
        for y in range(n):
            for x in range(n):
                d = math.hypot((x + 0.5 - sx) / rx, (y + 0.5 - sy) / ry)
                if d < 1 and g[y][x] in "wd":
                    inside[(x, y)] = "R" if d > 1 - lip / r else "f"
        for (x, y), ch in inside.items():
            if ch == "f":
                px, py = (x + 0.5 - sx) / rx * r, y + 0.5 - sy
                i, j = math.floor(px + ew / 2), math.floor(py + eh / 2)
                if 0 <= i < ew and 0 <= j < eh and emb[j][i] == "e":
                    ch = "e"
                elif inside.get((x - 1, y)) == "R" or inside.get((x, y - 1)) == "R":
                    ch = "u"                                     # the lip's shadow across the sunk floor
                elif inside.get((x + 1, y)) == "R" or inside.get((x, y + 1)) == "R":
                    ch = "U"                                     # the far wall catching the light
            g[y][x] = ch
    for y in range(n):                                           # the gloss, high on the lit side
        for x in range(n):
            if g[y][x] != "w":
                continue
            u, v = (x + 0.5 - shear(y + 0.5) - cx) / a, (y + 0.5 - cy) / b
            d = ((u + 0.36 + gl) / 0.2) ** 2 + ((v + 0.7) / 0.11) ** 2
            if d < 1:
                g[y][x] = "g" if d < 0.3 else "G"
    return g


def split(g, mid, gap, tilt, sink=0, crack=False):
    """The seal coming apart down column mid: crack draws the dark line; then the halves lean out by tilt degrees
    and move gap pixels apart, the cut faces showing."""
    n = len(g)
    base = n - 3
    if crack:
        g = [r[:] for r in g]
        for y in range(n):
            x = mid + (0, 1, 1, 0, -1, -1)[y % 6]
            if g[y][x] not in ".s":
                g[y][x] = "c"
        return g
    left, right = wgrid(n), wgrid(n)
    for y in range(n):
        for x in range(n):
            if g[y][x] != ".":
                (left if x < mid else right)[y][x] = g[y][x]
    for y in range(n):
        if left[y][mid - 1] not in ".s":
            left[y][mid - 1] = "k"
        if right[y][mid] not in ".s":
            right[y][mid] = "k"
    lx = min(x for r in left for x, c in enumerate(r) if c != ".")
    rx = max(x for r in right for x, c in enumerate(r) if c != ".")
    left = wrot(left, tilt, lx + 1, base + 1)                   # each half tips outward over its own outer edge
    right = wrot(right, -tilt, rx, base + 1)
    out = wgrid(n)
    wover(out, left, -gap, sink)
    wover(out, right, gap, sink)
    return out


def wletters(g, pts):
    for x, y, n_, dim in pts:
        wput(g, [(px, py, ("y" if c == "Y" else "j") if dim else c) for px, py, c in F.glyph(x, y, n_)])
    return g


def wdust(g, pts):
    return wput(g, [(x, y, c) for x, y, c in pts if g[y][x] == "."])


def slam(n=48):
    """The stamp slammed down flat: the seal pressed into a wide cake, wax squeezed out, dust thrown up."""
    g = seal(n, sq=1.32, st=0.52, disc=False, gl=0.05)
    k = n / 48
    b = n - 3
    puffs = [(round(3 * k), b - 1, ":"), (round(2 * k), b - 3, "'"), (round(5 * k), b - 4, ":"), (round(1 * k), b - 6, ":"),
             (round(44 * k), b - 1, ":"), (round(45 * k), b - 3, "'"), (round(43 * k), b - 5, ":"), (round(46 * k), b - 7, "'")]
    return wdust(g, [(max(1, min(n - 2, x)), y, c) for x, y, c in puffs])


SEAL = {}
for _n, _kind, _desc in ((48, "wax_seal", "Wax seal"), (32, "wax_seal_small", "Small wax seal")):
    _k = _n / 48
    _mid = round(24 * _k)
    _gl = [(_n - 5 if _n >= 48 else 2), 2]
    SEAL[_kind] = {
        f"{_kind}_idle_1": (rows_of(seal(_n)), WS, _WSO, f"{_desc} idle 1 ({_n}x{_n}, faces left; base on row {_n - 3})"),
        f"{_kind}_idle_2": (rows_of(seal(_n, 1.04, 0.96, gl=0.04)), WS, _WSO, f"{_desc} idle 2: it wobbles, settling wide"),
        f"{_kind}_idle_3": (rows_of(seal(_n, 1.01, 0.99)), WS, _WSO, f"{_desc} idle 3"),
        f"{_kind}_idle_4": (rows_of(seal(_n, 0.97, 1.03, gl=-0.03)), WS, _WSO, f"{_desc} idle 4: it wobbles up"),
        f"{_kind}_move_1": (rows_of(seal(_n, 0.93, 1.07, lean=3 * _k)), WS, _WSO, f"{_desc} squelch 1: it leans forward"),
        f"{_kind}_move_2": (rows_of(wover(wgrid(_n), seal(_n, 1.1, 0.9, lean=1 * _k, gl=0.05), -1)), WS, _WSO,
                            f"{_desc} squelch 2: it slumps forward, spreading"),
        f"{_kind}_move_3": (rows_of(wover(wgrid(_n), seal(_n, 0.97, 1.04, lean=-1 * _k), -1)), WS, _WSO,
                            f"{_desc} squelch 3: it draws itself up after"),
        f"{_kind}_move_4": (rows_of(seal(_n, 1.05, 0.95, gl=0.03)), WS, _WSO, f"{_desc} squelch 4"),
        f"{_kind}_warn_1": (rows_of(seal(_n, 0.95, 1.1, lean=-1 * _k, face=0.35)), WS, _WSO,
                            f"{_desc} warn 1: Stamp; it rears up, the stamp face turning"),
        f"{_kind}_warn_2": (rows_of(seal(_n, 0.9, 1.2, lean=-2 * _k, face=0.7)), WS, _WSO, f"{_desc} warn 2: taller"),
        f"{_kind}_warn_3": (rows_of(seal(_n, 0.86, 1.28, lean=-3 * _k, face=1.0, gl=-0.04)), WS, _WSO,
                            f"{_desc} warn 3: at its tallest, the stamp full on to you"),
        f"{_kind}_attack_1": (rows_of(seal(_n, 0.9, 1.16, lean=9 * _k, face=0.5)), WS, _WSO,
                              f"{_desc} attack 1: it throws itself forward"),
        f"{_kind}_attack_2": (rows_of(slam(_n)), WS, _WSO, f"{_desc} attack 2: the stamp slams down flat"),
        f"{_kind}_attack_3": (rows_of(seal(_n, 1.12, 0.86, lean=-1 * _k, gl=0.04)), WS, _WSO,
                              f"{_desc} attack 3: it peels back up off the ground"),
        f"{_kind}_attack_4": (rows_of(seal(_n, 0.98, 1.02)), WS, _WSO, f"{_desc} attack 4: settling"),
        f"{_kind}_hurt_1": (rows_of(wover(wgrid(_n), seal(_n, 1.04, 0.95, lean=-2 * _k, dent=1.0), 1)), WS, _WSO,
                            f"{_desc} hurt 1: a dent knocked into it"),
        f"{_kind}_hurt_2": (rows_of(seal(_n, 1.0, 0.98, lean=-1 * _k, dent=0.4)), WS, _WSO,
                            f"{_desc} hurt 2: the dent fills back out"),
        f"{_kind}_leave_1": (rows_of(wletters(split(seal(_n), _mid, 0, 0, crack=True), [(_gl[0] - 2, 4, 1, False)] if _n >= 48 else [])),
                             WS, _WSO, f"{_desc} leave 1: a crack runs down the middle"),
        f"{_kind}_leave_2": (rows_of(wletters(split(seal(_n), _mid, max(1, round(1 * _k * _k)), 4 * _k), [(round(21 * _k), round(4 * _k), 3, False)])),
                             WS, _WSO, f"{_desc} leave 2: it splits; a letter comes out of the split"),
        f"{_kind}_leave_3": (rows_of(wletters(split(seal(_n), _mid, max(1, round(2 * _k * _k)), 10 * _k), [(round(20 * _k), 1, 3, True), (round(7 * _k), round(6 * _k), 4, False)])),
                             WS, _WSO, f"{_desc} leave 3: the halves fall apart"),
        f"{_kind}_leave_4": (rows_of(wletters(split(seal(_n, 1.06, 0.9), _mid, max(1, round(3 * _k * _k)), 14 * _k), [(round(8 * _k), 1, 4, True), (round(30 * _k), round(5 * _k), 0, False)])),
                             WS, _WSO, f"{_desc} leave 4: the halves slump"),
        f"{_kind}_leave_5": (rows_of(wletters(split(seal(_n, 1.1, 0.84), _mid, max(1, round(4 * _k * _k)), 12 * _k), [(round(31 * _k), 1, 0, True)])),
                             WS, _WSO, f"{_desc} leave 5: two halves, rounding off"),
    }
F.FOES.update(SEAL)


def bead(n=32, sq=1.0, st=1.0, lift=0, bend=0.0, tail=1.0, gl=0.0):
    """The drip: a bead of hot wax about 12 px tall, its tail curling up where it fell from; lift raises it off the
    ground (hopping), bend curls the tail back."""
    import math
    base = n - 3
    cx = 16.0
    r = 4.6
    a, b = r * sq, r * st
    cy = base + 0.5 - b - lift
    g = wgrid(n)
    tlen = 5.5 * tail * st
    top = cy - b - tlen + 1.5
    for y in range(n):
        for x in range(n):
            if y > base:
                continue
            u, v = (x + 0.5 - cx) / a, (y + 0.5 - cy) / b
            inside = u * u + v * v < 1
            if not inside and top <= y + 0.5 < cy - b * 0.4:
                t = (y + 0.5 - top) / (cy - b * 0.4 - top)
                hw = 0.4 + t * t * a * 0.7
                xc = cx + bend * (1 - t) ** 2
                inside = abs(x + 0.5 - xc) < hw
            if inside:
                d = ((u + 0.35 + gl) / 0.26) ** 2 + ((v + 0.42) / 0.2) ** 2
                g[y][x] = ("g" if d < 0.35 else "G") if d < 1 else "w"
    return g


def puddle(n=32, w=7.5, lump=0.0, bubble=False):
    """The drip melted: a flat glossy puddle, a lump of it still standing in the middle."""
    import math
    base = n - 3
    g = wgrid(n)
    for y in range(n):
        for x in range(n):
            if y > base:
                continue
            if ((x + 0.5 - 16) / w) ** 2 + ((y + 0.5 - base - 0.6) / 2.0) ** 2 < 1:
                g[y][x] = "s"
            if lump and ((x + 0.5 - 16.5) / (2.6 + lump)) ** 2 + ((y + 0.5 - base + lump) / (1.2 + 2 * lump)) ** 2 < 1:
                g[y][x] = "w"
    wput(g, [(13, base - 1, "G"), (12, base - 1, "g")] if not lump else [(15, base - round(2.2 * lump), "g")])
    if bubble:
        wput(g, [(20, base - 1, "x")])
    return g


def wsplash(g, pts):
    return wput(g, [(x, y, "d") for x, y in pts if g[y][x] == "."])


F.FOES["wax_drip"] = {
    "wax_drip_idle_1": (rows_of(bead()), WD, _WSO, "Wax drip idle 1 (32x32, a bead about 12 px in the middle; base on row 29)"),
    "wax_drip_idle_2": (rows_of(bead(sq=1.12, st=0.88, bend=0.5)), WD, _WSO, "Wax drip idle 2: it squats"),
    "wax_drip_idle_3": (rows_of(bead(sq=0.94, st=1.07, bend=-0.5, gl=-0.04)), WD, _WSO, "Wax drip idle 3: it bobs up"),
    "wax_drip_idle_4": (rows_of(bead(bend=0.3)), WD, _WSO, "Wax drip idle 4"),
    "wax_drip_move_1": (rows_of(bead(sq=1.18, st=0.82, bend=0.8)), WD, _WSO, "Wax drip hop 1: it crouches"),
    "wax_drip_move_2": (rows_of(bead(sq=0.86, st=1.16, lift=4, bend=1.6, tail=1.2)), WD, _WSO, "Wax drip hop 2: up"),
    "wax_drip_move_3": (rows_of(bead(sq=1.0, st=1.0, lift=6, bend=2.2)), WD, _WSO, "Wax drip hop 3: at the top of the hop"),
    "wax_drip_move_4": (rows_of(bead(sq=1.1, st=0.9, lift=1, bend=1.0)), WD, _WSO, "Wax drip hop 4: coming down"),
    "wax_drip_warn_1": (rows_of(bead(sq=1.12, st=0.88, bend=0.6)), WD_HOT, _WSO, "Wax drip warn 1: it squats and heats up"),
    "wax_drip_warn_2": (rows_of(bead(sq=1.22, st=0.78, bend=0.9)), WD_HOT, _WSO, "Wax drip warn 2: lower, hotter"),
    "wax_drip_warn_3": (rows_of(bead(sq=1.3, st=0.72, bend=1.2, gl=0.04)), WD_HOT, _WSO, "Wax drip warn 3: ready to spring"),
    "wax_drip_attack_1": (rows_of(bead(sq=0.8, st=1.24, lift=6, bend=2.4, tail=1.3)), WD_HOT, _WSO, "Wax drip attack 1: it leaps"),
    "wax_drip_attack_2": (rows_of(wsplash(puddle(w=8.5, lump=0.9), [(6, 25), (25, 24), (8, 22), (23, 21), (5, 27), (27, 27)])),
                          WD_HOT, _WSO, "Wax drip attack 2: it lands with a splash of hot wax"),
    "wax_drip_attack_3": (rows_of(wsplash(bead(sq=1.25, st=0.75, bend=0.6), [(6, 27), (26, 26)])), WD, _WSO,
                          "Wax drip attack 3: it pulls itself back together"),
    "wax_drip_attack_4": (rows_of(bead(sq=1.06, st=0.95, bend=0.3)), WD, _WSO, "Wax drip attack 4: settling"),
    "wax_drip_hurt_1": (rows_of(wover(wgrid(32), bead(sq=1.3, st=0.7, bend=-1.0), 1)), WD, _WSO, "Wax drip hurt 1: squashed flat"),
    "wax_drip_hurt_2": (rows_of(bead(sq=0.92, st=1.08, bend=0.5)), WD, _WSO, "Wax drip hurt 2: it wobbles back up"),
    "wax_drip_leave_1": (rows_of(bead(sq=1.2, st=0.8, tail=0.6)), WD, _WSO, "Wax drip leave 1: it sags, melting"),
    "wax_drip_leave_2": (rows_of(puddle(w=6.5, lump=1.0)), WD, _WSO, "Wax drip leave 2: it runs out flat"),
    "wax_drip_leave_3": (rows_of(wletters(puddle(w=7.5, lump=0.4), [(14, 12, 1, False)])), WD, _WSO,
                         "Wax drip leave 3: a puddle; a letter rises out of it"),
    "wax_drip_leave_4": (rows_of(wletters(puddle(w=8.0, bubble=True), [(16, 7, 1, True), (8, 14, 4, False)])), WD, _WSO,
                         "Wax drip leave 4: more letters"),
    "wax_drip_leave_5": (rows_of(wletters(puddle(w=8.5), [(9, 8, 4, True)])), WD, _WSO,
                         "Wax drip leave 5: a puddle and a fading letter"),
}


ANIMS = ("idle", "move", "warn", "attack", "hurt", "leave")

if __name__ == "__main__":
    for kind in sys.argv[1:] or ["lampshell"]:
        fr = F.build(kind)
        F.preview(kind, fr)
        for name, _g, n in fr:
            print(name, n, "colours")
