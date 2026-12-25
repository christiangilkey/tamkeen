"""Index mites: idle 4, move 4, warn 3, attack 4, hurt 2, leave 5, from parts typed by hand.

Three mites share the 32 px frame and never move in step. Every body, leg set and glyph below is typed pixel by
pixel (the KEY in layers.py); a frame is a list of parts placed at an x, y. This script only places them and writes
plans/index_mites/index_mites_<anim>_<n>.src.txt. Nothing is shaded, turned or scaled by code: the reared bodies
are typed out by hand as well. Eye states are single typed pixels swapped by name.

Run from plans/:  python _archive_foes/index_mites_frames.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent / "index_mites"

# each mite: where it stands, its legs above (the far side), its body, its body reared up on its back legs,
# the row its near legs start on, and the row of its upper jaw
MITES = {
    "label": dict(at=(8, 3), top=[(0, 0, ["....o|.o|"])], body_y=1, legs_y=9, jaw=4,
                  body=[".............Q", "..NN........QP", ".NeWQQQQQQ.QPp", "nNNNQkkQkQQPPp", ".NNNQQkQQkQPp", "nNeWPQPPQPPp", "..NNpPpPpPp"],
                  reared_y=0, reared_top=[(0, -1, ["....o|"]), (0, 0, [".......o|"])],
                  reared=["..NN", ".NeWQQ.......Q", "nNNNQkQQQQ..QP", ".NNNQQkQkQ.QPp", "nNeWPQkQQkQPPp", "..NNpPPPQPQPp", "......pPpPPp", "..........p"]),
    "card": dict(at=(1, 18), top=[(0, 0, ["....o|.o|.o|"])], body_y=2, legs_y=11, jaw=5,
                 body=["....QQQQQPP", "....QRRRRRPp", ".NeWQQQkQQPPp", "nNNNQkkkQkQPp", "..NNQQkQQkQPp", "nNNNQQQkkQPpp", ".NeWPQPQPPpp", "....PPpPppp"],
                 reared_y=0, reared_top=[(0, -2, ["....o|"]), (0, -1, [".......o|"]), (0, 1, ["..........o|"])],
                 reared=["....QQ", "....QRQQQP", ".NeWQQRRRRP", "nNNNQkQkQQPp", "..NNQQkkQkPPp", "nNNNQQkQQkQPp", ".NeWPQQkkQQPp", "....PPPQPPPpp",
                         "......pPpppp", "..........p"]),
    "corner": dict(at=(17, 17), top=[(0, 0, ["......o|"])], body_y=1, legs_y=10, jaw=5,
                   body=["........QQ", "....QQQQPPp", "...QQkQQPpK", ".NeWQQQkQPPK", "nNNNQkQQQQPp", "..NNQQQkkQQPp", "nNNNQQQQQQkPP", ".NeWPPPPPPPPp"],
                   reared_y=0, reared_top=[(0, -1, ["....o|"])],
                   reared=["....QQ..QQ", "...QQkQQPP", ".NeWQQQQPpp", "nNNNQkQkQPK", "..NNQQQQQQPK", "nNNNQQQkkQPp", ".NeWPPQQQQQPp", "......PPPPkPP",
                           "..........PPp"]),
}
TOP_FLICK = {"label": [(0, 0, ["....|o.o|"])], "card": [(0, 0, ["....o|.|o.o|"])], "corner": [(0, 0, ["......|o"])]}
# the three near legs: a pale pixel against the body and a dark one bending off it, four steps of the scuttle
LEGS = {
    "a": ["....o|.o|.o|", "....o..o..o"],
    "b": ["....|o.|o.|o", ".....o..o..o"],
    "c": ["....o|.|o.o|", "....o...o.o"],
    "d": ["....|o.o|.|o", ".....o.o...o"],
}
LEGS_REARED = ["....o|", "....o..o|", ".......o..o|", "..........o"]
# on its back: the inky underside, legs in the air, the scrap squashed under it
BELLY = ["..NN.bbbbbb", ".NeWNnNNnNNN", "nNNNNnNNnNNNn", ".NNNNnNNnNNNP", "nNeWQQnQQnPPp", "..NNQPPpPpPp"]
LEGS_UP = [["....o..o..o", "....o|.o|.o|"], [".....o..o..o", "....|o.|o.|o"]]
EYES = {"open": "eW", "shut": "vv", "lit": "Xe", "gone": "Gg"}
TICKS = ["!", ".", ".", ".", "!"]                                         # the snap of its jaws
POP = ["..:..", ":.;.:", ".;;;.", ":.;.:", "..:.."]
BIT_A = ["Q", "P"]
BIT_B = ["QP"]
# what each one pops into: a glyph-like stroke, no letter of any real alphabet
GLYPHS = {"label": ["QQQQQ", ".....", ".QQP.", "Q...P", ".PPP."], "card": ["Q...Q", "QQ.QP", ".QPP.", "..P..", ".PP.."],
          "corner": ["QQ.QQ", "..Q..", ".QPP.", "Q...P"]}
GLYPHS_FLAT = {"label": ["QQ.QQP", "QQ.P.P"], "card": ["Q.QQ.P", ".QP.PP"], "corner": ["Q.QQ.", ".QPPP"]}


def eyed(rows, eyes):
    return [r.replace("eW", EYES[eyes]) for r in rows]


def mite(kind, dx=0, dy=0, legs="a", top=None, eyes="open", pose="flat", ticks=False):
    m = MITES[kind]
    x, y = m["at"][0] + dx, m["at"][1] + dy
    parts = []
    if pose == "flat":
        parts += [(f"{kind}_far_legs", x + a, y + b, rows) for a, b, rows in (top or m["top"])]
        parts.append((f"{kind}_body", x, y + m["body_y"], eyed(m["body"], eyes)))
        parts.append((f"{kind}_legs", x, y + m["legs_y"], LEGS[legs]))
    elif pose == "reared":
        parts += [(f"{kind}_far_legs", x + a, y + b, rows) for a, b, rows in m["reared_top"]]
        parts.append((f"{kind}_body", x, y + m["reared_y"], eyed(m["reared"], eyes)))
        parts.append((f"{kind}_legs", x, y + m["legs_y"] - 2, LEGS_REARED))
    elif pose in ("back", "back2"):
        parts.append((f"{kind}_legs_up", x, y + m["body_y"] - 1, LEGS_UP[pose == "back2"]))
        parts.append((f"{kind}_belly", x, y + m["body_y"] + 2, eyed(BELLY, eyes)))
    if ticks:
        parts.append((f"{kind}_snap", x - 1, y + (m["jaw"] if pose == "flat" else m["jaw"] - 2) - 1, TICKS))
    return parts


def pop(kind):
    x, y = MITES[kind]["at"]
    return [(f"{kind}_pop", x + 4, y + 3, POP), (f"{kind}_bit", x + 1, y + 2, BIT_A), (f"{kind}_bit", x + 10, y + 1, BIT_B),
            (f"{kind}_bit", x + 11, y + 8, BIT_A)]


def glyph(kind, stage):
    x, y = MITES[kind]["at"]
    m = MITES[kind]
    if stage == 0:                                                       # in the air where the mite was
        return [(f"{kind}_glyph", x + 4, y + 3, GLYPHS[kind])]
    if stage == 1:                                                       # landed, standing
        return [(f"{kind}_glyph", x + 4, y + m["legs_y"] + 2 - len(GLYPHS[kind]), GLYPHS[kind])]
    return [(f"{kind}_glyph", x + 4, y + m["legs_y"], GLYPHS_FLAT[kind])]  # fallen flat


FRAMES = {
    # twitching, each on its own beat: a far leg flicks, a middle leg lifts, an eye shuts
    "idle": [
        mite("label") + mite("card") + mite("corner"),
        mite("label", top=TOP_FLICK["label"], legs="c") + mite("card") + mite("corner", eyes="shut"),
        mite("label") + mite("card", top=TOP_FLICK["card"], legs="c") + mite("corner"),
        mite("label", eyes="shut") + mite("card") + mite("corner", top=TOP_FLICK["corner"], legs="c"),
    ],
    # a fast skitter: three legs each, never in step with its neighbours
    "move": [
        mite("label", legs="a") + mite("card", legs="c") + mite("corner", legs="b"),
        mite("label", legs="c", top=TOP_FLICK["label"]) + mite("card", legs="b") + mite("corner", legs="d", top=TOP_FLICK["corner"]),
        mite("label", legs="b") + mite("card", legs="d", top=TOP_FLICK["card"]) + mite("corner", legs="a"),
        mite("label", legs="d", top=TOP_FLICK["label"]) + mite("card", legs="a") + mite("corner", legs="c", top=TOP_FLICK["corner"]),
    ],
    # 0.3 s of warning: they rear up one after another, the front one first, eyes flaring
    "warn": [
        mite("label") + mite("card", pose="reared") + mite("corner", eyes="lit"),
        mite("label", eyes="lit") + mite("card", pose="reared", eyes="lit") + mite("corner", pose="reared", eyes="lit"),
        mite("label", pose="reared", eyes="lit") + mite("card", dy=-1, pose="reared", eyes="lit") + mite("corner", dy=-1, pose="reared", eyes="lit"),
    ],
    # a nip: each drops from its rear and snaps forward in turn
    "attack": [
        mite("label", pose="reared", eyes="lit") + mite("card", dx=1, eyes="lit", ticks=True) + mite("corner", pose="reared", eyes="lit"),
        mite("label", pose="reared", eyes="lit") + mite("card", dx=2, legs="b") + mite("corner", dx=-2, eyes="lit", legs="c", ticks=True),
        mite("label", dx=-2, eyes="lit", legs="b", ticks=True) + mite("card", dx=1, legs="c") + mite("corner", dx=-1, legs="b"),
        mite("label", dx=-1, legs="d") + mite("card") + mite("corner"),
    ],
    # hit: they are flipped onto their backs, legs in the air
    "hurt": [
        mite("label", dy=-1, eyes="shut") + mite("card", dy=-3, pose="back") + mite("corner", dy=-2, pose="back"),
        mite("label", dy=-2, pose="back") + mite("card", pose="back2") + mite("corner", pose="back2"),
    ],
    # beaten: the violet leaves their eyes and each pops into one loose glyph, one after another
    "leave": [
        mite("label", eyes="gone") + mite("card", eyes="gone") + mite("corner", eyes="gone"),
        pop("label") + mite("card", eyes="gone") + mite("corner", pose="reared", eyes="gone"),
        glyph("label", 0) + mite("card", pose="reared", eyes="gone") + pop("corner"),
        glyph("label", 1) + pop("card") + glyph("corner", 0),
        glyph("label", 2) + glyph("card", 1) + glyph("corner", 1),
    ],
}

if __name__ == "__main__":
    for anim, frames in FRAMES.items():
        for i, parts in enumerate(frames, 1):
            out = [f"# Index mites, {anim} {i} (32x32; the front mite's feet on row 30)", "SIZE 32 32"]
            for name, x, y, rows in parts:
                out += [f"PART {name} {x} {y}"] + rows + ["END"]
            (HERE / f"index_mites_{anim}_{i}.src.txt").write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
    print(sum(len(f) for f in FRAMES.values()), "frames")
