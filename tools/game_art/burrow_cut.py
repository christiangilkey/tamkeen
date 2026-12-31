"""The burrow (prototype "burrow", web/js/game/burrow.js): cuts the window's panes out of the artist's shell and
lays the pieces into web/game-art/burrow. Nothing is drawn here. Run it again whenever a new shell or a new strip comes:

    python tools/game_art/burrow_cut.py <the artist's FINAL folder>
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web" / "game-art" / "burrow"
PANE = (162.5, 53.5, 18.4, 17.6)  # the glass: middle and half size (it is a little wider than high)
BARS = ((161, 163), (51, 53))     # the cross in it: columns, rows


def glass(shell):
    """The pixels of the panes: inside the round frame, not the bars, not the plants on the sill (they are green or bright, low down)."""
    out = []
    cx, cy, rx, ry = PANE
    for y in range(144):
        for x in range(320):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 > 1:
                continue
            if BARS[0][0] <= x <= BARS[0][1] or BARS[1][0] <= y <= BARS[1][1]:
                continue
            r, g, b = shell.getpixel((x, y))[:3]
            if y > 57 and not (b >= r and b >= g):
                continue
            out.append((x, y))
    return out


def main(final):
    house = Path(final) / "house"
    shell = Image.open(house / "shell_3.png").convert("RGBA")
    whole = Image.open(house / "shell_2.png").convert("RGBA")
    # shell_3's own window was cut 6 px too high and through its bars: the same window whole, from shell_2 (the two are the same there)
    for y in range(28, 70):
        for x in range(140, 187):
            if shell.getpixel((x, y))[3] == 0:
                shell.putpixel((x, y), whole.getpixel((x, y)))
    for at in glass(shell):
        shell.putpixel(at, (0, 0, 0, 0))
    OUT.mkdir(parents=True, exist_ok=True)
    shell.save(OUT / "shell.png", optimize=True)
    for name in ("door_open", "door_knock"):  # (the doorway behind them is already open in the shell)
        Image.open(house / "door" / f"{name}_cut.png").convert("RGBA").save(OUT / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
