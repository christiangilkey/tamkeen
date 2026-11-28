"""Two of the cave's props, written out by hand (a letter a pixel; nothing made up by code):
  pillar  16 x 48  a carved column: a capital with a band of dot-signs, a round shaft lit from the left (its highlight
                   one pixel in from the edge), three signs down the shaft (two lit), a crack, glowing lichen at its
                   foot, and a base with the chapter marks; a shadow under it
  pool    48 x 24  a pool in the cave floor, two frames: a rim of stones lit from the upper left, the far inner wall in
                   shadow, deep water with the glyph's blue light lying across it as a streak that drifts, a sparkle
Writes pillar.txt, pool_f1.txt and pool_f2.txt (the plans grid.py reads).
"""
from pathlib import Path

PAL = {"K": "#120c18", "2": "#2e2a40", "3": "#3e3a52", "4": "#524c66", "5": "#6a6280", "6": "#847c98", "7": "#a8a0b8",
       "8": "#c4bcd4", "S": "#16111e", "C": "#86fcff", "G": "#4f6f99", "g": "#2b8fb3",
       "d": "#0c1630", "m": "#142a52", "l": "#1e4a80", "w": "#e8ffff"}

SHAFT = "..K7876555432K.."
PILLAR = [
    "..KKKKKKKKKKKK..",
    ".K888888887777K.",
    "K76655555555443K",
    "K6C5C5C5C525243K",
    "K76655555555443K",
    "K55444444444332K",
    "KKK3333333333KKK",
    "..K2222222222K..",
] + [SHAFT] * 31 + [
    "KKK7876555432KKK",
    "K88888877777666K",
    "K77777766666555K",
    "K66555555554432K",
    "K65C55C55255253K",
    "K55444444444332K",
    "K44333333333222K",
    "KKKKKKKKKKKKKKKK",
    ".SSSSSSSSSSSSSS.",
]
# what is carved on the shaft (rows 8..38): (row, column, letter)
SHAFT_MARKS = [
    # a lit diamond
    (16, 7, "C"), (17, 6, "C"), (17, 8, "C"), (18, 7, "C"),
    # three lit dots
    (21, 7, "C"), (23, 6, "C"), (23, 8, "C"),
    # a diamond still dark
    (26, 7, "2"), (27, 6, "2"), (27, 8, "2"), (28, 7, "2"),
    # a crack low on the shaded side, its lit edge to its left
    (31, 10, "2"), (32, 10, "2"), (33, 11, "2"), (34, 11, "2"), (32, 9, "6"), (33, 10, "6"),
    # glowing lichen at its foot
    (35, 3, "g"), (36, 4, "g"), (37, 3, "g"), (38, 4, "g"), (37, 5, "g"),
]

# the pool: hand-set spans per row (left, right) for the rim's outline, the inside of the rim, and the water
POOL_RIM = {1: (14, 33), 2: (9, 38), 3: (6, 41), 4: (4, 43), 5: (3, 44), 6: (2, 45), 7: (2, 45), 8: (1, 46), 9: (1, 46),
            10: (1, 46), 11: (1, 46), 12: (1, 46), 13: (2, 45), 14: (2, 45), 15: (3, 44), 16: (4, 43), 17: (6, 41),
            18: (9, 38), 19: (13, 34), 20: (18, 29)}
POOL_HOLE = {3: (15, 32), 4: (11, 36), 5: (8, 39), 6: (7, 40), 7: (6, 41), 8: (6, 41), 9: (5, 42), 10: (5, 42),
             11: (5, 42), 12: (6, 41), 13: (6, 41), 14: (7, 40), 15: (9, 38), 16: (12, 35), 17: (16, 31)}
POOL_WATER = {6: (12, 35), 7: (9, 38), 8: (8, 39), 9: (7, 40), 10: (7, 40), 11: (7, 40), 12: (7, 40), 13: (8, 39),
              14: (9, 38), 15: (11, 36), 16: (14, 33)}


def pillar():
    g = [list(r) for r in PILLAR]
    for (y, x, ch) in SHAFT_MARKS:
        g[y][x] = ch
    return g


def pool(frame):
    g = [["."] * 48 for _ in range(24)]
    for y, (a, b) in POOL_RIM.items():  # the rim stones: lit on top, darker toward the front
        for x in range(a, b + 1):
            g[y][x] = "6" if y <= 6 else "5" if y <= 13 else "4"
    for y, (a, b) in POOL_HOLE.items():  # the far inner wall, in shadow
        for x in range(a, b + 1):
            g[y][x] = "2"
    for y, (a, b) in POOL_WATER.items():  # deep water, lighter where the light from above reaches it
        for x in range(a, b + 1):
            g[y][x] = "d" if y <= 8 else "m" if y <= 13 else "l"
    # outline: rim pixels with an empty side
    for y in range(24):
        for x in range(48):
            if g[y][x] != "." and any(not (0 <= x + dx < 48 and 0 <= y + dy < 24) or g[y + dy][x + dx] == "."
                                      for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = "K"
    # the rim's joints between stones, and its lit top edge
    for (x, y) in ((12, 2), (22, 1), (31, 2), (37, 3), (42, 6), (44, 11), (41, 16), (33, 19), (22, 19), (12, 18),
                   (5, 15), (2, 10), (4, 5)):
        g[y][x] = "3"
    for x in range(16, 32):
        g[2][x] = "8" if x < 26 else "7"
    for x in range(10, 16):
        g[3][x] = "7"
    # the glyph's light lying across the water: a streak that drifts a pixel each frame, and a sparkle
    sx = 22 + frame
    for (dx, y) in ((-6, 9), (-4, 10), (-2, 11), (0, 11), (2, 12), (4, 12), (6, 13)):
        x = sx + dx
        g[y][x] = "C"
        if g[y][x + 1] in "dml":
            g[y][x + 1] = "g"
    for (dx, y) in ((-8, 9), (8, 13)):
        if g[y][sx + dx] in "dml":
            g[y][sx + dx] = "g"
    g[8][30 - frame * 3] = "w"
    g[14][14 + frame * 2] = "w"
    # its shadow on the floor
    for x in range(20, 28):
        if g[21][x] == ".":
            g[21][x] = "S"
    return g


def write(name, g, size):
    lines = [f"# {name} (hand-written rows: game/art-src/cave/plans/cave_props.py)", f"SIZE {size[0]} {size[1]}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in g]
    Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)


if __name__ == "__main__":
    assert len(PILLAR) == 48 and all(len(r) == 16 for r in PILLAR)
    write("pillar", pillar(), (16, 48))
    write("pool_f1", pool(0), (48, 24))
    write("pool_f2", pool(1), (48, 24))
    print("ok")
