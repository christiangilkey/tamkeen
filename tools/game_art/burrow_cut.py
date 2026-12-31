"""The burrow (prototype "burrow", web/js/game/burrow.js): lays the artist's pieces into web/game-art/burrow. Nothing is drawn here. Run it again whenever a new piece comes:

    python tools/game_art/burrow_cut.py <the artist's FINAL folder>
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web" / "game-art" / "burrow"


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
        if name.startswith("floor_"):
            im.paste((0, 0, 0, 0), (0, 0, im.width, 100))  # (a few loose pixels by the stove and the door: a floor begins below y 100)
        im.save(OUT / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
