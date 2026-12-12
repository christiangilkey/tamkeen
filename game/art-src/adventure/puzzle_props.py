"""The Adventure puzzle props (game/adventure-areas-art-brief.md, "Shared pieces": secrets and puzzles), drawn to
game/ART-STYLE.md by the asset chat.

Laid out as letters and shaded like the shrines (shrine_props.py): light from the top left, a few flecks, Resurrect 64
only, one #2e222f outline outside only. Puzzle magic is teal (the same glow as the standing stone's lines); light,
water, sound rings and glints are drawn after the shading, so they have no outline. Each piece stands on the bottom
edge of its frame, centred. Writes plans/<name>_<n>.txt, which the Aseprite drawing (through the MCP) must match pixel
for pixel, and preview/<name>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/puzzle_props.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import preview  # noqa: E402
from fx_v2 import write_plan  # noqa: E402
from village_props import shade  # noqa: E402
from shrine_props import Canvas, GREY, WARM, SLATE, OAK, IRON, MOSS  # noqa: E402

TEAL = ("#0b5e65", "#0b8a8f", "#0eaf9b", "#30e1b9", "#8ff8e2")      # darkest first
WATER = ("#4d65b4", "#4d9be6", "#8fd3ff", "#ffffff")


# ================================================================ word_stone: 16 x 32, 3 frames
# A standing stone, rounded at the top, on a footing of field stones, with a smooth raised panel carved with three
# Muffle glyph. Dark (unanswered: the glyph cut deep, a dark groove with a pale lip under each stroke, so it reads as
# carved; the owner's Decision 11 B, 2026-12-12, after the first three faint grey lines left the stone looking blank);
# lit (answered: the glyph and a rim round the panel glow teal, two motes over the top); spent (the glyph a dim teal
# in its groove, the glow gone). The glyph is the "word" mark, arms raised over a crossed stem: unlike the door's
# four glyphs, and unlike any Latin letter or digit (an S of script was tried and read as "2").
WORD_GLYPH = ["#.#", "###", ".#.", "#.#", ".#."]
LINES = [(7 + i, 13 + r) for r, row in enumerate(WORD_GLYPH) for i, c in enumerate(row) if c == "#"]


def word_stone(f):
    cv = Canvas(16, 32)
    cv.oval(8, 10, 5.2, 7.5, "s")
    cv.rect(3, 10, 12, 27, "s")
    cv.rect(2, 27, 13, 30, "b")                                         # the footing
    cv.rect(2, 27, 13, 27, "B")
    cv.rect(5, 11, 10, 19, "p")                                         # the smooth panel
    fixed = {}
    if f != 1:                                                          # the groove's lit lower lip
        for x, y in LINES:
            if (x, y + 1) not in LINES:
                fixed[(x, y + 1)] = "#c7dcd0"
    for xy in LINES:
        fixed[xy] = ("#2e222f", TEAL[4], TEAL[1])[f]
    if f == 1:
        for xy in (LINES[0], LINES[-1]):
            fixed[xy] = "#ffffff"
    for x in (5, 9):                                                    # the footing's joints
        fixed[(x, 29)] = "#45293f"
        fixed[(x, 30)] = "#45293f"
    for x, y in ((3, 26), (12, 25), (12, 26), (4, 27)):                 # moss at the foot
        fixed[(x, y)] = MOSS[(x + y) % 2]
    g = shade(cv.rows(), dict(s=(GREY, 2, 0.5), p=(GREY, 3, 0.15), b=(WARM, 2, 0.6), B=(WARM, 3, 0.3)), fixed=fixed)
    if f == 1:
        for x in range(4, 12):                                          # the rim of light round the panel
            g[10][x] = TEAL[2]
            g[20][x] = TEAL[2]
        for y in range(11, 20):
            g[y][4] = TEAL[2]
            g[y][11] = TEAL[2]
        g[1][7] = TEAL[4]
        g[0][10] = TEAL[3]
    return g


# ================================================================ meaning_tile: 16 x 16, 3 frames
# A pale floor slab with an engraved frame (the game writes the meaning inside it). Plain (raised a little, its front
# edge showing); stood on (pressed flush, a shade darker); right (pressed, the frame glowing teal).
def meaning_tile(f):
    cv = Canvas(16, 16)
    fixed = {}
    if f == 0:
        cv.rect(1, 2, 14, 13, "t")
        cv.rect(1, 14, 14, 14, "e")
        y0 = 4
    else:
        cv.rect(1, 3, 14, 14, "t")
        y0 = 5
    for x in range(3, 13):
        fixed[(x, y0)] = "#625565"
        fixed[(x, y0 + 7)] = "#625565"
    for y in range(y0, y0 + 8):
        fixed[(3, y)] = "#625565"
        fixed[(12, y)] = "#625565"
    if f == 2:
        for xy in fixed:
            fixed[xy] = TEAL[3]
        for xy in ((3, y0), (12, y0), (3, y0 + 7), (12, y0 + 7)):
            fixed[xy] = TEAL[4]
    key = dict(t=(GREY, 3 if f == 0 else 2, 0.3), e=(GREY, 1, 0.2))
    g = shade(cv.rows(), key, fixed=fixed)
    if f == 2:
        for x in range(4, 12):                                          # light just inside the frame
            g[y0 + 1][x] = TEAL[2]
            g[y0 + 6][x] = TEAL[2]
        for y in range(y0 + 2, y0 + 6):
            g[y][4] = TEAL[2]
            g[y][11] = TEAL[2]
    return g


# ================================================================ glyph_door: 32 x 48, 5 frames
# A stone door in a frame of two jambs and a lintel; four glyph slots along the lintel. Shut (the slots dark, the
# glyphs only faint carving); 1, 2, 3 glyphs lit (left to right); open (the slab sunk into the floor, a dark way in,
# all four glyphs lit).
GLYPHS = ([".##", "#..", "#..", ".##"],                                 # moon
          [".#.", "###", ".#.", ".#."],                                 # tree
          ["#.#", "#.#", ".#.", ".#."],                                 # rain
          ["###", "#.#", "###", ".#."])                                 # sun
SLOTS = (4, 10, 17, 23)


def glyph_door(f):
    cv = Canvas(32, 48)
    cv.rect(1, 44, 30, 46, "b")                                         # the floor slab
    cv.rect(1, 44, 30, 44, "B")
    cv.rect(2, 12, 7, 43, "j")                                          # the jambs
    cv.rect(24, 12, 29, 43, "j")
    cv.rect(2, 4, 29, 11, "l")                                          # the lintel
    cv.rect(1, 2, 30, 3, "L")
    if f < 4:
        cv.rect(8, 12, 23, 43, "d")                                     # the door slab
    else:
        cv.rect(8, 12, 23, 40, "v")                                     # the way in
        cv.rect(8, 41, 23, 43, "d")                                     # the slab, sunk
    fixed = {}
    for y in (18, 25, 32, 39):                                          # the jambs' courses
        for x in list(range(2, 8)) + list(range(24, 30)):
            fixed[(x, y)] = "#3e3546"
    for x in (9, 16, 22):                                               # the floor slab's joints
        fixed[(x, 45)] = "#3e3546"
        fixed[(x, 46)] = "#3e3546"
    if f < 4:
        for y in range(23, 32):                                         # a carved ring on the slab
            for x in range(11, 21):
                d = math.hypot(x + 0.5 - 16, y + 0.5 - 27.5)
                if 3.2 < d <= 4.3:
                    fixed[(x, y)] = "#3e3546"
        fixed[(15, 27)] = "#3e3546"
        fixed[(16, 28)] = "#3e3546"
    lit = 4 if f == 4 else f
    for k, x0 in enumerate(SLOTS):
        on = k < lit
        for y in range(5, 11):
            for x in range(x0, x0 + 5):
                fixed[(x, y)] = TEAL[0] if on else "#2e222f"
        for j, row in enumerate(GLYPHS[k]):
            for i, ch in enumerate(row):
                if ch == "#":
                    fixed[(x0 + 1 + i, 6 + j)] = TEAL[4] if on else "#3e3546"
    for x, y in ((2, 43), (3, 43), (29, 42), (29, 43), (1, 46)):        # moss
        fixed[(x, y)] = MOSS[(x + y) % 2]
    key = dict(b=(GREY, 2, 0.5), B=(GREY, 3, 0.3), j=(GREY, 2, 0.5), l=(GREY, 2, 0.4), L=(GREY, 3, 0.2),
               d=(SLATE, 2, 0.4), v="#2e222f")
    g = shade(cv.rows(), key, fixed=fixed)
    if f == 4:
        for x in range(8, 24):                                          # the floor inside, faintly lit
            g[40][x] = "#3e3546"
            if 10 <= x <= 21:
                g[39][x] = "#3e3546" if x % 3 else "#2e222f"
        for x in range(10, 22, 3):                                      # teal light spilling over the sunk slab
            g[41][x] = TEAL[2]
    return g


# ================================================================ glyph_tile: 16 x 16, 4 frames (one glyph each)
# A small square block of pale stone, its top carved with one of the four Muffle glyphs (twice the door's size, cut
# in teal), its front face showing below.
def glyph_tile(f):
    cv = Canvas(16, 16)
    cv.rect(2, 2, 13, 11, "t")
    cv.rect(2, 12, 13, 14, "F")
    fixed = {}
    for j, row in enumerate(GLYPHS[f]):
        for i, ch in enumerate(row):
            if ch == "#":
                for dx in (0, 1):
                    for dy in (0, 1):
                        fixed[(5 + 2 * i + dx, 3 + 2 * j + dy)] = TEAL[2] if dx == dy == 0 else TEAL[1]
    return shade(cv.rows(), dict(t=(GREY, 3, 0.4), F=(GREY, 1, 0.3)), fixed=fixed)


# ================================================================ echo_statue: 16 x 32, 3 frames
# A Muffle carved in stone on a plinth: the pointed hood (a patch on it), the dark face with two eyes, the round robe
# and mitten hands. Still (the eyes a faint teal); speaking (the eyes bright, rings of sound either side); quiet (the
# eyes shut, two short lines).
def echo_statue(f):
    cv = Canvas(16, 32)
    cv.rect(2, 26, 13, 30, "b")                                         # the plinth
    cv.rect(2, 26, 13, 26, "B")
    for y in range(14, 26):                                             # the robe
        half = 4 + (y - 14) * 0.22
        cv.rect(int(round(8 - half)), y, int(round(8 + half)) - 1, y, "r")
    cv.oval(8, 10, 5.0, 5.4, "h")                                       # the hood
    for x, y in ((10, 5), (11, 4), (12, 4), (12, 3), (13, 3)):          # its point, falling to the right
        cv.put(x, y, "h")
    cv.oval(3.6, 20.5, 1.6, 1.8, "m")                                   # the mittens
    cv.oval(12.4, 20.5, 1.6, 1.8, "m")
    fixed = {}
    for x, y in ((5, 7), (6, 7), (5, 8), (6, 8)):                        # the hood's patch
        fixed[(x, y)] = "#625565" if (x + y) % 2 else "#45293f"
    for y in range(9, 14):                                              # the dark face
        for x in range(5, 11):
            if ((x + 0.5 - 8) / 3.2) ** 2 + ((y + 0.5 - 11.3) / 2.5) ** 2 <= 1:
                fixed[(x, y)] = "#2e222f"
    eye = (TEAL[1], TEAL[4], None)[f]
    for x in (6, 9):
        if eye:
            fixed[(x, 10)] = eye
            fixed[(x, 11)] = eye
        else:
            fixed[(x, 11)] = "#625565"
    for x in (4, 11):                                                   # the plinth's joints
        fixed[(x, 28)] = "#45293f"
        fixed[(x, 29)] = "#45293f"
    for x, y in ((2, 25), (3, 25), (13, 25)):
        fixed[(x, y)] = MOSS[(x + y) % 2]
    key = dict(h=(GREY, 2, 0.5), r=(GREY, 2, 0.6), m=(GREY, 3, 0.3), b=(WARM, 2, 0.4), B=(WARM, 3, 0.2))
    g = shade(cv.rows(), key, fixed=fixed)
    if f == 1:
        g[8][1] = TEAL[3]                                               # rings of sound
        for y in range(9, 13):
            g[y][0] = TEAL[4]
        g[13][1] = TEAL[3]
        g[8][14] = TEAL[3]
        for y in range(9, 13):
            g[y][15] = TEAL[4]
        g[13][14] = TEAL[3]
        g[10][6] = g[10][9] = "#ffffff"
    return g


# ================================================================ letter_tile: 16 x 16, 2 frames
# A loose tile of pale sandstone for "spell the lock" (the game writes the letter on it). Plain (lying loose, its
# front edge showing); placed (seated flush in a stone socket, a thin teal light round it).
def letter_tile(f):
    cv = Canvas(16, 16)
    fixed = {}
    if f == 0:
        cv.rect(3, 4, 12, 12, "t")
        cv.rect(3, 13, 12, 14, "F")
    else:
        cv.rect(1, 4, 14, 14, "s")
        cv.rect(3, 6, 12, 13, "t")
        for x in range(2, 14):
            fixed[(x, 5)] = TEAL[2]
            fixed[(x, 14)] = TEAL[1]
        for y in range(5, 15):
            fixed[(2, y)] = TEAL[2]
            fixed[(13, y)] = TEAL[1]
    key = dict(t=(WARM, 3, 0.3), F=(WARM, 1, 0.3), s=(SLATE, 2, 0.4))
    return shade(cv.rows(), key, fixed=fixed)


# ================================================================ plate: 16 x 16, 2 frames
# A pressure plate of pale stone in a dark stone surround, a small Muffle mark on it. Up (raised, its side showing);
# down (pressed flush, the mark lit teal).
def plate(f):
    cv = Canvas(16, 16)
    cv.rect(1, 8, 14, 14, "s")
    fixed = {}
    if f == 0:
        cv.rect(3, 5, 12, 10, "p")
        cv.rect(3, 11, 12, 12, "P")
        my = 7
    else:
        cv.rect(3, 9, 12, 13, "p")
        my = 10
    for xy in ((7, my), (8, my), (7, my + 1), (8, my + 1)):
        fixed[xy] = "#625565" if f == 0 else TEAL[3]
    if f:
        fixed[(7, my)] = TEAL[4]
    key = dict(s=(SLATE, 2, 0.4), p=(GREY, 3 if f == 0 else 2, 0.25), P=(GREY, 1, 0.2))
    return shade(cv.rows(), key, fixed=fixed)


# ================================================================ crate: 16 x 16, 1 frame
# A pushable crate of oak boards with iron corners, a rope handle on its front and a bright lip to its lid. Redone
# 2026-12-12 at the areas chat's word: the first, dark oak crate was lost on the dark dungeon floor beside the creature,
# so the boards are a step lighter, the lid's front edge is lit, and the rope handle and its two pale rivets say "push me".
def crate(_f):
    cv = Canvas(16, 16)
    cv.rect(2, 2, 13, 5, "T")                                           # the lid, seen from above
    cv.rect(2, 6, 13, 14, "f")                                          # the front: two boards
    for x in (2, 13):
        for y in range(6, 15):
            cv.put(x, y, "i")                                           # the iron corner bands
    fixed = {}
    for x in (6, 10):                                                   # the lid's board joints
        fixed[(x, 3)] = "#9e4539"
        fixed[(x, 4)] = "#9e4539"
    for x in range(3, 13):                                              # the lid's front edge, lit
        fixed[(x, 5)] = "#fbb954" if x < 9 else "#e6904e"
        fixed[(x, 10)] = "#6e2727"                                      # the joint between the boards
    for xy in ((2, 7), (13, 7), (2, 13), (13, 13)):                     # the bands' rivets
        fixed[xy] = "#c7dcd0" if xy[0] == 2 else "#9babb2"
    fixed[(5, 7)] = "#c7dcd0"; fixed[(10, 7)] = "#9babb2"               # the handle's rivets, and its rope
    for xy in ((5, 8), (6, 9), (7, 9), (8, 9), (9, 9), (10, 8)):
        fixed[xy] = "#ab947a" if xy[0] < 8 else "#966c6c"
    return shade(cv.rows(), dict(T=(OAK, 3, 0.4), f=(OAK, 2, 0.5), i=(IRON, 2, 0.0)), fixed=fixed)


# ================================================================ chain_lantern: 16 x 32, 3 frames
# An iron lantern on a wooden post with a stone foot, for the lantern chain. Dark (cold glass); lighting (a small
# flame catching); lit (the glass full of light; lamp_glow goes round it in the game).
def chain_lantern(f):
    cv = Canvas(16, 32)
    cv.rect(5, 28, 10, 30, "b")                                         # the foot
    cv.rect(5, 28, 10, 28, "B")
    cv.rect(7, 13, 8, 27, "w")                                          # the post
    cv.rect(7, 1, 8, 2, "c")                                            # the ring
    cv.rect(5, 3, 10, 4, "c")                                           # the cap
    cv.rect(4, 4, 11, 4, "c")
    cv.rect(5, 5, 5, 11, "c")                                           # the frame
    cv.rect(10, 5, 10, 11, "c")
    cv.rect(5, 12, 10, 12, "c")
    cv.rect(6, 5, 9, 11, "g")
    glass = ("#3e3546", "#45293f", "#f9c22b")[f]
    key = dict(b=(WARM, 2, 0.4), B=(WARM, 3, 0.2), w=(OAK, 2, 0.4), c=(IRON, 2, 0.0), g=glass)
    fixed = {}
    if f == 0:
        fixed[(6, 6)] = "#625565"
        fixed[(6, 7)] = "#625565"
    elif f == 1:
        fixed[(7, 10)] = "#f79617"
        fixed[(8, 10)] = "#f79617"
        fixed[(7, 9)] = "#f9c22b"
        fixed[(8, 8)] = "#fbff86"
        fixed[(6, 11)] = fixed[(9, 11)] = "#694f62"
    else:
        for x in (7, 8):
            for y in range(6, 11):
                fixed[(x, y)] = "#fbff86"
        fixed[(7, 8)] = fixed[(8, 9)] = "#ffffff"
    return shade(cv.rows(), key, fixed=fixed)


# ================================================================ sluice_wheel: 32 x 32, 4 frames (a loop)
# A handwheel that works a tide gate: an iron rim with six oak spokes and six handles, a brass hub, on a post set in
# a stone block. Each frame turns it 15 degrees (a sixth of a turn over the loop's 4 frames, so it repeats).
CX, CY = 16, 14


def sluice_wheel(f):
    cv = Canvas(32, 32)
    cv.rect(4, 25, 27, 30, "b")                                         # the stone block
    cv.rect(4, 25, 27, 25, "B")
    cv.rect(14, 14, 17, 24, "w")                                        # the post behind the wheel
    rot = math.radians(15 * f)
    for y in range(32):
        for x in range(32):
            dx, dy = x + 0.5 - CX, y + 0.5 - CY
            d = math.hypot(dx, dy)
            if d > 12.8:
                continue
            a = math.atan2(dy, dx) - rot
            near = min(abs(((a - k * math.pi / 3) + math.pi) % (2 * math.pi) - math.pi) for k in range(6))
            perp = d * math.sin(near)
            if d <= 2.6:
                cv.g[y][x] = "H"
            elif 9.2 < d <= 11.2:
                cv.g[y][x] = "R"
            elif d <= 9.2 and perp <= 0.75:
                cv.g[y][x] = "S"
            elif 11.2 < d and perp <= 0.9:
                cv.g[y][x] = "P"
    fixed = {}
    for x in (9, 16, 22):
        fixed[(x, 28)] = "#45293f"
        fixed[(x, 29)] = "#45293f"
    fixed[(CX - 1, CY - 1)] = "#fbff86"
    key = dict(b=(GREY, 2, 0.5), B=(GREY, 3, 0.3), w=(OAK, 1, 0.3), H=("9e4539 f79617 f9c22b fbff86".split(), 1, 0.0),
               R=(IRON, 2, 0.2), S=(OAK, 3, 0.2), P=(OAK, 3, 0.0))
    return shade(cv.rows(), key, fixed=fixed)


# ================================================================ tide_gate: 16 x 32, 3 frames
# A wooden sluice gate: two oak posts under a beam, a stone sill, and a plank panel with an iron band that slides up.
# Shut (the panel down to the sill); half (raised, water rushing under it); open (raised to the beam, water through).
def tide_gate(f):
    cv = Canvas(16, 32)
    cv.rect(1, 28, 14, 30, "s")                                         # the sill
    cv.rect(1, 28, 14, 28, "S")
    cv.rect(1, 5, 3, 27, "p")                                           # the posts
    cv.rect(12, 5, 14, 27, "p")
    cv.rect(1, 2, 14, 4, "t")                                           # the beam
    bottom = (27, 19, 11)[f]
    cv.rect(4, 5, 11, bottom, "g")                                      # the panel
    fixed = {}
    for x in (6, 9):
        for y in range(5, bottom + 1):
            fixed[(x, y)] = "#45293f"
    for y in (bottom - 2,):
        for x in range(4, 12):
            fixed[(x, y)] = "#625565"
        fixed[(5, y)] = fixed[(10, y)] = "#9babb2"
    for x in (5, 10):
        fixed[(x, 29)] = "#3e3546"
        fixed[(x, 30)] = "#3e3546"
    key = dict(s=(GREY, 2, 0.5), S=(GREY, 3, 0.3), p=(OAK, 1, 0.4), t=(OAK, 2, 0.3), g=(OAK, 3, 0.5))
    g = shade(cv.rows(), key, fixed=fixed)
    for y in range(bottom + 1, 28):                                     # the water under the panel
        for x in range(4, 12):
            if x in (4, 11):
                c = WATER[0]
            elif (y - 2 * f) % 5 == 0 and x % 3 == 1:
                c = WATER[3]
            elif (x + (y - 2 * f) // 3) % 4 == 0:
                c = WATER[2]
            else:
                c = WATER[1]
            g[y][x] = c
    if f:
        for x in range(4, 12):                                          # foam where it spills over the sill
            g[27][x] = WATER[3] if x % 2 else WATER[2]
            g[bottom + 1][x] = WATER[2] if (x + f) % 3 else WATER[3]
    return g


# ================================================================ side_exit: 16 x 16, 1 frame
# The way back up out of a side cave: a rope ladder hanging from above, daylight at the top, the ropes' ends coiled on
# the floor.
def side_exit(_f):
    cv = Canvas(16, 16)
    cv.rect(4, 0, 4, 12, "r")
    cv.rect(11, 0, 11, 12, "r")
    for y in (2, 5, 8, 11):
        cv.rect(5, y, 10, y, "w")
    cv.rect(2, 13, 5, 14, "c")                                          # the coils
    cv.rect(10, 13, 13, 14, "c")
    fixed = {(3, 13): "#694f62", (12, 14): "#694f62"}
    g = shade(cv.rows(), dict(r=(WARM, 3, 0.2), w=(OAK, 3, 0.3), c=(WARM, 2, 0.4)), fixed=fixed)
    for x in range(5, 11):                                              # daylight from the top
        g[0][x] = "#ffffff" if 6 <= x <= 9 else "#c7dcd0"
        if g[1][x] != "#ffffff":
            g[1][x] = "#c7dcd0" if (x % 2) else g[1][x]
    return g


def frames(name, fn, labels):
    return [(f"{name}_{i + 1}", fn(i), lab) for i, lab in enumerate(labels)]


PROPS = {
    "word_stone": frames("word_stone", word_stone, ["Word stone: dark", "Word stone: lit (answered)",
                                                    "Word stone: spent"]),
    "meaning_tile": frames("meaning_tile", meaning_tile, ["Meaning tile: plain", "Meaning tile: stood on",
                                                          "Meaning tile: right"]),
    "glyph_door": frames("glyph_door", glyph_door, ["Glyph door: shut", "Glyph door: 1 glyph lit",
                                                    "Glyph door: 2 glyphs lit", "Glyph door: 3 glyphs lit",
                                                    "Glyph door: open"]),
    "glyph_tile": frames("glyph_tile", glyph_tile, ["Glyph tile: moon", "Glyph tile: tree", "Glyph tile: rain",
                                                    "Glyph tile: sun"]),
    "echo_statue": frames("echo_statue", echo_statue, ["Echo statue: still", "Echo statue: speaking",
                                                       "Echo statue: quiet"]),
    "letter_tile": frames("letter_tile", letter_tile, ["Letter tile: plain", "Letter tile: placed"]),
    "plate": frames("plate", plate, ["Pressure plate: up", "Pressure plate: down"]),
    "crate": frames("crate", crate, ["Pushable crate"]),
    "chain_lantern": frames("chain_lantern", chain_lantern, ["Chain lantern: dark", "Chain lantern: lighting",
                                                             "Chain lantern: lit"]),
    "sluice_wheel": frames("sluice_wheel", sluice_wheel, [f"Sluice wheel, frame {i + 1} of 4" for i in range(4)]),
    "tide_gate": frames("tide_gate", tide_gate, ["Tide gate: shut", "Tide gate: half", "Tide gate: open"]),
    "side_exit": frames("side_exit", side_exit, ["Side exit: rope ladder up"]),
}

if __name__ == "__main__":
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr, scale=6 if len(fr[0][1][0]) <= 16 else 4)
