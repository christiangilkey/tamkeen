"""The grotto's walked stairs (prototype walk_stairs): copies the artist's whole pieces (map-art-rest/FINAL/walk-stairs)
and makes grotto_inside.png from the mouth: the dark of its opening, exactly as far as the rock leaves it free.
    python tools/game-art/grotto_stairs.py <folder with grotto_*.png> web/game-art/adventure/stairs"""
import shutil
import sys
from pathlib import Path

from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
PIECES = "steps hall_w hall_e mouth glow mat down rim_w rim_e rim_front lamp_w lamp_e".split()
for p in PIECES:
    shutil.copyfile(SRC / f"grotto_{p}.png", OUT / f"grotto_{p}.png")
mouth = Image.open(OUT / "grotto_mouth.png").convert("RGBA")
W, H = mouth.size
rock, inside = mouth.load(), Image.new("RGBA", (W, H))
dark, todo = inside.load(), [(W // 2, H - 6)]
while todo:
    x, y = todo.pop()
    if 0 <= x < W and 0 <= y < H and not rock[x, y][3] and not dark[x, y][3]:
        dark[x, y] = (46, 34, 47, 255)
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
if inside.getbbox()[1] == 0:
    sys.exit("the mouth is open at the top: its rock must close over the opening")
inside.save(OUT / "grotto_inside.png")
