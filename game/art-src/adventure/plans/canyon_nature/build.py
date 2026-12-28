# Expands every typed plan into its strip (looks side by side), writes the finished plan (<piece>.txt, one letter a
# pixel) and the strip's two layers (shadow, art) for Aseprite, and checks an Aseprite export against the plan.
#   python game/art-src/adventure/plans/canyon_nature/build.py layers DIR     |     ... build.py check
import importlib, os, sys
import kit
from PIL import Image
MODULES = ('rocks', 'trees', 'spires', 'arch_walk', 'plants', 'sand', 'travellers', 'floor')
# single pixels put right by hand where two outlines met and doubled: piece, look: (x, y, colour)
TOUCH = {('twisted_tree', 2): [(12, 18, '#3e3546')],
         ('reeds_dry', 1): [(7, 4, '#547e64'), (10, 5, '#547e64')], ('reeds_dry', 2): [(11, 5, '#547e64')],
         ('old_bones', 1): [(25, 8, '#45293f'), (25, 9, '#45293f'), (25, 10, '#45293f'), (25, 11, '#45293f'), (22, 8, '#45293f'), (22, 9, '#45293f'), (22, 10, '#45293f'), (22, 11, '#45293f'), (14, 6, '#45293f'), (14, 7, '#45293f'), (15, 9, '#45293f'), (15, 10, '#45293f')],
         ('old_bones', 2): [(16, 6, '#45293f'), (16, 7, '#45293f'), (16, 8, '#45293f'), (16, 9, '#45293f')],
         ('wagon_wreck', 1): [(23, 25, '#45293f')],
         ('wagon_wreck', 2): [(12, 21, '#45293f'), (8, 20, '#45293f')],
         ('wagon_wheel', 1): [(10, 13, '#45293f')]}
def out_path(name):
    if name in ('arch_span', 'sand_pit', 'sand_pit_small', 'sand_pit_pull'): return 'web/game-art/adventure/things/%s.png' % name
    return 'web/game-art/battle/terrain/%s.png' % (name if name.startswith('decal_') else 'prop_' + name)
def source(name): return 'game/art-src/adventure/' + os.path.basename(out_path(name)).replace('.png', '.aseprite')
def strips():
    for m in MODULES:
        for name, ((w, h), looks) in importlib.import_module(m).PIECES.items():
            im = Image.new('RGBA', (w * len(looks), h))
            for k, b in enumerate(looks):
                c = b()
                for x, y, col in TOUCH.get((name, k + 1), []): c.p[(x, y)] = col
                im.paste(c.image(), (k * w, 0))
            yield name, im, len(looks)
if __name__ == '__main__':
    for name, im, n in strips():
        if sys.argv[1] == 'layers':
            kit.write_plan(im, name, '%s, %d look%s side by side' % (name, n, '' if n == 1 else 's'))
            for layer, keep in (('shadow', lambda p: 0 < p[3] < 255), ('art', lambda p: p[3] == 255)):
                o = Image.new('RGBA', im.size); o.putdata([p if keep(p) else (0, 0, 0, 0) for p in im.get_flattened_data()])
                if o.getbbox(): o.save(os.path.join(sys.argv[2], '%s_%s.png' % (name, layer)))
            print(name, im.size, n)
        else:
            a = Image.open(out_path(name)).convert('RGBA'); assert a.size == im.size, (name, a.size, im.size)
            P, A = im.get_flattened_data(), a.get_flattened_data()
            print('%-20s %-9s looks %d  off plan %d  off palette %d  colours %d  source %s' % (name, '%dx%d' % a.size, n,
                  sum(p != q and (p[3] or q[3]) > 0 for p, q in zip(P, A)), sum('%02x%02x%02x' % q[:3] not in kit.R64 for q in A if q[3]),
                  len({q for q in A if q[3]}), os.path.exists(source(name))))
