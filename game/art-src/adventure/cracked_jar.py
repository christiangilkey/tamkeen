"""The Collector's cracked word jar (Items brief): 2 frames of 16x32, foot on the bottom row.
Frame 0: a word jar cracked down its right side, faint violet Echo light leaking out. Frame 1: burst open, empty.
python cracked_jar.py plan out.txt | preview out.png"""
import sys

W, H = 16, 32
OUT = "#2e222f"
GLASS = ["#625565", "#9babb2", "#c7dcd0", "#ffffff"]     # shadow, edge, light, glint
CORK = ["#694f62", "#966c6c", "#ab947a"]
PAPER = ["#ab947a", "#e6904e", "#fdcbb0"]
ECHO = ["#45293f", "#6b3e75", "#905ea9", "#a884f3", "#eaaded"]
DARK = "#3e3546"

# rows of the jar body, (left, right) inclusive, y 9..31
BODY = {}
for y in range(8, 32):
    if y == 8:
        BODY[y] = (5, 9)
    elif y == 9:
        BODY[y] = (3, 11)
    elif y == 10:
        BODY[y] = (2, 12)
    elif y == 31:
        BODY[y] = (3, 11)
    else:
        BODY[y] = (2, 12)
CRACK = [(10, 10), (10, 11), (11, 12), (11, 13), (10, 14), (10, 15), (11, 16), (11, 17), (11, 18), (10, 19), (10, 20),
         (11, 21), (11, 22), (10, 23), (10, 24), (11, 25)]


def jar(g, cracked):
    cells = {(x, y) for y, (a, b) in BODY.items() for x in range(a, b + 1)}
    for (x, y) in cells:
        a, b = BODY[y]
        d = ((x - 6.5) / 4.5) ** 2 + ((y - 19) / 9.0) ** 2   # the dim violet the jar still holds, brighter in the middle
        c = ECHO[1] if d < 0.35 else ECHO[1] if d < 0.6 and (x + y) % 2 else ECHO[0]
        if x == a or x == b or y in (9, 31):
            c = GLASS[1] if x <= 7 else GLASS[0]
        if x == a + 1 and 12 <= y <= 27:
            c = GLASS[2]                                # the long lit streak on the left
        if x == a + 2 and 13 <= y <= 16:
            c = GLASS[3] if y == 13 else GLASS[2]
        if x == b and y > 9:
            c = GLASS[0]
        g[y][x] = c
    for y in range(17, 23):                             # the paper label, a few marks of a word on it
        for x in range(4, 10):
            g[y][x] = PAPER[2] if y == 17 else PAPER[0] if y == 22 or x == 9 else PAPER[1]
    for (x, y) in ((5, 19), (6, 19), (7, 19), (5, 20), (6, 20), (8, 20)):  # a word, written small
        g[y][x] = CORK[0]
    for y, (a, b) in ((4, (4, 10)), (5, (4, 10)), (6, (5, 9)), (7, (5, 9))):   # the lip and neck
        for x in range(a, b + 1):
            g[y][x] = GLASS[2] if x == a else GLASS[0] if x == b else GLASS[1]
    for y, (a, b) in ((1, (6, 8)), (2, (5, 9)), (3, (5, 9))):                # the cork
        for x in range(a, b + 1):
            g[y][x] = CORK[2] if x == a or y == 1 else CORK[0] if x == b else CORK[1]
    if cracked:
        for i, (x, y) in enumerate(CRACK):  # a dark crack, the Echo light shining through beside it
            g[y][x] = OUT if i % 4 != 1 else ECHO[4]
            if g[y][x - 1] in ECHO[:2]:
                g[y][x - 1] = ECHO[3] if i % 2 else ECHO[2]
        for (x, y) in ((9, 12), (9, 13), (12, 12), (12, 18), (12, 19), (12, 24)):  # side cracks branching off
            g[y][x] = OUT if x == 9 else ECHO[3]


def outline(g):
    for y in range(H):
        for x in range(W):
            if g[y][x] is None and any(0 <= x + dx < W and 0 <= y + dy < H and g[y + dy][x + dx] not in (None, OUT)
                                       and g[y + dy][x + dx] not in GLOW for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT


GLOW = {(14, 11): ECHO[2], (14, 13): ECHO[3], (15, 12): ECHO[2], (14, 17): ECHO[3], (15, 16): ECHO[2], (15, 18): ECHO[1],
        (14, 21): ECHO[2], (15, 22): ECHO[3], (14, 24): ECHO[2], (13, 7): ECHO[2], (14, 6): ECHO[3], (15, 4): ECHO[2],
        (14, 2): ECHO[1], (12, 3): ECHO[2]}
GLOW_SET = set(GLOW.values())


def frame0():
    g = [[None] * W for _ in range(H)]
    jar(g, True)
    outline(g)
    for (x, y), c in GLOW.items():
        if g[y][x] is None:
            g[y][x] = c
    return g


def frame1():
    g = [[None] * W for _ in range(H)]
    tops = [25, 23, 21, 23, 26, 24, 22, 25, 26, 23, 25]        # the jagged broken rim, x 2..12
    for x, t in zip(range(2, 13), tops):
        for y in range(t, 32):
            a, b = BODY[y]
            if not a <= x <= b:
                continue
            inner = a < x < b and y < 29
            c = (DARK if y > 27 else GLASS[0]) if inner and y > t else GLASS[2] if y == t else GLASS[1] if x <= 7 else GLASS[0]
            if x == a + 1 and y > t and not inner:
                c = GLASS[2]
            g[y][x] = c
    for x in range(3, 12):                                    # the back wall seen inside, the floor of the jar
        if g[29][x] == DARK or g[29][x] is None:
            pass
    for y in range(26, 29):                                   # what is left of the label
        for x in range(4, 8):
            if g[y][x] is not None:
                g[y][x] = PAPER[1] if y > 26 else PAPER[2]
    outline(g)
    shards = {(0, 31): GLASS[1], (1, 31): GLASS[2], (1, 30): GLASS[2], (14, 31): GLASS[1], (15, 31): GLASS[0],
              (14, 30): GLASS[2], (2, 19): GLASS[2], (13, 18): GLASS[1]}
    for (x, y), c in {(11, 29): CORK[2], (12, 29): CORK[1], (13, 29): CORK[1], (11, 30): CORK[1], (12, 30): CORK[1],
                      (13, 30): CORK[0], (12, 31): OUT, (11, 31): OUT, (13, 31): OUT, (14, 29): OUT, (14, 30): OUT,
                      (10, 30): OUT, (10, 29): OUT, (11, 28): OUT, (12, 28): OUT, (13, 28): OUT}.items():
        if c != OUT or g[y][x] is None:   # the cork, knocked out and lying at its foot
            g[y][x] = c
    for (x, y), c in shards.items():
        g[y][x] = c
    return g


def frames():
    return [frame0(), frame1()]


if __name__ == "__main__":
    fr = frames()
    cols = sorted({c for g in fr for r in g for c in r if c})
    keys = dict(zip(cols, "ABCDEFGHIJKLMNOPQRSTUVWXYZ"))
    if sys.argv[1] == "plan":
        out = ["# cracked_jar: 2 frames of 16x32", "SIZE %d %d" % (W * 2, H)] + ["%s=%s" % (keys[c], c) for c in cols]
        out += ["".join(keys[g[y][x]] if g[y][x] else "." for g in fr for x in range(W)) for y in range(H)]
        open(sys.argv[2], "w", encoding="utf-8", newline=chr(10)).write(chr(10).join(out) + chr(10))
    else:
        from PIL import Image
        im = Image.new("RGBA", (W * 2 + 2, H), (106, 140, 82, 255))
        for i, g in enumerate(fr):
            for y in range(H):
                for x in range(W):
                    if g[y][x]:
                        c = g[y][x]
                        im.putpixel((i * (W + 2) + x, y), (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255))
        big = Image.new("RGBA", (im.width * 10, im.height * 10 * 2))
        big.paste(im.resize((im.width * 10, im.height * 10), Image.NEAREST), (0, 0))
        dark = Image.new("RGBA", im.size, (52, 46, 60, 255))
        for y in range(H):
            for x in range(im.width):
                p = im.getpixel((x, y))
                if p != (106, 140, 82, 255):
                    dark.putpixel((x, y), p)
        big.paste(dark.resize((im.width * 10, im.height * 10), Image.NEAREST), (0, im.height * 10))
        big.save(sys.argv[2])
