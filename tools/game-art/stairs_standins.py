"""STAND-INS for the walked stairs of the Archive (prototype walk_stairs): cuts and joins the pieces the game tiles together
from the approved picture archive_stairs_up.png (50 x 62), at its own pixel size and with its own colours only. The pixel
artist's real pieces replace the files one by one (same names, same sizes).

    python tools/game-art/stairs_standins.py archive_stairs_up.png web/game-art/adventure/stairs
"""
import sys
from pathlib import Path
from PIL import Image

SRC, OUT = Image.open(sys.argv[1]).convert("RGBA"), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
C = {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) + (255,) for k, v in dict(
    a="2e222f", b="6e2727", c="966c6c", d="855341", e="d4ac6a", f="f9c22b", g="fbff86", h="b33831", i="ea4f36", j="f79617", k="45293f", l="ab947a", m="ffffff").items()}
C["."] = (0, 0, 0, 0)


def pic(rows):
    im = Image.new("RGBA", (len(rows[0]), len(rows)))
    for y, r in enumerate(rows):
        assert len(r) == len(rows[0]), (y, len(r), len(rows[0]))
        for x, ch in enumerate(r):
            im.putpixel((x, y), C[ch])
    return im


def save(name, im):
    im.save(OUT / f"archive_{name}.png")


# One step: 6 px of tread (its front edge catches the light), 4 px of riser. Left end, middle (tiles), right end.
wood = ["d", "e", "e", "e", "e", "m", "d", "d", "d", "b"]
carpet = ["b", "h", "h", "h", "h", "i", "b", "b", "b", "k"]
gold = ["d", "f", "f", "f", "f", "f", "c", "c", "c", "b"]
step = []
for y in range(10):
    left = ("a" if y in (6, 9) else wood[y]) + wood[y] * 9 + ("d" if y < 6 else "b") + gold[y] + gold[y] + carpet[y] * 3
    step.append(left + carpet[y] * 16 + left[::-1])
save("step", pic(step))

# The mat on the floor before the first step (left end, middle, right end).
mat = []
for y in range(9):
    edge, body = ("b", "b") if y in (0, 8) else ("f", "f") if y in (1, 7) else ("f", "i" if y == 2 else "h")
    left = "." * 10 + "b" + edge + ("f" if y not in (0, 8) else "b") + body * 3
    mat.append(left + body * 16 + left[::-1])
save("mat", pic(mat))

# The sides of the flight, one step tall (10 px): wall side, the hand rail over it, the stringer beside the steps.
west = "......" + "a" + "eel" + "a" + "dcd" + "ka"
east = "ak" + "dcd" + "a" + "eed" + "a" + "......"
save("side_w", pic([west] * 10))
save("side_e", pic([east] * 10))
# The well's sides, one tile tall (16 px): the hand rail and, between its posts, the floor's edge.
save("rail_w", pic(["......" + "a" + "eel" + "a" + "ccd" + "ba"] * 16))
save("rail_e", pic(["ab" + "dcc" + "a" + "eed" + "a" + "......"] * 16))

# The posts: from the picture itself (6 x 20).
for name, box in (("post_w", (0, 42, 6, 62)), ("post_e", (44, 42, 50, 62))):
    save(name, SRC.crop(box))

# The well's front rail (20 px): hand rail, turned bars, the floor's edge. Left end, middle (tiles), right end.
bar = ["a" * 16, "e" * 16, "e" * 16, "l" * 16, "d" * 16, "a" * 16]
bars = ["..ada.....ada..."] * 3 + ["..aea.....aea..."] + ["..ada.....ada..."] * 4
foot = ["a" * 16, "l" * 16, "c" * 16, "c" * 16, "d" * 16, "a" * 16]
save("front", pic([r * 3 for r in bar + bars + foot]))

# The doorway: the picture's own arch (columns 10..39, rows 0..31), its sides lengthened, its top widened: 32 + 16 + 32
# columns, the opening 16 px less than that in each end. The opening is see-through.
A = SRC.crop((10, 0, 40, 26))
tall = Image.new("RGBA", (30, 52))
tall.paste(A.crop((0, 0, 30, 16)), (0, 0))
for y in range(16, 52):
    tall.paste(A.crop((0, 14 + y % 3, 30, 15 + y % 3)), (0, y))
for y in range(8, 52):  # (open)
    inside = [x for x in range(7, 24) if tall.getpixel((x, y))[:3] == C["a"][:3] and 6 < x < 24]
    for x in inside:
        tall.putpixel((x, y), (0, 0, 0, 0))
arch = Image.new("RGBA", (80, 52))
arch.paste(tall.crop((0, 0, 13, 52)), (1, 0))
arch.paste(tall.crop((17, 0, 30, 52)), (66, 0))
for x in range(14, 66):
    arch.paste(tall.crop((12, 0, 13, 52)), (x, 0))
key = SRC.crop((21, 0, 30, 9))  # (its keystone with the light, in the middle)
arch.paste(key, (36, 0), key)
save("arch", arch)
