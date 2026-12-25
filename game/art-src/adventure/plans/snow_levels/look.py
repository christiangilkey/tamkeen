"""Saves plans' layers as PNGs, for Aseprite, with each picture's colours: look.py OUTDIR name..."""
import sys
from pathlib import Path
from pieces import ALL

out = Path(sys.argv[1])
for name in sys.argv[2:]:
    used = set()
    for n, l in ALL[name].items():
        l.image().save(out / f"{name.split('/')[-1]}__{n}.png")
        used |= {"#%02x%02x%02x" % p[:3] for _, p in l.image().getcolors(9999) if p[3]}
    im = l.image()
    print(name, im.size, list(ALL[name]), sorted(used))
