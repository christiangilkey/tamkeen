"""The Echo Shell, tiers 1-3 (32 x 32, 32 x 32, 48 x 48), redrawn by hand to game/ART-STYLE.md: a ribbed scallop shell
(a SHELL ramp from violet-brown to warm cream: each rib a lit crest beside a shaded groove, the left of the fan lit, the
right in shade, darker towards the hinge) sitting on a stone slab (ROCK: a lit top face, a shaded front). Tier 2 adds a
plank post with a crossbar and two iron wind chimes (IRON tubes, lit on the left); tier 3 stands the shell under a
frame: two plank posts on a wide slab, a tiled beam (ROOF) with five chimes, a pool of water (SHALLOW) at the shell's
foot. One #120c18 outline round the outside only, the see-through ground shadow to the lower right. Every row is typed
here by hand: a shell row is a typed rib row cut to the typed width of the fan at that height.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "farm" / "plans"))
from v2grid import Grid, OUTLINE, SHADOW  # noqa: E402

PAL = {"O": OUTLINE, "S": SHADOW,
       "p": "#3a1e2a", "q": "#6a3440", "r": "#9a5254", "s": "#c07a78", "t": "#e0a08a", "u": "#f0b8a8", "v": "#fbe8e0",
       "1": "#16111e", "2": "#241c2c", "3": "#342a3c", "4": "#463a4e", "5": "#5a4c60", "6": "#706070", "7": "#8a7a86",
       "8": "#a8989e", "9": "#c8b8b4",
       "A": "#2e1c14", "B": "#46291a", "C": "#5e3a22", "D": "#7a4e2c", "E": "#966636", "F": "#b28048", "G": "#cc9e62",
       "i": "#3e3e4e", "j": "#727282", "k": "#9496a2", "l": "#bcbec6", "m": "#e4e6ea",
       "w": "#3e1414", "x": "#5c1e18", "y": "#7c2c1e", "z": "#9a3e26", "W": "#b45430", "X": "#cc6e40", "Y": "#e08e58",
       "a": "#134060", "b": "#1f7290", "c": "#2a8ca2", "d": "#44a8b4", "e": "#72c6c6", "f": "#b4e6de",
       "K": "#246236", "M": "#469644", "N": "#66b04e", "P": "#92ca62"}


def fan(width, inner_rows):
    """A shell `width` wide: each typed row of its inside centred between the outline (the fan widening as it comes
    down), a cap of outline over the top. No outline under it: it sits on its slab."""
    first = inner_rows[0]
    pad = (width - len(first)) // 2
    out = ["." * pad + "O" * len(first) + "." * (width - pad - len(first))]
    for r in inner_rows:
        pad = (width - len(r) - 2) // 2
        out.append("." * pad + "O" + r + "O" + "." * (width - pad - len(r) - 2))
    return out


def ribs(spaced):
    """A typed row written with spaces between the pixels (easier to line up by eye)."""
    return "".join(spaced.split())


# the small shell (21 wide, interior 19): ribs fanning out from the hinge at the bottom middle, each a lit crest
# (v, u, t) beside a shaded groove (t, s, r); the left of the fan lit, the right in shade, darker towards the hinge
SHELL_S = fan(21, [ribs(r) for r in [
    "t s v v u s r",
    "v u s s v v u s s t t",
    "v u v t s u v u s s t u t",
    "t t v u s t s u s r s t t r r",
    "v t s t u u s s u s r t t r q r s",
    "v u t s u v s s u s s t t r r t s",
    "v v u v t s u u s u s t t r r t s t s",
    "t s u v u s s u s t s t r r t s t q r",
    "s r s r u t r t r t r s q s s q r q p",
    "s r q r q r s q s t s q r q p q p q r",
]])

SLAB_S = [  # 21 x 7: its top outline is under the shell
    "OOOOOOOOOOOOOOOOOOOOO",
    "O9989898878887767676O",
    "O8898787877676766565O",
    "O6676656556545443433O",
    "O5667565545444343332O",
    "O6556545454434433232O",
    ".OOOOOOOOOOOOOOOOOOO.",
]
TUFT = ["P.", "NM", "KS"]

for part in (SHELL_S, SLAB_S):
    assert len({len(r) for r in part}) == 1, [len(r) for r in part]


def plant(t, x0, y0, part):
    """A tuft: its 1 px shadow only falls on the grass."""
    for j, row in enumerate(part):
        for i, ch in enumerate(row):
            if ch == "S" and t.g[y0 + j][x0 + i] != ".":
                continue
            t.put(x0 + i, y0 + j, ch)


def seam(t, y, shade, xs=None):
    """Where a part hangs from or stands on another along row y, the outline between them becomes the upper part's
    deep shade (a step in shade, no dark line inside the silhouette)."""
    for x in (xs if xs is not None else range(1, t.w - 1)):
        if t.g[y][x] == "O" and t.g[y - 1][x] not in ".O" and t.g[y + 1][x] not in ".OS":
            t.put(x, y, shade)


def shell_on_slab(t, x0, y_top):
    """The small shell on its slab, the slab's bottom outline at y_top + 16."""
    t.rows(x0, y_top + 10, SLAB_S)
    t.rows(x0, y_top, SHELL_S)
    for y in range(y_top + 12, y_top + 17):  # the ground shadow to the lower right
        plant(t, x0 + 21, y, ["S"])
        if y >= y_top + 14:
            plant(t, x0 + 22, y, ["S"])


# ---------------------------------------------------------------- tier 1: the shell on its slab
t = Grid(32, 32, PAL)
shell_on_slab(t, 5, 15)
plant(t, 2, 29, TUFT)
t.write("echo_shell_1_v2", HERE)

# ---------------------------------------------------------------- tier 2: and a post with two wind chimes
t = Grid(32, 32, PAL)
t.rows(12, 1, [  # the crossbar (x 12-28) and the post (x 23-27) down to the ground
    "OOOOOOOOOOOOOOOOO",
    "OGGFGFFGFFEFFEFEO",
    "OEDEEDDCDCDCDCCBO",
    "OOOOOOOOOOOEDCOOO",
])
POST = ["EDC", "FDC", "EDB", "EEC", "FDC", "EDC", "EDB", "FEC", "EDC", "EDB", "FDC", "EEC", "EDC", "FDB",
        "EDC", "EEC", "FDC", "EDB", "EDC", "FDC", "EEB", "EDC", "DCB", "DCB", "DCA", "CBA"]
for j, r in enumerate(POST):
    t.rows(23, 5 + j, ["O" + r + "O"])
t.rows(23, 31, ["OOOOO"])
t.rows(13, 4, ["OlkO", "OmjO", "OlkO", "OljO", "OlkO", "OkjO", "OkiO", "OOOO"])               # a short chime
t.rows(18, 4, ["OlkO", "OljO", "OmkO", "OlkO", "OljO", "OkjO", "OlkO", "OkiO", "OjiO", "OOOO"])  # a long one
seam(t, 4, "B")
shell_on_slab(t, 1, 15)
for y in range(26, 32):  # the post's shadow
    plant(t, 28, y, ["S"])
    if y >= 28:
        plant(t, 29, y, ["S"])
plant(t, 29, 29, TUFT)
t.write("echo_shell_2_v2", HERE)

# ---------------------------------------------------------------- tier 3: under a frame of chimes, water at its foot
t = Grid(48, 48, PAL)
t.rows(1, 0, [  # the tiled beam, 46 wide, lit on the left
    "." + "O" * 44 + ".",
    "O" + "YXYXYYXYXXW" + "XYXWXYXXWXW" + "XWXXWXWWXWz" + "WXWzWWzWzWz" + "O",
    "O" + "XWXWXXWXWWz" + "WXWzWXWWzWz" + "WzWWzWzzWzy" + "zWzyzzyzyzy" + "O",
    "O" + "zyzyzzyzyyx" + "yzyxyzyyxyx" + "yxyyxyxxyxw" + "xyxwxxwxwxw" + "O",
    "." + "O" * 44 + ".",
])
POST_L = ["EDC", "FDC", "EDB", "EEC", "FDC", "EDC", "EDB", "FEC", "EDC", "EDB", "FDC", "EEC", "EDC", "FDB",
          "EDC", "EEC", "FDC", "EDB", "EDC", "FDC", "EEB", "EDC", "EDB", "FDC", "EDC", "EEC", "EDB", "FDC",
          "EDC", "EDB", "DCB", "DCB", "DCA", "CBA", "CBA", "CBA", "CBA", "CBA"]
POST_R = ["DCB", "EDB", "DCA", "DCB", "EDB", "DDB", "DCA", "EDB", "DCB", "DCA", "EDB", "DDB", "DCB", "EDA",
          "DCB", "DDB", "EDB", "DCA", "DCB", "EDB", "DDA", "DCB", "DCA", "EDB", "DCB", "DDB", "DCA", "EDB",
          "DCB", "DCA", "CBA", "CBA", "CBA", "CBA", "CBA", "CBA", "CBA", "CBA"]
for j in range(38):
    t.rows(4, 5 + j, ["O" + POST_L[j] + "O"])
    t.rows(39, 5 + j, ["O" + POST_R[j] + "O"])
CHIMES = [(13, 9), (18, 11), (23, 13), (28, 11), (33, 9)]  # (left x, length)
TUBE = ["OlkO", "OmjO", "OlkO", "OljO", "OlkO", "OmkO", "OlkO", "OljO", "OlkO", "OkjO", "OlkO", "OkjO", "OkiO"]
for x, n in CHIMES:
    t.rows(x, 5, TUBE[:n - 2] + ["OjiO", "OOOO"])
SLAB_L = [  # 44 x 7, x 2-45: the posts stand on its top face, the shell sits on it
    "O" * 44,
    "O" + "99898988788877" + "89878887787767" + "78776766656565" + "O",
    "O" + "88987878776766" + "88787877676766" + "76766656555454" + "O",
    "O" + "66766565565454" + "56766556554544" + "54454434433332" + "O",
    "O" + "56675655454443" + "56655654544434" + "44344343332322" + "O",
    "O" + "65565454544344" + "65545454434433" + "43433332322322" + "O",
    "." + "O" * 42 + ".",
]
assert len({len(r) for r in SLAB_L}) == 1, [len(r) for r in SLAB_L]
t.rows(2, 41, SLAB_L)
SHELL_L = fan(27, [ribs(r) for r in [  # the big shell (27 wide, interior 25), drawn as the small one
    "v v u t s s u u t",
    "t t v u v s t s u v u r r",
    "v u t s t u v s s r u u s r r t t",
    "v v u t s s u u s r s u t s r r t s t",
    "t v u v u s s u v s r s u t s r t s t t r",
    "t s t v u v s t s u u s u t r s r t s t r q r",
    "t s t s v u u s s u v s u t s r t t s r q r q",
    "v u v t s t u u s s u u s u t r s t s r q r s t s",
    "v v u v t s t u u s s u s t r r t s r q r s t s s",
    "s u t u t u s r t t r t r t r s s q r s r s s r q",
    "r s r s t u t r s t r t r s q s q r s r s q r q p",
    "r q r q r q s s q r s q r q r q p r r p q p q p q",
]])
assert len({len(r) for r in SHELL_L}) == 1, [len(r) for r in SHELL_L]
t.rows(10, 29, SHELL_L)
seam(t, 4, "w")
seam(t, 41, "A", list(range(5, 8)) + list(range(40, 43)))
# the pool at the shell's foot, on the slab's top face (lit on its far bank, a pale glint)
t.rows(12, 42, ["bcdcdedcdcdcbcbcbcbaba", "abcbcdcfcbcbabababaaba"])
for y in range(43, 48):  # the ground shadow
    plant(t, 46, y, ["S"])
    if y >= 45:
        plant(t, 47, y, ["S"])
plant(t, 0, 45, TUFT)
t.write("echo_shell_3_v2", HERE)
