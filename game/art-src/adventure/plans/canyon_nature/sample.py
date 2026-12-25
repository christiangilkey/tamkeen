# Preview only: the canyon pieces in front of the approved tall wall, beside an original scene, both at 3x.
# Run from podcast-studio's folder:  python game/art-src/adventure/plans/canyon_nature/sample.py WALL_SHEETS_DIR OUT.png
import importlib.util, os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
def load(name, path, extra):
    sys.path.insert(0, extra); sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(m); return m
wall = load('wall_preview', os.path.join(HERE, '..', 'canyon_tall', 'preview.py'), os.path.join(HERE, '..', 'canyon_tall'))
terr = load('terrain_preview', 'game/art-src/terrain/preview.py', 'game/art-src/terrain')
T = 'web/game-art/battle/terrain/'
def piece(n):          # the art as exported from Aseprite
    return Image.open(os.path.join(HERE, n + '_1.png')).convert('RGBA')
CANYON = ['TTTTTTTTTTT'] * 2 + ['TTTTTTTTTTT', 'FFFFFFFFTTT', 'FFFFFFFFFFF', 'FFFFFFFFFFF', '........FFF'] + ['...........'] * 6
left = wall.compose(CANYON, wall.load(sys.argv[1]), edge_rock=True)
for im, x, foot in ((piece('red_rock_big'), 118, 150), (piece('canyon_tree'), 30, 186)): left.alpha_composite(im, (x, foot - im.height))
O = ['...........', '...........', '.......DD..', '......DDD..', '.....DDD...', '.....DD....', '....DDD....', '...DDD.....', '..DDD......',
     '.DDD....WWW', '.DD....WWWW', '.......WWWW', '........WWW']
grid = [[{'D': 'dirt', 'W': 'shallows'}.get(c) for c in r] for r in O]
right = terr.render(grid, 'grass', ()).convert('RGBA')
for n, x, foot in (('prop_rock_big', 126, 128), ('prop_boulder', 14, 62), ('prop_tree', 84, 170 - 26)):
    p = Image.open(T + n + '.png').convert('RGBA'); right.alpha_composite(p, (x, foot - p.height))
right = right.crop((0, 0, *left.size)); W, H = left.width * 3, left.height * 3
c = Image.new('RGB', (W * 2 + 120, H + 230), '#1b1520'); d = ImageDraw.Draw(c)
f = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), s)
d.text((40, 24), 'Canyon tree and big rock', font=f(46), fill='#ffffff')
d.text((40, 84), 'Do they look like the same artist drew them? Same 3x scale on both sides.', font=f(24, False), fill='#c7dcd0')
for im, x, t, col in ((left, 40, 'New: the canyon', '#fbb954'), (right, W + 80, 'Your original style', '#91db69')):
    c.paste(im.convert('RGB').resize((W, H), 0), (x, 130)); d.text((x, H + 146), t, font=f(32), fill=col)
c.save(sys.argv[2]); print(c.size)
