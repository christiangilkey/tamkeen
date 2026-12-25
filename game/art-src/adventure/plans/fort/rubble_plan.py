# Old fort ground `rubble`: the original dirt's grain and edges in the fort's dusty mauve (the hand-chosen map below), with
# hand-typed broken masonry laid on it. Every stone and every place is typed. Writes rubble.png (64x64, 16 corner tiles) and
# rubble_fill.png (64x16, 4 fills) to check the .aseprite exports against.  Run from the repo root: python .../rubble_plan.py OUTDIR
import os, sys
from PIL import Image
T = 'web/game-art/battle/terrain/'
MAP = {'#6c4232': '#694f62', '#614239': '#694f62', '#52302c': '#625565', '#523432': '#625565', '#88583c': '#966c6c', '#a4724a': '#7f708a', '#bf8f5e': '#ab947a',
       '#3a2228': '#3e3546', '#43282c': '#3e3546', '#351e29': '#3e3546', '#281727': '#3e3546'}
PEBBLES = ('#605868', '#847a86', '#aaa0a4')      # the dirt's round pebbles go: the grain of the next tile takes their place
C = {'w': '#c7dcd0', 'L': '#9babb2', 't': '#7f708a', 's': '#625565', 'd': '#3e3546', 'k': '#2e222f', 'r': '#966c6c'}
# the stones: chipped blocks, half bricks, a flat slab, chips. L lit edge, t top, s side, d shade on the ground (lower right)
BLOCK = [".LLLL..",
         "LLtttL.",
         "Ltttttt",
         "Lttrtts",
         "sttttss",
         ".sssssd",
         "..ddddd"]
SLAB = ["...LLLL.",
        ".LLttttt",
        "LLtttrts",
        "stttttss",
        ".sssssdd",
        "..dddd.."]
BRICK = ["LLLL.",
         "Lttts",
         "sssss",
         ".dddd"]
TILTED = ["..LL.",
          ".LLtt",
          "LLttt",
          "stttss",
          ".ttssd",
          "..sdd"]
WEDGE = [".LL..",
         "LLtt.",
         "Lttts",
         "ssssd",
         ".ddd."]
CHIP = ["LL.", "tts", ".dd"]
CHIP2 = [".L.", "Lts", "ssd"]
BIT = ["Ls", ".d"]
HEAP = ["....LLL...",
        "..LLtttt..",
        ".LwLttrtL.",
        ".Lttttstts",
        "LLttssLLts",
        "LtttsLttts",
        "sttssttrss",
        ".sssdssssd",
        "..dddddddd"]
# fill tiles: (stone, x, y) inside each 16x16 tile, never across its sides, so any tile joins any other
FILLS = [
    [(HEAP, 1, 2), (CHIP, 12, 2), (BIT, 12, 8), (BIT, 3, 13), (BIT, 10, 13)],      # a small heap
    [(CHIP2, 10, 4), (BIT, 3, 3), (BIT, 5, 11)],                                   # mostly bare dust
    [(SLAB, 5, 6), (BIT, 2, 3), (CHIP, 2, 12), (BIT, 13, 13)],                     # a flat slab
    [(BRICK, 3, 8), (BIT, 11, 3), (BIT, 12, 12)],                                  # half a brick
]
# corner tiles: stones on the patch and crumbling over its edge (tile = mask), again never across a side that goes on
EDGES = {
    1: [(CHIP, 1, 2), (BIT, 5, 5)],
    2: [(CHIP2, 11, 1), (BIT, 9, 4)],
    3: [(BRICK, 2, 2), (CHIP, 10, 4), (BIT, 7, 6)],
    4: [(CHIP, 1, 11), (BIT, 5, 12)],
    5: [(BRICK, 1, 3), (CHIP2, 4, 10), (BIT, 2, 9)],
    6: [(CHIP, 11, 2), (CHIP2, 2, 12)],
    7: [(WEDGE, 2, 1), (CHIP2, 10, 2), (BIT, 4, 11)],
    8: [(CHIP2, 11, 11), (BIT, 9, 13)],
    9: [(BIT, 3, 3), (CHIP, 11, 11)],
    10: [(CHIP, 10, 2), (BRICK, 10, 9)],
    11: [(BLOCK, 5, 1), (CHIP2, 11, 10), (BIT, 1, 3)],
    12: [(CHIP, 3, 11), (BRICK, 9, 10), (BIT, 7, 9)],
    13: [(WEDGE, 1, 7), (CHIP, 10, 11), (BIT, 3, 3), (BIT, 9, 8)],
    14: [(TILTED, 8, 7), (CHIP, 2, 11), (BIT, 12, 2)],
}
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def name(p): return '#%02x%02x%02x' % p[:3]
def stamp(im, pat, x0, y0):
    for j, r in enumerate(pat):
        for i, ch in enumerate(r):
            if ch != '.': im.putpixel((x0 + i, y0 + j), hx(C[ch]))
def build():
    src = Image.open(T + 'dirt_fill.png').convert('RGBA')
    def at(x, y):
        for k in range(8):
            c = name(src.getpixel(((x + 16 * k) % 128, y)))
            if c not in PEBBLES: return hx(MAP[c])
    fill = Image.new('RGBA', (64, 16))
    for y in range(16):
        for x in range(64): fill.putpixel((x, y), at(x, y))
    for k, stones in enumerate(FILLS):
        for pat, x, y in stones: stamp(fill, pat, k * 16 + x, y)
    e = Image.open(T + 'dirt.png').convert('RGBA'); sheet = Image.new('RGBA', (64, 64))
    for y in range(64):
        for x in range(64):
            p = e.getpixel((x, y))
            if p[3]: sheet.putpixel((x, y), hx(MAP[name(p)]))
    for m, stones in EDGES.items():
        for pat, x, y in stones: stamp(sheet, pat, (m % 4) * 16 + x, (m // 4) * 16 + y)
    for x in range(48, 64):
        for y in range(48, 64): sheet.putpixel((x, y), fill.getpixel((x - 48, y - 48)))      # tile 15 is a fill
    return sheet, fill
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    a, b = build(); a.save(os.path.join(sys.argv[1], 'rubble.png')); b.save(os.path.join(sys.argv[1], 'rubble_fill.png'))
