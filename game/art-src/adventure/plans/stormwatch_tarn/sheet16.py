# Lays the 14 typed corner tiles of a plan, and tile 1 of its fill, into the 64 x 64 sheet the game reads (tile k at column
# k % 4, row k // 4; tile 0 is empty, tile 15 the first fill). Transport only.   python sheet16.py <ground> OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from expand import expand, D
n, out = sys.argv[1:3]
strip = expand(os.path.join(D, n + '.txt')); fill = expand(os.path.join(D, n + '_fill.txt'))
sheet = Image.new('RGBA', (64, 64))
for k in range(1, 15): sheet.paste(strip.crop(((k - 1) * 16, 0, k * 16, 16)), (k % 4 * 16, k // 4 * 16))
sheet.paste(fill.crop((0, 0, 16, 16)), (48, 48))
sheet.save(os.path.join(out, n + '.png')); fill.save(os.path.join(out, n + '_fill.png')); print(n, strip.width // 16, 'corner tiles')
