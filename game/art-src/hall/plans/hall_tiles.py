"""The championship hall's ground, redrawn to game/ART-STYLE.md (the owner, 2026-11-29: "I feel like this needs to get
redrawn"): the grey flagstone floor (stone_floor, stone_floor_fill), the sandstone wall (hall_wall, hall_wall_fill) and
the red carpet (carpet, carpet_fill). Method B: these plans are written to pictures and imported into Aseprite.

The tiles keep their exact shapes. Each sheet is the dual grid's 16 corner pieces (or the fill strip) and every piece's
outline, transparent parts and wall face stay where they were (read from the sheets as they were before the redraw,
commit 3f70867eb), so the battle maps and the hall join up exactly as before. What changes is the surface, typed here by
hand:
  - the floor: each 8 x 8 flag a hand-typed texture (a lit top and left, flecks, a shaded foot and right side, a dark
    joint), in three tones of the hall's grey (the same grey as the champion stand's top), cracks, chips and moss in
    the worn fills, an iron grate in one;
  - the wall: the coping slabs flecked (they were flat), the face's band and ashlar specked, in the stand's sandstone;
  - the carpet: a woven pile with a small lozenge in each square, its gold border lit on the top and left.
    .venv/Scripts/python game/art-src/hall/plans/hall_tiles.py
"""
import subprocess
from io import BytesIO
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
BEFORE = "3f70867eb"   # the sheets' shapes come from here

GREY = "#202026 #303037 #414148 #54545b #68686e #7d7d82 #959598 #aeacaa #c8c4bc".split()          # 1..9
SAND = "#2c2420 #42382f #504538 #685a48 #807058 #98876c #ae9d80 #c4b496 #dcd0ba #ece4d2 #f8f4e8".split()  # A..K
CLOTH = "#1a0410 #300818 #4c0c1e #6c1424 #8c1c2a #ac2a30 #c8443a #de6a50".split()                  # j..q
GOLD = "#5e3a0e #8a5c16 #b48420 #d8aa30 #f0cc4a #fce47c #fff6c0".split()                           # s..y
MOSS = ["#24442a", "#33602e", "#4c7a36"]


def old(name):
    data = subprocess.run(["git", "show", f"{BEFORE}:web/game-art/battle/terrain/{name}.png"], cwd=ROOT,
                          capture_output=True, check=True).stdout
    return Image.open(BytesIO(data)).convert("RGBA")


def hx(p):
    return "#%02x%02x%02x" % p[:3]


# ---------------------------------------------------------------- the floor's flags (8 x 8, typed by hand)
# relative to the flag's tone: H two lighter, L one lighter, b body, l fleck lighter, d fleck darker, s one darker
# (its foot and right side), k two darker; j the joint (darkest), J the joint a step lighter
FLAGS = [
    ["HLLLLLbj", "Lbdblbsj", "Lbbbbdsj", "Llbdbbsj", "Lbbbbbsj", "Ldbblbsj", "bssdsssj", "jjjJjjjj"],
    ["HLLLLlbj", "Lbbldbsj", "Ldbbbbsj", "Lbblbdsj", "Lbdbbbsj", "Lbbbdbsj", "bsssssdj", "jjjjjJjj"],
    ["HLLlLLbj", "Lbdbbbsj", "Lbbbldsj", "Lblbbbsj", "Ldbbdbsj", "Lbbbbbsj", "bsdssssj", "jJjjjjjj"],
    ["HLLLLLbj", "Llbbdbsj", "Lbdbbbsj", "Lbbblbsj", "Lbbdbbsj", "Ldbbblsj", "bssssdsj", "jjjjJjjj"],
]
REL = {"H": 2, "L": 1, "b": 0, "l": 1, "d": -1, "s": -1, "k": -2}


def flag_px(x, y, tone, variant):
    ch = FLAGS[variant][y % 8][x % 8]
    if ch in "jJ":
        return GREY[0] if ch == "j" else GREY[1]
    return GREY[max(0, min(8, tone + REL[ch]))]


def tone_of(qx, qy, salt=0):
    """The tone of the flag in quadrant (qx, qy): mostly the middle grey, now and then a darker or a paler one
    (a hand-picked pattern, so neighbours differ)."""
    return [4, 4, 4, 3, 4, 4, 5, 4, 4, 4, 3, 4, 4, 5, 4, 4][(qx * 5 + qy * 7 + salt) % 16]


def floor_sheet(name, details=None):
    src = old(name)
    w, h = src.size
    out = Image.new("RGBA", (w, h))
    for y in range(h):
        for x in range(w):
            p = src.getpixel((x, y))
            if p[3] == 0:
                continue
            if hx(p) == "#202026":
                out.putpixel((x, y), Image.new("RGBA", (1, 1), GREY[0]).getpixel((0, 0)))
                continue
            qx, qy = x // 8, y // 8
            col = flag_px(x, y, tone_of(qx, qy), (qx * 3 + qy) % 4)
            out.putpixel((x, y), Image.new("RGBA", (1, 1), col).getpixel((0, 0)))
    if details:
        details(out)
    return out


def put(img, x, y, col):
    img.putpixel((x, y), Image.new("RGBA", (1, 1), col).getpixel((0, 0)))


def stamp(img, x0, y0, rows, pal):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ".":
                put(img, x0 + i, y0 + j, pal[ch])


FLOOR_DETAILS = [  # (fill tile, x, y, rows): the worn group (4-7) and the mossy group (8-11), typed by hand
    (4, 2, 2, ["c..", ".c.", ".cc", "..c"]),                 # a crack across a flag
    (5, 9, 9, ["c.", "cc", ".c"]),                           # a short crack
    (5, 1, 10, ["l"]),                                       # a chipped corner (pale)
    (6, 10, 2, ["..c", ".c.", "c..", "c.."]),
    (7, 3, 11, ["cc.", "..c"]),
    (8, 6, 3, ["m", "M", "m"]), (8, 7, 6, ["mM"]),          # moss in the joints
    (9, 0, 7, ["mMm"]), (9, 14, 14, ["M", "m"]),
    (10, 4, 4, ["gGGg", "G11G", "G11G", "gGGg"]),            # an iron grate
    (11, 7, 1, ["m", "M"]), (11, 9, 15, ["mMm"]), (11, 2, 9, ["c.", ".c"]),
]
DETAIL_PAL = {"c": GREY[1], "l": GREY[7], "m": MOSS[1], "M": MOSS[2], "g": GREY[2], "G": GREY[1], "1": "#131317"}


def floor_fill_details(img):
    for tile, x, y, rows in FLOOR_DETAILS:
        stamp(img, tile * 16 + x, y, rows, DETAIL_PAL)


# ---------------------------------------------------------------- the wall
SLABS = [  # the coping's slabs, relative: b body, l lighter, d darker (8 x 8; their lit and shaded edges and joints are
    # kept from the old shape), two textures and a tone for each slab, so neighbours differ
    ["bbbbbbbb", "blbdbbdb", "bbdblbbb", "bdbbbdlb", "blbdbbbb", "bbbblbdb", "bdblbbbb", "bbbbbbbb"],
    ["bbbbbbbb", "bbdbblbb", "bldbbbdb", "bbbblbbb", "bdbbdbbl", "bbldbbbb", "bbbbbdlb", "bbbbbbbb"],
]
SLAB_TONE = [5, 5, 4, 5, 6, 5, 5, 4, 5, 5, 6, 5, 4, 5]
WALL_ROLE = {  # what each old colour was, and its new colour (or "slab": the slab texture)
    "#ae9d80": "lit", "#98876c": "slab", "#807058": "shade", "#504538": "joint", "#685a48": "shade2", "#383029": "deep",
    "#2c2420": "deepest", "#c4b496": "nose", "#ece4d2": "dentil", "#dcd0ba": "ashlar_lit", "#f8f4e8": "ashlar_top",
    "#5c5044": "gap", "#948470": "band_shade", "#786a5a": "plinth", "#ae9e88": "ashlar_joint", "#c6b8a0": "ashlar",
    "#42382f": "plinth_dark",
}
FIXED = {"lit": SAND[6], "shade": SAND[4], "joint": SAND[2], "shade2": SAND[3], "deep": SAND[1], "deepest": SAND[0],
         "nose": SAND[7], "dentil": SAND[9], "gap": SAND[2], "band_shade": SAND[4], "plinth": SAND[3],
         "plinth_dark": SAND[1], "ashlar_joint": SAND[5]}
ASHLAR_SPECK = ["..d...l.", "....d...", ".l....d.", "...d....", "d....l..", "..l...d.", "......d.", ".d..l..."]


def wall_px(role, x, y):
    if role == "slab":
        sx, sy = x // 8, y // 8
        ch = SLABS[(sx + sy) % 2][y % 8][x % 8]
        tone = SLAB_TONE[(sx * 3 + sy * 5) % len(SLAB_TONE)]
        return SAND[tone + {"b": 0, "l": 1, "d": -1}[ch]]
    if role in ("ashlar", "ashlar_lit", "ashlar_top"):
        base = {"ashlar": 7, "ashlar_lit": 8, "ashlar_top": 9}[role]
        s = ASHLAR_SPECK[y % 8][x % 8]
        return SAND[base + (1 if s == "l" and base < 10 else -1 if s == "d" else 0)]
    if role == "dentil":
        return SAND[9] if (x + y) % 5 else SAND[8]
    return FIXED[role]


def wall_sheet(name):
    src = old(name)
    w, h = src.size
    out = Image.new("RGBA", (w, h))
    for y in range(h):
        for x in range(w):
            p = src.getpixel((x, y))
            if p[3] == 0:
                continue
            if p[3] < 255 or hx(p) == "#120c18":     # the outline and the see-through shadow under the face stay
                out.putpixel((x, y), p)
                continue
            put(out, x, y, wall_px(WALL_ROLE[hx(p)], x, y))
    return out


# ---------------------------------------------------------------- the carpet
PILE = [  # the woven pile, 8 x 8, with a small lozenge (CLOTH letters: m n o p q)
    "onooonoo",
    "oonpnooo",
    "onpqpnoo",
    "oonpnono",
    "onooonoo",
    "oooonoon",
    "noonoooo",
    "ooonooon",
]
CARPET_ROLE = {"#a82a32": "pile", "#8e1e2c": "pile", "#d85a4a": "pile", "#c03c3a": "pile", "#3a0a16": "line",
               "#5e3a0e": "outer_dark", "#8a5c16": "outer_lit", "#fce47c": "gold_lit", "#f0cc4a": "gold_shade",
               "#d8aa30": "gold_dot"}


def carpet_px(role, x, y):
    c = dict(zip("jklmnopq", CLOTH))
    if role == "pile":
        return c[PILE[y % 8][x % 8]]
    if role == "line":
        return CLOTH[2] if (x + y) % 4 else CLOTH[1]
    if role == "outer_dark":
        return GOLD[0]
    if role == "outer_lit":
        return GOLD[1] if (x + y) % 5 else GOLD[2]
    if role == "gold_lit":
        return GOLD[5] if (x + y) % 3 else GOLD[4]
    if role == "gold_shade":
        return GOLD[3] if (x + y) % 3 else GOLD[2]
    return GOLD[2]


def carpet_sheet(name):
    src = old(name)
    w, h = src.size
    out = Image.new("RGBA", (w, h))
    for y in range(h):
        for x in range(w):
            p = src.getpixel((x, y))
            if p[3] == 0:
                continue
            put(out, x, y, carpet_px(CARPET_ROLE[hx(p)], x, y))
    return out


def write_plan(img, name):
    """The picture as a plan text (SIZE, letter=#colour, rows), the form every hand plan here takes."""
    w, h = img.size
    cols, rows = {}, []
    letters = iter("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<>?@[]^_{|}~")
    for y in range(h):
        r = ""
        for x in range(w):
            p = img.getpixel((x, y))
            if p[3] == 0:
                r += "."
                continue
            k = "#%02x%02x%02x" % p[:3] + ("" if p[3] == 255 else "%02x" % p[3])
            if k not in cols:
                cols[k] = next(letters)
            r += cols[k]
        rows.append(r)
    lines = [f"# {name} (planned in game/art-src/hall/plans/hall_tiles.py)", f"SIZE {w} {h}"]
    lines += [f"{v}={k}" for k, v in cols.items()] + rows
    (HERE / f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    print("wrote", name, w, "x", h, len(cols), "colours")


if __name__ == "__main__":
    write_plan(floor_sheet("stone_floor"), "stone_floor")
    write_plan(floor_sheet("stone_floor_fill", floor_fill_details), "stone_floor_fill")
    write_plan(wall_sheet("hall_wall"), "hall_wall")
    write_plan(wall_sheet("hall_wall_fill"), "hall_wall_fill")
    write_plan(carpet_sheet("carpet"), "carpet")
    write_plan(carpet_sheet("carpet_fill"), "carpet_fill")
