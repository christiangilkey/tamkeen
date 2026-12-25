# Preview only: chosen pieces in colour (5x) over the same pieces as plain black shapes (5x and 1x).  shapes.py OUT.png MODULE names,comma
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import see
ims = []
for n in sys.argv[3].split(','):
    for b in importlib.import_module(sys.argv[2]).PIECES[n][1]: c = b(); c.report(n); ims.append(c.image())
h = max(i.height for i in ims) + 6; w = sum(i.width + 6 for i in ims) + 6
a, k = see.ground(w, h), Image.new('RGBA', (w, h), '#c7dcd0'); x = 6
for i in ims:
    a.alpha_composite(i, (x, h - 3 - i.height))
    s = Image.new('RGBA', i.size); s.putdata([(0, 0, 0, 255) if p[3] == 255 else (0, 0, 0, 0) for p in i.get_flattened_data()])
    k.alpha_composite(s, (x, h - 3 - i.height)); x += i.width + 6
o = Image.new('RGBA', (w * 5, h * 11 + 10), '#c7dcd0'); o.paste(a.resize((w * 5, h * 5), 0), (0, 0)); o.paste(k.resize((w * 5, h * 5), 0), (0, h * 5))
o.paste(k, (10, h * 10 + 5)); o.paste(a, (w + 30, h * 10 + 5)); o.save(sys.argv[1])
