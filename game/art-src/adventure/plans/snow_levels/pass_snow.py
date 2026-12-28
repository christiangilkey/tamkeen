"""fx/pass_snow.png: High pass's wind-driven snow, 4 frames of 64 x 64 side by side, tiling every way and looping.

Typed by hand: 20 flakes, where each lies in the first frame. Each frame the wind carries every flake 12 px east and
4 px down (flat and fast; the Lost Steps' snow falls slower and steeper). After 4 frames a flake lies where the next
one of its four copies began, so the loop has no jump."""
from kit import Layer

LONG = "XX......\n..XXXx..\n.....xaa"        # near: a streak
MID = "Xx...\n..xxa"
SHORT = "xxa"
SPECK = "x"
GUST = "aa.........\n..aaaa.....\n......aaaaa"   # the wind itself, a faint line
COLD = "zz.....\n..zzza."                                    # grey-blue, so the wind shows over white snow too
COLD_SHORT = "zza"
FLAKES = [(3, 2, LONG), (19, 9, MID), (36, 5, SHORT), (52, 12, LONG), (9, 13, SPECK), (28, 1, SPECK), (45, 15, SPECK),
          (60, 4, MID), (24, 14, SHORT), (41, 10, SPECK), (14, 6, SHORT), (33, 12, GUST), (56, 8, SPECK), (1, 9, MID),
          (48, 3, SHORT), (30, 8, SPECK),
          (11, 0, COLD), (43, 7, COLD_SHORT), (22, 5, COLD_SHORT), (58, 14, COLD)]
snow = Layer(256, 64)
for f in range(4):
    for x, y, flake in FLAKES:
        for k in range(4):                          # its four copies, a quarter of the way on each
            for dy, row in enumerate(flake.split("\n")):
                for dx, c in enumerate(row):
                    if c != ".":
                        px, py = (x + dx + 12 * f + 48 * k) % 64, (y + dy + 4 * f + 16 * k) % 64
                        snow.put(f * 64 + px, py, c)
PIECES = dict(pass_snow=dict(snow=snow))
