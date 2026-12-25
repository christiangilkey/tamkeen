# The caves' grounds (dual grid: 64 x 64 corner sheet, mask NW 1 NE 2 SW 4 SE 8, and a strip of fill tiles).
# Rails and the timber floor are typed by hand, every pixel. The still pool, the glow-moss, the ore vein and the lower
# cave floor start from the original tiles (shallows, moss_grass, high, cave_floor), recoloured by the hand-chosen maps
# below, with typed marks on top. Letters: KEY in paint.py.
#   python game/art-src/adventure/plans/caves/grounds.py OUTDIR      (from podcast-studio)
import os, sys
from PIL import Image
import paint as P
T = 'web/game-art/battle/terrain/'
def stamp(im, rows, x0, y0, inside=False):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.' and (not inside or im.getpixel((x0 + i, y0 + j))[3]): im.putpixel((x0 + i, y0 + j), P.ink(ch))

# ---- rails. The track's middle runs through the tile centres: its rails lie 5 and 4 px before the middle and 3 and 4 px
# after it (rows 3 4 and 11 12 of a tile), where the carts' wheels stand. Sleepers 4 wide, 8 apart, 14 long.
H_TOP = ["................", "..NNNh....NNNh..", "..NZZh....NZZh..", "GGGGQGGGGGGGGGQG", "IIIIIIIIIIIIIIII", "..NZZh....ZZZh..", "..ZZZh....NZZh..", "..NZZh....NZZh.."]       # the upper half of an east-west track (mask 12, rows 8 to 15)
H_LOW = ["..NZZh....NZZh..", "..ZZZh....NZZh..", "..NZZh....NZZh..", "GGQGGGGGGGGQGGGG", "IIIIIIIIIIIIIIII", "..NZZh....NZZh..", "..hhhh....hhhh..", "................"]       # its lower half (mask 3, rows 0 to 7)
V_RIGHT = ["...GI...", "...GI...", "NNNGINh.", "ZZZGIZh.", "ZZZQIZh.", "hhhGIhh.", "...GI...", "...GI...", "...GI...", "...GI...", "NNNGINh.", "ZNZGIZh.", "ZZZGIZh.", "hhhQIhh.", "...GI...", "...GI..."]   # the right half of a north-south track (mask 5, columns 0 to 7)
V_LEFT = ["...GI...", "...GI...", ".NNGINNN", ".NZGIZZZ", ".NZGIZNZ", ".hhGIhhh", "...QI...", "...GI...", "...GI...", "...GI...", ".NNGINNN", ".NZQIZZZ", ".NZGIZZZ", ".hhGIhhh", "...GI...", "...GI..."]    # its left half (mask 10, columns 8 to 15)
ENDS = {  # one corner: the outer rail turning. Two make a line's end, one the outside of a bend
    1: (0, 0, ["...GI...", "...GI...", "..GGI...", "GGGII...", "IIII....", "........", "........", "........"]),
    2: (8, 0, ["...GI...", "...GI...", "...GGG..", "....GGGG", "....IIII", "........", "........", "........"]),
    4: (0, 8, ["........", "........", "........", "GGG.....", "IIGG....", "..IGI...", "...GI...", "...GI..."]),
    8: (8, 8, ["........", "........", "........", ".....GGG", "....GGII", "...GGI..", "...GI...", "...GI..."])}
BENDS = {  # three corners: the inner rail of a bend. The dull stubs run on, so two crossing lines meet as a real crossing
    7: ["...JK.....NNNh..", "...JK.....NZZh..", "...JK.....NZZh..", "JJJGGGGGGGGGQGGG", "KKKGIIIIIIIIIIII", "...GI.....NZZh..", "...GI.....hhhh..", "...GI...........", "...GI...........", "...GI...........", "NNNGINh.........", "ZZZGIZh.........", "ZNZQIZh.........", "hhhGIhh.........", "...GI...........", "...GI..........."],
    11: ["..NNNh.....JK...", "..NZZh.....JK...", "..NZZh.....JK...", "GGGQGGGGGGGGIJJJ", "IIIIIIIIIIIGIKKK", "..NZZh.....GI...", "..hhhh.....GI...", "...........GI...", "...........GI...", "...........GI...", ".........NNGINNN", ".........NZGIZZZ", ".........NZQIZNZ", ".........hhGIhhh", "...........GI...", "...........GI..."],
    13: ["...GI...........", "...GI...........", "NNNGINh.........", "ZNZGIZh.........", "ZZZGIZh.........", "hhhQIhh.........", "...GI...........", "...GI...........", "...GI...........", "...GI.....NNNh..", "...GI.....NZZh..", "JJJGGGGGGGGGGQGG", "KKKGIIIIIIIIIIII", "...JK.....NZZh..", "...JK.....NZZh..", "...JK.....NZZh.."],
    14: ["...........GI...", "...........GI...", ".........NNGINNN", ".........NZGIZZZ", ".........NZGIZNZ", ".........hhQIhhh", "...........GI...", "...........GI...", "...........GI...", "..NNNh.....GI...", "..NZZh.....GI...", "GGGGGGQGGGGGIJJJ", "IIIIIIIIIIIGIKKK", "..NZZh.....JK...", "..NZZh.....JK...", "..NZZh.....JK..."]}
STONES = [[(7, 1, ["I"]), (15, 14, ["H"])], [(8, 14, ["HI"])], [(6, 7, ["I"])], [(14, 7, ["HI"]), (0, 8, ["I"])]]       # loose stones, on the fill tiles only
def rails():
    sheet = Image.new('RGBA', (64, 64)); fill = Image.new('RGBA', (64, 16)); at = lambda m: (m % 4 * 16, m // 4 * 16)
    for m in range(1, 16):
        x, y = at(m)
        if m in ENDS: ox, oy, r = ENDS[m]; stamp(sheet, r, x + ox, y + oy)
        elif m in BENDS: stamp(sheet, BENDS[m], x, y)
        elif m in (6, 9):
            for b in ((2, 4) if m == 6 else (1, 8)): ox, oy, r = ENDS[b]; stamp(sheet, r, x + ox, y + oy)
        if m in (3, 15): stamp(sheet, H_LOW, x, y)
        if m in (12, 15): stamp(sheet, H_TOP, x, y + 8)
        if m == 5: stamp(sheet, V_RIGHT, x, y)
        if m == 10: stamp(sheet, V_LEFT, x + 8, y)
    for k in range(4):
        stamp(fill, H_LOW, 16 * k, 0); stamp(fill, H_TOP, 16 * k, 8)
        for x, y, r in STONES[k]: stamp(fill, r, 16 * k + x, y)
    return {'rails': sheet, 'rails_fill': fill}

# ---- the timber floor: old mine boards, grey-brown, nailed down; three to a tile, long, with here and there a joint
BOARDS = [
    ["NNNNNZZNhNNNNNNN", "ZZZZZZZIhIZZZZZZ", "ZZIIIIZZhZZIIIII", "IZZZZZZIhIZZZZZZ", "ZZZZZZZZhZZZZZZZ", "hhhhhhhhhhhhhhhh", "NNNNNNNNNNNZZNNN", "ZZZZZZZZZZZZZZZZ", "IIIIZZZIIIIIIZZZ", "ZZZZZZZZZZZZZZZI", "hhhhhhhhhhhhhhhh", "NNNZNNNNNNNNNNNN", "ZZZZZZIIIIIIZZZZ", "ZZIIIZZZZZZZZZZZ", "ZZZZZZZZZZZZIIII", "hhhhhhhhhhhhhhhh"],
    ["NNNNNNNNNNNNZNNN", "ZZZZIIIIIIZZZZZZ", "ZZZZZZZZZZZZZIII", "IIIZZZZZZZZZZZZZ", "ZZZZZZZIIIIZZZZZ", "hhhhhhhhhhhhhhhh", "NNNhNNNNNNNNNNNN", "ZZIhIZZZZZZZZZZZ", "ZZZhZZZIIIIIIZZZ", "ZZIhIZZZZZZZZZZZ", "hhhhhhhhhhhhhhhh", "NNNNNNNNZNNNNNNN", "ZIIIIZZZZZZZZZZZ", "ZZZZZZZZZZIIIIIZ", "ZZZZZZZZZZZZZZZZ", "hhhhhhhhhhhhhhhh"],
    ["NNZNNNNNNNNNNNNN", "ZZZZZZZZIIIIIZZZ", "ZIIIIIZZZZZZZZZZ", "ZZZZZZZZZZZZZZZZ", "ZZZZZZZZZIIIIZZZ", "hhhhhhhhhhhhhhhh", "NNNNNNNZhhKNNNNN", "ZZIIIIZhKKKhZZZZ", "ZZZZZZhKKKJKhZZZ", "ZZZZZZZhKKhhZIII", "hhhhhhhhhhhhhhhh", "NNNNNNNNNNNNNNNN", "ZZZZZZZZZZZZIIII", "ZIIIIIIZZZZZZZZZ", "ZZZZZZZZZZZZZZZZ", "hhhhhhhhhhhhhhhh"],
    ["NNNNNNNNNNZNNNNN", "ZZZZZZZZZZZZZZZZ", "IIIIIZZZZZZIIIII", "ZZZZZZZZZZZZZZZZ", "ZZZZZIIIIZZZZZZZ", "hhhhhhhhhhhhhhhh", "NNNNZNNNNNNNNNNN", "ZZZZZZZIIIIIZZZZ", "ZIIIZZZZZZZZZZZZ", "ZZZZZZZZZZZZIIIZ", "hhhhhhhhhhhhhhhh", "NNNNNNNNNNNhNNNN", "ZZZZZZZZZZIhIZZZ", "ZZIIIIIZZZZhZZZZ", "ZZZZZZZZZZIhIZZZ", "hhhhhhhhhhhhhhhh"]]
# where the floor stops: a lit lip along its top and left, the boards' cut ends and their dark side along its bottom and right
LIP_TOP, LIP_LEFT, END_LOW, END_RIGHT = "QNQQNQQQNQQNQQQN", "QNQNNQNQNQNNQNQN", ["hhhhhhhhhhhhhhhh", "KKKKKKKKKKKKKKKK"], "KKKKKKKKKKKKKKKK"
def timber():
    sheet = Image.new('RGBA', (64, 64)); fill = Image.new('RGBA', (64, 16))
    for k in range(4): stamp(fill, BOARDS[k], 16 * k, 0)
    for m in range(1, 16):
        has = lambda px, py: bool(m & ((1, 2), (4, 8))[py >= 8][px >= 8]) if 0 <= px < 16 and 0 <= py < 16 else None
        for y in range(16):
            for x in range(16):
                if not has(x, y): continue
                c = BOARDS[(m * 3) % 2][y][x]
                if y == 8 and has(x, 7) is False: c = LIP_TOP[x]
                if x == 8 and has(7, y) is False: c = LIP_LEFT[y]
                if y == 6 and has(x, 8) is False: c = END_LOW[0][x]
                if y == 7 and has(x, 8) is False: c = END_LOW[1][x]
                if x == 7 and has(8, y) is False: c = END_RIGHT[y]
                sheet.putpixel((m % 4 * 16 + x, m // 4 * 16 + y), P.ink(c))
    return {'timber_floor': sheet, 'timber_floor_fill': fill}

# ---- the recoloured ones: each original shade to one of the 64 colours
def recolour(name, MAP):
    im = Image.open(T + name + '.png').convert('RGBA'); out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]: h = '%02x%02x%02x' % p[:3]; out.putpixel((x, y), P.hx('#' + MAP[h], p[3]))
    return out
POOL = {'2a8ca2': '0b5e65', '1f7290': '0b5e65', '44a8b4': '0b8a8f', '72c6c6': '0b8a8f', 'f0fff8': '8fd3ff', '18587a': '323353', '134060': '2e222f', 'b4e6de': '0eaf9b',
        '5a4436': '7f708a', '463430': '625565', '34262c': '3e3546', '3e8a44': '0b5e65', '7cc05a': '0b5e65', '1e5a3a': '0b5e65', 'ffb4d0': '0b5e65'}      # (its lily pads go: nothing grows in the dark)
# one mark on each fill tile, still but for a slow glimmer: crystals' light standing in the water, a drop's ring
POOL_MARKS = [
    [(4, 5, [".b.", ".c.", "bcb", ".c.", ".b."]), (4, 5, [".b.", ".c.", ".d.", ".c.", ".b."]), (4, 5, [".b.", ".c.", "bcb", ".c.", ".b."]), (4, 5, ["...", ".b.", ".c.", ".b.", "..."])],
    [(6, 6, ["......", "..yy..", "......"]), (5, 5, ["..yyyy..", ".y....y.", "..yyyy.."]), (4, 4, ["...yyyy...", ".y......y.", ".y......y.", "...yyyy..."]), (6, 6, ["......", "......", "......"])],
    [(1, 1, ["."])] * 4,
    [(9, 8, ["i.", "v.", "v."]), (9, 8, ["i.", "i.", "v."]), (9, 8, ["v.", "i.", "v."]), (9, 8, ["v.", "v.", "v."])]]
def pool():
    out = {'still_pool': recolour('shallows', POOL), 'still_pool_fill': recolour('shallows_fill', POOL), 'still_pool_anim': recolour('shallows_anim', POOL), 'still_pool_fill_anim': recolour('shallows_fill_anim', POOL)}
    for t in range(4):
        for f in range(4):
            x, y, r = POOL_MARKS[t][f]; stamp(out['still_pool_fill_anim'], r, f * 16 + x, t * 16 + y)
            if t == 0: stamp(out['still_pool_fill'], r, f * 16 + x, y)
    return out
MOSS = {'165a4c': '165a4c', '374e4a': '165a4c', '239063': '239063', '547e64': '165a4c', '313638': '374e4a', '2e222f': '2e222f', '1ebc73': '239063', '676633': '374e4a', '4c3e24': '374e4a', 'a2a947': '239063', '8ff8e2': '239063'}
GLOW = {'g': '#1ebc73', 'l': '#91db69', 'c': '#cddf6c'}                # caps of moss, lit from inside
MOSS_MARKS = [[(3, 4, [".g.", "glg", ".g."])], [(10, 9, ["gl"])], [], [(6, 7, [".gg.", "glcg", ".gg."])]]
MOSS_RIM = [(7, 53, ["g"]), (12, 54, ["l"]), (26, 38, ["g"]), (41, 25, ["l"]), (56, 41, ["g"]), (52, 5, ["g", "l"]), (20, 24, ["g"]), (39, 43, ["l"])]
def glowstamp(im, x, y, r):
    for j, row in enumerate(r):
        for i, ch in enumerate(row):
            if ch != '.' and im.getpixel((x + i, y + j))[3] == 255: im.putpixel((x + i, y + j), P.hx(GLOW[ch]))
def moss():
    a, b = recolour('moss_grass', MOSS), recolour('moss_grass_fill', MOSS)
    for k, L in enumerate(MOSS_MARKS):
        for x, y, r in L: glowstamp(b, 16 * k + x, y, r)
    for x, y, r in MOSS_RIM: glowstamp(a, x, y, r)
    return {'glow_moss': a, 'glow_moss_fill': b}
ORE = {'706070': '625565', '5a4c60': '625565', '8a7a86': '7f708a', '140a26': '2e222f', '463a4e': '3e3546', 'a8989e': '7f708a', '16111e': '2e222f', '342a3c': '2e222f', '241c2c': '2e222f', 'c8b8b4': '9babb2',
       '33602e': '625565', '4a7c34': '625565', '24442a': '3e3546', '7db756': '625565', '3a8443': '625565'}
VEINS = [[(2, 3, ["Tw....", ".SLw..", "..TwL.", "....Tw"])], [], [(8, 9, ["wL.", ".Tw"])], []]
FACE = [(36, 41, ["wL"]), (56, 24, ["Lw"]), (21, 25, ["w", "L"]), (43, 57, ["TLw"])]      # gold on its corners only, so no edge repeats it
def ore():
    a, b = recolour('high', ORE), recolour('high_fill', ORE).crop((0, 0, 64, 16))
    for k, L in enumerate(VEINS):
        for x, y, r in L: stamp(b, r, 16 * k + x, y)
    for x, y, r in FACE: stamp(a, r, x, y, True)
    return {'ore_rock': a, 'ore_rock_fill': b}
LOW = {'2e2e4c': '2e222f', '22223c': '2e222f', '3c3c5c': '3e3546', '18182c': '2e222f', '4e4e6e': '3e3546', '646482': '484a77', '1c1732': '2e222f', '292543': '2e222f', '221d3a': '2e222f', '332f4d': '3e3546',
       '0f0e1c': '323353', '6a86b0': '4d65b4', '3a4a72': '484a77', '9ae8ff': '4d65b4', '3a8ad0': '484a77', '22427a': '323353'}
# wet: thin sheets of water lying in it, each with one lit edge
WET = [[(3, 5, ["..bbb...", ".aaaaab.", "aaaaaaa.", "..aaa..."])], [(8, 10, [".bbc..", "aaaaab", ".aaa.."])], [(5, 2, ["..bb..", ".aaaa.", "..aa.."]), (11, 12, ["ba"])], [(1, 9, ["...bbbc...", ".aaaaaaab.", "aaaaaaaaa.", "..aaaaa..."])]]
def low():
    a, b = recolour('cave_floor', LOW), recolour('cave_floor_fill', LOW)
    for g in range(3):
        for k, L in enumerate(WET):
            if (g + k) % 3 == 2: continue                              # (a third of the twelve stay plain)
            for x, y, r in L: stamp(b, r, 64 * g + 16 * k + x, y)
    return {'cave_floor_low': a, 'cave_floor_low_fill': b}

if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for part in (rails, timber, pool, moss, ore, low):
        for n, im in part().items(): im.save(os.path.join(sys.argv[1], n + '.png'))
