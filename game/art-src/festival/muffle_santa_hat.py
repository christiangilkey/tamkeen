"""The Muffles' Santa hats for the Christmas days: web/game-art/festival/muffle_santa_hat.png, 680 x 40, one 40 x 40 frame for
each of the 17 frames of a villager's strip (muffles.js POSE), laid over the villager exactly where its frame is drawn.

A Muffle's hood fills the top of its frame, so the hat is the hood made over: the crown red (lit from the top left),
a band of white fur across the brow just above the face, the hood's tail red and its gold pom-pom a white one. Two
hats are typed by hand below, seen from the front (also from behind: the hood is the same shape) and from the side
(facing left, the tail behind); FRAMES says which each frame wears and how far up or down that frame's head is. A pixel
is only laid where the villager's own hood or pom-pom is (so an arm raised in the dance stays in front of the hat):
that is checked against muffle/villager1.png here. Colours from Resurrect 64.
"""
from pathlib import Path
from PIL import Image

PAL = {"R": "#e83b3b", "r": "#ae2334", "D": "#6e2727", "L": "#f68181",   # red, lit to shaded
       "w": "#ffffff", "s": "#c7dcd0", "z": "#9babb2"}                   # fur and pom-pom
# y: (x of the first pixel, the pixels). "." leaves the villager as it is.
FRONT = {
    1: (25, "RR"),
    2: (23, "LRRRRrr"),
    3: (17, "LLLRRRRRRrrrrD"),
    4: (14, "LLLRRRRRRRRrr..rD"),
    5: (13, "LLRRRRRRRRRRrr...rD"),
    6: (12, "wwwwwwwwswwwssss..rD"),
    7: (11, "wwwswwwwwwswwwsssz..rD"),
    8: (11, "sszssszssszssszzzz..wws"),
    9: (31, "wwss"),
    10: (31, "wssz"),
    11: (32, "szz"),
}
SIDE = {
    1: (11, "RR"),
    2: (8, "RRLLRRR"),
    3: (7, "RrLLLRRRRRRRRrr"),
    4: (7, "Rr..LLRRRRRRRRRrr"),
    5: (6, "Rr.....LRRRRRRRRRrr"),
    6: (6, "Rr....wwwwswwwwssszz"),
    7: (5, "Rr....wwwswwwwwswwsszz"),
    8: (5, "ws...sszsssszsssszssszz"),
    9: (4, "wwss"),
    10: (4, "wssz"),
    11: (5, "sz"),
}
# Frame: (which hat, how many px the head is moved down from frame 0's / frame 3's).
FRAMES = {0: ("front", 0), 1: ("front", -1), 2: ("front", -1), 3: ("side", 0), 4: ("side", 0), 5: ("side", 0),
          6: ("front", 0), 7: ("front", -1), 8: ("front", -1), 9: ("front", 3), 10: ("front", 3),
          11: ("front", 0), 12: ("front", 0), 13: ("front", 0), 14: ("front", 0), 15: ("front", -2), 16: ("side", 0)}
HOOD_OR_POM = {"#5e4ea0", "#3e2e6e", "#b4a8ec", "#8a7ad0", "#7a6440", "#a8905e", "#c4ac78",   # hood, its badge
               "#ffe680", "#fff8c8", "#c08a28"}                                                # the gold pom-pom


def hex_of(p):
    return "#%02x%02x%02x" % p[:3]


def build(strip):
    hats = {"front": FRONT, "side": SIDE}
    out = Image.new("RGBA", (680, 40), (0, 0, 0, 0))
    laid = skipped = 0
    for f, (which, dy) in FRAMES.items():
        for y, (x0, run) in hats[which].items():
            for i, c in enumerate(run):
                if c == ".":
                    continue
                x, yy = x0 + i, y + dy
                if not 0 <= yy < 40:
                    continue
                under = strip.getpixel((40 * f + x, yy))
                if under[3] == 0 or hex_of(under) not in HOOD_OR_POM:
                    skipped += 1
                    continue
                h = PAL[c].lstrip("#")
                out.putpixel((40 * f + x, yy), tuple(int(h[k:k + 2], 16) for k in (0, 2, 4)) + (255,))
                laid += 1
    return out, laid, skipped


if __name__ == "__main__":
    here = Path(__file__).resolve().parents[3]
    strip = Image.open(here / "web/game-art/muffle/villager1.png").convert("RGBA")
    hat, laid, skipped = build(strip)
    plan = Path(__file__).parent / "plans" / "muffle_santa_hat.txt"
    keys = {v: k for k, v in PAL.items()}
    rows = []
    for y in range(40):
        rows.append("".join("." if hat.getpixel((x, y))[3] == 0 else keys["#%02x%02x%02x" % hat.getpixel((x, y))[:3]]
                            for x in range(680)))
    head = ["# The Muffles' Santa hats, 17 frames (planned by hand: game/art-src/festival/muffle_santa_hat.py)",
            "SIZE 680 40"] + [f"{k}={v}" for k, v in PAL.items()]
    plan.write_text("\n".join(head + rows) + "\n", encoding="utf-8", newline="\n")
    print(plan, "written:", laid, "pixels on the hood,", skipped, "left off (not hood)")
