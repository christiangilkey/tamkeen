# The sample picture for Chris: the new hill beside the original ground, both at 3x. Run from podcast-studio:
#   python game/art-src/adventure/plans/cliffs_green/sample.py SHEETDIR SET OUT.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview as V
# the original scene: g grass, d dirt, w water
OLD = ['ggggggggggg', 'ggggggggggg', 'ggggggwwwgg', 'gggggwwwwwg', 'gggggwwwwwg', 'ggggggwwwgg', 'ggggggggggg', 'gddddgggggg',
       'dddddddgggg', 'ggddddddddd', 'gggggdddddd', 'ggggggggggg', 'ggggggggggg']
GROUND = {'willow': 'moss_grass', 'meadow': 'grass', 'shore': 'sand'}
TITLE = {'willow': 'Willow falls: a two-tile hill with a ramp up'}

def prop(c, name, x, bottom):
    im = V.o(V.TERR + name + '.png'); c.alpha_composite(im, (x, bottom - im.height))

def decal(c, name, k, x, y): c.alpha_composite(V.o(V.TERR + name + '.png').crop((k * 16, 0, k * 16 + 16, 16)), (x, y))

def panels(sheets, name):
    old = Image.new('RGBA', (176, 208)); V.ground(old, 'grass', 11, 13)
    V.dual(old, 'dirt', OLD, 'd'); V.dual(old, 'shallows', OLD, 'w')
    prop(old, 'prop_tree', 14, 92); prop(old, 'prop_tree_round', 104, 196)
    new = Image.new('RGBA', (256, 208)); V.ground(new, GROUND[name], 16, 13); V.tall(new, sheets, name, V.TALL)
    for k, x, y in ((0, 52, 60), (2, 150, 96), (1, 92, 104), (3, 210, 160)): decal(new, 'decal_tuft', k, x, y)
    prop(new, 'prop_boulder_mossy', 52, 98); prop(new, 'prop_tree_willow', 104, 92); prop(new, 'prop_bush', 172, 98)
    prop(new, 'prop_stump_mossy', 216, 72); prop(new, 'prop_log_mossy', 12, 178)
    return old, new

if __name__ == '__main__':
    sheets, name, out = sys.argv[1:4]
    old, new = (p.resize((p.width * 3, p.height * 3), 0) for p in panels(sheets, name))
    f = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', n)
    c = Image.new('RGBA', (1360, 790), (255, 255, 255, 255)); d = ImageDraw.Draw(c); ink = (46, 34, 47, 255)
    d.text((24, 14), TITLE[name], font=f(40), fill=ink)
    d.text((24, 80), 'The original ground, water and trees', font=f(24), fill=ink)
    d.text((568, 80), "New hill, on the level's own moss", font=f(24), fill=ink)
    c.paste(old, (24, 122)); c.paste(new, (568, 122))
    d.text((24, 754), 'Both at 3x. New: the hill. The trees, stones, log and low moss are the original ones.', font=f(18), fill=ink)
    c.convert('RGB').save(out)
