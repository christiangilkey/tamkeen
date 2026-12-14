"""The Waystone's platform: a wide, low slab of cut stone the Waystone stands in the middle of, so it reads at a glance.

The owner, 2026-12-13: "I feel like the waystones aren't obvious enough on their location. I feel like there should be
a platform around the waystones." Then, seeing the first three (a tall dais, two tiers, a dais with a glyph ring): "I
want the platform to be wider, for it to be a small step from the floor only and for the creature to be able to walk
on it with the waystone in the middle."

So: one low step (a 2 px face), wide enough for a grown creature to stand on it beside the stone on either side, the
stone's foot in the middle. Cut flagstones in rings round a round centre stone, with a groove near the rim and Muffle
glyphs cut along it: grey while the stone sleeps, teal once it wakes (the first pick's ring, kept: it fits a flat slab).

Drawn to game/ART-STYLE.md: Resurrect 64 only, light from the top left, flecks, one #2e222f outline outside only, a
weathered (not perfectly round) rim with a chipped slab. Two frames: dormant, awake. W x H = 144 x 49; the Waystone's
foot (its own row 45, x 24) stands on the platform's row FOOT at x 72. The slab is ground: the game draws it under
everything and it blocks nothing (only the stone does).

Writes plans/waystone_base_<k>.txt, which the Aseprite drawing (through the MCP) must match pixel for pixel.
Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/waystone_base.py
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import OUT, write_plan  # noqa: E402

W, H = 144, 49
CX, CY, RX, RY, RISE_PX = 72, 23, 69.5, 21.5, 2
FOOT = 24
TOP = ["#625565", "#7f708a", "#9babb2", "#c7dcd0"]            # the slab's top: deep joint, joint/shade, body, lit
RISE = ["#3e3546", "#625565", "#7f708a", "#9babb2"]           # its front face: deep, shade, body, lit
MOSS = ["#165a4c", "#239063", "#547e64"]
TEAL_DEEP, TEAL, TEAL_PALE = "#0eaf9b", "#30e1b9", "#8ff8e2"   # the Remembered teal (as the Waystone's glyphs)
RINGS = (0.30, 0.62)                                           # the round centre stone, an inner ring, an outer ring
SPOKES = [[], [-math.pi + k * math.pi / 4 for k in range(9)], [-math.pi + k * math.pi / 7 + 0.2 for k in range(15)]]
GROOVE = 0.86
CHIPS = {(118, 40), (119, 40), (120, 40), (120, 39), (121, 39), (22, 41), (23, 41)}


def noise(x, y, s=0):
    """A fixed hash in [0, 1): the flecks, the same every run."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def shape():
    top, pol = set(), {}
    for y in range(H):
        for x in range(W):
            dx, dy = (x + 0.5 - CX) / RX, (y + 0.5 - CY) / RY
            r, a = math.hypot(dx, dy), math.atan2(dy, dx)
            edge = 1 + 0.018 * math.sin(3 * a + 1.3) + 0.014 * math.sin(7 * a + 0.4)
            if r <= edge and (x, y) not in CHIPS:
                top.add((x, y))
                pol[(x, y)] = (r / edge, a)
    face = {(x, y + k) for (x, y) in top for k in range(1, RISE_PX + 1)} - top
    return top, face, pol


TOP_CELLS, FACE, POL = shape()


def slab(p):
    r, a = POL[p]
    ring = sum(r >= b for b in RINGS)
    return ring, sum(a >= s for s in SPOKES[ring])


def lr(x, y):
    return (x - CX) / RX + (y - CY) / (RY * 1.6)                # + towards the lower right


def shade_top(g):
    seams = {p for p in TOP_CELLS if any(q in TOP_CELLS and slab(q) != slab(p)
                                         for q in ((p[0] + 1, p[1]), (p[0], p[1] + 1)))}
    for (x, y) in TOP_CELLS:
        l, n = lr(x, y), noise(x, y, 1)
        tone = noise(*slab((x, y)), 12)
        k = 2                                                  # each slab one tone; light falls off to the lower right
        if l > 0.55 or l > 0.3 and n < 0.5 or tone < 0.28 and l > -0.2:
            k = 1
        elif l < -0.65 or l < -0.45 and n < 0.5 or tone > 0.78 and l < 0.1:
            k = 3
        if n > 0.975:                                          # a rare fleck, a shade or a glint
            k = max(1, k - 1) if l > 0 else min(3, k + 1)
        if (x, y - 1) not in TOP_CELLS and x < CX + 20 or (x - 1, y) not in TOP_CELLS and y < CY + 8:
            k = 3                                              # the lit rim, top and left
        if (x, y) in seams:
            k = 0 if l > 0.35 else 1
        elif (x, y - 1) in seams or (x - 1, y) in seams:
            k = max(k, 3 if l < 0.3 else 2)                    # a seam's lower lip catches the light
        if (x, y + 1) not in TOP_CELLS:                        # the front edge over the step
            k = 3 if x < CX + 16 else 2
        g[y][x] = TOP[k]
        if k == 2 and 0.50 < n < 0.51:                        # weathering: a rare warm fleck, a speck of lichen
            g[y][x] = "#ab947a" if l < 0 else "#966c6c"
        elif k == 2 and 0.40 < n < 0.408:
            g[y][x] = "#92a984"


def shade_face(g):
    joints = set(range(9, W, 13))
    for (x, y) in FACE:
        n = noise(x, y, 8)
        k = 2 if x < CX - 24 else 1 if x < CX + 26 else 0
        if noise(sum(x >= j for j in joints), 3, 6) > 0.7 and k < 2 and n < 0.5:
            k += 1
        if n < 0.15:
            k = max(0, k - 1)
        if (x, y - 1) not in FACE:                             # just under the rim
            k = max(0, k - 1)
        if x in joints:
            k = 0
        g[y][x] = RISE[k]


# The groove near the rim and the glyphs cut across it, placed by angle all the way round (the back ones half hidden
# by the stone, as they would be).
GLYPHS = [["#.#", ".#.", "#.."], ["##.", "#.#", ".##"], [".#.", "###", "#.#"], ["#..", "###", "..#"],
          ["###", "..#", ".#."], ["#.#", "#.#", ".#."], [".##", "#..", "##."], ["#.#", "###", "#.."]]
GLYPH_ANGLES = [math.radians(d) for d in (0, 42, 90, 138, 180, 222, 318)]


def runes(g, awake):
    cut = {p for p in TOP_CELLS if POL[p][0] >= GROOVE and any(
        q in TOP_CELLS and POL[q][0] < GROOVE for q in ((p[0] + 1, p[1]), (p[0] - 1, p[1]), (p[0], p[1] + 1),
                                                        (p[0], p[1] - 1)))}
    marks = set()
    for i, a in enumerate(GLYPH_ANGLES):
        gx = round(CX + math.cos(a) * RX * (GROOVE - 0.005)) - 1
        gy = round(CY + math.sin(a) * RY * (GROOVE - 0.005)) - 1
        for dy, row in enumerate(GLYPHS[i % len(GLYPHS)]):
            for dx, ch in enumerate(row):
                if ch == "#" and (gx + dx, gy + dy) in TOP_CELLS:
                    marks.add((gx + dx, gy + dy))
    cut |= marks
    for (x, y) in cut:
        if (x, y + 1) in TOP_CELLS and (x, y + 1) not in cut:
            g[y + 1][x] = TEAL_DEEP if awake else TOP[3]
    for (x, y) in cut:
        if awake:
            g[y][x] = TEAL_PALE if (x, y) in marks and noise(x, y, 9) < 0.35 else TEAL
        else:
            g[y][x] = TOP[0] if (x, y) in marks else TOP[1]


def outline(g, cells):
    for y in range(H):
        for x in range(W):
            if (x, y) not in cells and any((x + dx, y + dy) in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT


def moss(g):
    """Moss where the slab meets the ground at its sides and front, never on the walkway's middle."""
    for (x, y) in sorted(FACE | TOP_CELLS):
        r = POL[(x, y)][0] if (x, y) in POL else 1.0
        n = noise(x, y, 21)
        if r > 0.93 and n < 0.05 and abs(x - CX) > 20 and g[y][x] not in (None, OUT):
            g[y][x] = MOSS[1 if (x, y) in FACE else 2]
            if (x, y + 1) in FACE and n < 0.03:
                g[y + 1][x] = MOSS[0]


def build(awake):
    g = [[None] * W for _ in range(H)]
    shade_top(g)
    shade_face(g)
    runes(g, awake)
    moss(g)
    outline(g, TOP_CELLS | FACE)
    return g


if __name__ == "__main__":
    for k, awake in enumerate((False, True)):
        n = write_plan(f"waystone_base_{k + 1}", build(awake),
                       f"Waystone platform: a wide low slab, {'awake' if awake else 'dormant'}")
        print(f"waystone_base_{k + 1}", n, "colours")
