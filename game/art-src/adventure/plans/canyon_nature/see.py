# Preview only: a module's pieces on the red earth at 6x, originals beside them.  see.py OUT.png MODULE [originals,comma] [scale]
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
T = 'web/game-art/battle/terrain/'
def ground(w, h, n='red_earth'):
    f = Image.open(T + n + '_fill.png').convert('RGBA'); im = Image.new('RGBA', (w, h))
    for y in range(0, h, 16):
        for x in range(0, w, 16):
            v = (x // 16 * 7 + y // 16 * 3) % 4; im.paste(f.crop((v * 16, 0, v * 16 + 16, 16)), (x, y))
    return im
if __name__ == '__main__':
    ims = []
    for mod in sys.argv[2].split(','):
        for name, (cell, looks) in importlib.import_module(mod).PIECES.items():
            if len(sys.argv) > 5 and name not in sys.argv[5].split(','): continue
            for k, b in enumerate(looks): c = b(); c.report('%s %d' % (name, k + 1)); ims.append(c.image())
    ims += [Image.open(T + n + '.png').convert('RGBA') for n in (sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else [])]
    h = max(i.height for i in ims) + 8; w = sum(i.width + 4 for i in ims) + 4
    c = ground(w, h); x = 4
    for i in ims: c.alpha_composite(i, (x, h - 4 - i.height)); x += i.width + 4
    s = int(sys.argv[4]) if len(sys.argv) > 4 else 6
    c.resize((w * s, h * s), 0).save(sys.argv[1])
