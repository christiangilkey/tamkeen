"""Every picture's export against its plan, pixel for pixel, and its colours against Resurrect 64."""
from pathlib import Path
from PIL import Image
from kit import flat
from pieces import ALL

ROOT = Path(__file__).resolve().parents[5]
R64 = {l.split()[-1].lstrip("#").lower() for l in (ROOT / "game/palette-resurrect64.gpl").read_text().splitlines()
       if l[:1].isdigit() or l[:1] == " "}
assert len(R64) == 64
for name, layers in ALL.items():
    path = ROOT / "web/game-art" / (f"adventure/{name}.png" if "/" in name else f"battle/terrain/{name}.png")
    if not path.exists():
        print(name, "not exported yet")
        continue
    im, plan = Image.open(path).convert("RGBA"), flat(list(layers.values()))
    assert im.size == plan.size, (name, im.size, plan.size)
    px = [(x, y) for y in range(im.height) for x in range(im.width)]
    bad = sum(im.getpixel(p) != plan.getpixel(p) and (im.getpixel(p)[3] or plan.getpixel(p)[3]) != 0 for p in px)
    cols = {"%02x%02x%02x" % im.getpixel(p)[:3] for p in px if im.getpixel(p)[3]}
    print(name, im.size, "pixels off the plan:", bad, "| colours:", len(cols), "| off palette:", sorted(cols - R64))
