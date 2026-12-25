# Writes each piece's finished plan (<piece>_<look>.txt, one letter a pixel) and its layers as PNGs for Aseprite.
#   python game/art-src/adventure/plans/canyon_nature/plan_out.py LAYER_DIR
import importlib, os, sys
import kit
from PIL import Image
for name, title in (('canyon_tree', 'Canyon tree, look 1'), ('red_rock_big', 'Big fallen rock, look 1')):
    im = importlib.import_module(name).build().image()
    kit.write_plan(im, name + '_1', title)
    for layer, keep in (('shadow', lambda p: 0 < p[3] < 255), ('art', lambda p: p[3] == 255)):
        out = Image.new('RGBA', im.size)
        out.putdata([p if keep(p) else (0, 0, 0, 0) for p in im.get_flattened_data()])
        out.save(os.path.join(sys.argv[1], f'{name}_{layer}.png'))
    im.save(os.path.join(sys.argv[1], name + '_plan.png'))
