"""The creature's rug (switch creature_rug, web/js/game/creaturerug.js): cuts the things that lie on it out of the PixelLab
sheets beside this file, and weaves the rug itself. Everything in the 68 colours, one art pixel to a scene pixel.

    python game/art-src/rug/build.py        writes web/game-art/rug/

- rug.png       the rug in one piece, 88 x 48: a 16 px end, 56 px of middle that repeats, a 16 px end (creaturerug.js CAP, MID)
- diamond.png   the woven diamond under each thing: plain, then lit gold (41 x 21 each)
- roll.png      the rolled-up end while it opens and closes (10 x 54)
- hat, mitten and bowl_<element> (each element's favourite food, data.js FOODS)
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "web" / "game-art" / "rug"
LINE = "2e222f"


def c(h: str) -> tuple[int, int, int, int]:
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255


def cut(name: str, box: tuple[int, int, int, int] | None = None) -> Image.Image:
    im = Image.open(HERE / name).convert("RGBA")
    a = np.array(im.crop(box) if box else im)
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
    a[a[..., 3] == 0] = 0
    im = Image.fromarray(a)
    return im.crop(im.getbbox())


def darker_bowl(im: Image.Image, rim: int) -> Image.Image:
    """The second sheet's bowls came out in a lighter wood: below the rim, the same dark wood as the others."""
    swap = {c("cd683d"): c("9e4539"), c("9e4539"): c("6e2727"), c("6e2727"): c("45293f"), c("e6904e"): c("ab947a"), c("fbb954"): c("ab947a")}
    p = im.load()
    for y in range(rim, im.height):
        for x in range(im.width):
            p[x, y] = swap.get(p[x, y], p[x, y])
    return im


def rug(cap: int = 16, mid: int = 56, h: int = 48) -> Image.Image:
    fringe, w = 6, cap * 2 + mid
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    p = im.load()
    body = h - 2  # the last two rows: the rug's thickness and its outline
    for y in range(body):
        for x in range(fringe, w - fringe):
            ex, ey = min(x - fringe, w - fringe - 1 - x), min(y, body - 1 - y)
            e = min(ex, ey)
            if e == 0:
                k = LINE
            elif e == 1:
                k = "fbb954" if y < h / 2 else "e6904e"
            elif e <= 5:  # a row of woven triangles
                d = abs((x if ey <= ex else y) % 8 - 4)
                k = "cd683d" if d <= e - 2 and e < 5 else "7a3045"
            elif e == 6:
                k = "d4ac6a"
            else:  # the field: calm, with a loose thread here and there
                k = "0b5e65"
                if y % 4 == 1 and (x + (y // 4) * 3) % 7 < 4:
                    k = "0b8a8f"
                if y % 4 == 3 and (x * 3 + y) % 14 == 0:
                    k = "165a4c"
            p[x, y] = c(k)
    for x in range(fringe, w - fringe):
        p[x, body] = c("753c54")
        p[x, body + 1] = c(LINE)
    for y in range(3, body - 2, 3):  # the fringe
        n = 4 + (y // 3) % 2
        for k in range(n):
            for x in (fringe - 1 - k, w - fringe + k):
                p[x, y] = c("fdcbb0" if k < 2 else "d4ac6a")
                p[x, y + 1] = c("966c6c" if k < n - 1 else LINE)
    return im


def diamond() -> Image.Image:
    im = Image.new("RGBA", (82, 21), (0, 0, 0, 0))
    p = im.load()
    for lit in (0, 1):
        for y in range(-10, 11):
            for x in range(-20, 21):
                d = abs(x) / 20.5 + abs(y) / 10.5
                if d > 1:
                    continue
                if d > 0.88:
                    k = "fbff86" if lit else "fbb954"
                elif d > 0.72:
                    k = "f79617" if lit else "9e4539"
                else:
                    k = ("f9c22b" if y % 2 else "fbb954") if lit else ("0eaf9b" if y % 4 == 1 and x % 5 < 3 else "0b8a8f")
                p[x + 20 + 41 * lit, y + 10] = c(k)
    return im


def roll(h: int = 54) -> Image.Image:
    im = Image.new("RGBA", (10, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 1, 9, h - 2), fill=c(LINE))
    d.rectangle((1, 0, 8, h - 1), fill=c(LINE))
    for x, k in zip(range(1, 9), ("cd683d", "fbb954", "e6904e", "cd683d", "9e4539", "7a3045", "7a3045", "45293f")):
        d.line((x, 2, x, h - 3), fill=c(k))
    for y in range(4, h - 5, 6):
        for x in range(1, 9):
            im.putpixel((x, y + x % 3), c("7a3045" if x < 5 else "45293f"))
    for x, y, k in ((2, 3, "fbb954"), (3, 2, "fbb954"), (4, 2, "9e4539"), (5, 2, "fbb954"), (6, 3, "fbb954"), (4, 4, "fbb954"), (5, 4, "9e4539")):
        im.putpixel((x, h - y), c(k))  # (the spiral of its end)
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    three, two, first = "bowls_berry_fish_leaf.png", "bowls_spark_crystal.png", "bowl_cake_and_hat.png"
    pics = {
        "rug": rug(), "diamond": diamond(), "roll": roll(),
        "bowl_ember": cut(three, (0, 0, 48, 48)), "bowl_tide": cut(three, (49, 0, 97, 48)), "bowl_grove": cut(three, (97, 0, 144, 48)),
        "bowl_spark": darker_bowl(cut(two, (0, 0, 48, 48)), 20), "bowl_stone": darker_bowl(cut(two, (48, 0, 96, 48)), 24),
        "bowl_dusk": cut(first, (0, 0, 48, 48)), "hat": cut(first, (48, 0, 98, 48)), "mitten": cut("mitten.png"),
    }
    for name, im in pics.items():
        im.save(OUT / f"{name}.png", optimize=True)
        print(name, im.size)


if __name__ == "__main__":
    main()
