"""Packs the loose bits of the soft ground (web/js/game/softground.js BITS) into one sheet: 16 tufts, 16 pebble groups and
16 bits of foam, a row a kind, each in a 16 px cell, standing on its bottom line.

    python tools/game_art/edge_bits.py FOLDER      (FOLDER: tuft_00.png .. foam_63.png)
"""
import sys
from pathlib import Path

from PIL import Image

USE = {"tuft": [0, 3, 5, 11, 16, 18, 22, 26, 29, 33, 38, 42, 47, 52, 57, 61],
       "pebbles": [0, 1, 3, 5, 8, 14, 16, 18, 24, 28, 35, 39, 43, 46, 51, 58],
       "foam": [0, 1, 4, 7, 11, 15, 18, 22, 26, 29, 33, 37, 41, 46, 50, 54]}

if __name__ == "__main__":
    src, sheet = Path(sys.argv[1]), Image.new("RGBA", (256, 48))
    for row, (kind, picks) in enumerate(USE.items()):
        for col, n in enumerate(picks):
            bit = Image.open(src / f"{kind}_{n:02d}.png").convert("RGBA")
            sheet.paste(bit, (col * 16 + (16 - bit.width) // 2, row * 16 + 16 - bit.height))
    sheet.save(Path(__file__).resolve().parents[2] / "web/game-art/battle/terrain/edge_bits.png")
