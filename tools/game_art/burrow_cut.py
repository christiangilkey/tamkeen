"""The burrow (prototype "burrow", web/js/game/burrow.js): lays the artist's pieces into web/game-art/burrow. Nothing is drawn
here; the wood is turned from red to brown and the mushrooms' caps red. Run it again whenever a new piece comes:

    python tools/game_art/burrow_cut.py <the artist's FINAL folder>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web" / "game-art" / "burrow"


# Chris, 2026-12-30: "I feel like the cottage looks too red." The artist's room is mostly two reds; here they become two browns of the same
# 68 colours, in the room, its door and the wooden furniture that stands in it. The edges in orange and the lamps keep their glow.
BROWN = {(0x6E, 0x27, 0x27): (0x4C, 0x3E, 0x24), (0x9E, 0x45, 0x39): (0x85, 0x53, 0x41)}
WOOD = {"dresser", "trophy_case", "table", "table_farm", "bookshelf_cottage", "candle_stand"}


RED, PLUM = (0x6E, 0x27, 0x27), (0x45, 0x29, 0x3F)
FLOOR = 96  # the first row of the shell's floor: its grain lies flat


def small_off(mask, least):
    """`mask` without its clusters of fewer than `least` pixels."""
    seen, out = np.zeros_like(mask), mask.copy()
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        seen[y0, x0], group = True, [(y0, x0)]
        for y, x in group:
            for j, i in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= j < mask.shape[0] and 0 <= i < mask.shape[1] and mask[j, i] and not seen[j, i]:
                    seen[j, i] = True
                    group.append((j, i))
        if len(group) < least:
            for y, x in group:
                out[y, x] = False
    return out


def blur(a, n):
    k = np.exp(-(np.arange(-3 * n, 3 * n + 1) ** 2) / (2 * n * n))
    k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * n, mode="edge"), k, "valid"), axis, a)
    return a


def grain(room):
    """Where the broad flat shadows turn plum. The dark brown alone looks olive green there (Chris was promised a warm brown), so streaks
    of the room's own plum lie in it, and a few of its lighter wood, so that it stays brown, along the roots and planks: noise smeared along the direction the drawing has at each place."""
    a = np.asarray(room.convert("RGBA")).astype(float)
    light = blur(a[..., :3].mean(axis=2), 1)
    gy, gx = np.gradient(light)
    turn = 0.5 * np.arctan2(2 * blur(gx * gy, 4), blur(gx * gx, 4) - blur(gy * gy, 4)) + np.pi / 2
    turn[FLOOR:] = 0
    noise = np.random.default_rng(7).random(light.shape)
    h, w = light.shape
    Y, X = np.mgrid[0:h, 0:w].astype(float)
    total = noise.copy()
    for way in (1, -1):
        y, x, dy, dx = Y.copy(), X.copy(), way * np.sin(turn), way * np.cos(turn)
        for _ in range(7):
            y, x = np.clip(y + dy, 0, h - 1), np.clip(x + dx, 0, w - 1)
            j, i = y.round().astype(int), x.round().astype(int)
            ny, nx = np.sin(turn[j, i]), np.cos(turn[j, i])
            same = np.where(ny * dy + nx * dx < 0, -1, 1)
            dy, dx = ny * same, nx * same
            total += noise[j, i]
    total -= blur(total, 3)  # (evenly spread: no broad patch of either colour)
    return small_off(total > np.quantile(total, 0.6), 5), small_off(total < np.quantile(total, 0.13), 5)


def with_grain(im, was, streaks):
    """Lay the streaks into `im` (already brown), only where `was`, the artist's picture, is broadly in the dark red."""
    red = (np.asarray(was)[..., :3] == RED).all(axis=2) & (np.asarray(was)[..., 3] > 0)
    pad = np.pad(red, 1, mode="edge").astype(int)
    near = sum(pad[1 + j:pad.shape[0] - 1 + j, 1 + i:pad.shape[1] - 1 + i] for j in (-1, 0, 1) for i in (-1, 0, 1))
    out = np.asarray(im).copy()
    for streak, colour in zip(streaks, (PLUM, BROWN[0x9E, 0x45, 0x39])):
        out[small_off(red & (near >= 6) & streak, 3), :3] = colour
    return Image.fromarray(out).copy()


def brown(im, to=BROWN):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in to:
                px[x, y] = (*to[r, g, b], a)
    return im


# Chris, 2026-12-30: "the little mushrooms, their caps should probably be like red. With different shades of red." Every cap in the room:
# its shades from the lit top to the underside, and its rows (y, first x, last x). Only the warm pixels in them are recoloured, so the
# outline, the stem and the pale gills stay as the artist drew them. `dots`: pale spots, on the big caps only.
SHADES = {"bright": ("f68181", "ea4f36", "e83b3b", "ae2334"), "deep": ("ea4f36", "e83b3b", "ae2334", "6e2727"), "warm": ("ea4f36", "ea4f36", "b33831", "6e2727"),
          "rose": ("f68181", "e83b3b", "ae2334", "6e2727")}
CAPS = [
    ("bright", [(34, 57, 60), (35, 56, 61), (36, 55, 61), (37, 55, 62), (38, 56, 57), (38, 60, 62)], [(58, 35), (60, 36)]),
    ("deep", [(40, 53, 54), (41, 53, 55)], []), ("warm", [(41, 61, 61), (42, 60, 62)], []),
    ("deep", [(77, 61, 64), (78, 61, 64), (79, 59, 64), (80, 58, 63), (81, 57, 63), (82, 57, 66)], [(61, 79), (60, 81)]),
    ("bright", [(86, 65, 66), (87, 65, 67), (88, 65, 65)], []),
    ("rose", [(79, 120, 120), (80, 119, 121), (81, 118, 122), (82, 117, 123), (83, 116, 123), (84, 116, 124)], [(119, 82), (121, 83)]),
    ("warm", [(87, 124, 125), (88, 123, 126), (89, 123, 123), (89, 125, 126)], []),
    ("deep", [(30, 245, 250), (31, 245, 250), (32, 245, 251), (33, 244, 252), (34, 244, 252), (35, 244, 252)], [(247, 32), (249, 34)]),
    ("bright", [(37, 254, 258), (38, 254, 257), (39, 253, 258), (40, 253, 258), (41, 252, 259), (42, 254, 255), (42, 258, 259)], [(255, 39), (257, 41)]),
    ("deep", [(45, 260, 261), (46, 259, 262)], []),
    ("warm", [(51, 267, 267), (52, 268, 268), (53, 267, 268), (54, 266, 269), (55, 265, 271), (56, 264, 271), (57, 264, 271)], [(267, 54), (269, 55)]),
    ("rose", [(96, 259, 259), (97, 257, 261), (98, 257, 262)], []),
    ("bright", [(91, 265, 265), (92, 263, 266), (93, 262, 265), (94, 262, 266), (95, 263, 265)], [(264, 93)]),
    ("rose", [(85, 300, 301), (86, 299, 303), (87, 299, 305), (88, 298, 305)], [(301, 86)]), ("deep", [(92, 304, 306), (93, 304, 306)], []),
    ("warm", [(75, 27, 29), (76, 26, 29), (77, 26, 30), (78, 25, 31), (79, 23, 32)], [(28, 77)]),
    ("deep", [(82, 22, 24)], []), ("rose", [(82, 30, 30), (83, 29, 30)], []),
]
GLOW = {(0xE6, 0x90, 0x4E): 0, (0xFB, 0xB9, 0x54): 0, (0xF9, 0xC2, 0x2B): 0, (0xCD, 0x68, 0x3D): 1}  # (how dark the artist had it; fbff86 is gill or stem)
DOOR = (215, 51, 64)  # burrow.js DOOR_ART: where a frame of the door lies in the room, and its width


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def red_caps(im):
    px = im.load()
    for shades, rows, dots in CAPS:
        top, tall = rows[0][0], max(1, rows[-1][0] - rows[0][0])
        for y, a, b in rows:
            for x in range(a, b + 1):
                if px[x, y][:3] not in GLOW:
                    continue
                step = (y - top) / tall * 2.4 + 0.5 * GLOW[px[x, y][:3]] + (0.5 if x == b and b > a else 0)
                px[x, y] = (*rgb("fdcbb0" if (x, y) in dots else SHADES[shades][min(3, round(step))]), 255)
    return im


def same_mushrooms(strip, shell):
    """The door's frames take the mushrooms at the door's foot from the room, so that they are the same in every picture."""
    x, y, w = DOOR
    px, room = strip.load(), shell.load()
    for at in range(0, strip.width, w):
        for j in range(91 - y, strip.height):
            for i in range(256 - x, w):
                if px[at + i, j][3] and room[x + i, y + j][3]:
                    px[at + i, j] = room[x + i, y + j]
    return strip


def brown_door(strip, shell, streaks):
    """The door's frames, turned brown lying in the room, with the room's streaks: no join shows between a frame and the wall."""
    x, y, w = DOOR
    out = Image.new("RGBA", strip.size)
    for at in range(0, strip.width, w):
        room = shell.copy()
        room.alpha_composite(strip.crop((at, 0, at + w, strip.height)), (x, y))
        done = with_grain(brown(room.copy()), room, streaks).crop((x, y, x + w, y + strip.height))
        out.paste(done, (at, 0), strip.crop((at, 0, at + w, strip.height)).getchannel("A"))
    return out


# The oak floor was mostly orange and looked redder than the brown room: pale oak boards, their grain and seams in the room's lighter wood.
OAK = {(0xCD, 0x68, 0x3D): (0xAB, 0x94, 0x7A), (0x9E, 0x45, 0x39): (0x85, 0x53, 0x41), (0x6E, 0x27, 0x27): (0x4C, 0x3E, 0x24), (0xE6, 0x90, 0x4E): (0xD4, 0xAC, 0x6A)}


def main(final):
    final = Path(final)
    house = final / "house"
    lay = {"shell": house / "shell_4.png"}  # (window panes and doorway see-through)
    lay.update({n: house / "door" / f"{n}_cut.png" for n in ("door_open", "door_knock")})
    lay.update({n: house / f"{n}.png" for n in ("stove_fire", "light_fire", "light_window")})
    lay.update({f.stem: f for f in sorted((house / "furniture").glob("*.png"))})
    lay.update({n: final / "house_family" / f"{n}.png" for n in ("bed", "bookshelf", "aquarium")})
    lay["rug_braided_round"] = house / "rugs" / "rug_braided_round.png"
    lay.update({n: house / "view" / f"{n}.png" for n in ("view_far", "view_near", "view_near_snow", "sky_sun_small", "sky_moon_small", "sky_stars", "rain", "snowfall")})
    lay.update({f.stem: f for f in sorted((house / "decor").glob("*.png"))})
    lay.update({f.stem: f for f in sorted((house / "floors").glob("floor_*.png"))})
    OUT.mkdir(parents=True, exist_ok=True)
    drawn = Image.open(lay["shell"]).convert("RGBA")
    shut = drawn.copy()
    shut.alpha_composite(Image.open(lay["door_knock"]).convert("RGBA").crop((0, 0, DOOR[2], DOOR[2])), DOOR[:2])
    streaks = grain(shut)
    shell = red_caps(with_grain(brown(drawn.copy()), drawn, streaks))
    for name, f in lay.items():
        im = shell if name == "shell" else Image.open(f).convert("RGBA")
        if name.startswith("door_"):
            im = same_mushrooms(brown_door(im, drawn, streaks), shell)
        elif name == "floor_oak":
            im = brown(im, OAK)
        elif name in WOOD:
            im = brown(im)
        im.save(OUT / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
