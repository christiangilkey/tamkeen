"""The burrow (prototype "burrow", web/js/game/burrow.js): lays the artist's pieces into web/game-art/burrow. Nothing is drawn
here; the wood is turned from red to brown. Run it again whenever a new piece comes:

    python tools/game_art/burrow_cut.py <the artist's FINAL folder>
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web" / "game-art" / "burrow"


# Chris, 2026-12-30: "I feel like the cottage looks too red." The artist's room is mostly two reds; here they become two browns of the same
# 68 colours, in the room, its door and the wooden furniture that stands in it. The edges in orange and the lamps keep their glow.
BROWN = {(0x6E, 0x27, 0x27): (0x4C, 0x3E, 0x24), (0x9E, 0x45, 0x39): (0x85, 0x53, 0x41)}
WOOD = {"shell", "door_open", "door_knock", "dresser", "trophy_case", "table", "table_farm", "bookshelf_cottage", "candle_stand"}


def brown(im):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in BROWN:
                px[x, y] = (*BROWN[r, g, b], a)
    return im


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
    for name, f in lay.items():
        im = Image.open(f).convert("RGBA")
        (brown(im) if name in WOOD else im).save(OUT / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
