# Checks the three Aseprite exports against the plans pixel by pixel, then cuts them into the game's files (nothing is drawn).
#   python .../check_and_cut.py EXPORTDIR (x_wall.png, x_sheet.png, x_fill.png and the plan pictures beside them)
import sys
from PIL import Image
S = sys.argv[1] + '/'; T = 'web/game-art/battle/terrain/'
op = lambda p: Image.open(p).convert('RGBA')
def off(sheet, plans):
    x = n = 0
    for p in plans:
        a = op(S + p + '.png'); b = sheet.crop((x, 0, x + a.width, a.height)); x += a.width
        n += sum(1 for u, v in zip(a.getdata(), b.getdata()) if u != v and (u[3] or v[3]))
    return n
wall, sheet, fill = op(S + 'x_wall.png'), op(S + 'x_sheet.png'), op(S + 'x_fill.png')
bad = [off(wall, ['name_wall_1', 'name_wall_2']), off(sheet, ['flooded_floor_f%d' % k for k in range(4)]),
       off(fill, ['flooded_floor_fill_f%d' % k for k in range(4)])]
print('sizes', wall.size, sheet.size, fill.size, 'pixels off the plan', bad)
if any(bad): sys.exit(1)
wall.save(T + 'prop_name_wall.png'); sheet.save(T + 'flooded_floor_anim.png'); sheet.crop((0, 0, 64, 64)).save(T + 'flooded_floor.png')
fa = Image.new('RGBA', (64, 64))
for k in range(4):
    for v in range(4): fa.paste(fill.crop((64 * k + 16 * v, 0, 64 * k + 16 * v + 16, 16)), (16 * k, 16 * v))
fa.save(T + 'flooded_floor_fill_anim.png'); fa.crop((0, 0, 64, 16)).save(T + 'flooded_floor_fill.png')
