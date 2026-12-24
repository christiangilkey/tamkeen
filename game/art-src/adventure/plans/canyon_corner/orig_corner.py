# Preview only: an original grassy corner (grass, the original high cliff, a dirt path, original trees and props),
# assembled the way the game draws it, to set beside the canyon corner at the same scale.
import sys
sys.path.insert(0, 'game/art-src/terrain')
from preview import render
H, D = 'high', 'dirt'
rows = [
 "HHHHHHHHHHHH........",
 "HHHHHHHHHHHH........",
 "HHHHHHHHHHHHHHHHH...",
 "HHHHHHHHHHHHHHHHH...",
 "HHHHHHHHHHHH........",
 "....................",
 "............DDD.....",
 "...........DDDDD....",
 "..........DDDDD.....",
 ".........DDDD.......",
 "........DDD.........",
 ".......DDD..........",
 "......DDD...........",
 "....................",
]
grid = [[{'H': H, 'D': D}.get(c) for c in r] for r in rows]
props = [('tree_round', 15, 9, 3, False), ('tree_twisted', 2, 11, 3, False), ('bush_dry', 9, 5, 1, False),
         ('rock_big', 13, 5, 2, False), ('boulder', 6, 6, 1, False), ('boulder', 18, 4, 1, False), ('bush', 4, 6, 1, False)]
im = render(grid, 'grass', ())
from PIL import Image
things=[]
for name, tx, ty, wt, flip in props:
    p = Image.open('web/game-art/battle/terrain/prop_' + name + '.png').convert('RGBA')
    px = int(tx * 16 + wt * 16 / 2 - p.width / 2); py = (ty + 1) * 16 - p.height
    things.append((py + p.height, px, py, p))
for _, px, py, p in sorted(things, key=lambda t: t[0]): im.alpha_composite(p, (px, py))
im.save(sys.argv[1]); print(im.size)
