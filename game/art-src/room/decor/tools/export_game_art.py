"""Write the cottage decor art the game loads (web/game-art/cottage/). Moves pixels only:
- room_shell.png, room_wall.png, room_floor.png: today's room.png split by region (compose.py WALL / FLOOR masks), the
  owner's decision 4 A (2026-11-29). Shell + wall + floor drawn together are room.png exactly.
- every hand-drawn piece and tile: copied from export/ (each 0 px off its plan)."""
import shutil
from PIL import Image
import compose as c

OUT = c.ROOT + "web/game-art/cottage/"
import os
os.makedirs(OUT, exist_ok=True)
shell = c.shell()
wall = Image.new("RGBA", shell.size, (0, 0, 0, 0))
floor = Image.new("RGBA", shell.size, (0, 0, 0, 0))
for (x, y) in c.WALL:
    wall.putpixel((x, y), c.ROOM.getpixel((x, y)))
for (x, y) in c.FLOOR:
    floor.putpixel((x, y), c.ROOM.getpixel((x, y)))
shell.save(OUT + "room_shell.png"); wall.save(OUT + "room_wall.png"); floor.save(OUT + "room_floor.png")
# the three together are today's room, exactly
back = Image.new("RGBA", shell.size, (0, 0, 0, 0))
for layer in (wall, floor, shell):
    back.alpha_composite(layer)
assert list(back.getdata()) == list(c.ROOM.getdata()), "the layers don't add up to room.png"
for name in ["bed_quilt", "table_farm", "chair_heart", "bookshelf_cottage", "rug_runner", "fern_pot", "candle_stand",
             "chandelier", "curtains_velvet", "floor_oak", "floor_flag", "floor_tile", "wall_paper", "wall_panel", "wall_stone"]:
    shutil.copy(c.DEC + "export/" + name + ".png", OUT + name + ".png")
print("ok", sorted(os.listdir(OUT)))
