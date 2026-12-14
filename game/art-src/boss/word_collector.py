"""The Word Collector (Adventure's final boss), look A: the scribe in a long coat.

A still at 128 px for the owner to approve before the idle/cast/hurt/flee strips. Facing left, light from the top
left, Resurrect 64 only, a 1 px #2e222f outline outside only. Writes plans/word_collector_still.txt and a preview.

    python word_collector.py [preview.png]
"""
import math
import os
import sys

from PIL import Image, ImageDraw

W = H = 128
HERE = os.path.dirname(os.path.abspath(__file__))
PLAN = os.path.join(HERE, "plans", "word_collector_still.txt")

OUT = "#2e222f"
COAT = ["#2e222f", "#323353", "#484a77", "#4d65b4"]          # ink-black coat: deep fold, body, lit, rim
LINING = ["#694f62", "#966c6c", "#ab947a"]                    # the coat's lining: shade, body, lit
LABEL = ["#9babb2", "#c7dcd0", "#ffffff"]                     # pinned paper labels
INKLINE = "#7f708a"                                           # his careful hand on the labels
PIN = "#b33831"
SKIN = ["#a24b6f", "#ed8099", "#fca790", "#fdcbb0"]
HAIR = ["#625565", "#7f708a", "#9babb2", "#c7dcd0"]
GOLD = ["#cd683d", "#f79617", "#f9c22b"]
LEATHER = ["#45293f", "#7a3045", "#9e4539"]
QUILL = ["#9babb2", "#c7dcd0", "#ffffff"]
CORK = ["#966c6c", "#ab947a"]
GLASS_RIM = "#c7dcd0"
JARS = {  # glow colours: deep, body, bright
    "teal": ["#0eaf9b", "#30e1b9", "#8ff8e2"],
    "rose": ["#cf657f", "#ed8099", "#eaaded"],
    "sun": ["#f79617", "#f9c22b", "#fbff86"],
    "lilac": ["#905ea9", "#a884f3", "#eaaded"],
    "sky": ["#4d9be6", "#8fd3ff", "#ffffff"],
}


def poly(points):
    """Cells inside a polygon (PIL fill, 1x)."""
    im = Image.new("1", (W, H), 0)
    ImageDraw.Draw(im).polygon(points, fill=1)
    return {(x, y) for y in range(H) for x in range(W) if im.getpixel((x, y))}


def ellipse(box):
    im = Image.new("1", (W, H), 0)
    ImageDraw.Draw(im).ellipse(box, fill=1)
    return {(x, y) for y in range(H) for x in range(W) if im.getpixel((x, y))}


def noise(x, y, s=0):
    v = math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453
    return v - math.floor(v)


# ---- shapes (x right, y down; he faces left) ----
COAT_BODY = poly([(52, 33), (64, 31), (76, 32), (82, 37), (85, 52), (88, 72), (92, 96), (98, 121), (93, 123),
                  (36, 123), (32, 121), (37, 98), (41, 74), (44, 52), (47, 38)])
OPENING = poly([(58, 37), (63, 37), (64, 66), (66, 92), (69, 122), (50, 122), (53, 94), (56, 66)])
COLLAR_BACK = poly([(67, 26), (72, 17), (79, 11), (80, 18), (79, 30), (76, 36), (68, 36)])
COLLAR_FRONT = poly([(50, 27), (53, 24), (57, 30), (60, 37), (49, 37), (48, 31)])
FACE = poly([(58, 13), (67, 12), (71, 16), (71, 24), (68, 29), (63, 31), (59, 30), (57, 27), (56, 23), (54, 22),
             (55, 20), (56, 16)])
HAIR_CAP = poly([(56, 14), (61, 9), (68, 8), (73, 11), (76, 17), (75, 27), (71, 28), (71, 17), (66, 13), (58, 15)])
SLEEVE_BACK = poly([(77, 35), (83, 38), (87, 50), (90, 64), (94, 76), (87, 79), (82, 71), (80, 57), (77, 45)])
SLEEVE_FRONT = poly([(49, 36), (53, 40), (51, 48), (46, 56), (41, 59), (35, 57), (33, 51), (35, 42), (37, 33),
                     (38, 31), (43, 31), (44, 34), (44, 42), (46, 39)])
HAND_FRONT = poly([(37, 27), (42, 26), (44, 30), (43, 34), (38, 35), (36, 32)])
HAND_BACK = poly([(86, 77), (91, 76), (93, 80), (91, 84), (87, 84), (85, 81)])
BELT = {(x, y) for x in range(40, 92) for y in (66, 67)}


HEAD_AT = (51, 7)
HEAD = [  # profile facing left: swept grey hair, spectacles, long nose, a sad mouth
    "........oooooo....",
    "......oodddddcoo..",
    ".....oddddccccbbo.",
    "....oddccccbbbbbbo",
    "....o4dccbbbbbbabo",
    "...o443cbbbbbaabbo",
    "...o4443cbbbaaabbo",
    "...o44433cbaaaabbo",
    "...oaaa3333aaaabbo",
    "..ogggg33333aaabbo",
    ".o4gLlgggggo2aabbo",
    "o44gllg333o21oabbo",
    "o433gg33332o12abo.",
    "o3333333332211abo.",
    ".o112333333222abo.",
    "..oo1333332222abo.",
    "...o33333322aabbo.",
    "...o1mm333222aabo.",
    "....o4333222aaabo.",
    ".....oo3322aabbo..",
    ".......oo222abo...",
]
HAND_F_AT = (34, 25)
HAND_F = [  # the front hand, a fist round the quill, ink on the knuckles
    "........",
    "..o3o...",
    ".o4433o.",
    "o44333io",
    "o43332io",
    ".o3322o.",
    "..o22o..",
]
HAND_B_AT = (88, 72)
HAND_B = [  # the back hand round the jar's far side
    "..oo..",
    ".o43o.",
    "i332o.",
    ".i32o.",
    "i322o.",
    ".o22o.",
    "..oo..",
]
KEY = {"o": OUT, "a": HAIR[0], "b": HAIR[1], "c": HAIR[2], "d": HAIR[3], "1": SKIN[0], "2": SKIN[1],
       "3": SKIN[2], "4": SKIN[3], "g": GOLD[2], "l": "#8ff8e2", "L": "#ffffff", "m": SKIN[0], "i": COAT[1]}


def stamp(g, rows, at):
    ox, oy = at
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                g[oy + y][ox + x] = KEY[ch]


def quill(g):
    """A long white quill raised up and to the left, the nib under his fingers."""
    tip, base = (24, 3), (40, 30)
    n = 40
    for i in range(n + 1):
        t = i / n
        x = tip[0] + (base[0] - tip[0]) * t
        y = tip[1] + (base[1] - tip[1]) * t
        half = 0 if t > 0.86 else (2.6 * math.sin(math.pi * min(1, t / 0.86)) ** 0.7)
        for k in range(-3, 4):
            if abs(k) <= half:
                px, py = int(round(x + k * 0.86)), int(round(y - k * 0.5))
                c = QUILL[1]
                if k < 0:
                    c = QUILL[2]
                if k > 1 or (k > 0 and (i % 7 == 3)):
                    c = QUILL[0]
                g[py][px] = c
        g[int(round(y))][int(round(x))] = QUILL[2] if t < 0.86 else QUILL[0]
    for (x, y) in ((41, 33), (42, 34), (42, 36)):  # the inked nib and a drop
        g[y][x] = COAT[1]


GLYPHS = {"a": ["##.", "#.#", "###"], "k": ["#..", "#.#", "##.", "#.#"], "w": ["#.#", "#.#", "###"],
          "o": [".#.", "#.#", ".#."], "r": ["##", "#.", "#."], "s": [".##", ".#.", "##."], "t": [".#.", "###", ".#."]}


def letters(g):
    """Loose letters drifting up and away to the right, fading as they go."""
    for (x, y, ch, ramp, step) in [(88, 44, "a", "lilac", 2), (95, 33, "k", "teal", 2), (101, 22, "o", "rose", 1),
                                   (108, 12, "s", "lilac", 1), (84, 24, "t", "sky", 2), (113, 30, "w", "teal", 0),
                                   (99, 52, "r", "rose", 1), (30, 70, "o", "sun", 1), (24, 84, "a", "lilac", 0),
                                   (100, 100, "s", "teal", 1), (106, 88, "t", "lilac", 0)]:
        for dy, row in enumerate(GLYPHS[ch]):
            for dx, c in enumerate(row):
                if c == "#" and g[y + dy][x + dx] is None:
                    g[y + dy][x + dx] = JARS[ramp][step]


def hem(g):
    """Ink soaks the hem: a darker band, drips, and letters peeling off it."""
    for x in range(30, 100):
        col = [y for y in range(H) if g[y][x] in COAT]
        if not col:
            continue
        bottom = max(col)
        band = 2 + int(noise(x, 3, 4) * 3)
        for y in range(bottom - band, bottom + 1):
            if g[y][x] in COAT and g[y][x] != COAT[3]:
                g[y][x] = COAT[0] if y > bottom - band + 1 else COAT[1]
    for x, n in ((40, 2), (57, 1), (74, 3), (88, 1)):  # drips below the hem
        col = [y for y in range(H) if g[y][x] is not None]
        for k in range(1, n + 1):
            g[max(col) + k][x] = COAT[0] if k < n else COAT[1]


def trim(g):
    """Brass buttons down the lapel, a stitched line above the hem, a pocket with a label poking out."""
    for y in (42, 50, 58, 76, 86, 96, 106):
        xs = [x for x in range(W) if (x, y) in OPENING]
        x = max(xs) + 2
        if (x, y) in COAT_BODY and (x, y + 1) in COAT_BODY:
            g[y][x], g[y + 1][x] = GOLD[2], GOLD[0]
    for x in range(34, 98):
        col = [y for y in range(H) if g[y][x] in COAT]
        if col and x % 3 != 0 and (x, max(col) - 6) not in OPENING and g[max(col) - 6][x] in COAT:
            g[max(col) - 6][x] = COAT[2] if g[max(col) - 6][x] != COAT[3] else COAT[3]
    for x in range(40, 49):  # pocket flap
        g[88][x] = COAT[2]
        g[89][x] = COAT[0]
    for x, y, c in ((43, 85, LABEL[1]), (44, 85, LABEL[1]), (45, 85, LABEL[0]), (43, 86, LABEL[2]),
                    (44, 86, INKLINE), (45, 86, LABEL[0]), (43, 87, LABEL[1]), (44, 87, LABEL[1]), (45, 87, LABEL[0])):
        g[y][x] = c


def tags(g):
    """A few labels on strings hang off the lapels' edge."""
    for (sx, sy, ln, flip) in ((55, 44, 4, -1), (65, 50, 3, 1), (54, 60, 5, -1)):
        x, y = sx, sy
        for k in range(ln):
            g[y + k][x + (flip if k == ln - 1 else 0)] = LABEL[0]
        tx, ty = x + flip * 2 - (2 if flip < 0 else 0), y + ln
        for dx in range(4):
            for dy in range(3):
                g[ty + dy][tx + dx] = LABEL[1] if dy < 2 else LABEL[0]
        g[ty][tx + 1] = LABEL[2]
        g[ty + 1][tx + 1] = INKLINE
        g[ty + 1][tx + 2] = INKLINE


SHOES = [  # two shoe tips pointing left, under the lining
    (52, 120, "......oooo...."),
    (52, 121, "...oooccbbo..."),
    (52, 122, ".oobbbbbbbaao.."),
]


def shoes():
    key = {"o": OUT, "a": "#2e222f", "b": "#3e3546", "c": "#7f708a"}
    for x0, y, row in SHOES:
        for dx, ch in enumerate(row):
            if ch != ".":
                yield x0 + dx - 2, y, key[ch]
    for x, y, ch in ((61, 121, "c"), (62, 121, "b"), (60, 122, "b"), (61, 122, "b"), (62, 122, "b"),
                     (63, 122, "a"), (59, 121, "o"), (60, 121, "o")):
        yield x, y, key[ch]


def build():
    g = [[None] * W for _ in range(H)]

    def put(cells, colour):
        for x, y in cells:
            if 0 <= x < W and 0 <= y < H:
                g[y][x] = colour

    def shade(cells, ramp, fold=None, edge_lit=True, lit=0.22, dark=0.78):
        """Light from the top left: lit along the top-left edge, darker towards the bottom right."""
        xs = [x for x, _ in cells]
        x0, x1 = min(xs), max(xs)
        for x, y in cells:
            t = (x - x0) / max(1, x1 - x0)
            i = 1
            wob = (noise(x // 3, y // 5, 2) - 0.5) * 0.06
            if t < lit + wob:
                i = 2
            if t > dark + wob:
                i = 0
            f = fold(x, y) if fold else 0
            if f == 1:
                i = max(0, i - 1)
            elif f == 2:
                i = min(len(ramp) - 2, i + 1)
            if edge_lit and (x - 1, y) not in cells and (x, y - 1) not in cells and i < len(ramp) - 1:
                i = len(ramp) - 1
            elif edge_lit and ((x - 1, y) not in cells or (x, y - 1) not in cells):
                i = min(len(ramp) - 1, i + 1)
            if (x + 1, y) not in cells or (x, y + 1) not in cells:
                i = max(0, i - 1)
            g[y][x] = ramp[i]

    def coat_fold(x, y):
        # long vertical folds that open towards the hem
        k = (y - 40) / 85.0
        for fx, top in ((48, 54), (73, 46), (80, 60), (69, 80)):
            cx = fx + (fx - 62) * k * 0.5
            if y > top and abs(x - cx) < 0.5 + k * 0.8:
                return 1
            if y > top + 3 and 0 <= cx - x < 1.6:
                return 2
        return 0

    shade(COAT_BODY, COAT, fold=coat_fold, lit=0.3, dark=0.74)
    shade(OPENING, LINING, edge_lit=False)
    shade(SLEEVE_BACK, COAT)
    shade(COLLAR_BACK, COAT)
    shade(COLLAR_FRONT, COAT)
    shade(SLEEVE_FRONT, COAT)
    for x, y in ((38, 32), (39, 32), (40, 32), (41, 32), (42, 32), (39, 33), (40, 33), (41, 33)):
        g[y][x] = LINING[0] if y == 33 else LINING[1]  # the open cuff
    stamp(g, HEAD, HEAD_AT)

    # pinned labels on the lining
    for i, (lx, ly) in enumerate([(55, 40), (58, 47), (55, 54), (59, 60), (54, 72), (60, 78), (53, 86), (59, 92),
                                  (54, 100), (61, 104), (52, 110), (58, 114)]):
        cells = [(lx + dx, ly + dy) for dx in range(4) for dy in range(3)]
        if not all(c in OPENING for c in cells):
            continue
        for x, y in cells:
            g[y][x] = LABEL[1] if (x - lx) < 3 else LABEL[0]
        g[ly][lx] = LABEL[2]
        g[ly + 1][lx + 1] = INKLINE
        g[ly + 1][lx + 2] = INKLINE
        g[ly][lx + 3 if i % 2 else lx] = PIN

    # belt across the coat
    for x, y in BELT:
        if (x, y) in COAT_BODY:
            g[y][x] = LEATHER[2] if y == 66 else LEATHER[1]
    for x in range(58, 62):
        for y in range(65, 69):
            g[y][x] = GOLD[2] if (x, y) in ((58, 65), (59, 65)) else GOLD[1] if x < 61 else GOLD[0]

    def glow(x0, y0, name, w=5, h=7):
        """Jar-light on the coat round a jar."""
        cx, cy = x0 + (w - 1) / 2, y0 + (h - 2) / 2
        for y in range(y0 - 4, y0 + h + 3):
            for x in range(x0 - 3, x0 + w + 3):
                if ((x - cx) / (w / 2 + 2.2)) ** 2 + ((y - cy) / (h / 2 + 2.4)) ** 2 > 1:
                    continue
                if g[y][x] in (COAT[0], COAT[1]) and (x, y) in COAT_BODY:
                    g[y][x] = COAT[2] if g[y][x] == COAT[1] else COAT[1]

    def jar(x0, y0, name, w=5, h=7):
        deep, body, bright = JARS[name]
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                c = body
                if x == x0 or y == y0 + h - 1:
                    c = deep
                if x == x0 + 1 and y == y0 + 2:
                    c = bright
                if x == x0 + w - 1:
                    c = deep
                g[y][x] = c
        for x in range(x0, x0 + w):
            g[y0][x] = GLASS_RIM
        for x in range(x0 + 1, x0 + w - 1):
            g[y0 - 1][x] = CORK[1]
            g[y0 - 2][x] = CORK[0] if x > x0 + 1 else CORK[1]

    # cords and jars from the belt
    for (cx, top, name) in [(45, 74, "teal"), (69, 77, "rose"), (77, 73, "sun")]:
        for y in range(68, top - 2):
            g[y][cx + 2] = LEATHER[0]
        glow(cx, top, name)
        jar(cx, top, name)
    glow(84, 72, "lilac", w=6, h=8)
    jar(84, 72, "lilac", w=6, h=8)  # held in the back hand
    stamp(g, HAND_B, HAND_B_AT)
    hem(g)
    tags(g)
    trim(g)
    for x, y, c in shoes():
        g[y][x] = c  # his shoe tips under the hem
    quill(g)
    stamp(g, HAND_F, HAND_F_AT)
    letters(g)
    return g


def outline(g):
    out = [row[:] for row in g]
    for y in range(H):
        for x in range(W):
            if g[y][x] is None and any(
                    0 <= x + dx < W and 0 <= y + dy < H and g[y + dy][x + dx] is not None
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out[y][x] = OUT
    return out


def write_plan(g, path):
    colours = sorted({c for row in g for c in row if c})
    keys = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    key = {c: keys[i] for i, c in enumerate(colours)}
    lines = ["# The Word Collector, look A (scribe in a long coat): still for the owner's OK",
             "SIZE %d %d" % (W, H)]
    lines += ["%s=%s" % (key[c], c) for c in colours]
    lines += ["".join(key[c] if c else "." for c in row) for row in g]
    with open(path, "w", newline=chr(10)) as f:
        f.write(chr(10).join(lines) + chr(10))


def to_image(g):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for y in range(H):
        for x in range(W):
            if g[y][x]:
                im.putpixel((x, y), tuple(int(g[y][x][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


if __name__ == "__main__":
    grid = outline(build())
    write_plan(grid, PLAN)
    if len(sys.argv) > 1:
        im = to_image(grid)
        bg = Image.new("RGBA", (W, H), (88, 72, 96, 255))
        bg.alpha_composite(im)
        bg.resize((W * 4, H * 4), Image.NEAREST).save(sys.argv[1])
