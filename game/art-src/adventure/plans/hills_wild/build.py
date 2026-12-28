# Paints a set from its typed plan, saves every piece as an .aseprite source, exports the PNGs from those, and checks
# them: same pixels as the plan, no colour off the palette. Run from podcast-studio:
#   python game/art-src/adventure/plans/hills_wild/build.py SET
import os, subprocess, sys, tempfile
from PIL import Image, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import paint
ASE = os.environ.get('ASEPRITE', r'C:\Program Files (x86)\Steam\steamapps\common\Aseprite\Aseprite.exe')
SRC, OUT = 'game/art-src/adventure/cliffs', 'web/game-art/adventure/cliffs'
name = sys.argv[1]; bad = 0; pics = paint.build(name)
with tempfile.TemporaryDirectory() as tmp:
    for n, im in pics.items():
        f = f'{name}_{n}'; png = os.path.join(tmp, f + '.png'); im.save(png); out = os.path.abspath(f'{OUT}/{f}.png')
        subprocess.run([ASE, '-b'] + [a for k, v in dict(png=png, ase=os.path.abspath(f'{SRC}/{f}.aseprite'), out=out,
                       pal=os.path.abspath('game/palette-resurrect64.gpl'), layer=n).items() for a in ('--script-param', f'{k}={v}')]
                       + ['--script', os.path.join(HERE, 'to_aseprite.lua')], check=True)
        got = Image.open(out).convert('RGBA')
        px = [got.getpixel((x, y)) for y in range(got.height) for x in range(got.width)]
        want = [im.getpixel((x, y)) for y in range(im.height) for x in range(im.width)]
        off = sum(1 for p in px if p[3] and '%02x%02x%02x' % p[:3] not in paint.PAL)
        diff = sum(1 for a, b in zip(px, want) if a != b and (a[3] or b[3])) if got.size == im.size else -1
        bad += off + abs(diff); print(f'{f}: {got.width} x {got.height}, {off} colours off palette, {diff} pixels off the plan')
sys.exit(1 if bad else 0)
