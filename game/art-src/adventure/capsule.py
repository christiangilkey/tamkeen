"""The letter capsule: Adventure's small pickup that gives loose letters (replacing the hint cards, the owner 2026-12-13).

A Muffle letter capsule lying on the ground: a rounded violet capsule with domed brass end caps, the loose letter's
ring (as ui/letter.png) on its side, violet light leaking at the seams. Typed by hand, one letter a pixel, one #2e222f
outline outside only, Resurrect 64 only.

Frames (16 x 20, its foot on row 18; the ground shadow is the game's):
  1-4  idle: still; a glint on the left cap; up 1 px with the ring flashing; up 1 px, a glint along it
  5-7  open: the right cap pops off on a burst of light; three letters leaping out; the empty capsule, sparks fading
Also capsule_icon (12 x 12): the same case for the Item book's Capsule pouch.

Writes plans/capsule_<k>.txt and plans/capsule_icon_1.txt (the Aseprite drawing must match them pixel for pixel).
Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/capsule.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import write_plan  # noqa: E402

KEY = {"o": "#2e222f", "1": "#9e4539", "2": "#f79617", "3": "#f9c22b", "4": "#fbff86",
       "a": "#45293f", "b": "#6b3e75", "c": "#905ea9", "d": "#a884f3", "e": "#eaaded", "w": "#ffffff"}

def pod(spans, caps, ring, streak):
    """A capsule's rows: spans[y] = (x0, x1) inside; caps = (last left cap x, first right cap x); ring = (x, y, rows)
    of the letter's ring; streak = (y, x0, x1) the lit streak along its top. Brass caps shaded as domes (lit to the top
    left), the violet middle as a cylinder (lit along the top), a few flecks, a seam of light where the caps meet it."""
    H, W = len(spans) + 2, 16
    rows = [["."] * W for _ in range(H)]
    n = len(spans)
    for j, (x0, x1) in enumerate(spans):
        y = j + 1
        t = j / max(1, n - 1)                                # 0 at the top, 1 at the bottom
        for x in range(x0, x1 + 1):
            if x <= caps[0] or x >= caps[1]:
                k = 4 if t < 0.2 else 3 if t < 0.45 else 2 if t < 0.7 else 1
                if x >= caps[1]:
                    k -= 1
                if x == caps[0] or x == caps[1]:
                    k = max(1, k - 1)                        # the cap's lip against the middle
                rows[y][x] = "1234"[max(0, min(3, k - 1))]
            else:
                v = "ddcccbbb"[min(7, int(t * 8))] if t > 0.1 else "d"
                if x >= caps[1] - 2 and t > 0.1:
                    v = {"d": "c", "c": "b", "b": "a"}[v]    # the shade side, right
                if (x * 7 + y * 3) % 11 == 0 and v in "cb":
                    v = "c" if v == "b" else "b"             # a fleck
                elif t > 0.7 and (x + y) % 3 == 0:
                    v = "a"                                  # deep flecks underneath
                rows[y][x] = v
        for x in (x0 - 1, x1 + 1):
            rows[y][x] = "o"
    for x in range(spans[0][0], spans[0][1] + 1):
        rows[0][x] = "o"
    for x in range(spans[-1][0], spans[-1][1] + 1):
        rows[H - 1][x] = "o"
    for j in range(n - 1):                                   # close the outline where a row is wider than the next
        (a0, a1), (b0, b1) = spans[j], spans[j + 1]
        for x in range(b0, a0):
            rows[j + 1][x] = rows[j + 1][x] if rows[j][x] == "o" else rows[j + 1][x]
    sy, sx0, sx1 = streak
    for x in range(sx0, sx1 + 1):
        rows[sy][x] = "w" if x == sx0 + 1 else "e"
    rx, ry, pat = ring
    for j, r in enumerate(pat):
        for i, ch in enumerate(r):
            if ch != ".":
                rows[ry + j][rx + i] = ch
    return ["".join(r) for r in rows]


RING5 = [".eed.", "ebbbd", "ebwbd", "dbbba", ".dda."]
POD = pod([(3, 12), (2, 13), (1, 14), (1, 14), (1, 14), (1, 14), (1, 14), (2, 13), (3, 12)], (3, 12),
          (5, 3, RING5), (2, 5, 10))
for _x, _y in ((11, 3), (4, 7)):                             # light leaking at the seams
    POD[_y] = POD[_y][:_x] + "e" + POD[_y][_x + 1:]
BLANK = "................"


def grid(rows):
    return [[KEY[c] if c != "." else None for c in r] for r in rows]


def put(rows, x, y, ch):
    if 0 <= y < len(rows) and 0 <= x < 16:
        rows[y] = rows[y][:x] + ch + rows[y][x + 1:]


def idle(k):
    rows = [BLANK] * 8 + POD + [BLANK]
    if k == 1:
        put(rows, 2, 11, "w")                               # a glint on the left cap
    if k == 2:
        put(rows, 7, 12, "e")                               # the ring's middle flashes
        put(rows, 6, 13, "w")
        put(rows, 8, 13, "w")
        put(rows, 7, 14, "w")
    if k == 3:
        put(rows, 13, 11, "4")                              # a glint on the right cap
    if k >= 2:
        rows = rows[1:] + [BLANK]                           # up 1 px
    return rows


TOKEN = [".ee.", "e..d", "d..d", ".dd."]                     # a loose letter (its ring, as ui/letter.png), flying


def token(rows, x, y):
    for j, r in enumerate(TOKEN):
        for i, ch in enumerate(r):
            if ch != ".":
                put(rows, x + i, y + j, ch)


def opening(k):
    """The right cap pops off; light pours from the open end; the letters leap out."""
    rows = [BLANK] * 8 + POD + [BLANK]
    for y in range(8, 19):                                  # the right cap gone: the capsule's open end
        for x in (12, 13, 14, 15):
            put(rows, x, y, ".")
    put(rows, 12, 8, "o")
    put(rows, 12, 18, "o")
    for j, y in enumerate(range(9, 18)):
        put(rows, 13, y, "o")
        put(rows, 12, y, ("eeewwweee" if k < 2 else "aaabbaaaa")[j])
    if k == 0:                                              # the cap, flung up and to the right, light spilling
        for j, r in enumerate([".oo.", "o43o", "o32o", "o21o", ".oo."]):
            for i, ch in enumerate(r):
                if ch != ".":
                    put(rows, 12 + i, 1 + j, ch)
        for x, y, ch in ((14, 10, "e"), (15, 12, "w"), (14, 13, "e"), (15, 15, "e"), (14, 16, "d"), (13, 7, "d")):
            put(rows, x, y, ch)
    elif k == 1:                                            # three letters leap out
        token(rows, 1, 3)
        token(rows, 6, 0)
        token(rows, 12, 4)
    else:                                                   # the letters are gone; sparks fading
        for x, y, ch in ((3, 4, "w"), (13, 2, "w"), (8, 5, "e"), (2, 7, "e"), (14, 7, "d"), (9, 1, "d")):
            put(rows, x, y, ch)
    return rows


ICON = [r[0:12] for r in pod([(2, 9), (1, 10), (1, 10), (1, 10), (1, 10), (2, 9)], (2, 9),
                                 (4, 2, [".e.", "ewd", ".d."]), (1, 3, 6))]
ICON = ["." * 12] * 3 + ICON + ["." * 12] * (9 - len(ICON))
FRAMES = [("idle", idle(k)) for k in range(4)] + [("open", opening(k)) for k in range(3)]
TITLES = ["idle", "idle: a glint on the left cap", "idle: up 1 px, the ring flashes", "idle: up 1 px, a glint along it",
          "open: the end cap pops off on a burst of light", "open: three letters leap out", "open: empty, sparks fading"]

if __name__ == "__main__":
    for k, (_kind, rows) in enumerate(FRAMES):
        assert len(rows) == 20 and all(len(r) == 16 for r in rows), (k, [len(r) for r in rows], len(rows))
        n = write_plan(f"capsule_{k + 1}", grid(rows), f"Letter capsule {k + 1} of 7: {TITLES[k]}")
        print(f"capsule_{k + 1}", n, "colours")
    assert len(ICON) == 12 and all(len(r) == 12 for r in ICON), [len(r) for r in ICON]
    print("capsule_icon_1", write_plan("capsule_icon_1", grid(ICON), "Letter capsule icon (Item book, Capsule pouch)"),
          "colours")
