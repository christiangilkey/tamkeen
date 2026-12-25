# The sample pictures, at 3x. Run from podcast-studio:
#   python game/art-src/adventure/plans/cliffs_green/sample.py willow OUT.png      the hill beside the original ground
#   python game/art-src/adventure/plans/cliffs_green/sample.py pair OUT.png [HEATHERDIR]    meadow and shore, with creatures
#   python game/art-src/adventure/plans/cliffs_green/sample.py palette OUT.png     the ground's own colours or Resurrect 64
import os, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint, preview as V
SHEETS = 'web/game-art/adventure/cliffs'
INK = (46, 34, 47, 255)
# the original scene: g grass, d dirt, w water
OLD = ['ggggggggggg', 'ggggggggggg', 'ggggggwwwgg', 'gggggwwwwwg', 'gggggwwwwwg', 'ggggggwwwgg', 'ggggggggggg', 'gddddgggggg',
       'dddddddgggg', 'ggddddddddd', 'gggggdddddd', 'ggggggggggg', 'ggggggggggg']
GROUND = {'willow': 'moss_grass', 'meadow': 'grass', 'shore': 'sand'}
HEATHER = ['hhhh......hhhhhh', 'hhh........hhhhh', 'hh..........hhhh', '.............hhh'] + ['.' * 16] * 5 \
    + ['hh..............', 'hhhh.........hhh', 'hhhhhh.....hhhhh', 'hhhhhhh...hhhhhh']

def prop(c, name, x, bottom):
    im = V.o(V.TERR + name + '.png'); c.alpha_composite(im, (x, bottom - im.height))
def decal(c, name, k, x, y): c.alpha_composite(V.o(V.TERR + name + '.png').crop((k * 16, 0, k * 16 + 16, 16)), (x, y))
def creature(c, name, x, feet):
    """A creature's first standing frame at the arena's full size (one art pixel a game pixel), with its shadow."""
    im = V.o('web/game-art/creature/beast/%s/idle.png' % name); im = im.crop((0, 0, im.width // 4, im.height // 2))
    im = im.crop(im.getbbox()); sh = V.o('web/game-art/fx/shadow_m.png')
    c.alpha_composite(sh, (x - sh.width // 2, feet - sh.height // 2)); c.alpha_composite(im, (x - im.width // 2, feet - im.height + 1))

def scene(name, sheets=SHEETS, heather=None):
    c = Image.new('RGBA', (256, 208)); V.ground(c, GROUND[name], 16, 13)
    if heather:                                          # another session's ground, read from its folder, never copied
        own, V.TERR = V.TERR, heather.rstrip('/') + '/'
        try: V.dual(c, 'heather', HEATHER, 'h')
        finally: V.TERR = own
    V.tall(c, sheets, name, V.TALL)
    return c
def show(out, title, panels, note):
    """panels: [(label, picture)] side by side at 3x under a big title."""
    f = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', n)
    w = 24 + sum(p.width * 3 + 24 for _, p in panels); h = max(p.height for _, p in panels) * 3
    c = Image.new('RGBA', (w, h + 172), (255, 255, 255, 255)); d = ImageDraw.Draw(c); x = 24
    d.text((24, 14), title, font=f(40), fill=INK)
    for label, p in panels:
        d.text((x, 80), label, font=f(24), fill=INK); c.paste(p.resize((p.width * 3, p.height * 3), 0), (x, 122)); x += p.width * 3 + 24
    d.text((24, h + 132), note, font=f(18), fill=INK)
    c.convert('RGB').save(out)

def willow(out):
    old = Image.new('RGBA', (176, 208)); V.ground(old, 'grass', 11, 13)
    V.dual(old, 'dirt', OLD, 'd'); V.dual(old, 'shallows', OLD, 'w')
    prop(old, 'prop_tree', 14, 92); prop(old, 'prop_tree_round', 104, 196)
    new = scene('willow')
    for k, x, y in ((0, 52, 60), (2, 150, 96), (1, 92, 104), (3, 210, 160)): decal(new, 'decal_tuft', k, x, y)
    prop(new, 'prop_boulder_mossy', 52, 98); prop(new, 'prop_tree_willow', 104, 92); prop(new, 'prop_bush', 172, 98)
    prop(new, 'prop_stump_mossy', 216, 72); prop(new, 'prop_log_mossy', 12, 178)
    show(out, 'Willow falls: a two-tile hill with a ramp up',
         [('The original ground, water and trees', old), ("New hill, on the level's own moss", new)],
         'Both at 3x. New: the hill. The trees, stones, log and low moss are the original ones.')
def pair(out, heather=None):
    a = scene('meadow', heather=heather)
    prop(a, 'prop_rock_big', 44, 92); creature(a, 'moon_wolf', 128, 96); creature(a, 'cat', 196, 190)
    b = scene('shore')
    for k, x, y in ((0, 58, 64), (2, 160, 92)): decal(b, 'decal_tuft', k, x, y)
    creature(b, 'seal', 122, 96); creature(b, 'chick', 196, 190)
    show(out, 'Hills for Stormwatch tarn and Lantern bay shore', [('Stormwatch tarn', a), ('Lantern bay shore', b)],
         'At 3x, creatures at the size they have on a big screen. New: the two hills. The rest is the ground and creatures as they are.')
def palette(out):
    ps = []
    for name in ('willow', 'shore'):
        for r64 in (False, True):
            s = dict(paint.P.SETS[name]); full = dict(s)
            if r64: s.update({k[:-4]: v for k, v in s.items() if k.endswith('_r64')})
            with tempfile.TemporaryDirectory() as t:
                paint.P.SETS[name] = s
                for k, im in paint.Set(name).all().items(): im.save(os.path.join(t, '%s_%s.png' % (name, k)))
                paint.P.SETS[name] = full
                ps.append(scene(name, t).crop((24, 72, 224, 180)))
    rows = []
    for a, b in ((ps[0], ps[2]), (ps[1], ps[3])):
        r = Image.new('RGBA', (200, 222), (255, 255, 255, 255)); r.paste(a, (0, 0)); r.paste(b, (0, 114)); rows.append(r)
    show(out, 'Which colours for the earth and the sand on hills?', [("A. The ground's own colours (my pick)", rows[0]), ('B. The sprite palette only', rows[1])],
         'Same drawing. A matches the dirt and sand already in the game; B keeps the 64-colour rule. The grey rock is the same in both.')

if __name__ == '__main__':
    {'willow': willow, 'pair': pair, 'palette': palette}[sys.argv[1]](*sys.argv[2:])
