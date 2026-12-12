"""Ember springs' foes (game/adventure-foes-art-brief.md section 2), drawn by the helper art chat to game/ART-STYLE.md,
checked by the asset chat.

Same method as foes_v2.py and shore_v2.py (foes_v2's frame(), build() and preview() do the shading, outline, plans and
preview): each frame is a part map, facing left, feet on the second row from the bottom's row above (row 29 at 32 px,
row 45 at 48 px). The maps are put together from a few placed shapes so the 22 frames of a foe are poses of one
creature. Each plan is then drawn by hand in Aseprite through the MCP and the export must match it pixel for pixel.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/ember_v2.py [kind ...]
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import foes_v2 as F  # noqa: E402
from foes_v2 import FX, wisp  # noqa: E402


def blank(n=32):
    return [["."] * n for _ in range(n)]


def rows_of(g):
    return ["".join(r) for r in g]


def cells(g, pts, ch):
    n = len(g)
    for x, y in pts:
        if 0 <= x < n and 0 <= y < n:
            g[y][x] = ch


def span(g, y, x0, x1, ch):
    cells(g, [(x, y) for x in range(x0, x1 + 1)], ch)


def stamp(g, ox, oy, pattern, keep=""):
    """A small typed pattern; '.' leaves what is there; letters in keep are not drawn over."""
    for j, r in enumerate(pattern):
        for i, ch in enumerate(r):
            if ch != "." and 0 <= oy + j < len(g) and 0 <= ox + i < len(g) and g[oy + j][ox + i] not in keep:
                g[oy + j][ox + i] = ch


def moved(g, dx=0, dy=0, floor=None):
    n = len(g)
    floor = n - 3 if floor is None else floor
    out = blank(n)
    for y in range(n):
        for x in range(n):
            if g[y][x] != "." and 0 <= x + dx < n and 0 <= y + dy <= floor:
                out[y + dy][x + dx] = g[y][x]
    return out


# Colours shared by the springs
EMBER = ["#6e2727", "#9e4539", "#ea4f36", "#fb6b1d", "#f79617", "#f9c22b", "#fbff86"]     # cold to white-hot
EYES = {"E": "#a884f3", "q": "#45293f", "e": "#eaaded"}
CLEAR = {"E": "#3e3546", "q": "#2e222f", "e": "#c7dcd0"}                                # the violet gone


# ================================================================ Cinder newt (32 px, local): a newt that bathes in
# lava, then cools off in the teal spring; newts paved the springs by sitting in the lava until it set. A long, low
# body; a dark ash-red back split by glowing orange cracks; a wet teal belly along its lower flank; splayed legs with
# toes; violet eyes under a heavy brow; a fog wisp off its back. The throat pouch pulses (and glows gold to spit).
ASH = "45293f 6e2727 7a3045 9e4539 b33831 cd683d"
BELLY = "0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2"
LEGR = "2e222f 45293f 6e2727 7a3045 9e4539"
NW = dict(h=(ASH, 3, 1.2, 0.5), b=(ASH, 2, 1.2, 0.6), t=(ASH, 2, 1.0, 0.5), u=(BELLY, 2, 1.4, 1.0),
          p=(BELLY, 2, 0.8, 0.3), l=(ASH, 3, 0.8, 0.4), k=(LEGR, 2, 0.6, 0.2), m="#45293f", M="#2e222f",
          c=EMBER[3], C=EMBER[1], **EYES, **FX)
_NWO = "EeqmMcCphbtulk"

# The body's top and bottom rows, column by column (snout at x 2, tail tip at x 29); a low, long, uneven line:
# a blunt snout, a brow, a dip at the neck, a hump over the shoulders, a sag, the hips, then the tail.
NPROF = {2: (24, 26), 3: (23, 27), 4: (22, 27), 5: (22, 27), 6: (21, 27), 7: (21, 27), 8: (22, 26), 9: (22, 26),
         10: (22, 26), 11: (21, 26), 12: (20, 26), 13: (20, 26), 14: (20, 26), 15: (20, 26), 16: (21, 26),
         17: (21, 26), 18: (21, 26), 19: (21, 26), 20: (22, 26), 21: (22, 25), 22: (23, 25), 23: (23, 25),
         24: (23, 24), 25: (24, 24), 26: (24, 24), 27: (23, 23), 28: (22, 22), 29: (21, 21)}
# The glowing cracks along the back: a branching zig-zag, the core (c) with its dimmer edge (C)
CRACK_C = [(10, 23), (12, 22), (13, 21), (14, 22), (15, 23), (17, 22), (18, 22), (19, 23), (21, 23), (22, 24), (7, 23)]
CRACK_E = [(8, 23), (11, 23), (13, 22), (16, 23), (16, 22), (18, 23), (20, 23), (23, 24), (14, 24), (6, 24)]
# The legs: a thick upper limb, an elbow, splayed toes. 0 planted, 1 reaching forward (left), 2 pushing back
NLEG = {0: [".ll..", ".lll.", "l.l.l"], 1: ["..ll.", ".ll..", "l.l.l"], 2: [".ll..", "..ll.", "..l.l.l"]}
NLEGX = (6, 16, 9, 20)                                       # near front, near back, far front, far back


def newt(step=(0, 0, 0, 0), tail=0, throat=0, mouth=0, head=0, dx=0, dy=0, fog=True, drift=0, cracks=True,
         bump=0):
    """step: the poses of the near front, near back, far front and far back legs; tail: the tip's lift (+ up);
    throat: 0 flat, 1 pouch out, 2 pouch big; mouth: 0 shut, 1 open, 2 gaping; head: the head raised by rows;
    bump: the body's middle lifted (a wriggle)."""
    g = blank()
    for x, (y0, y1) in NPROF.items():
        lift = 0
        if x <= 9:
            lift = head
        elif 12 <= x <= 18:
            lift = bump
        if x >= 25:
            lift = round(tail * (x - 24) / 6)
        ch = "h" if x <= 9 else ("b" if x <= 22 else "t")
        for y in range(y0 - lift, y1 - lift + 1):
            g[y][x] = ch
        if 3 <= x <= 20 and ch != "t":                            # the wet teal belly along the lower flank
            for y in range(y1 - lift - (2 if 6 <= x <= 15 else 1) + 1, y1 - lift + 1):
                g[y][x] = "u"
    # far legs first (behind), then the near legs over them
    for i, ch in ((2, "k"), (3, "k"), (0, "l"), (1, "l")):
        stamp(g, NLEGX[i], 27, [r.replace("l", ch) for r in NLEG[step[i]]], keep="hbtu" if ch == "k" else "")
    if throat:                                                    # the pouch under the jaw
        pts = [(4, 28 - head), (5, 28 - head), (6, 28 - head)]
        if throat == 2:
            pts += [(3, 28 - head), (7, 28 - head), (4, 29 - head), (5, 29 - head)]
        cells(g, pts, "p")
    # the eye under its heavy brow, and the mouth line along the snout
    cells(g, [(5, 23 - head)], "E")
    cells(g, [(5, 24 - head)], "q")
    if mouth == 0:
        cells(g, [(3, 26 - head), (4, 26 - head)], "m")
    else:                                                         # the jaw drops; the mouth's dark inside shows
        for x in range(2, 6 + mouth):
            g[26 - head][x] = "M" if x < 4 + mouth else "m"
        if mouth == 2:
            cells(g, [(2, 25 - head), (3, 26 - head)], ".")
            cells(g, [(2, 27 - head)], "h")
    if cracks:
        for x, y in CRACK_C + CRACK_E:
            lift = head if x <= 9 else (bump if 12 <= x <= 18 else 0)
            if g[y - lift][x] in "hbt":
                g[y - lift][x] = "c" if (x, y) in CRACK_C else "C"
    g = moved(g, dx, dy, floor=29)
    r = rows_of(g)
    if fog:
        r = wisp(r, 13 + dx, 19 + dy - bump, drift)
    return r


def glow(level, base=None):
    """The parts with the cracks at a glow level (0 cold dark rock .. 5 bright)."""
    d = dict(base or NW)
    core = [EMBER[0], EMBER[1], EMBER[2], EMBER[3], EMBER[4], EMBER[5]][level]
    edge = ["#45293f", EMBER[0], EMBER[1], EMBER[2], EMBER[3], EMBER[4]][level]
    d.update(c=core, C=edge)
    return d


def throat(colours):
    """The throat pouch lit: a ramp of fire colours (warn)."""
    return dict(p=(" ".join(c[1:] for c in colours), len(colours) - 2, 0.8, 0.2))


NW_GOLD1 = dict(glow(3), **throat(EMBER[2:5]))
NW_GOLD2 = dict(glow(4), **throat(EMBER[3:6]))
NW_GOLD3 = dict(glow(5), **throat(EMBER[4:7]))
NW_COOL = dict(glow(1), **CLEAR)
NW_COLD = dict(glow(0), **CLEAR)
NW_CLEARING = dict(glow(1), E="#6b3e75", e="#905ea9")
SPIT = {1: [(1, 23, "+"), (1, 24, "*"), (2, 23, "!")],
        2: [(1, 22, "!"), (1, 23, "+"), (2, 22, "+"), (1, 25, "!")]}
FIRE = {"*": "#fbff86", "+": "#f9c22b", "!": "#fb6b1d", "'": "#9babb2", ",": "#c7dcd0"}
F.SOFT += "*+!',"                                                 # flame and steam outside the body: no outline
for d in (NW, NW_GOLD1, NW_GOLD2, NW_GOLD3, NW_COOL, NW_COLD, NW_CLEARING):
    d.update(FIRE)
GL = {i: dict(glow(i), **FIRE) for i in range(6)}
LIFT = {1: [(16, 13, "~"), (17, 13, "~"), (17, 12, "^"), (18, 11, "~"), (19, 11, "^"), (19, 10, "^")],
        2: [(20, 9, "~"), (21, 9, "^"), (21, 8, "^"), (22, 7, "^")],
        3: [(24, 6, "^"), (25, 5, "^")]}
F.FOES["cinder_newt"] = {
    "cinder_newt_idle_1": (newt(), GL[2], _NWO, "Cinder newt idle 1 (32x32, faces left; feet on row 29)"),
    "cinder_newt_idle_2": (newt(throat=1), GL[3], _NWO, "Cinder newt idle 2: the throat pulses, the cracks glow"),
    "cinder_newt_idle_3": (newt(throat=1, drift=1), GL[4], _NWO, "Cinder newt idle 3: glow at its brightest"),
    "cinder_newt_idle_4": (newt(drift=1), GL[3], _NWO, "Cinder newt idle 4: the glow fades"),
    "cinder_newt_move_1": (newt(step=(1, 2, 2, 1), tail=1), GL[3], _NWO, "Cinder newt crawl 1: a wriggle"),
    "cinder_newt_move_2": (newt(step=(0, 0, 0, 0), bump=1, tail=0), GL[3], _NWO, "Cinder newt crawl 2: the back arches"),
    "cinder_newt_move_3": (newt(step=(2, 1, 1, 2), tail=-1, drift=1), GL[3], _NWO, "Cinder newt crawl 3: wriggles back"),
    "cinder_newt_move_4": (newt(step=(0, 0, 0, 0), bump=1, drift=1), GL[3], _NWO, "Cinder newt crawl 4"),
    "cinder_newt_warn_1": (newt(throat=1, head=1), NW_GOLD1, _NWO, "Cinder newt warn 1: the head comes up, the throat warms"),
    "cinder_newt_warn_2": (newt(throat=2, head=1, drift=1), NW_GOLD2, _NWO, "Cinder newt warn 2: the throat glows gold"),
    "cinder_newt_warn_3": (newt(throat=2, head=2, drift=1), NW_GOLD3, _NWO, "Cinder newt warn 3: white-hot, about to spit"),
    "cinder_newt_attack_1": (newt(throat=1, head=1, mouth=1), NW_GOLD3, _NWO,
                             "Cinder newt attack 1: lunges, the mouth opens", {"puts": SPIT[1]}),
    "cinder_newt_attack_2": (newt(head=1, mouth=2), NW_GOLD2, _NWO,
                             "Cinder newt attack 2: spits (the fireball is the game's)", {"puts": SPIT[2]}),
    "cinder_newt_attack_3": (newt(mouth=1, dx=1, head=0, tail=1), GL[3], _NWO, "Cinder newt attack 3: the recoil"),
    "cinder_newt_attack_4": (newt(dx=0, drift=1), GL[2], _NWO, "Cinder newt attack 4: settles"),
    "cinder_newt_hurt_1": (newt(mouth=2, head=1, dx=1, bump=1, tail=2), GL[5], _NWO, "Cinder newt hurt 1: hisses, flinches"),
    "cinder_newt_hurt_2": (newt(mouth=1, dx=1), GL[4], _NWO, "Cinder newt hurt 2: hisses"),
    "cinder_newt_leave_1": (newt(), dict(GL[1]), _NWO, "Cinder newt leave 1: the cracks cool"),
    "cinder_newt_leave_2": (newt(fog=False), dict(GL[0], **{"E": "#6b3e75", "e": "#905ea9"}), _NWO,
                            "Cinder newt leave 2: cold dark rock; the violet fades, the fog lifts off",
                            {"puts": LIFT[1]}),
    "cinder_newt_leave_3": (newt(fog=False, step=(0, 0, 0, 0)), dict(GL[0], **CLEAR), _NWO,
                            "Cinder newt leave 3: its own eyes again", {"puts": LIFT[2]}),
    "cinder_newt_leave_4": (newt(fog=False, step=(2, 1, 1, 2), tail=-1, dx=1), dict(GL[0], **CLEAR), _NWO,
                            "Cinder newt leave 4: slips away tail first", {"puts": LIFT[3]}),
    "cinder_newt_leave_5": (newt(fog=False, step=(1, 2, 2, 1), tail=-1, dx=1), dict(GL[0], **CLEAR), _NWO,
                            "Cinder newt leave 5: backs off home"),
}



# ================================================================ Ember tick (32 px, local): a little tick that hatches
# in the coal beds and keeps the coals warm; muddled, it bursts. A lumpy coal-black body (higher over the shoulders,
# sagging behind), glowing seams running round it, a small head with feeler-palps, six thin jointed legs (the far three
# darker), violet pinprick eyes, a thread of fog off its back.
COAL = "2e222f 3e3546 625565 7f708a 9babb2"
HOT = "45293f 6e2727 9e4539 b33831 e83b3b"                       # swollen red-hot hide (warn)
TK = dict(b=(COAL, 1, 1.4, 0.6), h=(COAL, 2, 1.0, 0.4), m="#625565", l=(COAL, 3, 0.5, 0), k=(COAL, 1, 0.3, 0),
          c=EMBER[3], C=EMBER[1], **EYES, **FX, **FIRE, a=("3e3546 625565 7f708a 9babb2", 1, 1.0, 0.6))
_TKO = "EeqmcChlbk"
# body (top, bottom) by column, the head (h) in front of it, the palps (m) at the very front
TPROF = {11: (20, 25), 12: (18, 26), 13: (17, 26), 14: (16, 26), 15: (15, 26), 16: (14, 26), 17: (14, 26),
         18: (15, 26), 19: (15, 26), 20: (16, 26), 21: (16, 25), 22: (17, 25), 23: (18, 25), 24: (20, 24)}
TBIG = {10: (19, 25), 11: (17, 26), 12: (16, 26), 13: (15, 26), 14: (14, 26), 15: (13, 26), 16: (13, 26),
        17: (13, 26), 18: (13, 26), 19: (14, 26), 20: (14, 26), 21: (15, 26), 22: (16, 25), 23: (17, 25),
        24: (18, 25), 25: (20, 24)}
THEAD = {7: (22, 24), 8: (21, 25), 9: (21, 25), 10: (21, 25)}
# the seams: a branching crack network, like a split coal; core (c) and dim edge (C)
TSEAM_C = [(14, 18), (15, 19), (16, 19), (17, 20), (18, 20), (19, 19), (20, 18), (21, 18), (20, 17),
           (17, 21), (16, 22), (16, 23), (19, 20), (20, 21), (21, 22), (13, 22), (14, 23)]
TSEAM_E = [(13, 17), (21, 16), (22, 19), (15, 24), (22, 23), (12, 21), (18, 16)]
# legs: (root, knee, tip) for near front, mid, back, then far front, mid, back; by pose
TLEGS = {
    0: [((11, 25), (9, 27), (8, 29)), ((16, 26), (15, 28), (14, 29)), ((21, 25), (23, 27), (24, 29)),
        ((13, 26), (12, 28), (11, 29)), ((18, 26), (19, 28), (19, 29)), ((23, 25), (25, 27), (27, 29))],
    1: [((11, 25), (8, 26), (7, 28)), ((16, 26), (14, 28), (13, 29)), ((21, 25), (22, 27), (22, 29)),
        ((13, 26), (12, 27), (10, 29)), ((18, 26), (20, 27), (21, 29)), ((23, 25), (24, 27), (25, 29))],
    2: [((11, 25), (9, 27), (9, 29)), ((16, 26), (16, 28), (17, 29)), ((21, 25), (24, 26), (26, 28)),
        ((13, 26), (11, 27), (11, 29)), ((18, 26), (18, 28), (17, 29)), ((23, 25), (26, 26), (27, 28))],
    3: [((11, 25), (9, 26), (8, 27)), ((16, 26), (15, 27), (14, 27)), ((21, 25), (23, 26), (24, 27)),
        ((13, 26), (12, 27), (11, 27)), ((18, 26), (19, 27), (20, 27)), ((23, 25), (25, 26), (26, 27))],
}


def seg(g, a, b, ch):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0)) or 1
    cells(g, [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)], ch)


def tick(pose=0, big=0, dx=0, dy=0, head=0, fog=True, drift=0, seams=True, eyes=True, legs=True, floor=29):
    """pose: the legs (3 = tucked, for the leap); big: 1 swollen; head: the head pushed forward (twitch)."""
    g = blank()
    prof = TBIG if big else TPROF
    if legs:
        for i, (root, knee, tip) in enumerate(TLEGS[pose]):
            ch = "l" if i < 3 else "k"
            seg(g, root, knee, ch)
            seg(g, knee, tip, ch)
    for x, (y0, y1) in prof.items():
        for y in range(y0, y1 + 1):
            g[y][x] = "b"
    for x, (y0, y1) in THEAD.items():
        for y in range(y0, y1 + 1):
            if g[y][x - head - big] in ".lk":
                g[y][x - head - big] = "h"
    hx = 7 - head - big
    cells(g, [(hx - 1, 23), (hx - 2, 24), (hx - 1, 24)], "m")          # the palps, feeling ahead
    if eyes:
        cells(g, [(hx + 2, 22)], "E")
        cells(g, [(hx + 2, 23)], "q")
    if seams:
        for x, y in TSEAM_C + TSEAM_E:
            xx = x if not big else (x - 1 if x < 17 else x + 1)
            yy = y - big
            if g[yy][xx] == "b":
                g[yy][xx] = "c" if (x, y) in TSEAM_C else "C"
    g = moved(g, dx, dy, floor=floor)
    r = rows_of(g)
    if fog:
        r = wisp(r, 16 + dx, 13 + dy - big, drift)
    return r


def tglow(level, base=None, **kw):
    d = dict(glow(level, base or TK))
    d.update(kw)
    return d


TK_HOT = tglow(5, b=(HOT, 2, 1.2, 0.5), h=(HOT, 2, 1.0, 0.4))
TK_FLASH = tglow(5, b=("6e2727 b33831 e83b3b f68181 fdcbb0", 2, 1.2, 0.4), h=(HOT, 3, 1.0, 0.4), c="#ffffff",
                 C="#fbff86")
TK_COLD = dict(tglow(0), c="#625565", C="#3e3546", **CLEAR)
SPARKS = {1: [(5, 14, "*"), (8, 12, "+"), (24, 11, "+"), (27, 15, "!"), (26, 9, "*")],
          2: [(4, 11, "!"), (7, 9, "+"), (26, 8, "!"), (29, 13, "+"), (22, 6, "!")]}
ASH = [(x, 29, "a") for x in range(6, 28)] + [(x, 28, "a") for x in range(9, 25)] + [(x, 27, "a") for x in range(13, 20)]
TLIFT = {1: [(17, 9, "~"), (18, 8, "^"), (19, 8, "~"), (19, 7, "^")], 2: [(21, 5, "^"), (22, 4, "~"), (22, 3, "^")],
         3: [(25, 2, "^")]}
F.FOES["ember_tick"] = {
    "ember_tick_idle_1": (tick(), tglow(3), _TKO, "Ember tick idle 1 (32x32, faces left; feet on row 29)"),
    "ember_tick_idle_2": (tick(pose=0, head=1), tglow(4), _TKO, "Ember tick idle 2: twitches forward"),
    "ember_tick_idle_3": (tick(drift=1), tglow(3), _TKO, "Ember tick idle 3"),
    "ember_tick_idle_4": (tick(pose=2, drift=1), tglow(2), _TKO, "Ember tick idle 4: a leg twitches"),
    "ember_tick_move_1": (tick(pose=1), tglow(3), _TKO, "Ember tick skitter 1"),
    "ember_tick_move_2": (tick(pose=2, dy=-1), tglow(3), _TKO, "Ember tick skitter 2: bobs up"),
    "ember_tick_move_3": (tick(pose=1, drift=1, head=1), tglow(3), _TKO, "Ember tick skitter 3"),
    "ember_tick_move_4": (tick(pose=2, dy=-1, drift=1), tglow(3), _TKO, "Ember tick skitter 4"),
    "ember_tick_warn_1": (tick(big=1), tglow(4), _TKO, "Ember tick warn 1: it swells"),
    "ember_tick_warn_2": (tick(big=1, drift=1), TK_HOT, _TKO, "Ember tick warn 2: red-hot"),
    "ember_tick_warn_3": (tick(big=1), TK_FLASH, _TKO, "Ember tick warn 3: flashes white"),
    "ember_tick_attack_1": (tick(big=1, pose=0, dy=1), TK_HOT, _TKO, "Ember tick attack 1: crouches to leap"),
    "ember_tick_attack_2": (tick(big=1, pose=3, dy=-4), TK_FLASH, _TKO, "Ember tick attack 2: leaps"),
    "ember_tick_attack_3": (tick(big=1, pose=3, dy=-6, drift=1), TK_FLASH, _TKO,
                            "Ember tick attack 3: the top of the leap (the pop is the game's)",
                            {"puts": SPARKS[1]}),
    "ember_tick_attack_4": (tick(pose=2), tglow(4), _TKO, "Ember tick attack 4: lands", {"puts": SPARKS[2][:3]}),
    "ember_tick_hurt_1": (tick(pose=3, dx=1, dy=-1, head=0), tglow(5), _TKO, "Ember tick hurt 1: sparks fly",
                          {"puts": SPARKS[1]}),
    "ember_tick_hurt_2": (tick(pose=0, dx=1), tglow(4), _TKO, "Ember tick hurt 2", {"puts": SPARKS[2][1:4]}),
    "ember_tick_leave_1": (tick(), tglow(1), _TKO, "Ember tick leave 1: the glow dims"),
    "ember_tick_leave_2": (tick(fog=False), dict(TK_COLD, E="#6b3e75", e="#905ea9"), _TKO,
                           "Ember tick leave 2: cold grey; the violet fades, the fog lifts", {"puts": TLIFT[1]}),
    "ember_tick_leave_3": (tick(fog=False, pose=1), TK_COLD, _TKO, "Ember tick leave 3: turns for home",
                           {"puts": TLIFT[2]}),
    "ember_tick_leave_4": (tick(fog=False, pose=2, dy=3, legs=False, floor=27), TK_COLD, _TKO,
                           "Ember tick leave 4: skitters down into the ash", {"puts": ASH + TLIFT[3]}),
    "ember_tick_leave_5": (tick(fog=False, dy=8, legs=False, eyes=False, floor=26), TK_COLD, _TKO,
                           "Ember tick leave 5: gone under the ash", {"puts": ASH}),
}


# ================================================================ Vent toad (48 px, local): a great toad that lives in a
# steam vent; the vents breathe because the toads breathe. A broad warty body of cooled-lava brown with gold and ember
# spots, a little fumarole on its back that puffs steam, heavy-lidded violet eyes, and a fog wisp mixed into the steam.
TOAD = "45293f 694f62 966c6c ab947a"
TDARK = "3e3546 45293f 694f62"
TD = dict(b=(TOAD, 2, 1.3, 0.15), f=(TOAD, 2, 1.0, 0.1), u=("966c6c ab947a e6904e", 1, 0.6, 0),
          l=(TOAD, 2, 0.6, 0), k=(TOAD, 0, 0.3, 0), L=(TOAD, 2, 0.8, 0), c=(TOAD, 2, 1.0, 0.4),
          R=(TDARK, 1, 1.0, 0.5), m="#45293f", M="#2e222f", n="#9e4539", o=EMBER[3], g=EMBER[5], W="#ab947a",
          **EYES, **FX, **FIRE)
_TDO = "EqemMnLlfcbuk"
SPOTS = [(21, 31, "g"), (22, 31, "o"), (33, 31, "g"), (37, 34, "o"), (25, 35, "g"), (26, 35, "g"), (17, 37, "o"),
         (38, 39, "g"), (30, 38, "o")]
WARTS = [(28, 32), (35, 37), (20, 35), (8, 35)]
BUMPS = (19, 24, 34, 38)                                          # warts breaking the line of the back
TLEG = {0: (7, 40, ["......lll", ".....lll.", "....lll..", "...llll..", "..lllll..", "l.l.l.l.."]),
        1: (6, 40, [".......ll", "......ll.", "....lll..", "..lll....", "l.l.l...."])}


def oval(g, cx, cy, rx, ry, ch, ry_top=None, keep=""):
    ry_top = ry if ry_top is None else ry_top
    for y in range(len(g)):
        r = ry_top if y < cy else ry
        for x in range(len(g)):
            if ((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (r + 0.5)) ** 2 <= 1 and g[y][x] not in keep:
                g[y][x] = ch


def puff(pts, cx, cy, r):
    """A lumpy cloud: a round middle with smaller lobes off its lower sides; lit up-left, grey down-right."""
    lobes = [(cx, cy, r)] + ([(cx + 0.8 * r, cy + 0.6, 0.65 * r), (cx - 0.7 * r, cy + 0.5, 0.55 * r)] if r >= 1.5 else [])
    seen = {(x, y) for x, y, _ in pts}
    for y in range(int(cy - r) - 2, int(cy + r) + 3):
        for x in range(int(cx - 2 * r) - 2, int(cx + 2 * r) + 3):
            if (x, y) not in seen and any((x - lx) ** 2 + (y - ly) ** 2 <= lr * lr + 0.5 for lx, ly, lr in lobes):
                pts.append((x, y, "," if (x - cx) + 1.5 * (y - cy) < 0.5 else "'"))
                seen.add((x, y))


STEAM = {1: [(0, -1, 0.8), (2, -4, 1.2)], 2: [(0, -1, 0.8), (2, -4, 1.4), (0, -8, 1.8)],
         3: [(0, -1, 0.9), (2, -4, 1.6), (-1, -8, 2.0), (2, -13, 2.4)],
         4: [(0, -1, 1.0), (2, -4, 1.8), (-1, -9, 2.3), (2, -15, 2.7), (5, -21, 2.3)]}


def rim(g):
    span(g, 45, 5, 43, "R")
    span(g, 44, 7, 41, "R")
    span(g, 43, 9, 13, "R")
    span(g, 43, 33, 38, "R")
    cells(g, [(20, 45), (27, 44)], "o")


def toad(breath=0, dx=0, dy=0, mouth=0, throat=0, legs=0, eye="open", steam=1, fog=True, drift=0, sink=False,
         over=False, vent="o", extra=()):
    """breath: the back raised by rows (an inhale; -1 breathed out); mouth 0 shut, 1 open, 2 gaping; legs 0 sat,
    1 in the air; eye: open, shut or none; steam: the puff's size from the fumarole; sink: clipped behind a rim of
    rock (in the ground); over: the rim drawn but the toad in front of it (bursting out)."""
    g = blank(48)
    oval(g, 26, 37, 14, 6, "b", ry_top=10 + breath)                  # the broad body
    oval(g, 12, 37, 8, 4, "b", ry_top=6)                             # the head, no neck
    for x in BUMPS:                                                   # warts on the line of the back
        top = min(y for y in range(48) if g[y][x] == "b")
        g[top - 1][x] = "b"
    for x in range(5, 21):                                            # the pale throat under the jaw
        col = [y for y in range(48) if g[y][x] == "b"]
        if col and x < 19:
            for y in col[-2:]:
                g[y][x] = "u"
    if throat:
        span(g, 44, 7, 13, "u")
    oval(g, 34, 38, 7, 6, "f")                                        # the folded hind leg
    if legs == 0:
        span(g, 44, 26, 31, "l")
        cells(g, [(22, 45), (24, 45)] + [(x, 45) for x in range(26, 33)], "l")
        stamp(g, 17, 44, ["kkk.", "k.k.k"][:2], keep="bu")
    else:
        span(g, 43, 36, 41, "l")
        cells(g, [(40, 44), (42, 44), (44, 44), (41, 43)], "l")
    ox, oy, pat = TLEG[legs]
    stamp(g, ox, oy, pat)
    oval(g, 14, 32, 3, 3, "L")                                        # the eye's dome and its heavy lid
    if eye == "open":
        cells(g, [(x, 32) for x in range(12, 17)], "m")
        cells(g, [(12, 33), (16, 33)] + [(x, 34) for x in range(13, 16)], "E")
        cells(g, [(13, 33)], "e")
        cells(g, [(14, 33), (15, 33)], "q")
    elif eye == "shut":
        cells(g, [(x, 33) for x in range(12, 17)], "m")
    cells(g, [(5, 35)], "m")                                          # the nostril
    if mouth == 0:
        cells(g, [(x, 38) for x in range(4, 17)] + [(17, 37)], "m")
    else:
        cells(g, [(x, 38) for x in range(4, 17)] + [(17, 37)], "M")
        cells(g, [(x, 39) for x in range(4, 9 + 3 * mouth)], "M")
        cells(g, [(x, 40) for x in range(5, 6 + 3 * mouth)], "n")
        if mouth == 2:
            cells(g, [(x, 41) for x in range(5, 10)], "n")
            cells(g, [(x, 42) for x in range(5, 12)], "u")
            cells(g, [(4, 39), (4, 40)], ".")
    for x, y, ch in SPOTS:
        if g[y][x] in "bf":
            g[y][x] = ch
    for x, y in WARTS:
        if g[y][x] in "bf":
            g[y][x] = "W"
    t = 28 - breath                                                   # the top of the back: the fumarole
    span(g, t - 1, 26, 31, "c")
    cells(g, [(27, t - 2), (30, t - 2)], "c")
    cells(g, [(28, t - 2), (29, t - 2)], vent)
    floor = 43 if sink else 45
    g = moved(g, dx, dy, floor=floor)
    if sink or over:
        if over:
            r0 = blank(48)
            rim(r0)
            for y in range(48):
                for x in range(48):
                    if g[y][x] == "." and r0[y][x] != ".":
                        g[y][x] = r0[y][x]
        else:
            rim(g)
    r = rows_of(g)
    top = min(t - 3 + dy, 41)
    pts = []
    for ox_, oy_, rad in STEAM.get(steam, []):
        puff(pts, 29 + dx + ox_, top + oy_, rad)
    r = put(r, [p for p in pts if 0 < p[0] < 47 and 0 < p[1] < 46 and r[p[1]][p[0]] == "."] + list(extra))
    if fog:
        r = wisp(r, 32 + dx, top - 1, drift)
    return r


from foes_v2 import put  # noqa: E402

BURST = []
for _c in ((6, 40, 2.0), (42, 40, 2.2), (3, 43, 1.2), (45, 43, 1.0)):
    puff(BURST, *_c)
HURTP = []
for _c in ((37, 30, 1.6), (40, 26, 1.0), (21, 28, 1.0)):
    puff(HURTP, *_c)
TL48 = {1: [(33, 22, "~"), (34, 21, "^"), (34, 20, "~"), (35, 19, "^")], 2: [(36, 14, "^"), (37, 13, "~"), (37, 12, "^")],
        3: [(39, 8, "^"), (40, 7, "^")]}
TD_CLEARING = dict(TD, E="#6b3e75", e="#905ea9")
TD_CLEAR = dict(TD, o=EMBER[1], **CLEAR)
TD_HOT = dict(TD, o=EMBER[5], R=(TDARK, 1, 1.0, 0.5))
_T = "Vent toad"
F.FOES["vent_toad"] = {
    "vent_toad_idle_1": (toad(), TD, _TDO, f"{_T} idle 1 (48x48, faces left; feet on row 45)"),
    "vent_toad_idle_2": (toad(breath=1, throat=1, steam=2), TD, _TDO, f"{_T} idle 2: breathes in, the throat fills"),
    "vent_toad_idle_3": (toad(breath=1, throat=1, steam=3, drift=1), TD_HOT, _TDO, f"{_T} idle 3: the steam puffs"),
    "vent_toad_idle_4": (toad(steam=2, drift=1), TD, _TDO, f"{_T} idle 4: breathes out"),
    "vent_toad_move_1": (toad(dy=1, steam=1), TD, _TDO, f"{_T} move 1: crouches"),
    "vent_toad_move_2": (toad(dy=-5, legs=1, steam=2), TD, _TDO, f"{_T} move 2: a heavy hop"),
    "vent_toad_move_3": (toad(dy=-2, legs=1, steam=2, drift=1), TD, _TDO, f"{_T} move 3: comes down"),
    "vent_toad_move_4": (toad(dy=1, throat=1, steam=3, drift=1), TD, _TDO, f"{_T} move 4: lands with a thump"),
    "vent_toad_warn_1": (toad(dy=5, sink=True, steam=2), TD, _TDO, f"{_T} warn 1: sinks into the ground"),
    "vent_toad_warn_2": (toad(dy=11, sink=True, steam=3, drift=1), TD_HOT, _TDO, f"{_T} warn 2: only its back shows"),
    "vent_toad_warn_3": (toad(dy=17, sink=True, steam=4), TD_HOT, _TDO, f"{_T} warn 3: only the steam shows"),
    "vent_toad_attack_1": (toad(dy=-2, mouth=2, legs=1, over=True, steam=3, extra=BURST), TD_HOT, _TDO,
                           f"{_T} attack 1: bursts up out of the ground, mouth open"),
    "vent_toad_attack_2": (toad(dy=-6, mouth=2, legs=1, steam=2), TD_HOT, _TDO, f"{_T} attack 2: the top of the burst"),
    "vent_toad_attack_3": (toad(mouth=1, throat=1, steam=2, drift=1), TD, _TDO, f"{_T} attack 3: lands, mouth open"),
    "vent_toad_attack_4": (toad(steam=1), TD, _TDO, f"{_T} attack 4: settles"),
    "vent_toad_hurt_1": (toad(dx=2, eye="shut", mouth=1, steam=3, extra=HURTP), TD, _TDO, f"{_T} hurt 1: a puff of steam"),
    "vent_toad_hurt_2": (toad(dx=1, steam=2, drift=1), TD, _TDO, f"{_T} hurt 2"),
    "vent_toad_leave_1": (toad(breath=-1, steam=4), TD, _TDO, f"{_T} leave 1: one long calm breath out"),
    "vent_toad_leave_2": (toad(breath=-1, fog=False, steam=2, extra=TL48[1]), TD_CLEARING, _TDO,
                          f"{_T} leave 2: the violet clears, the fog lifts"),
    "vent_toad_leave_3": (toad(dy=5, sink=True, fog=False, steam=1, extra=TL48[2]), TD_CLEAR, _TDO,
                          f"{_T} leave 3: settles down into its vent"),
    "vent_toad_leave_4": (toad(dy=11, sink=True, fog=False, steam=1, extra=TL48[3]), TD_CLEAR, _TDO,
                          f"{_T} leave 4: sinking"),
    "vent_toad_leave_5": (toad(dy=18, sink=True, fog=False, steam=1, vent=EMBER[1]), TD_CLEAR, _TDO,
                          f"{_T} leave 5: only the vent's rim"),
}


if __name__ == "__main__":
    for kind in sys.argv[1:] or ["cinder_newt", "ember_tick", "vent_toad"]:
        fr = F.build(kind)
        F.preview(kind, fr)
        for name, _g, n in fr:
            print(name, n, "colours")
