"""The Wellspring Trail's waterfall and its flowing stream (the owner, 2026-11-29, of the stream under the hill: "This
should be a moving waterfall"). Method A of game/ART-STYLE.md: every frame is planned here pixel by pixel and drawn
through the Aseprite MCP (draw_pixels) into game/art-src/cave/waterfall.aseprite and stream.aseprite, exported to
web/game-art/cave/waterfall.png and stream.png (8 frames side by side), each 0 px off its plan.

  - waterfall (48 x 48, its top left at trail px 335, 0; glyphcave.js WATERFALL): the stream running down a cut in the
    hilltop between wet rock banks, a bright lip where it bends over the ledge, a falling sheet of streaks over the
    ledge's stones, white foam churning where it lands in the pool, spray flicking off both sides, rings spreading.
    The streaks move 2 px a frame on the hilltop and 4 px down the sheet: 8 frames make one seamless loop.
  - stream (44 x 96, its top left at trail px 337, 48; glyphcave.js STREAM): light dashes drifting down the channel,
    2 px a frame (a 16 px pattern, so 8 frames loop), pale on the shallows, deep blue on the deep middle; nothing on the
    bridge or the banks. Laid over the stream's own shimmer (the water tiles' 4 frames).

The stream frames sit only on water: `mask` reads a render of the trail's ground as the game draws it (frame 0 of the
water tiles, crop from trail px 272, 0; scratch tool trail_scene.mjs), so the dashes keep off the bridge and banks.
`speck` is a fixed pattern (the same every run), so the plans are the drawing.

  python trail_waterfall.py <ground.png>
"""
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
FRAMES = 8
FALL = (335, 0, 48, 48)  # x, y, w, h on the trail
STREAM = (337, 48, 44, 96)

# the stream's own colours (battle terrain shallows / deep_water) and the hill's rock
SHALLOW = {"#2a8ca2", "#1f7290", "#44a8b4", "#72c6c6"}
DEEP = {"#13396e", "#0e2b58", "#194982", "#2c72aa", "#a2cee6"}
W_DARK, W_MID, W_LIGHT, W_PALE = "#1f7290", "#2a8ca2", "#44a8b4", "#72c6c6"
SPRAY, FOAM, FOAM_SH = "#e8fbff", "#bfeef5", "#8fdde6"
STREAK = "#a2e6f0"
ROCK_WET, ROCK_DARK, ROCK_EDGE = "#463a4e", "#241c2c", "#342a3c"
DEEP_DASH, DEEP_HEAD = "#194982", "#2c72aa"


def speck(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def hexc(rgb):
    return "#%02x%02x%02x" % tuple(rgb[:3])


def mask(ground):
    """Trail px -> 's' shallow water, 'd' deep water, None anything else (from the ground render, cropped at 272, 0)."""
    im = Image.open(ground).convert("RGB")
    out = {}
    for y in range(im.height):
        for x in range(im.width):
            c = hexc(im.getpixel((x, y)))
            out[(x + 272, y)] = "s" if c in SHALLOW else "d" if c in DEEP else None
    return out


def waterfall(f, water):
    W, H = FALL[2], FALL[3]
    px = [[None] * W for _ in range(H)]
    L, R = 12, 35  # the water's columns (the pool runs 4..44)
    cx = (L + R) / 2
    # how far each bank juts in, row by row (0 or 1; the same every frame), straight for the last rows before the lip
    bank = [(int(speck(y // 3, 0, 29) < 0.4), int(speck(y // 3, 1, 29) < 0.4)) if y < 18 else (0, 0) for y in range(22)]
    for y in range(H):
        for x in range(W):
            c = None
            if y <= 21:  # the cut in the hilltop, its banks wandering a pixel in and out
                l, r = L + bank[y][0], R - bank[y][1]
                if x in (l - 2, r + 2) or (x in (l - 3, r + 3) and speck(x, y, 5) < 0.35):
                    c = ROCK_EDGE
                elif x in (l - 1, r + 1):
                    c = ROCK_DARK
                elif x == l and bank[y][0] or x == r and bank[y][1]:
                    c = W_DARK
                elif L <= x <= R and l <= x <= r:
                    c = W_DARK if x in (L, R) else W_MID
                    if L < x < R:
                        ph = int(speck(x, 0, 7) * 16)
                        t = (y - 2 * f + ph) % 16
                        if t < 3:
                            c = W_LIGHT
                        elif t == 3 and speck(x, 1, 7) < 0.5:
                            c = W_PALE
                    if y < 2 and x in (L, R):
                        c = W_DARK
            elif y <= 23:  # the lip, bending over the edge
                if x in (L - 1, R + 1):
                    c = ROCK_DARK
                elif L <= x <= R:
                    c = W_PALE if y == 22 else FOAM
                    if y == 23 and speck(x, f, 3) < 0.3:
                        c = SPRAY
                    if x in (L, R):
                        c = W_LIGHT
            elif y <= 35:  # the falling sheet
                if x in (L - 1, R + 1):
                    c = ROCK_DARK
                elif L <= x <= R:
                    c = W_LIGHT
                    if x in (L, R):
                        c = W_MID
                    else:
                        ph = int(speck(x, 2, 9) * 16)
                        t = (y - 4 * f + ph) % 16
                        if t < 4:
                            c = SPRAY if t == 3 else STREAK
                        elif t < 6:
                            c = W_PALE
                        elif speck(x, 3, 9) < 0.18:
                            c = W_MID  # (a darker column now and then: the sheet's depth)
            px[y][x] = c
    # the foam where it lands: a churning heap wider than the falls, over the bank and the pool's top
    for y in range(33, 43):
        half = {33: 12, 34: 14, 35: 16, 36: 17, 37: 17, 38: 16, 39: 15, 40: 13, 41: 10, 42: 6}[y]
        for x in range(round(cx - half), round(cx + half) + 1):
            if not (5 <= x <= 42):
                continue
            edge = abs(x - cx) / half
            v = speck(x, y, 11 + f)
            if edge > 0.82:
                c = W_PALE if v < 0.6 else FOAM_SH
            elif edge > 0.6:
                c = FOAM_SH if v < 0.45 else FOAM if v < 0.85 else W_PALE
            else:
                c = SPRAY if v < 0.45 else FOAM if v < 0.85 else FOAM_SH
            if y >= 41 and v < 0.35:
                c = None if y == 42 else W_PALE
            if c:
                px[y][x] = c
    # spray flicking off both sides, rising a pixel a frame
    for k in range(10):
        side = -1 if k % 2 else 1
        bx = round(cx + side * (13 + speck(k, 5, 13) * 5))
        by = 35 - ((f + int(speck(k, 6, 13) * 8)) % 8) - int(speck(k, 7, 13) * 3)
        if 0 <= bx < W and 24 <= by < H and (px[by][bx] is None or px[by][bx] in (ROCK_DARK,)):
            px[by][bx] = SPRAY if speck(k, f, 17) < 0.6 else FOAM
    # rings spreading out below the foam, over water only
    for k in range(2):
        d = (f + 4 * k) % 8
        y = 41 + d
        if y >= H:
            continue
        w = 9 + d
        for x in range(round(cx - w), round(cx + w) + 1):
            here = water.get((FALL[0] + x, FALL[1] + y))
            if here and px[y][x] is None and abs(x - cx) > w - 4 and speck(x, k, 19 + f) < 0.85:
                px[y][x] = W_PALE if here == "s" else DEEP_HEAD
    return px


def stream(f, water):
    W, H = STREAM[2], STREAM[3]
    px = [[None] * W for _ in range(H)]
    for x in range(W):
        if speck(x, 0, 23) < 0.45:
            continue  # (a dash only in some columns)
        ph = int(speck(x, 1, 23) * 16)
        n = 2 + int(speck(x, 2, 23) * 2)  # 2-3 px long
        for y in range(H):
            t = (y - 2 * f + ph) % 16
            if t >= n:
                continue
            here = water.get((STREAM[0] + x, STREAM[1] + y))
            if not here:
                continue
            head = t == n - 1  # (its lower end, the way it drifts, a shade lighter)
            px[y][x] = (W_PALE if head else W_LIGHT) if here == "s" else (DEEP_HEAD if head else DEEP_DASH)
    return px


def write(name, px):
    colours = sorted({c for r in px for c in r if c})
    keys = iter("ABCDEFGHIJLMNOPQRSTUVWXYZ")
    pal = {c: next(keys) for c in colours}
    lines = [f"# {name} (planned by hand: game/art-src/cave/plans/trail_waterfall.py)", f"SIZE {len(px[0])} {len(px)}"]
    lines += [f"{pal[c]}={c}" for c in colours] + ["".join(pal[c] if c else "." for c in r) for r in px]
    (HERE / f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


if __name__ == "__main__":
    water = mask(sys.argv[1])
    for f in range(FRAMES):
        write(f"waterfall_f{f + 1}", waterfall(f, water))
        write(f"stream_f{f + 1}", stream(f, water))
    print("planned", FRAMES, "frames each")
