# Preview only: the canyon pieces in a scene before the approved tall wall beside an original scene (3x), then every
# piece with its name (3x), then all of them at 1x. Run from podcast-studio's folder:
#   python game/art-src/adventure/plans/canyon_nature/sample.py WALL_SHEETS_DIR OUT.png
import importlib.util, os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
def load(name, path, extra):
    sys.path.insert(0, extra); sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(m); return m
wall = load('wall_preview', os.path.join(HERE, '..', 'canyon_tall', 'preview.py'), os.path.join(HERE, '..', 'canyon_tall'))
terr = load('terrain_preview', 'game/art-src/terrain/preview.py', 'game/art-src/terrain')
import build, see
T = 'web/game-art/battle/terrain/'
CELL = {n: (cell[0], len(looks)) for m in build.MODULES for n, (cell, looks) in importlib.import_module(m).PIECES.items()}
def piece(n, k=0):     # the art as exported from Aseprite
    im = Image.open(build.out_path(n)).convert('RGBA'); w = CELL[n][0]; return im.crop((k * w, 0, k * w + w, im.height))
CANYON = ['TTTTTTTTTTTTT'] * 2 + ['FFFFFFFFFFTTT', 'FFFFFFFFFFFFF', 'FFFFFFFFFFFFF', '..........FFF'] + ['.............'] * 11
left = wall.compose(CANYON, wall.load(sys.argv[1]), edge_rock=True)
for n, k, x, y in (('decal_pebbles_red', 0, 70, 120), ('decal_canyon_grass', 2, 28, 150), ('decal_pebbles_red', 3, 150, 196),
                   ('decal_canyon_grass', 0, 122, 232), ('decal_canyon_grass', 3, 60, 214), ('decal_pebbles_red', 1, 20, 246)):
    left.alpha_composite(piece(n, k), (x, y))
STAND = [('hoodoo_big', 1, 6, 128), ('rock_arch', 0, 92, 156), ('hoodoo', 1, 40, 124), ('twisted_tree', 0, 172, 162), ('red_rock_big', 0, 52, 176),
         ('red_boulder', 1, 84, 180), ('sage_brush', 0, 160, 176), ('canyon_tree', 1, 6, 244), ('spike_plant', 0, 62, 212), ('dry_brush', 0, 98, 200),
         ('red_rock_low', 0, 118, 222), ('canyon_tree', 0, 154, 262), ('sage_brush', 2, 66, 238), ('reeds_dry', 0, 104, 252), ('dry_brush', 1, 136, 246),
         ('red_rock_low', 1, 74, 266), ('red_boulder', 0, 190, 192)]
for n, k, x, foot in sorted(STAND, key=lambda s: s[3]): p = piece(n, k); left.alpha_composite(p, (x, foot - p.height))
O = ['.............', '.........DD..', '........DDD..', '.......DDD...', '......DDD....', '......DD.....', '.....DDD.....', '....DDD......', '...DDD.......',
     '...DD........', '..DDD........', '..DD.........', '..DD......WWW', '.DDD.....WWWW', '.DD.....WWWWW', '.DD.....WWWWW', '........WWWWW']
right = terr.render([[{'D': 'dirt', 'W': 'shallows'}.get(c) for c in r] for r in O], 'grass', ()).convert('RGBA')
for n, x, foot in sorted((('prop_tree', 20, 82), ('prop_rock_big', 86, 176), ('prop_boulder', 70, 100), ('prop_tree_twisted', 128, 122), ('prop_bush', 150, 180),
                  ('prop_tree_round', 74, 252), ('prop_boulder', 176, 60), ('prop_bush_dry', 26, 130)), key=lambda s: s[2]):
    p = Image.open(T + n + '.png').convert('RGBA'); right.alpha_composite(p, (x, foot - p.height))
right = right.crop((0, 0, *left.size)); W, H = left.width * 3, left.height * 3
f = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), s)
TW = W * 2 + 40
# the named sheet
G = TW // 3; x, y, h, pos = 6, 14, 0, []
order = ['rock_arch', 'hoodoo_big', 'hoodoo', 'balanced_rock', 'canyon_tree', 'arch_leg', 'canyon_tree_small', 'twisted_tree', 'arch_span', 'red_rock_big', 'red_rock_low', 'red_boulder',
         'spike_plant', 'sage_brush', 'dry_brush', 'reeds_dry', 'decal_canyon_grass', 'decal_pebbles_red']
for n in order:
    im = Image.open(build.out_path(n)).convert('RGBA'); w = max(im.width, len(n.replace('decal_', '')) * 3 + 2)
    if x + w > G - 6: x, y, h = 6, y + h + 16, 0
    pos.append((n, im, x, y)); x += w + 10; h = max(h, im.height)
ay = y + 28; sheet = see.ground(G, y + 28 + 68 + 8)     # the walk-under arch put together: feet 64 px apart, the span 16 px above their tops
for n, im, a, b in pos: sheet.alpha_composite(im, (a, b))
ax = 130
for k in (0, 1): sheet.alpha_composite(piece('arch_leg', k), (ax + 64 * k, ay + 20))
sheet.alpha_composite(piece('arch_span'), (ax, ay + 4))
pos.append(('walk-under arch, joined', None, ax, ay + 2)); SH = sheet.height * 3
one = see.ground(G * 3 // 1, 72)
a = 6
for n in order:
    im = Image.open(build.out_path(n)).convert('RGBA'); one.alpha_composite(im, (a, 68 - im.height)); a += im.width + 8
c = Image.new('RGB', (TW + 80, 130 + H + 70 + 60 + SH + 80 + 72 + 40), '#1b1520'); d = ImageDraw.Draw(c)
d.text((40, 24), 'Canyon rocks, spires, trees and plants', font=f(46), fill='#ffffff')
d.text((40, 84), 'All drawn new. Left and right are at the same 3x scale.', font=f(24, False), fill='#c7dcd0')
for im, x, t, col in ((left, 40, 'New: the canyon', '#fbb954'), (right, W + 80, 'Your original style', '#91db69')):
    c.paste(im.convert('RGB').resize((W, H), 0), (x, 130)); d.text((x, H + 140), t, font=f(32), fill=col)
Y = 130 + H + 70; d.text((40, Y), 'Every piece', font=f(32), fill='#ffffff'); Y += 60
c.paste(sheet.convert('RGB').resize((G * 3, SH), 0), (40, Y))
for n, im, a, b in pos: d.text((40 + a * 3, Y + b * 3 - 26), n.replace('decal_', '').replace('_', ' '), font=f(17), fill='#ffffff', stroke_width=3, stroke_fill='#2e222f')
Y += SH + 20; d.text((40, Y), 'The same at 1x, about as small as on a phone', font=f(28), fill='#ffffff'); c.paste(one.convert('RGB'), (40, Y + 50))
c.save(sys.argv[2]); print(c.size)
