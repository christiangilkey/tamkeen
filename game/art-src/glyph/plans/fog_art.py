"""The Forgetting's last wisps (the owner, 2026-11-28: "fog wisps" over places not yet opened: the dark lighthouse
before 1,000 known words, the hidden North Road steps before 2,000, the cave's dark corners; they thin as the learner
gets closer and clear when the chapter opens). Planned by hand to game/ART-STYLE.md:

- one new material, FOG, built the guide's way: a 9-step ramp from a dark violet (#1c0a26, the guide's shadow end)
  through Tamkeen's plum (#5e2462 ~ the brand's #8f1d84, muted) to a pale lilac at the lit end; the fog is the colour of
  the words it took (purple is the app's colour for new, not-yet-known words);
- see-through: the core of a wisp at about 60% opacity, its body 40%, its frayed edge 20%, so whatever is behind it
  always shows (nothing to tap is ever hidden);
- soft things get an uneven silhouette (rule 7): the edge frays into 1-2 px flecks, a bump every 2-4 px, tendrils
  trailing off at the ends; no outline (like the ground); lit from the top left: a pale rim along the top, the
  underside a shade darker;
- three wisp shapes, each in three frames (the body ripples, its tendrils curl), drawn in a 3 x 3 sheet of 48 x 16
  cells; the game drifts each one slowly sideways, bobs it, and breathes its opacity.

Writes fog_wisps.txt beside this file (drawn through the Aseprite MCP after the owner's OK).
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
FOG = "#1c0a26 #2e1236 #461a4c #5e2462 #7a3478 #94508e #ae6ea6 #c890c0 #e2b8da".split()
ALPHA = {"core": "b0", "body": "78", "edge": "3c"}
CW, CH = 48, 16


def h(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) % 1000


# each shape: (its middle row, the ripple's height, the ripple's length, its thickest half-width, where along it the
# thickest part sits (0..1), which end trails a curl: -1 left, 1 right)
SHAPES = [
    (8.0, 1.6, 30.0, 3.6, 0.45, 1),     # a long low drift
    (8.5, 2.2, 22.0, 3.0, 0.60, -1),    # a curling wisp
    (7.5, 1.2, 40.0, 4.2, 0.50, 1),     # a fat soft bank
]


def wisp(cells, shape, frame, s):
    mid, amp, length, thick, peak, curl = shape
    phase = frame * 2 * math.pi / 3
    for x in range(2, CW - 2):
        u = (x - 2) / (CW - 5)
        # thickest near `peak`, thinning to a thread at both ends (the tendrils)
        taper = max(0.0, 1 - abs(u - peak) / (peak if u < peak else 1 - peak)) ** 0.8
        half = thick * taper + 0.35
        cy = mid + amp * math.sin(2 * math.pi * x / length + phase) * (0.5 + 0.5 * taper)
        for y in range(CH):
            d = (y - cy) / max(0.6, half)
            if abs(d) > 1.25:
                continue
            band = "core" if abs(d) < 0.45 else "body" if abs(d) < 0.9 else "edge"
            if band == "edge" and h(x, y, s + frame) % 2:
                continue                                    # the frayed edge: every other pixel, unevenly
            if band == "body" and abs(d) > 0.75 and h(x // 2, y, s + 9 + frame) % 4 == 0:
                band = "edge"                               # a bump in the silhouette now and then
            k = 7 if d < -0.55 else 5 if d > 0.55 else 6    # the lit top rim, the darker underside, the body
            r = h((x + (y % 2)) // 2, y, s + 20 + frame)            # (flecks in 2 px streaks, along the drift)
            if r < 180:
                k -= 1                                      # flecks: a fifth darker,
            elif r < 320:
                k += 1                                      # a seventh lighter,
            elif r < 350:
                k += 2 if d < 0 else -2                     # a few two shades away (lighter on the lit side)
            if taper < 0.15:
                band = "edge" if band != "edge" or h(x, y, s + 30) % 3 else band
            cells[(x, y)] = FOG[max(0, min(8, k))] + ALPHA[band]
    # the curl at one end: a small loop of thread that turns a little each frame
    cx = (CW - 9) if curl > 0 else 8
    cyc = mid - 1
    for t in range(14):
        a = t / 14 * 2 * math.pi * 0.85 + phase * 0.5 * curl
        rr = 2.6 - t * 0.12
        x = round(cx + curl * rr * math.cos(a))
        y = round(cyc + rr * math.sin(a))
        if 0 <= x < CW and 0 <= y < CH and (x, y) not in cells:
            cells[(x, y)] = FOG[7 if y < cyc else 6] + ALPHA["edge" if t > 7 else "body"]


def main():
    W, H = CW * 3, CH * len(SHAPES)
    grid = [["."] * W for _ in range(H)]
    cols = []
    for k, shape in enumerate(SHAPES):
        for f in range(3):
            cells = {}
            wisp(cells, shape, f, 100 + k * 17)
            for (x, y), c in cells.items():
                if c not in cols:
                    cols.append(c)
                grid[k * CH + y][f * CW + x] = c
    keys = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    key = {c: keys[i] for i, c in enumerate(cols)}
    out = ["# fog_wisps: the Forgetting's last wisps, 3 shapes x 3 frames of 48 x 16 (planned by hand: fog_art.py)", f"SIZE {W} {H}"]
    out += [f"{key[c]}=#{c.lstrip('#')}" for c in cols]
    out += ["".join(key[c] if c != "." else "." for c in row) for row in grid]
    (HERE / "fog_wisps.txt").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
    print(f"fog_wisps: {len(cols)} colours, {sum(c != '.' for row in grid for c in row)} pixels")


if __name__ == "__main__":
    main()
