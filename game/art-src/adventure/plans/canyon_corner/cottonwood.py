# The canyon tree (a cottonwood), its own shape: three leaf clumps cut from the original round tree's crown (its
# hand-placed clusters, never scaled), set apart so the hand-typed forked pale trunk shows between them; outline outside.
from PIL import Image
T = 'web/game-art/battle/terrain/'
src = Image.open(T + 'prop_tree_round.png').convert('RGBA')
OUT = (0x12, 0x0c, 0x18)
LEAF = {(0x0e,0x2e,0x2c),(0x14,0x42,0x32),(0x1b,0x58,0x38),(0x26,0x70,0x3e),(0x34,0x88,0x48),(0x4a,0xa2,0x52),(0x6e,0xbc,0x5e),(0x9e,0xd4,0x76)}
# clumps: (source box x0, y0, x1, y1; hand-typed round-ish mask rows as the clump's shape; where it goes)
CLUMPS = [
 ((14, 6, 40, 24), [
  ".......xxxxxxxx...........",
  "....xxxxxxxxxxxxxx........",
  "..xxxxxxxxxxxxxxxxxxx.....",
  ".xxxxxxxxxxxxxxxxxxxxxx...",
  "xxxxxxxxxxxxxxxxxxxxxxxx..",
  "xxxxxxxxxxxxxxxxxxxxxxxxx.",
  "xxxxxxxxxxxxxxxxxxxxxxxxxx",
  ".xxxxxxxxxxxxxxxxxxxxxxxxx",
  ".xxxxxxxxxxxxxxxxxxxxxxxx.",
  "..xxxxxxxxxxxxxxxxxxxxxx..",
  "...xxxxxxxxxxxxxxxxxxxx...",
  "....xxxxxx..xxxxxxxxx.....",
  "......xx.......xxxx.......",
 ], (18, 5)),
 ((1, 16, 25, 36), [
  "........xxxxxx..........",
  "....xxxxxxxxxxxxx.......",
  "..xxxxxxxxxxxxxxxxxx....",
  ".xxxxxxxxxxxxxxxxxxxxx..",
  "xxxxxxxxxxxxxxxxxxxxxxx.",
  "xxxxxxxxxxxxxxxxxxxxxxxx",
  "xxxxxxxxxxxxxxxxxxxxxxxx",
  ".xxxxxxxxxxxxxxxxxxxxxxx",
  ".xxxxxxxxxxxxxxxxxxxxxx.",
  "..xxxxxxxxxxxxxxxxxxxx..",
  "...xxxxxxxxx..xxxxxxx...",
  ".....xxxxx......xxxx....",
  ".......x................",
 ], (2, 15)),
 ((24, 22, 44, 38), [
  ".....xxxxxx.........",
  "..xxxxxxxxxxxx......",
  ".xxxxxxxxxxxxxxx....",
  "xxxxxxxxxxxxxxxxxx..",
  "xxxxxxxxxxxxxxxxxxx.",
  "xxxxxxxxxxxxxxxxxxxx",
  ".xxxxxxxxxxxxxxxxxxx",
  "..xxxxxxxxxxxxxxxxx.",
  "...xxxxxxx..xxxxxx..",
  ".....xxx.....xxx....",
 ], (27, 22)),
]
# the trunk and limbs, hand-typed: (row, first column, pixels)
TRUNK = [
 (20, 31, "rq"), (21, 30, "rqo"), (22, 29, "rqo"), (23, 28, "rqo"),
 (24, 13, "rq"), (24, 28, "qo"), (25, 14, "qo"), (25, 27, "qom"), (26, 15, "qo"), (26, 27, "qo"),
 (27, 16, "qo"), (27, 26, "qom"), (28, 17, "qo"), (28, 26, "qo"), (28, 34, "rq"),
 (29, 18, "qo"), (29, 25, "qom"), (29, 32, "rqo"), (30, 19, "qo"), (30, 25, "qo"), (30, 30, "rqo"),
 (31, 20, "qo"), (31, 24, "qom"), (31, 29, "qo"), (32, 21, "qoqqom"), (32, 28, "ol"),
 (33, 21, "qqqoomol"), (34, 21, "qqqooml"), (35, 21, "qqooml"), (36, 21, "rqqoml"), (37, 21, "qqooml"),
 (38, 21, "qqomlj"), (39, 21, "rqqomlj"), (40, 21, "qqoomlj"), (41, 21, "qqqomlj"), (42, 21, "qqoomlj"),
 (43, 21, "rqqomlj"), (44, 21, "qqoomlj"), (45, 21, "qqqomlj"), (46, 21, "qqoomlj"), (47, 21, "rqqomlj"),
 (48, 21, "qqoomlj"), (49, 21, "qqqoml"), (50, 21, "qqoomlj"), (51, 21, "rqqomlj"), (52, 21, "qqoomlj"),
 (53, 21, "qqqomlj"), (54, 20, "qqqoomlj"), (55, 20, "rqqoomlj"), (56, 19, "qqqoomljo"), (57, 18, "qqqooljmlo"),
 (58, 17, "qqoo.ljj.lo"),
]
TK = {'r': (0xb2,0xba,0x90), 'q': (0xab,0x94,0x7a), 'o': (0x96,0x6c,0x6c), 'm': (0x69,0x4f,0x62), 'l': (0x62,0x55,0x65), 'j': (0x3e,0x35,0x46)}
def build():
    im = Image.new('RGBA', (48, 64))
    for y, x0, r in TRUNK:
        for i, ch in enumerate(r):
            if ch != '.': im.putpixel((x0 + i, y), TK[ch] + (255,))
    for (x0, y0, x1, y1), mask, (px, py) in reversed(CLUMPS):
        for j, r in enumerate(mask):
            for i, ch in enumerate(r):
                if ch != 'x': continue
                sx, sy = x0 + i, y0 + j
                p = src.getpixel((min(sx, 47), min(sy, 63)))
                c = p[:3] if p[3] and p[:3] in LEAF else (0x14,0x42,0x32)
                # the clump's lower right edge falls into shade, its top left catches the light, as the original's
                if j >= len(mask) - 3 or (i >= len(r.rstrip('.')) - 2): c = {(0x9e,0xd4,0x76):(0x34,0x88,0x48),(0x6e,0xbc,0x5e):(0x26,0x70,0x3e)}.get(c, c)
                im.putpixel((px + i, py + j), c + (255,))
    # outline outside, then the see-through ground shadow like the original's
    a = im.copy()
    for y in range(64):
        for x in range(48):
            if a.getpixel((x, y))[3]: continue
            if any(0 <= x+dx < 48 and 0 <= y+dy < 64 and a.getpixel((x+dx, y+dy))[3] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                im.putpixel((x, y), OUT + (255,))
    for y, (x0, x1) in zip(range(59, 64), [(14, 40), (10, 44), (9, 46), (10, 45), (14, 40)]):
        for x in range(x0, x1):
            if not im.getpixel((x, y))[3]: im.putpixel((x, y), (0x14, 0x0a, 0x26, 110))
    return im
if __name__ == '__main__':
    import sys
    t = build(); t.save(sys.argv[1]); t.resize((t.width * 6, t.height * 6), 0).save(sys.argv[1].replace('.png', '_x6.png'))
