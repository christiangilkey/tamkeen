"""The aquarium redrawn to game/ART-STYLE.md (the owner, 2026-11-29, of the Basket's aquarium: "Needs to be remade too").
Its old look was drawn by code: flat bands of water, a flat sand strip and one-pixel-wide plants. The aquarium comes in
several sizes (aquarium.js aquariumView: 160 x 44 in the habitat's bar, 136 x 64 in a friend's box, 160 x 64 and taller
as it grows), so it is made of hand-planned pieces that aquarium.js lays out at any size:

  aq_surface  32 x 16  the top of the water: the lit surface line, light falling in from the top left (tiles across)
  aq_water    32 x 16  the open water between (tiles across and down)
  aq_deep     32 x 16  the water darkening towards the bottom (tiles across, just above the floor)
  aq_floor    64 x 12  the bottom: wet dark sand at its back edge, sand, pebbles and shells (tiles across)
  aq_kelp     4 frames of 12 x 32  a tall kelp, swaying
  aq_grass    4 frames of 14 x 14  a clump of sea grass, swaying
  aq_rocks    30 x 16  a heap of rocks with moss

The rules: long ramps from the terrain recipes (DEEP and SHALLOW for the water, SAND, ROCK, LEAF, MOSS), at least 4
shades a part, 1-2 px specks, light from the top left, the #120c18 outline only round the outside of the things standing
in the tank (the water and the sand, ground, have none). Every pixel is placed by the code below (`speck` is a fixed
pattern, the same on every run), so the plan is the drawing; each is drawn through the Aseprite MCP (draw_pixels) into
game/art-src/fish/<name>.aseprite and exported to web/game-art/fish/<name>.png, 0 px off.
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
OUT = "#120c18"
R = lambda s: s.split()
DEEP = R("#06122a #0a1d40 #0e2b58 #13396e #194982 #205b96 #2c72aa #5294c2 #a2cee6")   # terrain.py DEEP
SHALLOW = R("#0e2c48 #134060 #18587a #1f7290 #2a8ca2 #44a8b4 #72c6c6 #b4e6de #f0fff8")  # terrain.py SHALLOW
SAND = R("#5a3a3a #7c5444 #a0744e #c0945c #d4ac6a #e4c482 #f2dca2 #fbf0cc")            # terrain.py SAND
ROCK = R("#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e #c8b8b4")    # props.py ROCK
LEAF = R("#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c")    # props.py LEAF
MOSS = R("#1a3024 #24442a #33602e #4a7c34 #6a9a40")                                    # props.py MOSS
SHELL = R("#8a6a7a #b88e98 #e0bcbc #f6e2d8")                                            # a shell's pink (small accents)


def speck(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def fleck(ramp, i, x, y, lit=0.5, s=0, w=None):
    """Shade i with 1-2 px clumps a shade darker or lighter (lighter where lit is high). `w`: tile width, so the clumps
    wrap round and the piece tiles without a seam."""
    xx = x // 2 if speck(x, y, s + 7) < 0.5 else x
    if w:
        xx %= w
    v = speck(xx, y, s)
    up, down = 0.10 + 0.08 * lit, 0.26 - 0.12 * lit
    if v < 0.035:
        i += 2 if lit > 0.5 else -2
    elif v < 0.035 + down:
        i -= 1
    elif v > 1 - up:
        i += 1
    return ramp[max(0, min(len(ramp) - 1, i))]


class Pic:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = [[None] * w for _ in range(h)]

    def put(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h and c:
            self.px[y][x] = c

    def get(self, x, y):
        return self.px[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def outline(self):
        edge = [(x, y) for y in range(self.h) for x in range(self.w) if self.px[y][x] is None
                and any(self.get(x + a, y + b) not in (None, OUT) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in edge:
            self.put(x, y, OUT)


def strip(frames):
    """Frames side by side, one picture."""
    w, h = frames[0].w, frames[0].h
    out = Pic(w * len(frames), h)
    for k, f in enumerate(frames):
        for y in range(h):
            for x in range(w):
                out.put(k * w + x, y, f.px[y][x])
    return out


POOL = "ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!$%&*+/:;<>?^_~|()[]{}',`"


def write(name, pic):
    colours = sorted({c for r in pic.px for c in r if c})
    pal = {c: ("K" if c == OUT else None) for c in colours}
    free = iter(POOL)
    for c in colours:
        if pal[c] is None:
            pal[c] = next(free)
    lines = [f"# {name} (planned by hand: game/art-src/fish/plans/aquarium_parts.py)", f"SIZE {pic.w} {pic.h}"]
    lines += [f"{pal[c]}={c}" for c in colours]
    lines += ["".join(pal[c] if c else "." for c in r) for r in pic.px]
    (HERE / f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    return len(colours)


# ------------------------------------------------------------------ the water: surface, open water, deep
def water(kind):
    p = Pic(32, 16)
    for y in range(16):
        for x in range(32):
            if kind == "surface":
                i = 5 if y <= 3 else 4 if y <= 9 else 3   # lit at the top, easing to the open water
                if y == 0:
                    c = SHALLOW[7] if (x // 3 + (x // 7)) % 3 else SHALLOW[8]  # the bright surface line, glinting
                    p.put(x, y, c)
                    continue
                if y == 1:
                    p.put(x, y, SHALLOW[6] if speck(x % 32, 1, 3) < 0.4 else DEEP[7])
                    continue
                c = fleck(DEEP, i, x, y, lit=0.35, s=11, w=32)
                # light falling in from the top left: soft diagonal bands a shade lighter
                if (x - y * 0.6) % 16 < 2 and y < 12 and speck(x, y, 4) < 0.6:
                    c = DEEP[min(8, DEEP.index(c) + 1)] if c in DEEP else c
            elif kind == "water":
                c = fleck(DEEP, 3, x, y, lit=0.1, s=12, w=32)
                if (x - y * 0.6) % 16 < 1 and speck(x, y, 5) < 0.35:
                    c = DEEP[4]
            else:  # deep: from the open water down to the dark at the bottom, dithered between
                band = 3 if y < 5 else 2 if y < 11 else 1
                if y in (3, 4, 9, 10) and speck(x % 32, y, 9) < 0.5:
                    band += 1
                c = fleck(DEEP, band, x, y, lit=0.1, s=13, w=32)
            p.put(x, y, c)
    return p


# ------------------------------------------------------------------ the floor
def floor():
    p = Pic(64, 12)
    for y in range(12):
        for x in range(64):
            if y == 0:
                i = 1 if speck(x, 0, 21) < 0.6 else 2   # the wet dark back edge
            elif y == 1:
                i = 2 + (1 if speck(x, 1, 21) < 0.4 else 0)
            else:
                i = 3 - (1 if y >= 10 else 0) + (1 if y in (2, 3) and (x // 5) % 3 == 0 else 0)
            p.put(x, y, fleck(SAND, i, x, y, lit=0.5 if y > 2 else 0.2, s=22, w=64))
    # ripples in the sand: short lit crests with a shade under them
    for (x0, y0, n) in ((4, 4, 5), (19, 7, 4), (33, 5, 6), (48, 8, 4), (57, 4, 5), (26, 9, 3), (11, 9, 3)):
        for k in range(n):
            x = (x0 + k) % 64
            p.put(x, y0, SAND[5]); p.put(x, y0 + 1, SAND[2])
    # pebbles (2 x 2, lit top left, a shadow lower right) and two shells
    for (x, y, r) in ((8, 6, ROCK), (23, 3, ROCK), (40, 7, ROCK), (52, 5, ROCK), (61, 9, ROCK), (30, 8, ROCK)):
        p.put(x, y, r[7]); p.put(x + 1, y, r[6]); p.put(x, y + 1, r[5]); p.put(x + 1, y + 1, r[4])
        p.put(x + 2, y + 1, SAND[2]); p.put(x + 1, y + 2, SAND[2])
    for (x, y) in ((15, 5), (45, 4)):
        p.put(x, y, SHELL[3]); p.put(x + 1, y, SHELL[2]); p.put(x + 2, y, SHELL[1])
        p.put(x, y + 1, SHELL[2]); p.put(x + 1, y + 1, SHELL[1]); p.put(x + 2, y + 1, SHELL[0])
        p.put(x + 3, y + 1, SAND[2])
    return p


# ------------------------------------------------------------------ kelp and sea grass, swaying
def kelp(frame):
    p = Pic(12, 32)
    sway = [0, 1, 0, -1][frame]
    for y in range(31, 1, -1):
        h = (31 - y) / 30  # 0 at its foot, 1 at its tip
        cx = 5 + round(sway * h * 2 + math.sin(h * 5) * 1.2)
        half = 1 if y < 6 else 2
        for x in range(cx - half, cx + half + 1):
            rel = (x - cx + half) / (2 * half)
            i = 5 if rel < 0.4 else 4 if rel < 0.8 else 3
            p.put(x, y, fleck(LEAF, i - (1 if y > 27 else 0), x, y, lit=1 - rel, s=31 + frame))
        p.put(cx, y, LEAF[6] if y % 4 else LEAF[5])  # the stem's lit middle
        if y % 6 == 2 and y < 28:  # a leaf blade off to one side, alternating
            side = 1 if (y // 6) % 2 else -1
            for k in range(1, 4):
                p.put(cx + side * (half + k), y - k // 2, LEAF[5] if k < 3 else LEAF[4])
                p.put(cx + side * (half + k), y - k // 2 + 1, LEAF[3])
    p.put(5, 31, LEAF[2]); p.put(6, 31, LEAF[2])
    p.outline()
    return p


def grass(frame):
    p = Pic(14, 14)
    sway = [0, 1, 0, -1][frame]
    for (x0, tall, shade) in ((3, 10, 0), (6, 12, 1), (9, 9, 0), (11, 7, 1), (5, 7, 1)):
        for k in range(tall):
            y = 13 - k
            x = x0 + round(sway * (k / tall) * 1.5 + (k / tall) * (1 if x0 > 6 else -1))
            i = 5 - shade - (1 if k < 2 else 0) + (1 if k > tall - 3 else 0)
            p.put(x, y, MOSS[max(0, min(4, i - 1))] if shade else LEAF[i])
    p.outline()
    return p


# ------------------------------------------------------------------ a heap of rocks with moss
def rocks():
    p = Pic(30, 16)
    for (cx, cy, rx, ry, base) in ((9, 11, 8, 5, 5), (20, 12, 7, 4, 4), (14, 7, 5, 4, 6)):
        for y in range(cy - ry, cy + ry + 1):
            for x in range(cx - rx, cx + rx + 1):
                dx, dy = (x - cx) / rx, (y - cy) / ry
                if dx * dx + dy * dy > 1:
                    continue
                lit = 1 - (dx + dy + 2) / 4  # top left lit, bottom right dark
                i = base + (1 if lit > 0.65 else 0) - (1 if lit < 0.4 else 0) - (1 if lit < 0.2 else 0)
                p.put(x, y, fleck(ROCK, i, x, y, lit=lit, s=41))
    for (x, y) in ((6, 7), (7, 7), (13, 3), (14, 3), (15, 4), (22, 9), (23, 9)):
        p.put(x, y, MOSS[3] if (x + y) % 2 else MOSS[4])
        if p.get(x, y + 1):
            p.put(x, y + 1, MOSS[1])
    p.outline()
    return p


if __name__ == "__main__":
    counts = {
        "aq_surface": write("aq_surface", water("surface")),
        "aq_water": write("aq_water", water("water")),
        "aq_deep": write("aq_deep", water("deep")),
        "aq_floor": write("aq_floor", floor()),
        "aq_kelp": write("aq_kelp", strip([kelp(k) for k in range(4)])),
        "aq_grass": write("aq_grass", strip([grass(k) for k in range(4)])),
        "aq_rocks": write("aq_rocks", rocks()),
    }
    print(counts)
