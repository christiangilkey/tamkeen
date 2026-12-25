# Crystal floor (Crystal grotto ground, dual grid: 64 x 64 corner sheet + 64 x 16 fill). A low sheet of indigo crystal
# lying on the cave floor: calm between, with long flat blades lying in it every which way, each lit along its upper
# edge and dark along its lower one (straight lines, so it never reads as water). Its outline and fine grain are the original cave floor's,
# recoloured by the hand-chosen map; blades, rim tones and the crystals on the rim are typed below.
#   python game/art-src/adventure/plans/caves/crystal_floor.py OUTDIR      (from podcast-studio)
import os, sys
from PIL import Image
T = 'web/game-art/battle/terrain/'
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
# the cave floor's shades to this floor's: the body 484a77 is a clear step above the cave floor's 2e2e4c
MAP = {'#2e2e4c': '#484a77', '#22223c': '#323353', '#3c3c5c': '#6b3e75', '#18182c': '#323353', '#4e4e6e': '#4d65b4',
       '#646482': '#4d65b4', '#1c1732': '#323353', '#221d3a': '#323353', '#292543': '#323353', '#0f0e1c': '#323353'}
KEY = {'l': '#4d65b4', 'g': '#4d9be6', 'k': '#323353', 'd': '#2e222f', 's': '#484a77', 'm': '#4d65b4', 'b': '#4d9be6', 'w': '#8fd3ff', 'W': '#ffffff',
       'u': '#45293f', 'v': '#6b3e75', 'r': '#a24b6f', 'p': '#cf657f'}
# the four fill tiles: '.' keeps the grain. Long flat blades of crystal lie in the floor every which way, each with a lit
# edge (l, g where it glints), a lit plane (m), and a dark edge to its lower right (k d); fine seams (k) run on from them.
FILL = [
    ["................",
     "...........lg...",
     ".........llmk...",
     ".......lgmmk....",
     ".....llmmkk.....",
     "...lmmmkkd......",
     "..mmmkkd........",
     "..kkkd..........",
     ".........k......",
     ".........mk.....",
     "..........mkk...",
     "............mk..",
     "..............k.",
     "................",
     "................",
     "................"],
    ["................",
     "................",
     ".........k......",
     "........km......",
     ".......km.......",
     ".....kkm........",
     "....km..........",
     "................",
     "................",
     "..........r.....",
     ".........rvu....",
     "..........u.....",
     "..k.............",
     "..mkk...........",
     "....mk..........",
     "................"],
    ["................",
     "....k...........",
     "....mk..........",
     ".....k......l...",
     ".....mk....lmk..",
     "......mkk..mkd..",
     "........mk..d...",
     "................",
     "............lg..",
     "..........llmk..",
     "........lgmkk...",
     "......llmmkd....",
     ".....lmmkkd.....",
     ".....mkkd.......",
     "......d.........",
     "................"],
    ["................",
     "..........k.....",
     ".........km.....",
     ".......kkm......",
     "......km........",
     "................",
     "..lg............",
     "..mmkl..........",
     "...kmml.........",
     "....dkml........",
     "......kml.......",
     ".......kmg......",
     "........kmk.....",
     ".........dk.....",
     "................",
     "................"],
]
# the rim, by which side is open (like the grass, a low bump: lit along the top and left, dark under the south edge)
RIM_LIT, RIM_LIT2, RIM_UNDER, RIM_LOW = '#4d9be6', '#4d65b4', '#2e222f', '#323353'
# crystals standing on the rim: only on the corner pieces, so a straight edge never repeats one. shape, x, y in the sheet
TOOTH_A = ["..w...", "..wb..", ".bwmw.", ".bwmbm", "bbwmbk", "kbmmkk", ".dddd."]
TOOTH_B = [".w..", "wbm.", "bbmk", "bmmk", ".dd."]
TOOTH_C = [".p..", "ppr.", "prrv", "prvv", ".uu."]
TEETH = [(TOOTH_A, 22, 51), (TOOTH_C, 58, 40), (TOOTH_B, 53, 25), (TOOTH_B, 44, 36), (TOOTH_C, 24, 41)]
def stamp(im, rows, x0, y0, only=False):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.' and (not only or im.getpixel((x0 + i, y0 + j))[3]): im.putpixel((x0 + i, y0 + j), hx(KEY[ch]))
def recolour(im):
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]: out.putpixel((x, y), hx(MAP.get('#%02x%02x%02x' % p[:3], '#484a77')))
    return out
def rim(im):
    src = im.copy()
    def solid(x, y, dx, dy):
        X, Y = x + dx, y + dy
        if X // 16 != x // 16 or Y // 16 != y // 16 or X < 0 or Y < 0: return True      # the next tile carries on
        return src.getpixel((X, Y))[3] > 0
    for y in range(64):
        for x in range(64):
            if not src.getpixel((x, y))[3]: continue
            c = None
            if not solid(x, y, 0, 1) or not solid(x, y, 1, 0): c = RIM_UNDER
            elif not solid(x, y, 0, 2) and not solid(x, y, 1, 1): c = RIM_LOW
            elif not solid(x, y, 0, -1) or not solid(x, y, -1, 0): c = RIM_LIT if (x // 3 + y // 4) % 4 == 1 else RIM_LIT2
            if c: im.putpixel((x, y), hx(c))
def sheets():
    src = Image.open(T + 'cave_floor_fill.png').convert('RGBA')
    fill = recolour(src.crop((0, 0, 64, 16)))
    for k, rows in enumerate(FILL): stamp(fill, rows, 16 * k, 0)
    sheet = recolour(Image.open(T + 'cave_floor.png').convert('RGBA'))
    rim(sheet)
    for rows, x, y in TEETH: stamp(sheet, rows, x, y)
    return {'crystal_floor': sheet, 'crystal_floor_fill': fill}
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n, im in sheets().items(): im.save(os.path.join(sys.argv[1], n + '.png'))
