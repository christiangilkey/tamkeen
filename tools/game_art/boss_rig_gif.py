"""Turns boss-rig-preview.mjs's raw frames into a GIF on a ground tile, or one PNG sheet.

    python tools/game_art/boss_rig_gif.py <folder> <out.gif|out.png> [scale] [ground id]
"""
import json
import random
import sys
from pathlib import Path

from PIL import Image

folder, out = Path(sys.argv[1]), Path(sys.argv[2])
scale = int(sys.argv[3]) if len(sys.argv) > 3 else 2
ground = sys.argv[4] if len(sys.argv) > 4 else "sand"
meta = json.loads((folder / "frames.json").read_text())
raw = (folder / "frames.rgba").read_bytes()
w, h, n = meta["w"], meta["h"], meta["n"]
size = w * h * 4
frames = [Image.frombytes("RGBA", (w, h), raw[i * size:(i + 1) * size]) for i in range(n)]
root = Path(__file__).resolve().parents[2]
fill = Image.open(root / f"web/game-art/battle/terrain/{ground}_fill.png").convert("RGBA")
rnd = random.Random(4)
if ground == "sand":  # the canyon's red rock dust, until its own ground is drawn: the sand tile in red rock's colours
    ramp = ["#6e2727", "#7a3045", "#9e4539", "#9e4539", "#cd683d", "#e6904e"]
    lum = fill.convert("L")
    lo, hi = lum.getextrema()
    red = Image.new("RGBA", fill.size)
    for y in range(fill.height):
        for x in range(fill.width):
            k = (lum.getpixel((x, y)) - lo) / max(1, hi - lo)
            red.putpixel((x, y), Image.new("RGBA", (1, 1), ramp[min(5, int(k * 5.99))]).getpixel((0, 0)))
    fill = red
back = Image.new("RGBA", (w, h))
for y in range(0, h, 16):
    for x in range(0, w, 16):
        k = rnd.randrange(fill.width // 16) * 16
        back.paste(fill.crop((k, 0, k + 16, 16)), (x, y))


def lay(f):
    """One frame on the ground, enlarged with hard pixels."""
    im = back.copy()
    im.alpha_composite(f)
    return im.convert("RGB").resize((w * scale, h * scale), Image.NEAREST)


if out.suffix == ".gif":
    done = [lay(f) for f in frames]
    # One palette for every frame, so nothing flickers.
    probe = Image.new("RGB", (w, h * 4))
    for i in range(4):
        probe.paste(done[i * (n - 1) // 3].resize((w, h), Image.NEAREST), (0, h * i))
    pal = probe.quantize(128)
    done = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in done]
    done[0].save(out, save_all=True, append_images=done[1:], duration=round(1000 / meta["fps"]), loop=0, optimize=True)
else:
    cols = min(n, 5)
    rows = (n + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w * scale, rows * h * scale))
    for i, f in enumerate(frames):
        sheet.paste(lay(f), ((i % cols) * w * scale, (i // cols) * h * scale))
    sheet.save(out)
print(out, n, "frames")
