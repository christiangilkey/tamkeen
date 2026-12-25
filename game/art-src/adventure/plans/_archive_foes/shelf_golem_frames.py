"""Shelf golem: every frame of its six strips, put together from parts typed by hand.

Each part below is typed pixel by pixel (one character, one fixed colour: the KEY in layers.py). A frame is a list
of those parts, each placed at an x, y: the same typed top half, bottom half, ladder legs, arm boards and hands,
moved from frame to frame, with the few parts that change (eyes, books, jars, ink) typed again. This script only
places typed parts and writes plans/shelf_golem/shelf_golem_<anim>_<n>.src.txt; layers.py then rings the outside and
writes the flat pixel plan the Aseprite drawing must match. Nothing is shaded, turned or scaled by code.

Run from plans/:  python _archive_foes/shelf_golem_frames.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent / "shelf_golem"
S = "C11"

# ---------------------------------------------------------------- the bottom half (22 x 18), upright
JARS = ["AAAPPAAAAAQQAAAA", "AhGGGgAAhGGGgAAA", "AWWeWwATTUTtAAAA", "AWeWWwATUuTtAAbN", "AwWWwvAtTTttAAbN", "AGwwvgAGtttgAAbN"]
JARS_LIT = ["AAAPPAAAAAQQAAAA", "AhGGGgAAhGGGgAAA", "AWeeWwATUUTtAAAA", "AeeXeWAUUXUTAAbN", "AWeeWwATUUTtAAbN", "AGwWwgAGtTtgAAbN"]
STACK = ["AAAAAAAAAAAAAAAA", "AAAAAAAAAAAAAAAA", "AAYYYYYYyyAAAAAA", "AQQQQQQQPPpAHhGA", "AcbbbbbbbNNAhGgA", "RRRMMMMMMMMmmAAA"]
STACK_SLID = ["AAAAAAAAAAAAAAAA", "AAAAAAAAAAAAAAAA", "AAAYYYYYYyyAAAAA", "AQQQQQQQPPpHhGAA", "AcbbbbbbbNNhGgAA", "RRRMMMMMMMMmmAAA"]
LIT = "4" * 19 + S
TOPLIT = "5555" + "4" * 15 + S
FACE = "4" + "3" * 18 + S
FACE2 = "4333333323333333333" + S
FACE3 = "4333333333332333333" + S


def bay(r, edge="4"):
    return edge + "3" + r + "3" + S


def bottom(jars=JARS, stack=STACK):
    return ([TOPLIT, "5" + FACE3[1:]] + [bay(r, "5" if i < 1 else "4") for i, r in enumerate(jars)] + [LIT, FACE2]
            + [bay(r) for r in stack] + [LIT, FACE])


# ---------------------------------------------------------------- the top half, upright (22 x 18): warn and leave
HOOD = ["AAnNAAAAAAAAmMAA", "AnNvAAAAAAAAvmMA", "nNvAAXeAAAXeAvmM", "nNvAAeeWAWeeAvmM", "nNvAAAvAAAvAAvmM", "nNvAAAAAAAAAAvmM"]
HOOD_LIT = ["AAnNAAAAAAAAmMAA", "AnNvAAAAAAAAvmMA", "nNvAAXXAAAXXAvmM", "nNvAAXXeAeXXAvmM", "nNvAAAWAAAWAAvmM", "nNvAAAAAAAAAAvmM"]
HOOD_EMPTY = ["AAnNAAAAAAAAmMAA", "AnNvAAAAAAAAvmMA", "nNvAAAAAAAAAAvmM", "nNvAAAAAAAAAAvmM", "nNvAAAAAAAAAAvmM", "nNvAAAAAAAAAAvmM"]
BOOKS = ["RMmAAAQPpTttAAWA", "RMmcbNQPpTttAWwA", "YYycbNQPpTttAWwA", "RMmcbNQPpuTtAAWw", "RMmcbNPPpTttAAWw", "MmmbNnPpptttAAwv"]


def top_upright(hood=HOOD):
    return ([TOPLIT, "5" + FACE2[1:]] + [bay(r, "5" if i < 3 else "4") for i, r in enumerate(hood)] + [LIT, FACE3]
            + [bay(r) for r in BOOKS] + [LIT, FACE2])


# ---------------------------------------------------------------- the top half, tilted forward as one piece (typed)
TILT = [
    "..................4C11",
    "..............44443C11",
    "..........44443333A3C11",
    "......44443333AAvmM3C11",
    "..55443323AAAAAAvmM3C11",
    "553333AAAAAAAXeAvmM3C11",
    "533nAAXeAAAAWeeAAvmM3C11",
    ".53nNAeeWAAAAvAAAvmM3C11",
    ".43nNvAvAAAAAAAAAm444C11",
    ".43nNvAAAAAAAA4444333C11",
    ".443nNvAAA44442333Wwv3C11",
    "..43nN44443333TttAWwv3C11",
    "..44443333AAAQTutAWwv3C11",
    "..4333RMmAcbNQTttAWwv33C11",
    "...43mRMmAcbNPTttAYYyA3C11",
    "...43mYYyAcbNQTttAWwvA4C11",
    "...43mRMmAcbNPtttA44443C11",
    "...43mRMmAbNnp44443333",
    "....43MmmA44443333",
    "....4344443323",
    "....443333",
    "....43",
]


def tilt(eyes="open", lean_book=False):
    rows = list(TILT)

    def put(r, c, s):
        rows[r] = rows[r][:c] + s + rows[r][c + len(s):]
    if eyes == "dim":
        put(5, 13, "Ww"); put(6, 6, "Ww"); put(6, 12, "vww"); put(7, 6, "wwv")
    elif eyes == "shut":
        put(5, 13, "AA"); put(6, 6, "AA"); put(6, 12, "www"); put(7, 6, "www")
    elif eyes == "lit":
        put(5, 13, "XX"); put(6, 6, "XX"); put(6, 12, "eXX"); put(7, 6, "XXe")
    if lean_book:                                                        # the violet book tips over to the left
        put(10, 18, "AAA"); put(11, 17, "WwvA"); put(12, 17, "WwvA")
    return rows


BREAK = ["................AAAA", "............AA3AAAAA", "........AAAA4AAAA3AA", "....AA3AAAAAAAA4AAAA", "AAAAAAAA4AAAAAAAAAAA"]
UPRIGHT = ["4", "43"]

# ---------------------------------------------------------------- limbs
NEAR_ARM = "5443C"
NEAR_FORE = "4443C"
FAR_ARM = "33C11"
NEAR_HAND = ["4443333C", "44.33.3C", "44.33.3C", "44.33..3C", "4..33", "...33", "....3"]
FAR_HAND = ["333CCC11", "3C.CC.11", "3C.CC.11", "3C.CC..11", "3..CC", "...CC", "....C"]
NEAR_HOOK = [".H", "Hh", "HG", "hGGGGGg", ".GGggg"]
FAR_HOOK = [".h", "hG", "hg", "GggggK", ".ggKKK"]


def board(xs, pix):
    m = min(xs)
    return m, ["." * (x - m) + pix for x in xs]


def flat_board(n, near=True):
    """A board lying level, 5 rows thick: lit top, dark under edge."""
    if near:
        return ["555" + "4" * (n - 3), "4" * n, "4" * n, "3" * n, "C" * n]
    return ["3" * n, "3" * n, "C" * n, "1" * n, "1" * n]


def ladder(offs, rungs, near=True, dark=False):
    rl, rr, rung = ("43", "3C", "5444433C") if near else ("C1", "11", "CC111111") if dark else ("3C", "C1", "33CCCCC1")
    m = min(offs)
    return m, ["." * (o - m) + (rung if i in rungs else rl + "...." + rr) for i, o in enumerate(offs)]


# leg poses: the ladder's left edge, row by row, counted from the hip; then the rows that are rungs
LEGS = {
    "stand": ([0, -1, -2, -3, -4, -5, -6, -7], {0, 5}, [-7, -6, -6, -5, -5, -4, -4, -3, -3, -3], {2, 7}),
    "stand_far": ([0, -1, -1, -2, -2, -3, -3, -4], {0, 5}, [-4, -3, -2, -2, -1, 0, 0, 1, 1, 1], {2, 7}),
    "fore": ([0, -1, -2, -3, -4, -5, -6, -7], {0, 5}, [-8, -8, -8, -7, -7, -7, -7, -7, -7], {2, 6}),
    "back": ([0, 0, -1, -1, -2, -2, -3, -3], {0, 5}, [-3, -2, -2, -1, -1, 0, 0, 1, 1], {2, 6}),
    "lift": ([0, -1, -2, -3, -4, -5, -6, -7], {0, 5}, [-7, -6, -5, -4, -3, -2, -1, 0], {2, 7}),
    "fold": ([0, -1, -2, -3, -4], {0}, [-4, -4, -3, -3, -2, -2, -2, -2, -2], {0, 5}),
    "flat": ([0, -1, -2], {0}, [-2, -2, -1, -1, -1], {2}),
    "crouch": ([0, -1, -2, -3, -4, -5], {0, 4}, [-6, -6, -5, -5, -4, -4, -3, -3], {2, 7}),
    "crouch_far": ([0, -1, -1, -2, -2, -3], {0, 4}, [-4, -3, -3, -2, -2, -1, -1, 0], {2, 7}),
}


def leg(parts, tag, hip_x, hip_y, pose, near, dark=False):
    up, ur, lo, lr = LEGS[pose]
    x, rows = ladder([hip_x + o for o in up], ur, near, dark)
    foot_x, foot_y = hip_x + lo[-1], hip_y + len(up) + len(lo) - 1
    x2, rows2 = ladder([hip_x + o for o in lo], lr, near, dark)
    parts.append((tag + "_leg_upper", x, hip_y, rows))
    parts.append((tag + "_leg_lower", x2, hip_y + len(up), rows2))
    parts.append((tag + "_hook", foot_x - 3, foot_y - 4, NEAR_HOOK if near else FAR_HOOK))


NEAR_FOREARM = {   # the near forearm's left edge, row by row, counted from the top half's corner
    "hang": [-15, -15, -15, -14, -14, -14, -13, -13, -13, -12, -12, -12, -11, -11, -11, -10, -10, -10, -9, -9, -9, -8],
    "in": [-15, -15, -14, -14, -13, -13, -12, -12, -11, -11, -10, -10, -9, -9, -8, -8, -7, -7, -6, -6, -5, -5],
    "out": [-15, -15, -15, -15, -15, -14, -14, -14, -14, -14, -13, -13, -13, -13, -13, -12, -12, -12, -12, -12, -11, -11],
}


def arms_hang(back, front, tx, ty, drop=0, swing="hang", tuck=False):
    """Both arms as they hang when it stands: two boards crossing at the elbow. tx, ty: the tilted top's corner.
    swing: the near forearm hanging, swung in or swung out; tuck: the far forearm straight down, close in."""
    x, rows = board(list(range(20, 32)), FAR_ARM)
    back.append(("far_upper_arm", tx + x, ty + 1, rows))
    x, rows = board([32] * 22 if tuck else [33] * 5 + [34] * 5 + [35] * 6 + [36] * 6, FAR_ARM)
    back.append(("far_forearm", tx + x, ty + 8, rows))
    back.append(("far_hand", tx + (31 if tuck else 35), ty + 30, FAR_HAND))
    x, rows = board(list(range(0, -15, -1)), NEAR_ARM)
    front.append(("near_upper_arm", tx + x, ty + 8, rows))
    nf = NEAR_FOREARM[swing]
    x, rows = board(nf, NEAR_FORE)
    rows[0] = "5543C"
    rows[3] = "." * (nf[3] - nf[0]) + "4H43C"
    front.append(("near_forearm", tx + x, ty + 18 + drop, rows))
    front.append(("near_hand", tx + nf[-1] - 1, ty + 40 + drop, NEAR_HAND))


def arms_trail(back, front, tx, ty):
    """Arms swept back as the top half slams forward: the near arm straight down, its forearm trailing behind."""
    x, rows = board(list(range(20, 32)), FAR_ARM)
    back.append(("far_upper_arm", tx + x, ty + 1, rows))
    x, rows = board([32] * 22, FAR_ARM)
    back.append(("far_forearm", tx + x, ty + 8, rows))
    back.append(("far_hand", tx + 31, ty + 30, FAR_HAND))
    x, rows = board([1] * 12, NEAR_ARM)
    front.append(("near_upper_arm", tx + x, ty + 8, rows))
    x, rows = board([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8], NEAR_FORE)
    rows[0] = "5543C"
    rows[2] = ".4H43C"
    front.append(("near_forearm", tx + x, ty + 17, rows))
    front.append(("near_hand", tx + 7, ty + 33, NEAR_HAND))


def arms_flung(back, front, tx, ty):
    """Hit: the near arm flung up and out, the far arm pulled in."""
    x, rows = board(list(range(20, 32)), FAR_ARM)
    back.append(("far_upper_arm", tx + x, ty + 1, rows))
    x, rows = board([32] * 22, FAR_ARM)
    back.append(("far_forearm", tx + x, ty + 8, rows))
    back.append(("far_hand", tx + 31, ty + 30, FAR_HAND))
    x, rows = board(list(range(-9, -1)), NEAR_ARM)
    front.append(("near_upper_arm", tx + x, ty + 1, rows))
    front.append(("near_forearm", tx - 20, ty, flat_board(12)))
    front.append(("near_hand", tx - 20, ty + 5, NEAR_HAND))


def arms_spread(back, front, ux, uy, shake=0):
    """Arms thrown out level from an upright top half (its corner at ux, uy), forearms hanging: the warning."""
    back.append(("far_upper_arm", ux + 20, uy + 2, flat_board(12, False)))
    x, rows = board([0] * 22, FAR_ARM)
    back.append(("far_forearm", ux + 27, uy + 5 + shake, rows))
    back.append(("far_hand", ux + 25, uy + 27 + shake, FAR_HAND))
    front.append(("near_upper_arm", ux - 13, uy + 3, flat_board(15)))
    x, rows = board([0] * 22, NEAR_FORE)
    rows[2] = "4H43C"
    front.append(("near_forearm", ux - 14, uy + 5 - shake, rows))
    front.append(("near_hand", ux - 16, uy + 27 - shake, NEAR_HAND))


def arms_folded(back, front, ux, uy, n):
    """Arms dropped straight down the sides, n rows long: it is becoming a bookcase again."""
    x, rows = board([0] * n, FAR_ARM)
    back.append(("far_arm", ux + 21, uy + 3, rows))
    x, rows = board([0] * n, NEAR_ARM)
    front.append(("near_arm", ux - 4, uy + 3, rows))


def golem(tx=18, ty=4, dy=0, eyes="open", lean_book=False, stack=STACK, jars=JARS, near="stand", far="stand_far",
          drop=0, swing="hang", tuck=False, arms="hang", gap=0, dark_far=False, extra=(), under=(), over=()):
    """A frame with the tilted top half. tx, ty: where the top half sits (18, 4 standing); dy: the whole case lower;
    gap: rows of dark added under the break when the top half is thrown up off the bottom half."""
    back, front = [], []
    if arms == "hang":
        arms_hang(back, front, tx, ty + dy, drop, swing, tuck)
    elif arms == "trail":
        arms_trail(back, front, tx, ty + dy)
    elif arms == "flung":
        arms_flung(back, front, tx, ty + dy)
    parts = list(under) + back
    leg(parts, "far", 38, 44 + dy, far, False, dark_far)
    parts.append(("bottom", 25, 26 + dy, bottom(jars, stack)))
    parts += list(over)
    parts.append(("break", tx + 6, ty + 17 + dy, BREAK + ["AAAAAAAAAAAAAAAAAAAA"] * gap))
    parts.append(("top_tilted", tx, ty + dy, tilt(eyes, lean_book)))
    parts.append(("broken_upright", tx + 18, ty - 2 + dy, UPRIGHT))
    leg(parts, "near", 26, 44 + dy, near, True)
    return parts + front + list(extra)


def golem_up(ux, uy, by=26, hood=HOOD, jars=JARS, stack=STACK, near="stand", far="stand_far", arms="spread", shake=0,
             n=0, extra=(), under=(), legs=True):
    """A frame with the top half stood upright on the bottom half. ux, uy: the top half's corner; by: the bottom's."""
    back, front = [], []
    if arms == "spread":
        arms_spread(back, front, ux, uy, shake)
    elif arms == "folded":
        arms_folded(back, front, ux, uy, n)
    elif arms == "shelves":                                              # the arm boards stood upright against the
        h = by + 17 - uy - 2                                             # case's two sides, sliding in behind it: n px show
        x, rows = board([0] * h, NEAR_ARM)
        back.append(("near_arm_board", ux - n, uy + 2, rows))
        x, rows = board([0] * h, FAR_ARM)
        back.append(("far_arm_board", ux + 22 - 5 + n, uy + 2, rows))
    parts = list(under) + back
    if legs:
        leg(parts, "far", 38, by + 18, far, False)
    parts.append(("bottom", 25, by, bottom(jars, stack)))
    parts.append(("top_upright", ux, uy, top_upright(hood)))
    if legs:
        leg(parts, "near", 26, by + 18, near, True)
    return parts + front + list(extra)


# ---------------------------------------------------------------- ink, books in the air, the ladder, the fog leaving
INK_BEADS = [("ink_bead_a", 29, 4, ["nN", "Nb"]), ("ink_bead_b", 22, 7, [".nN", "nNb"])]
INK_POOL = ["....nNNn............", ".nNNNbbNNNnnNNNNNn..", ".N..b....N......b...", ".n..N....n......N...", "....n....b..........", ".........N.........."]
INK_FLOOD = ["...nNNNNn.....nNn...", "nNNNNbbNNNNNNNNbNNNn", "nNbNNNNNNNbNNNNNNNNn", ".N..b..N..N...b..N..", ".N..N..n..b...N..n..", ".n..N.....N...N.....",
             "....b.....n...n.....", "....N.....b.........", "....n..............."]
# the ink as it leaves the top shelf in the attack: joined to the shelf's front, never loose
INK_SLOSH = ["....nNNn", "..nNNbbNn", ".nNbNNNNn", "nNNNNNn", ".nNNn"]
INK_WAVE = ["......nNNNn", "...nNNNbbNNn", ".nNNbbNNNNNn", "nNbNNNNNNNn", "nNNNNNNNn", ".nNNNNn", "..nNn"]
INK_DREGS = ["nN", "N", "b", "n"]
LOOSE_SHELF = ["4", "54", ".44", ".43", "..43", "..43", "...4C", "...3C"]
BOOK_RED = ["..RRM.", ".RRMMm", "RRMMm.", "QQMm..", ".Q...."]
BOOK_BLUE = ["cbbN", "cbbN", "YYYy", "cbbN", "QQQP"]
BOOK_TEAL = [".Q....", "QTTt..", ".TTTt.", "..TTtt", "...Tt."]
WISP = [".:", ";.", ".:"]
LADDER_LEANT = ladder([41 + i // 2 for i in range(28)], {2, 8, 14, 20, 26}, False)
LX, LY = 41, 34                                                          # where the leant ladder stands
LADDER_UP = ladder([0] * 12, {0, 5, 10})                                 # a ladder half standing straight, unhooked
LADDER_UP_FAR = ladder([0] * 12, {0, 5, 10}, False)

FRAMES = {
    # it creaks: the top half lags 2 px behind, comes back, lurches 2 px forward; the near arm swings; a book tips
    "idle": [
        golem(),
        golem(tx=20, tuck=True, lean_book=True, swing="in"),
        golem(stack=STACK_SLID, lean_book=True),
        golem(tx=16, stack=STACK_SLID, swing="out"),
    ],
    # a lurching stride: one ladder leg reaches, the case drops onto it, the other folds at the knee and swings through
    "move": [
        golem(dy=1, tx=20, tuck=True, near="fore", far="back", swing="in", dark_far=True),
        golem(near="stand", far="lift", lean_book=True, dark_far=True),
        golem(dy=1, tx=20, tuck=True, near="back", far="fore", stack=STACK_SLID, lean_book=True, swing="out", dark_far=True,
              extra=[("join", 28, 56, ["3"]), ("join", 36, 60, ["g"])]),
        golem(near="lift", far="stand_far", stack=STACK_SLID, dark_far=True),
    ],
    # 3 s of warning: it rocks back, then stands its top half up straight with arms thrown wide, jars flaring,
    # ink welling up over the top and running down the shelves
    "warn": [
        golem(tx=19, ty=3, eyes="lit", extra=INK_BEADS),
        golem_up(27, 8, jars=JARS_LIT, hood=HOOD_LIT, extra=[("ink_pool", 28, 6, INK_POOL)]),
        golem_up(28, 8, jars=JARS_LIT, hood=HOOD_LIT, shake=1, extra=[("ink_flood", 29, 6, INK_FLOOD)]),
    ],
    # the release: the top half slams forward and down, arms swept back; at the lowest point the ink leaves the shelf
    # (the flying ink is the game's); it rebounds with a shelf hanging loose; it stands
    "attack": [
        golem(tx=12, ty=6, dy=4, eyes="lit", arms="trail", near="crouch", far="crouch_far", jars=JARS_LIT, gap=0,
              extra=[("ink_slosh", 8, 13, INK_SLOSH), ("join", 24, 37, ["3"])]),
        golem(tx=9, ty=9, dy=4, eyes="lit", arms="trail", near="crouch", far="crouch_far", stack=STACK_SLID,
              extra=[("ink_wave", 1, 19, INK_WAVE)]),
        golem(tx=20, ty=3, tuck=True, lean_book=True, stack=STACK_SLID, swing="in",
              over=[("loose_shelf", 21, 33, LOOSE_SHELF)], extra=[("ink_dregs", 24, 10, INK_DREGS)]),
        golem(),
    ],
    # hit: the whole top half is thrown back and up, the near arm flung up, eyes shut, two books in the air
    "hurt": [
        golem(tx=22, ty=3, gap=1, eyes="shut", arms="flung", lean_book=True, stack=STACK_SLID,
              extra=[("book_red", 8, 22, BOOK_RED), ("book_blue", 16, 31, BOOK_BLUE)]),
        golem(tx=21, ty=4, eyes="shut", arms="flung", lean_book=True, stack=STACK_SLID,
              extra=[("book_red", 6, 31, BOOK_TEAL), ("book_blue", 15, 41, BOOK_BLUE)]),
    ],
    # beaten: the violet leaves its eyes; it stands straight, its ladder legs unhook and its arm boards slide into
    # the case as shelves; it sits down; the ladder is leant against an ordinary bookcase
    "leave": [
        golem(eyes="dim", extra=[("wisp", 28, 0, WISP)]),
        golem_up(25, 14, by=32, hood=HOOD_EMPTY, arms="shelves", n=5, legs=False,
                 under=[("far_ladder", 37, 50, LADDER_UP_FAR[1]), ("far_hook", 34, 57, FAR_HOOK)],
                 extra=[("near_ladder", 26, 50, LADDER_UP[1]), ("near_hook", 23, 57, NEAR_HOOK)]),
        golem_up(26, 25, by=44, hood=HOOD_EMPTY, arms="shelves", n=2, legs=False,
                 under=[("ladder", LX, LY + 14, LADDER_LEANT[1][14:]), ("ladder_hook", LX + 10, 57, FAR_HOOK)],
                 extra=[("join", 48, 50, ["1"]), ("join", 50, 56, ["1"])]),
        golem_up(26, 25, by=44, hood=HOOD_EMPTY, arms="none", legs=False,
                 under=[("ladder", LX, LY, LADDER_LEANT[1]), ("ladder_hook", LX + 10, 57, FAR_HOOK)],
                 extra=[("join", 48, 50, ["1"]), ("join", 49, 40, ["1"])]),
        golem_up(25, 26, by=44, hood=HOOD_EMPTY, arms="none", legs=False,
                 under=[("ladder", LX, LY, LADDER_LEANT[1]), ("ladder_hook", LX + 10, 57, FAR_HOOK)],
                 extra=[("join", 48, 50, ["1"]), ("join", 48, 38, ["1"])]),
    ],
}

if __name__ == "__main__":
    for anim, frames in FRAMES.items():
        for i, parts in enumerate(frames, 1):
            out = [f"# Shelf golem, {anim} {i} (64x64, faces left; feet on row 62)", "SIZE 64 64"]
            for name, x, y, rows in parts:
                out += [f"PART {name} {x} {y}"] + rows + ["END"]
            (HERE / f"shelf_golem_{anim}_{i}.src.txt").write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
    print(sum(len(f) for f in FRAMES.values()), "frames")
