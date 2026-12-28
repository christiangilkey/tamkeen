# From a typed plan to the game's files: kit.py's frames are loaded into Aseprite (one .aseprite a picture, its frames in
# order), Aseprite exports the strip, and the strip is checked against the plan pixel by pixel before it goes to the game.
#   python game/art-src/adventure/plans/deep_halls/build.py ASEPRITE_EXE WORKDIR PLANMODULE [picture ...]
import importlib, os, subprocess, sys
from PIL import Image
import kit
exe, work, mod = sys.argv[1:4]; P = importlib.import_module(mod); SRC = 'game/art-src/adventure/'
def dest(n):
    if n in getattr(P, 'FX', ()): return 'web/game-art/adventure/fx/'
    return 'web/game-art/battle/terrain/' if n.startswith(('prop_', 'decal_')) else 'web/game-art/adventure/things/'
for name, (size, frames) in P.PICTURES.items():
    if sys.argv[4:] and name not in sys.argv[4:]: continue
    want = Image.new('RGBA', (size[0] * len(frames), size[1]))
    for f in os.listdir(work):
        if f.startswith(name + '_') and f[len(name) + 1:-4].isdigit(): os.remove(os.path.join(work, f))
    for k, items in enumerate(frames):
        im = kit.frame(P, size, items); im.save(os.path.join(work, f'{name}_{k}.png')); want.paste(im, (k * size[0], 0))
    ase, png = SRC + name + '.aseprite', dest(name) + name + '.png'
    quiet = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    subprocess.run([exe, '-b', os.path.join(work, f'{name}_0.png'), '--save-as', ase], **quiet)
    out = os.path.join(work, 'export_' + name + '.png')
    subprocess.run([exe, '-b', ase, '--sheet', out, '--sheet-type', 'horizontal'], **quiet)
    got = Image.open(out).convert('RGBA')
    off = got.size != want.size or sum(a != b and (a[3] or b[3]) > 0 for a, b in zip(got.getdata(), want.getdata()))
    cols = {'%02x%02x%02x' % c[:3] for n, c in got.getcolors(99999) if c[3]}
    print(name, got.size, len(frames), 'frames, pixels off the plan:', off, ' colours', len(cols), 'off palette', cols - kit.R64)
    if not off: got.save(png)
