"""Saves each plan's layers as PNGs (for Aseprite) and a flat look: look.py OUTDIR name..."""
import importlib, sys
from pathlib import Path
from kit import flat
out = Path(sys.argv[1])
for name in sys.argv[2:]:
    m = importlib.import_module(name)
    for k, (n, l) in enumerate(m.LAYERS.items()):
        l.image().save(out / f"{name}__{k}_{n}.png")
    im = flat(list(m.LAYERS.values())); im.save(out / f"{name}.png")
    bg = im.copy(); bg.paste((230, 238, 248, 255), (0, 0, *im.size)); bg.alpha_composite(im)
    bg.resize((im.width * 12, im.height * 12), 0).save(out / f"{name}_x12.png")
