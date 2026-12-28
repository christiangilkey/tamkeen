"""The art of the warnings "the ground reacts" (prototype adv_ground_warn; web/js/game/groundwarn.js), from the pictures
the owner approved (made with PixelLab, kept as they came in game/art-src/adventure/warn_pixellab/).

    python tools/game_art/warn_ground.py            writes web/game-art/adventure/warn/

Nothing is redrawn. Each colour goes to its nearest of the 64; the backing the generator added is left out by the same
rules as in the approved sample (a grey slab under the cracks, a dark one under the fog, a bar at a burst's foot).
  <element>_ground.png  64x64: the tile. (Not in steps from dark to bright as in the sample: with those a spot went bright
                        and dark three times in a second. The whole picture comes in behind the front instead.)
  <element>_burst.png, <element>_small.png  the hit: cut to the drawing, its foot on the bottom row, its middle in the middle
                        (stone and dusk have no small one: the big one serves).
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import palette_gate as G  # noqa: E402

SRC, OUT = ROOT / "game/art-src/adventure/warn_pixellab", ROOT / "web/game-art/adventure/warn"
PAL = sorted(G.palette())


def lum(c): return .3 * c[0] + .59 * c[1] + .11 * c[2]
def spread(c): return max(c) - min(c)
def near(c): return min(PAL, key=lambda q: sum((a - b) ** 2 for a, b in zip(q, c)))


SLAB = {"stone": lambda c: spread(c) < 38 and 55 < lum(c) < 190, "dusk": lambda c: lum(c) < 62}
FOOT = {"spark": lambda c: lum(c) < 105 or (c[2] < 150 and spread(c) < 60 and lum(c) < 170)}
SMALL_FOOT = {"ember": lambda c: lum(c) < 60, "tide": lambda c: lum(c) < 60}


def load(path: Path, drop=None) -> dict:
    im, out = Image.open(path).convert("RGBA"), {}
    for y in range(im.height):
        for x in range(im.width):
            *c, a = im.getpixel((x, y))
            if a >= 128 and not (drop and drop(c)):
                out[x, y] = near(c)
    return out


def ground(el: str) -> Image.Image:
    im = Image.new("RGBA", (64, 64))
    for p, c in load(SRC / f"{el}_ground.png", SLAB.get(el)).items():
        im.putpixel(p, (*c, 255))
    return im


def burst(path: Path, drop=None) -> Image.Image:
    px = load(path, drop)
    x0, x1, y0, y1 = min(p[0] for p in px), max(p[0] for p in px), min(p[1] for p in px), max(p[1] for p in px)
    im = Image.new("RGBA", (x1 - x0 + 1, y1 - y0 + 1))
    for (x, y), c in px.items():
        im.putpixel((x - x0, y - y0), (*c, 255))
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for el in ("stone", "spark", "tide", "ember", "grove", "dusk"):
        ground(el).save(OUT / f"{el}_ground.png", optimize=True)
        burst(SRC / f"{el}_burst.png", FOOT.get(el)).save(OUT / f"{el}_burst.png", optimize=True)
        if (SRC / f"{el}_small.png").exists():
            burst(SRC / f"{el}_small.png", SMALL_FOOT.get(el)).save(OUT / f"{el}_small.png", optimize=True)
    print("written:", ", ".join(f"{p.stem} {Image.open(p).size}" for p in sorted(OUT.glob("*.png"))))


if __name__ == "__main__":
    main()
