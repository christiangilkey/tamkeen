"""Lantern Cove's lighthouse group, redrawn to game/ART-STYLE.md (method A; the owner, 2026-11-29: "We need to get the
lighthouse remade again, but with our new sprite rules ... includes the little spot it's on as well. And the house it
has, and the dock it has next to it"). The tower, its islet with the plinth and steps, the keeper's cottage and the
jetty, in one 72 x 120 picture with two frames (the lamp dark; the lamp lit, with the keeper's window lit too).

Same size, foot and places as the first lighthouse (cove_art.py lighthouse), so the beam, the spark, the keeper's window
glow, Ebb's spot on the rock (picture 10,110) and the fog wisps still line up: the tower's middle at x 26, its lamp room
y 6-17, the gallery y 14-21, the door y 76-83, the plinth y 84-95, the islet round (30,104), the cottage x 40-64 with its
window at 45-49 x 80-84, the jetty y 103-107 from x 50 to the right edge.

The rules (ART-STYLE.md): long hue-shifted ramps from the terrain recipes (ROCK, SLATE, PLANK, IRON, GOLD, PLASTER,
MOSS, SHALLOW; the tower's white and its brick are new 8-step ramps built the same way), at least 4 shades a part,
1-2 px specks everywhere (about 20% a shade darker, 14% lighter, 3% two away, the lighter ones on the lit side), light
from the top left (the tower and the rock shaded as a cylinder and a boulder), brick and stone laid in courses with
staggered joints instead of flat bands, one #120c18 outline round the outside only, holes in a ramp's darkest shade,
and a see-through shadow under the jetty. Every pixel is placed by the code below; `speck` is a fixed pattern (the same
every run), so the plan is the drawing. Writes cove_lighthouse2.txt and cove_lighthouse2_lit.txt beside this file;
drawn through the Aseprite MCP (draw_pixels) into game/art-src/cove/lighthouse.aseprite.
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
W, H = 72, 120
CX = 26  # the tower's middle

OUT = "#120c18"
SHADOW = "#140a266e"
R = lambda s: s.split()
ROCK = R("#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e #c8b8b4")   # terrain.py ROCK
WHITE = R("#3c3040 #5c4c58 #80706e #a49484 #c6b8a2 #ddd2bc #eee6d2 #faf6ea")          # the tower's lime wash
BRICK = R("#2a1018 #441a20 #622628 #7e3430 #984438 #ae5a46 #c4765a #d89474")         # its two brick courses
SLATE = R("#10141e #1a2030 #262e42 #323c54 #3e4a64 #4c5a76 #5e6e88 #76869e #98a8bc")  # village_ground.py SLATE
PLANK = R("#1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84")  # props_more.py PLANK
IRON = R("#0e0e16 #1a1a26 #2a2a38 #3e3e4e #565666 #727282 #9496a2 #bcbec6")           # props_more.py IRON
GOLD = R("#5e3a0e #8a5c16 #b48420 #d8aa30 #f0cc4a #fce47c #fff6c0")                   # props_more.py GOLD
PLASTER = R("#4e4048 #6e5e52 #96846e #baa98c #d8caa8 #ece2c6 #f8f2e2")                # terrain.py PLASTER, a deep end
MOSS = R("#1a3024 #24442a #33602e #4a7c34 #6a9a40")                                   # props.py MOSS
SEA = R("#0e2b58 #13396e #1f7290 #44a8b4 #72c6c6 #b4e6de #f0fff8")                    # DEEP's dark end, SHALLOW's foam
GLASS = R("#121626 #1c2238 #28324c #3a4a68 #586c8c #8298b4")                          # the lamp room's panes by day

img = [[None] * W for _ in range(H)]
under = set()  # the islet below the waterline: no outline there


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H and c:
        img[y][x] = c


def speck(x, y, s=0):
    """A fixed 0..1 value for a pixel (the specks' pattern), the same on every run."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def fleck(ramp, i, x, y, lit=0.5, s=0):
    """Ramp shade i with the texture: 1-2 px clumps a shade darker or lighter (lighter where lit is high)."""
    v = speck(x // 2 if speck(x, y, s + 7) < 0.5 else x, y, s)  # (pairs now and then: 1-2 px clumps)
    up, down = 0.10 + 0.08 * lit, 0.26 - 0.12 * lit
    if v < 0.035:
        i += 2 if lit > 0.5 else -2
    elif v < 0.035 + down:
        i -= 1
    elif v > 1 - up:
        i += 1
    return ramp[max(0, min(len(ramp) - 1, i))]


def cyl(rel):
    """A cylinder lit from the top left: 0..1 across it -> a shade step, -3 (dark right) .. +1 (the highlight)."""
    if rel < 0.10:
        return 0
    if rel < 0.38:
        return 1
    if rel < 0.58:
        return 0
    if rel < 0.76:
        return -1
    if rel < 0.90:
        return -2
    return -3


# ------------------------------------------------------------------ the islet
def rock_edge(x):
    """The islet's top edge at column x (a boulder heap: an ellipse broken by slabs)."""
    dx = (x - 30) / 33
    if abs(dx) > 1:
        return None
    base = 104 - 14 * math.sqrt(1 - dx * dx)
    bump = (1.5 if (x // 5) % 3 == 0 else 0) + (1 if (x // 3) % 4 == 1 else 0) - (1 if (x // 7) % 2 else 0)
    return round(base + bump * 0.6)


WATERLINE = 113
for x in range(0, 66):
    top = rock_edge(x)
    if top is None:
        continue
    bottom = 118 - (1 if x < 3 or x > 60 else 0)
    for y in range(top, bottom + 1):
        rel = x / 66
        if y >= WATERLINE + 1:  # under the water: one dark row of the rock seen through it, then a broken ring of foam
            under.add((x, y))
            k = y - WATERLINE
            if k == 1:
                put(x, y, ROCK[1] if speck(x, y, 5) < 0.6 else SEA[0])
            elif k == 2:
                put(x, y, SEA[5] if (x // 3) % 3 != 2 else SEA[4] if (x // 3) % 2 else None)
            elif k == 4 and (x // 4) % 3 == 1:
                put(x, y, SEA[4])
            continue
        if y == WATERLINE:  # the wet line, where the sea laps the rock: a pale foam lip, the odd darker wet stone
            v = speck(x, y, 3)
            put(x, y, SEA[6] if v < 0.55 else SEA[5] if v < 0.9 else ROCK[2])
            continue
        depth = y - top  # down from the islet's top surface
        # ledges: the islet is stacked slabs; each ledge has a lit top edge and a dark underside
        layer = (y + (x // 11) % 3 * 2) % 6
        if depth <= 2:
            i = 6 if rel < 0.55 else 5  # the top surface, lit from above
        elif y >= WATERLINE - 3:
            i = 2 + (1 if rel < 0.4 else 0)  # wet and dark near the water
        else:
            i = 4 + (1 if rel < 0.35 else 0) - (1 if rel > 0.7 else 0) - (1 if depth > 9 else 0)
            if layer == 0:
                i += 1  # a slab's lit top edge
            elif layer == 5:
                i -= 2  # its dark underside
        put(x, y, fleck(ROCK, i, x, y, lit=1 - rel, s=1))
# cracks between the slabs: a dark seam with a lit lip on its left, never the outline colour
for (x0, y0, n, dx) in ((8, 99, 6, 0), (19, 104, 7, 1), (33, 101, 5, 0), (45, 98, 8, -1), (55, 103, 6, 0), (27, 108, 4, 1)):
    for k in range(n):
        x, y = x0 + (k * dx) // 3, y0 + k
        if img[y][x] and y < WATERLINE:
            put(x, y, ROCK[2]); put(x - 1, y, ROCK[6])
# moss on the sheltered tops, weed at the wet line
for (x, y, n) in ((6, 98, 3), (14, 95, 2), (48, 96, 3), (58, 101, 2), (22, 109, 2), (40, 110, 3)):
    for k in range(n):
        if img[y][x + k] and y < WATERLINE:
            put(x + k, y, MOSS[2] if k == 0 else MOSS[3])
            if img[y + 1][x + k]:
                put(x + k, y + 1, ROCK[3])
for x in range(4, 62, 5):
    if (x, WATERLINE - 1) not in under and img[WATERLINE - 1][x]:
        put(x, WATERLINE - 1, MOSS[1]); put(x + 1, WATERLINE - 1, MOSS[2])

# ------------------------------------------------------------------ the plinth and its steps
for y in range(84, 96):
    half = 14
    for x in range(CX - half, CX + half + 1):
        rel = (x - CX + half) / (2 * half)
        course = (y - 84) // 3
        joint_v = (x + course * 3) % 6 == 0
        joint_h = (y - 84) % 3 == 2
        if y <= 85:
            i = 7 if rel < 0.5 else 6  # its top, a ledge round the tower's foot
        else:
            i = 6 + cyl(rel)
            if joint_h or joint_v:
                i -= 2  # the mortar, a step darker
            elif (y - 84) % 3 == 0:
                i += 1  # each block's lit top
        put(x, y, fleck(ROCK, i, x, y, lit=1 - rel, s=2))
# its shadow on the islet, to the lower right
for y in range(86, 98):
    for x in range(CX + 15, CX + 18 - (y > 94)):
        if img[y][x] and (x, y) not in under:
            put(x, y, ROCK[3])
# the steps down its front: each a lit tread and a shaded riser, worn in the middle
for k, y in enumerate((91, 93, 95)):
    x0, n = CX - 5 - k, 11 + 2 * k
    for i in range(n):
        x = x0 + i
        rel = i / n
        put(x, y, (ROCK[8] if rel < 0.5 else ROCK[7]) if 0 < i < n - 1 else ROCK[6])
        put(x, y + 1, fleck(ROCK, 4 if rel < 0.5 else 3, x, y + 1, lit=0.3, s=4))
    put(x0 + n, y + 1, ROCK[2])  # each step's shadow at its right end
put(CX + 8, 97, ROCK[3])

# ------------------------------------------------------------------ the tower
TOP, BOTTOM = 22, 83
for y in range(TOP, BOTTOM + 1):
    k = (y - TOP) / (BOTTOM - TOP)
    half = round(7 + 4 * k)
    band = 40 <= y <= 47 or 64 <= y <= 71
    for x in range(CX - half, CX + half + 1):
        rel = (x - CX + half) / (2 * half)
        s = cyl(rel)
        course = (y - TOP) // 3
        joint_h = (y - TOP) % 3 == 2
        joint_v = (x + course * 2 + (y // 3) % 2 * 3) % 5 == 0
        if band:  # brick: two courses of 3 rows over a mortar row, joints staggered, each brick a little different
            b = (y - (40 if y < 64 else 64))
            bc, row = b // 4, b % 4
            i = 6 + s - (1 if (x // 5 + bc) % 3 == 1 else 0)
            if row == 3:
                i = 4 + s // 2  # the mortar under the course: a soft line, not a dark one
            elif (x + bc * 3) % 6 == 0:
                i -= 1  # the joint between two bricks
            elif row == 0:
                i += 1  # each course's lit top
            put(x, y, fleck(BRICK, i, x, y, lit=1 - rel, s=6))
        else:  # lime-washed stone: faint courses, the wash worn thin here and there
            i = 6 + s
            if joint_h and (x + y) % 3:
                i -= 1
            elif joint_v and not joint_h and speck(x, y, 9) < 0.5:
                i -= 1
            put(x, y, fleck(WHITE, i, x, y, lit=1 - rel, s=8))
# the gallery's shadow on the top of the tower
for y in (22, 23):
    half = round(7 + 4 * (y - TOP) / (BOTTOM - TOP))
    for x in range(CX - half, CX + half + 1):
        rel = (x - CX + half) / (2 * half)
        put(x, y, fleck(WHITE, 2 + (1 if rel < 0.4 else 0) - (y - 22) * -1, x, y, lit=0.2, s=10))
# rain streaks below the windows and the gallery (a shade darker, a few px long)
for (x, y0, n) in ((CX + 4, 36, 4), (CX - 1, 61, 3), (CX + 6, 50, 6), (CX + 8, 74, 5), (CX - 6, 26, 3)):
    for y in range(y0, y0 + n):
        c = img[y][x]
        if c in WHITE and WHITE.index(c) > 1:
            put(x, y, WHITE[WHITE.index(c) - 1])
# two small windows, set in deep: the dark hole, its glass, a lit stone sill under it and a shaded lintel over it
for (wy, ww) in ((31, 4), (56, 5)):
    x0 = CX - ww // 2
    for x in range(x0 - 1, x0 + ww + 1):
        put(x, wy - 1, WHITE[2])  # the lintel's shade
        put(x, wy + 4, WHITE[7] if x < x0 + ww else WHITE[5])  # the sill, lit
    for y in range(wy, wy + 4):
        put(x0 - 1, y, WHITE[3]); put(x0 + ww, y, WHITE[2])  # the reveal: the left side lit, the right in shade
        for x in range(x0, x0 + ww):
            put(x, y, GLASS[0] if y == wy or x == x0 else GLASS[1] if (x + y) % 3 else GLASS[2])
    put(x0 + 1, wy + 1, GLASS[4])  # a glint
# the door at the top of the steps: an arched opening, planks lit on their left edges, a brass ring
for y in range(76, 84):
    for x in range(CX - 3, CX + 4):
        if y == 76 and x in (CX - 3, CX + 3):
            continue  # the arch's corners
        edge = x in (CX - 3, CX + 3) or y == 76
        if edge:
            put(x, y, ROCK[3] if x == CX + 3 else ROCK[5])  # the stone frame (the right side in shade)
        else:
            board = (x - CX + 2) % 2
            put(x, y, fleck(PLANK, (5 if board == 0 else 4) - (1 if x > CX else 0) - (1 if y == 77 else 0), x, y, lit=0.4, s=12))
put(CX + 1, 80, GOLD[3]); put(CX + 1, 81, GOLD[1])

# ------------------------------------------------------------------ the gallery, the lamp room, the cupola
for x in range(CX - 12, CX + 13):  # the stone ledge: a lit top, a front face, its dark underside
    rel = (x - CX + 12) / 24
    put(x, 18, fleck(ROCK, 7 if rel < 0.5 else 6, x, 18, lit=1 - rel, s=14))
    put(x, 19, fleck(ROCK, 6 + cyl(rel) // 2, x, 19, lit=1 - rel, s=14))
    put(x, 20, fleck(ROCK, 4 + cyl(rel) // 2, x, 20, lit=1 - rel, s=14))
    put(x, 21, ROCK[2] if rel > 0.2 else ROCK[3])
for x in range(CX - 12, CX + 13):  # the iron railing round it: a top rail and posts every 3 px
    rel = (x - CX + 12) / 24
    put(x, 14, IRON[6] if rel < 0.4 else IRON[5] if rel < 0.75 else IRON[4])
    if (x - CX) % 3 == 0:
        for y in (15, 16, 17):
            put(x, y, IRON[5] if rel < 0.4 else IRON[4] if rel < 0.75 else IRON[3])


def lamp_room(lit):
    for y in range(6, 18):
        for x in range(CX - 7, CX + 8):
            if (x - CX) % 4 == 0:  # the iron mullions, rounded: lit on the left of the room, dark on the right
                rel = (x - CX + 7) / 14
                put(x, y, IRON[5] if rel < 0.3 else IRON[4] if rel < 0.7 else IRON[3])
                continue
            if lit:
                d = abs(x - CX) + abs(y - 11) * 0.6
                i = 6 if d < 2.5 else 5 if d < 4 else 4 if d < 5.5 else 3
                put(x, y, GOLD[min(6, i + (1 if speck(x, y, 16) < 0.12 else 0))])
            else:
                rel = (x - CX + 7) / 14
                i = 2 if rel < 0.5 else 1
                if (x - CX + 7) - (y - 6) in (1, 2) and y < 13:
                    i = 4  # the sky caught on the glass, a diagonal from the top left
                put(x, y, fleck(GLASS, i, x, y, lit=0.3, s=18))
    if not lit:  # the great lamp inside, unlit brass behind the glass
        for (x, y, i) in ((CX - 1, 10, 4), (CX + 1, 10, 3), (CX - 1, 11, 3), (CX + 1, 11, 2), (CX - 1, 12, 1), (CX + 1, 12, 1)):
            put(x, y, GOLD[i])
        put(CX - 1, 9, GOLD[5])
    # the floor of the lamp room behind the railing: a dark band
    for x in range(CX - 7, CX + 8):
        put(x, 17, IRON[2] if (x - CX) % 3 else img[17][x])
    # the cupola: an iron dome shaded as a ball, a vent ring and a little spire with a ball
    for y in range(1, 6):
        half = (9, 8, 6, 4, 2)[5 - y] if y > 0 else 1
        for x in range(CX - half, CX + half + 1):
            rel = (x - CX + half) / (2 * half)
            i = 4 + cyl(rel) - (1 if y == 5 else 0)
            if y == 5:
                i = 3 + (1 if rel < 0.4 else 0)  # the eave
            put(x, y, fleck(SLATE, i + 2, x, y, lit=1 - rel, s=20))
    for x in range(CX - 3, CX + 4, 2):
        put(x, 3, SLATE[2])  # the vents
    put(CX, 0, SLATE[7]); put(CX, 1, SLATE[6])


# ------------------------------------------------------------------ the keeper's cottage
def cottage(lit):
    # the stone footing it stands on, down to the islet
    for y in range(88, 97):
        for x in range(41, 64):
            rel = (x - 41) / 23
            if img[y][x] and y > 92 and (x, y) not in under and y >= (rock_edge(x) or 999) + 1:
                continue
            course = (y - 88) // 3
            i = 4 - (1 if rel > 0.6 else 0) + (1 if rel < 0.2 else 0)
            if (y - 88) % 3 == 2 or (x + course * 4) % 7 == 0:
                i -= 2
            elif (y - 88) % 3 == 0:
                i += 1
            put(x, y, fleck(ROCK, i, x, y, lit=1 - rel, s=22))
    # the walls: plaster, lit on the left, darker to the right, a shaded band under the eave
    for y in range(77, 88):
        for x in range(42, 63):
            rel = (x - 42) / 20
            i = 4 + (1 if rel < 0.3 else 0) - (1 if rel > 0.7 else 0) - (2 if y <= 78 else 0)
            put(x, y, fleck(PLASTER, i, x, y, lit=1 - rel, s=24))
    for y in range(77, 88):  # timber corner posts, the left one catching the light
        put(42, y, PLANK[6] if y > 78 else PLANK[4]); put(62, y, PLANK[3])
    for x in range(42, 63):
        put(x, 87, PLANK[4] if x < 52 else PLANK[3])  # the sill beam
    # the window (its glass lit at night): a timber frame, four panes, a lit sill, a flower box
    for y in range(80, 85):
        for x in range(45, 50):
            frame = x in (45, 49) or y in (80, 84) or x == 47 or y == 82
            if frame:
                put(x, y, PLANK[5] if x == 45 or y == 80 else PLANK[3])
            elif lit:
                put(x, y, GOLD[6] if (x, y) == (46, 81) else GOLD[5] if y < 82 else GOLD[4])
            else:
                put(x, y, GLASS[3] if (x, y) == (46, 81) else GLASS[1] if y < 82 else GLASS[0])
    for x in range(44, 51):
        put(x, 85, PLANK[5] if x < 48 else PLANK[4])  # the flower box
    for (x, c) in ((45, MOSS[4]), (46, "#c8505a"), (47, MOSS[3]), (48, "#e8d8a0"), (49, MOSS[3])):
        put(x, 84 if c.startswith("#c") or c.startswith("#e") else 85, c)
    # the door: planks lit on their left edges, a dark gap under the lintel, a brass latch
    for y in range(79, 87):
        for x in range(54, 59):
            if y == 79:
                put(x, y, PLANK[2])
            else:
                put(x, y, fleck(PLANK, (5 if (x - 54) % 2 == 0 else 4) - (1 if x >= 57 else 0), x, y, lit=0.4, s=26))
    put(53, 79, PLASTER[2]); put(59, 80, PLASTER[2])
    put(57, 83, GOLD[3])
    # the roof: slate courses, each slate lit on its top edge, the joints staggered, the left lighter
    for y in range(64, 77):
        inset = max(0, 2 - (y - 64))  # (its top corners trimmed)
        for x in range(40 + inset, 65 - inset):
            rel = (x - 40) / 24
            course = (y - 64) // 2
            i = 5 + (1 if rel < 0.35 else 0) - (1 if rel > 0.7 else 0) - (1 if y >= 75 else 0)
            if (y - 64) % 2 == 1 and (x + course * 3) % 4 == 0:
                i -= 2  # the gap between two slates
            elif (y - 64) % 2 == 0:
                i += 1  # a course's lit top edge
            put(x, y, fleck(SLATE, i, x, y, lit=1 - rel, s=28))
    for x in range(40, 65):
        put(x, 76, SLATE[2] if x > 44 else SLATE[3])  # the eave's dark lip
    # the chimney: stone in courses, lit left, a cap, a dark flue
    for y in range(56, 64):
        for x in range(58, 62):
            i = 6 if x == 58 else 5 if x == 59 else 4 if x == 60 else 3
            if (y - 56) % 3 == 2:
                i -= 2
            put(x, y, fleck(ROCK, i, x, y, lit=0.6, s=30))
    for x in range(57, 63):
        put(x, 56, ROCK[7] if x < 60 else ROCK[6])
    put(59, 56, ROCK[1]); put(60, 56, ROCK[1])


# ------------------------------------------------------------------ the jetty
def jetty():
    for x in range(52, 71):  # its see-through shadow on the water, to the lower right
        for y in (108, 109):
            if not img[y][x]:
                put(x, y, SHADOW)
    for x in (64, 69):  # the posts out in the water: lit left, dark right, a ring of foam where they go in
        for y in range(108, 114):
            put(x - 1, y, PLANK[5] if y < 111 else PLANK[4])
            put(x, y, PLANK[3] if y < 111 else PLANK[2])
        put(x - 2, 113, SEA[6]); put(x + 1, 113, SEA[5])
        for y in (114, 115):
            put(x - 1, y, SEA[1]); put(x, y, SEA[0])  # under the water, seen through it
            under.add((x - 1, y)); under.add((x, y))
    for y in range(103, 107):  # the deck: two long boards, each with a lit top edge, their ends staggered
        board, row = (y - 103) // 2, (y - 103) % 2
        for x in range(50, 71):
            rel = (x - 50) / 21
            if x == (58 if board == 0 else 64):
                c = PLANK[2]  # where two lengths of board meet
            else:
                i = (6 if row == 0 else 5) - board - (1 if rel > 0.6 else 0)
                c = fleck(PLANK, i, x, y, lit=1 - rel, s=32)
            put(x, y, c)
    for x in range(50, 71):  # its front beam, in shade, with a nail now and then
        put(x, 107, PLANK[3] if (x - 51) % 8 else IRON[5])
    for y in range(103, 108):
        put(70, y, PLANK[2])


def build(lit):
    global img
    keep = [row[:] for row in img]
    lamp_room(lit)
    cottage(lit)
    jetty()
    # the outline: #120c18 on every empty pixel that touches the picture (not below the waterline, not the shadow)
    solid = lambda x, y: 0 <= x < W and 0 <= y < H and img[y][x] not in (None, SHADOW) and (x, y) not in under
    edge = []
    for y in range(H):
        for x in range(W):
            if img[y][x] in (None, SHADOW) and (x, y) not in under and y < WATERLINE + 1:
                if any(solid(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    edge.append((x, y))
    for (x, y) in edge:
        put(x, y, OUT)
    out = [row[:] for row in img]
    img = keep
    return out


POOL = "ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!$%&*+-/:;<>?^_~|()[]{}',`"


def write(rows_px, name, pal):
    lines = ["".join(pal[c] if c else "." for c in r) for r in rows_px]
    used = sorted({c for r in rows_px for c in r if c}, key=lambda c: pal[c])
    out = [f"# cove_{name} (planned by hand: game/art-src/glyph/plans/cove_lighthouse2.py)", f"SIZE {W} {H}"]
    out += [f"{pal[c]}={c}" for c in used] + lines
    (HERE / f"cove_{name}.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
    return len(used)


if __name__ == "__main__":
    day, night = build(False), build(True)
    colours = {c for frame in (day, night) for r in frame for c in r if c}
    pal = {c: "K" if c == OUT else None for c in colours}
    free = iter(POOL)
    for c in sorted(colours):
        if pal[c] is None:
            pal[c] = next(free)
    print("shades: day", write(day, "lighthouse2", pal), "lit", write(night, "lighthouse2_lit", pal))
