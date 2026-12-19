"""The Cookbook's bakery scene: places hand-typed rows and writes bakery.txt (SIZE, letter=#colour, rows).
Every pixel comes from the typed rows below; '.' is see-through in a piece.
python bakery.py [preview.png]   (run from this folder)"""
import sys
W, H = 256, 102
PAL = dict(o="2e222f", g="3e3546", h="625565", H="966c6c", G="ab947a", w="fdcbb0", W="ffffff", C="c7dcd0",
           D="6e2727", d="7a3045", b="9e4539", k="cd683d", j="e6904e", i="fbb954", r="b33831", R="ae2334",
           e="ea4f36", f="f57d4a", a="f79617", y="f9c22b", Y="fbff86", s="92a984", S="b2ba90", t="547e64",
           T="374e4a", n="239063", N="91db69", v="165a4c", p="fca790", u="4c3e24", q="676633")
SHADE = dict(zip("wGHhkbdjirSsteC", "GHhgbdDkjDstTrG"))   # one step darker along the ramp
img = [["s"] * W for _ in range(H)]


def rows(t):
    return [r.strip() for r in t.strip("\n").split("\n") if r.strip()]


def put(piece, x, y, flip=False):
    for j, r in enumerate(rows(piece) if isinstance(piece, str) else piece):
        r = r[::-1] if flip else r
        for i, c in enumerate(r):
            if c != "." and 0 <= x + i < W and 0 <= y + j < H:
                img[y + j][x + i] = c


def shade(spans):
    """typed spans 'y x0 x1' : cast shade, one step darker"""
    for y, x0, x1 in spans:
        for x in range(max(0, x0), min(W, x1 + 1)):
            img[y][x] = SHADE.get(img[y][x], img[y][x])


# ---- plaster wall: flecks typed on three different patches ('.' = the plain plaster)
WALL1 = """
.....S..........t...........SS..............S.......t...........
...........S..............t..........S...............S..........
..t.............SS................t.............S...............
........S...................S...............t..............SS...
....................t.................S..............S..........
.SS..........S..............S..t.................t..............
.........t..............S..............SS................S.....t
.....S..............S.............t...........S.................
...............S...........t..............S...........t....S....
..t......SS.............S............S...........S..............
.....................t..........S..............t............S...
......S.......t................S.........S.............SS.......
"""
WALL2 = """
...S............t.......S...............SS..........t.......S...
.........S..........S...........t...............S...............
.t.............S..............S.........S............S.....t....
.....SS...............t..........................S..............
............S..............S.......t.......S..............S.....
..S.............t......................S...........t............
........S...............SS.....S..............S.............S...
....t..............S..............t................S............
..............S..............S.............t............SS......
.S.........t.............S.........SS............S..............
.......S..............S.........................S........t......
................SS..........t........S....S...............S.....
"""
for n in range(6):
    for x in range(0, W, 64):
        p = rows(WALL1 if (n + x // 64) % 2 else WALL2)
        for xx in (x - (n * 19) % 64, x - (n * 19) % 64 + W):
            put(p[n % 3:] + p[:n % 3], xx, 6 + n * 12)

# ---- floor: baker's tiles, cream and clay
FLOOR_A = """
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
wGGGGGGGGhkbbbbbbbbhwGGGGGGGGhkbbbbbbbbhwGGGGGGGGhkbbbbbb
GGGGGHGGGhbbbdbbbbbhGGGHGGGGGhbbbbbbdbbhGGGGGGHGGhbbbdbbb
GGHGGGGHHhbbbbbbbddhGGGGGGHGHhbbdbbbbbdhGHGGGGGGHhbbbbbbb
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
bbbbhwwGGGGGGGGhkkbbbbbbbbhwwGGGGGGGGhkkbbbbbbbbhwwGGGGG
bbbbhwGGGGHGGGGhkbbbbbbdbbhwGGGGGGGHGhkbbbdbbbbbhwGGHGGG
dbbbhGGGGGGGGHGhbbbdbbbbbbhGGHGGGGGGGhbbbbbbbbdbhGGGGGGG
bbddhGGHGGGGGHHhbbbbbbbbddhGGGGGGHGHHhbbdbbbbbddhGGGGHGG
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
GGGGGhkkkbbbbbbbbbhwwwGGGGGGGGhkkkbbbbbbbbbhwwwGGGGGGGGh
GHGGGhkbbbbbbbdbbbhwGGGGGGHGGGhkbbbbdbbbbbbhwGGGHGGGGGGh
GGGGGhbbbbdbbbbbbbhGGGHGGGGGGGhbbbbbbbbbdbbhGGGGGGGGHGGh
GGGHHhbbbbbbbbbdbbhGGGGGGGGGHGhbbdbbbbbbbbbhGGGGGGGGGGGh
GGHHHhbbdbbbbbbdddhGGGGGHGGGHHhbbbbbbbdbdddhGGHGGGGGGHHh
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
bbbbbbbhwwwGGGGGGGGGhkkkbbbbbbbbbbhwwwGGGGGGGGGhkkkbbbbb
bbbdbbbhwGGGGGHGGGGGhkbbbbbbbdbbbbhwGGGGGGGHGGGhkbbbbdbb
bbbbbbbhGGGGGGGGGGHGhbbbbdbbbbbbbbhGGGHGGGGGGGGhbbbbbbbb
bbbbbddhGGHGGGGGGGGGhbbbbbbbbbbdbbhGGGGGGGGGGHGhbbdbbbbb
bbdbbbdhGGGGGGGHGGGGhbbbbbbdbbbbbbhGGGGGHGGGGGGhbbbbbbdb
bbbbdddhGGGGGGGGGHHHhbdbbbbbbbbdddhGHGGGGGGGHHHhbbbbbbbb
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
GGGGGGGGhkkkbbbbbbbbbbhwwwGGGGGGGGGGhkkkbbbbbbbbbbhwwwGG
GHGGGGGGhkbbbbbbdbbbbbhwGGGGHGGGGGGGhkbbbbbbbbdbbbhwGGGG
GGGGGHGGhbbbbbbbbbbbbbhGGGGGGGGGGHGGhbbbdbbbbbbbbbhGGGGH
GGGGGGGGhbbbbdbbbbbbbbhGGGHGGGGGGGGhbbbbbbbdbbbbbbhGGGGG
HGGGGHGGhbbbbbbbbdbbbbhGGGGGGGHGGGHhbbbbbbbbbbbbbdhGGHGG
GGGGHHHHhbbbbbbbbbddddhGGHGGGGGGHHHhbbdbbbbbbddddhGGGGGG
hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
"""
for x in range(0, W, 56):
    put(FLOOR_A, x, 72)
SKIRT = """
jjkjjjjjjkkjjjjjjjkjjjjjjjjjkkjjjjjjjkjjjjjjjkkjjjjjjjjjkjjjjjjj
kkkkbkkkkkkkbbkkkkkkkkkbkkkkkkkkbbkkkkkkbkkkkkkkkbbkkkkkkkkbkkkk
bbbbbbbdbbbbbbbbbbddbbbbbbbbbdbbbbbbbbbbbddbbbbbbbbbdbbbbbbbbbbb
dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd
"""
for x in range(0, W, 64):
    put(SKIRT, x, 69)
shade([(73, 0, 255), (74, 0, 255)])

# ---- the window: a low half-round one over the table, evening sun. Left half typed, right half turned from the light
FAN = """
................oooooo
............oooojjjjjj
.........ooojjjjkkkkkk
.......oojjjkkkyyyyyyk
......ojjkkkyyyyyyyyyk
....oojkkkbyyyyyyyyyyk
...ojjkkyyybyyyyyyyyyk
..ojjkyyyyyybbyyyyyyyk
..ojkyyyyyyyyybyyyyyyk
.ojjkyyyyyyyyyybbkkkkk
.ojkyyyyyyyyyyyykkiiik
ojjkyyyyyyyyyyykkiiiik
ojkiiyiiiyyiiyikiiiiik
ojkiiiiiiiijiiikiiiijk
"""
FSILL = """
.oooooooooooooooooooooooooooooooooooooooooooooo.
ojjjjjjijjjjjjjjjijjjjjjjjjjjijjjjjjjjjjijjjjjko
okkkkkkkkkkbbkkkkkkkkkkkkbkkkkkkkkkkkbkkkkkkkkbo
.oooooooooooooooooooooooooooooooooooooooooooooo.
"""
SUN = """
.YYY.
YYYYY
YYYYY
.YYY.
"""
put(FAN, 106, 8)
put([r.translate(str.maketrans("jk", "kb")) for r in rows(FAN)], 128, 8, True)
put(SUN, 119, 12)
put(FSILL, 104, 22)
shade([(26, 106, 151), (27, 108, 149)])

# ---- the oven: typed courses of brick (each 64 wide, 3 rows and the mortar), laid in turn
BRICK = [rows(c) for c in ("""
kkkkkbbDkkkkbkbDjkkkkkbDrrrrrrdDkkkkbbbDkkbkkkbDjkkkbkbDkkkkkbbD
kbbbbbbDbbbbbbdDkbbkbbbDrrdrrrdDbbbbbbdDbbbbbbbDkbbbbbdDbkbbbbbD
bbbbbddDbbdbbddDbbbbbbdDrrrrdddDbbbbdddDbbbdbddDbbbbbddDbbbbdddD
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
""", """
bbbDkkkbkbbDkkkkkbbDkjkkkkbDkkkkbbbDerrrrrdDkkkkkbbDkkkbkkbDkkkk
bbdDkbbbbbbDbbbbbbdDkkbbbbbDbbbbbbdDrrrrdrdDbbbbbbbDkbbbbbdDbbbb
dddDbbbdbddDbbbbdddDbbbbbddDbbdbbddDrrrrdddDbbbbdddDbbbbbddDbbdb
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
""", """
jkkkkbbDkkkkkbbDkkbkkbbDkkkkkkbDrrrerrdDkjkkkbbDkkkkbkbDkkkbbbbD
kbbbbbdDbbkbbbbDbbbbbbdDkbbbbbbDrrrrrrdDkbbbbbbDbbbbbbdDbbbbbbdD
bbbbdddDbbbbbddDbbdbbddDbbbbbddDrdrrdddDbbbbbddDbbdbdddDbbbbdddD
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
""", """
kbbDrrrrrrdDkkkkbbbDkkkkkkbDkbkkkbbDjkkkkbbDkkkkbkbDrrerrrdDkkkb
bbdDrrrrrddDkbbbbbdDbbbbkbbDbbbbbbdDkkbbbbbDbbbbbbdDrrrrrrdDbbbb
bddDrdrrdddDbbbbbddDbbbbbddDbbbdbddDbbbbbddDbbbbbddDrrrrdddDbbbb
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
""", """
kkkkbkbDjkkkkkbDkkkkkbbDkkkbkbbDkkkkkkbDkkkkbbbDerrrrrdDkkkkkbbD
bbbbbbdDkbbbbbbDbbbkbbdDbbbbbbbDkkbbbbdDbbbbbbdDrrrdrrdDkbbbbbdD
bbdbbddDbbbbbddDbbbbbddDbbbbdddDbbbbbddDbdbbbddDrrrrdddDbbbbbddD
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
""")]
# outline of the whole oven, typed as: first row, last row, left edge, right edge
BODY = [(7, 27, 17, 46), (28, 28, 14, 49), (29, 29, 11, 52), (30, 30, 9, 54), (31, 31, 8, 55), (32, 33, 7, 56),
        (34, 35, 6, 57), (36, 38, 5, 58), (39, 89, 4, 59)]
OX, OY = 39, -6


def oshade(spans):
    shade([(y + OY, a + OX, b + OX) for y, a, b in spans])


for y0, y1, x0, x1 in BODY:
    for y in range(y0, y1 + 1):
        c = BRICK[((y - 7) // 4) % 5][(y - 7) % 4]
        o = ((y - 7) // 20) * 8
        for x in range(x0, x1 + 1):
            img[y + OY][x + OX] = c[(x + o) % 64]
        img[y + OY][x0 - 1 + OX] = img[y + OY][x1 + 1 + OX] = "o"
for y, x0, x1 in ((28, 13, 16), (28, 47, 50), (29, 10, 13), (29, 50, 53), (30, 8, 10), (30, 53, 55), (31, 7, 8), (31, 55, 56),
                  (90, 4, 59)):
    for x in range(x0, x1 + 1):
        img[y + OY][x + OX] = "o"
# right side turned from the light
oshade([(y, 41, 46) for y in range(7, 28)] + [(y, 50, 59) for y in range(32, 46)] + [(y, 52, 59) for y in range(46, 90)])
oshade([(y, 45, 46) for y in range(7, 28)] + [(y, 56, 59) for y in range(36, 90)])
# a stone band round the chimney's foot
BAND = """
ooooooooooooooooooooooooooooooooooo
owwwwGwwwwwGGwwwwwwGwwwwGGwwwwGGGHo
oGGGGGGHGGGGGGGGHGGGGGGGGGHGGGGHHho
ohhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhho
"""
put(BAND, 14 + OX, 25 + OY)

MOUTH = """
............oooooooooooo............
.........ooowwwGhwwwGhwGooo.........
.......oowwGhwwGhwwGGhGGhwGGoo......
......owwwGHhGGHhGGGHhGHhGGGHho.....
.....owwGGHhoooooooooooooohGGHho....
....ohGGHhooggggDDDDDDggggoohGHho...
...owwhHhoggDDDDDDDDDDDDDDggohhGHo..
...owwGhoggDDDDDrrrrrrDDDDDDgohGGHo.
..owwGGhogDDDDrrrrrrrrrrrDDDDgohGGHo
..owGGHogDDDrrrrrreeeerrrrrDDDgohGHo
..ohhhHogDDrrrrreeeeeeeerrrrDDgohhho
.owwGGHoDDrrrreeeefaafeeeerrrDDoHGGo
.owGGGHoDDrrreeeffayyaffeeerrDDoHGGo
.owGGHhoDrrreeeffaayyyaaffeerrDohGHo
.oGGHHhoDrreeeffaayYYyyaaffeerDohGHo
.ohhhhhoDrreeffaayYYYYyyaaffeeroohhh
.owwGGHoDrreeffayyYWWYYyyaffeeroHGGo
.owGGGHoDrreeffayYWWWWYyyaffeeroHGGo
.owGGHhoDjiijeffayYWWYyyaajiijeohGHo
.oGGHHhojiwwijkffayyyyaajiwwijkohGHo
.ohhhhhokjjijjkbffaaaafkjjijjkbohhho
.owwGGHobkjjkkbbbffffffbkjjkkbboHGGo
.owGGGHoDbbbbbbDDrrrrrrDbbbbbbDoHGGo
.oGGGHhokkkkkkkkkkkkkkkkkkkkkkkohGHo
"""
LEDGE = """
oooooooooooooooooooooooooooooooooooooooooo
owwwwwwwGGwwwwwwwwwGwwwwwwwwwwGGwwwwwwwGGo
owGGGwGGGGGGGHGGGGGGGGGwGGGGGGGGHGGGGGGGHo
oGGHGGGGGGGHGGGGGGHGGGGGGGHGGGGGGGGHGGGHHo
oHHHhHHHHHHhhHHHHHHHHhhHHHHHHHHHhHHHHHHhho
oooooooooooooooooooooooooooooooooooooooooo
"""
LOGS = """
....oooooooooooooooo....
..ooggggggggggggggggoo..
.ogggggggoooooggggggggo.
.ogggggoojiijooogggggoo.
ogggggojikjjkjojioggggoo
oggooookjkiikjokjkooogoo
oggojiijkjkkjkojjkjijogo
ogojikjjkkjjkojikjjkkjoo
ogokjkijjokkojkkjkiikjoo
ogojkjjkjkoojikjkjkkjkoo
ogokkjjkkobojkjjkkjjkboo
ogobkkkkbobobbkkbobkkboo
"""
put(MOUTH, 14 + OX, 39 + OY)
put(LEDGE, 11 + OX, 63 + OY)
oshade([(69, 12, 51), (70, 14, 51)])
put(LOGS, 20 + OX, 77 + OY)
oshade([(y, 61, 63) for y in range(36, 75)] + [(y, 48, 50) for y in range(13, 26)])   # the oven's shade on the wall
oshade([(91, 6, 62), (92, 8, 58), (90, 61, 63)])

# ---- ceiling beam
BEAM_A = """
jjjkjjjjjjkkjjjjjjjjkjjjjjjjjkkjjjjjjkjjjjjjjjjkkjjjjjjjkjjjjjjj
kkkkkkbkkkkkkkkkbbkkkkkkkkbkkkkkkkbbbkkkkkkkbkkkkkkkbbkkkkkkkkbk
kbbkkkkkkkkbbbkkkkkkbbkkkkkkkbbkkkkkkkkbbkkkkkkkkbbbkkkkkkbkkkkk
bbbbbkkkbbbbbbbbkkbbbbbbbbkbbbbbbkkbbbbbbbbbkbbbbbbbbkkkbbbbbbbb
bbdbbbbbbbbddbbbbbbbbbbddbbbbbbbbbbbdbbbbbbbbbbddbbbbbbbbbbdbbbbb
dddddbddddddddddbbddddddddddddbddddddddddbbdddddddddddbddddddddd
oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo
"""
for x, f in ((0, 0), (64, 1), (128, 0), (192, 1)):
    put(BEAM_A, x, 0, f)
shade([(7, 0, 255), (8, 0, 255)])

# ---- the bread shelves (they run off the right edge)
PLANK = """
oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo
jjjjjjjijjjjjjjjjjkjjjjjjjjjijjjjjjjkjjjjjjjjjjjjijjjjjjjjkj
kkkkkkkkkbbkkkkkkkkkkkkbkkkkkkkkkkbbkkkkkkkkbkkkkkkkkkkkbkkk
bbbdbbbbbbbbbbddbbbbbbbbbbbbdbbbbbbbbbbbddbbbbbbbbdbbbbbbbbb
oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo
"""
BRACKET = """
okbo
okbo
obdo
.obo
.oo.
"""
ROUND = """
....oooooo....
..oojiiijjoo..
.ojiwijiwijjo.
ojiwijiwijjkko
ojiijjijjijkko
ojjjjkjjkjkkbo
okjjkkjkkkkbbo
.obbkkkkkbbbo.
"""
LONG = """
....oooooooooooo....
..oojiijjiijjiijoo..
.ojiwwijiwwijiwwjko.
ojiiwijjiwijjiwijjko
ojjiijjkjiijkjiijkko
okjjjkkkjjjkkkjjkkbo
.obkkkkbbkkkbbkkbbo.
"""
BRAID = """
...ooo..ooo..ooo...
.oojiioojiioojiioo.
ojiwijjiwijjiwijjko
ojijjkiijjkiijjkkbo
okjjkijjjkijjjkijko
obkkjjjkkjjjkkjjkbo
.obbkkkbbkkkbbkkbo.
"""
BUN = """
..oooo..
.ojiijo.
ojiwijko
ojjijkko
okkkkkbo
"""
TIN = """
..ooooooooooo..
.ojiijiiijiijo.
ojiwiijwiijiijo
ojjiijjjiijjjko
okjkkjkkjkkkkbo
oCCCCsCCCCCsCho
oCsssssshssshho
.oshhhshhhhhho.
"""
for y in (27, 49):
    put(PLANK, 157, y)
    put(PLANK, 217, y, True)
    put("o\no\no\no\no", 157, y)
    for x in (163, 207, 245):
        put(BRACKET, x, y + 5)
    shade([(y + 5, 160, 162), (y + 5, 167, 206), (y + 5, 211, 244), (y + 5, 249, 255),
           (y + 6, 160, 162), (y + 6, 167, 206), (y + 6, 211, 244), (y + 6, 249, 255), (y + 7, 167, 205), (y + 7, 211, 243)])
put(ROUND, 160, 19)
put(LONG, 176, 20)
put(ROUND, 197, 19, True)
put(BRAID, 213, 20)
put(TIN, 235, 19)
put(BUN, 160, 44)
put(BUN, 168, 44, True)
put(BUN, 164, 40)
put(TIN, 179, 41)
put(BRAID, 197, 42)
put(LONG, 219, 42)
put(ROUND, 240, 41, True)

# ---- the oven shovel on the left wall
PEEL = """
...ooooooo...
..oiiiiijjo..
.oijjijjjjko.
.oijjjjijjko.
.ojijjjjjjko.
.ojjjkjjijko.
.oijjjjjjkko.
.ojjijjjjjko.
.ojjjjjkjjko.
.ojijjjjjkko.
.okjjjijjkbo.
..okjjjjkbo..
...okkkkbo...
....oojoo....
.....oio.....
.....ojo.....
.....ojo.....
.....oko.....
.....oio.....
.....ojo.....
.....ojo.....
.....ojo.....
.....oko.....
.....ojo.....
.....oio.....
.....ojo.....
.....ojo.....
.....oko.....
.....ojo.....
.....ojo.....
.....oio.....
.....ojo.....
.....oko.....
.....ojo.....
.....ojo.....
.....ojo.....
.....oko.....
.....oio.....
.....ojo.....
.....ojo.....
.....oko.....
.....ojo.....
.....ojo.....
.....obo.....
......o......
"""
put(PEEL, 12, 26)
shade([(y, 25, 26) for y in range(29, 37)] + [(y, 20, 21) for y in range(40, 69)])

# ---- flour sacks
SACK = """
......oo.ooo.oo.......
.....owwowwGowGo......
.....oGwwwGGGHGo......
......oGwGGHHHo.......
......orrrrRRRo.......
.....ooGwGGHGHoo......
...oowwwwGGwwGGHoo....
..owwwwwwwwwwwGGGHo...
.owwWwwwwwwwwwwwGGHo..
.owWWwwwwwwwwwwwGGHHo.
owwWwwwwwwkwwwwwwGGHo.
owwwwwwwwkikwwwwwGGHo.
owwwwwwkwkikwkwwwGGHho
owwwwwkikkikkikwwGGHho
owwwwwkiikikiikwwwGHho
owwwwwwkiikiikwwwGGHho
owwwwwkikiiikikwwGGHho
owwwwwkiikikiikwwGGHho
owGwwwwkiikiikwwGGGHho
owwwwwwwkkikkwwwGGHHho
owwGwwwwwwkwwwwwGGHHho
.owwwwwwwwkwwwwGGHHho.
.oGwwGwwwwwwwwGGGHHho.
..oGGGwwwwwwGGGGHHho..
...ooGGGGGGGGHHHHoo...
.....oooooooooooo.....
"""
BASKET = """
....ooo....ooo...oo....
...ojiio..ojiiooojio...
...ojwijo.ojwijojwijo..
....ojjjo.ojjjkojjjko..
....ojwijoojwijojwijo..
....ojjjkoojjjkojjjko..
.....ojwijoojwijwijo...
.....ojjjkoojjjjjjko...
.ooooojjjkkojjkjjkooooo
oiiwiijiiwiikjiiwiijiko
okbkjkbkjkbkjkbkjkbkjbo
okjkbkjkbkjkbkjkbkjkbbo
.objkjbkjkbkjkbkjkbkbo.
.okbkjkbkjkbkjkbkjkbbo.
.okjkbkjkbkjkbkjkbkdbo.
..objkjbkjkbkjkbkjbbo..
..okbkjkbkjkbkjkbkbdo..
..objkbkjkbkjkbkjbbdo..
...obbkbbkbbkbbkbbdo...
....ooooooooooooooo....
"""
put(SACK, 18, 62)
shade([(88, 23, 41), (89, 26, 38)])
put(BASKET, 199, 68)
put(SACK, 177, 65)
shade([(91, 182, 200), (92, 185, 198), (88, 203, 219), (89, 206, 218)])

# ---- the table: top x 83-172, y 56-76; the front runs off the bottom
CTOP = """
.oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo.
oGGGGGwGGGGGGGGGGwwGGGGGGGGGGGGGGwGGGGGGGGGGwwGGGGGGGGGGGGGwGGGGGGGGGGGGwwGGGGGGGGGGGwGGGGGGGGGGGGGGo
owGGGGGGGGGHHGGGGGGGGGGwwGGGGGGGGGGGGGHHGGGGGGGGGGwwGGGGGGGGGGGGHGGGGGGGGGGGGwGGGGGGGGGGHHGGGGGGwwGGo
oGGGwwwGGGGGGGGGwGGGGGGGGGGGHHGGGGwwGGGGGGGGGGGGHGGGGGGGGGwwwGGGGGGGGGHHGGGGGGGGGGGwwGGGGGGGGGHGGGGGo
oHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHo
owwwwwGwwwwwwwwwwwGGwwwwwwwwwwwwwGwwwwwwwwwwwwwGGwwwwwwwwwwwwwwwGwwwwwwwwwwwGGwwwwwwwwwwwwGwwwwwwwwGo
oGGGGGGGGwwGGGGGGGGGGGHGGGGGGGwwGGGGGGGGGGGGGGGGGGHHGGGGGGGGGwwGGGGGGGGGGHGGGGGGGGGGwwGGGGGGGGGGHHGGGo
oGGHHGGGGGGGGGGGGwwwGGGGGGGGGGGGGGGGHHGGGGGwwGGGGGGGGGGGGHGGGGGGGGGGGwwGGGGGGGGGGHHGGGGGGGGwGGGGGGGGo
oGGGGGGGwGGGGHHGGGGGGGGGGGwGGGGGGGGGGGGGGwGGGGGGGGHGGGGGGGGGGwwwGGGGGGGGGGGGGHGGGGGGGGGwGGGGGGGGGGGHo
owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwGo
oGGGHGGGGGGGGHHGGGGGGGGGHGGGGGGGGGGHHGGGGGGGGGGGHGGGGGGGGGHHGGGGGGGGGGHGGGGGGGGGGGHHGGGGGGGGGHGGGGGGHo
oHHHHHHhHHHHHHHHHHhhHHHHHHHHHHHhHHHHHHHHHHHhhHHHHHHHHHHhHHHHHHHHHHhhHHHHHHHHHHHHhHHHHHHHHHHHhHHHHHHhho
.oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo.
"""
CFRONT = """
oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo
obbbbbbdobbbbbbbdobbbbbbdobbbbbbbbdobbbbbbdobbbbbbbdobbbbbbbbdobbbbbbdobbbbbbbdobbbbbbdobbbbbbbbdo
okkkbkkbokkkkkkkbokkbkkkbokkkkkkkkbokkkkkbbokkkkkkkbokkkkbkkkbokkkkkkbokkbkkkkbokkkkkkbokkkkkkbbbo
okbkkkkbokkkbkkkbokkkkkkbokkkkbkkkbokbkkkkbokkkkkbkbokkkkkkkkbokkkbkkbokkkkkkkbokbkkkkbokkkkkkkkbo
okkkkkbbokkkkkkbbokkkkkbbokkkkkkkkbokkkkkkbokbkkkkkbokkbkkkkbbokkkkkbbokkkkkbkbokkkkbkbokkbkkkkbbo
okkbkkkbokbkkkkkbokkkbkkbokbkkkkkkbokkkkbkbokkkkkkbbokkkkkkkkbokbkkkkbokkkbkkkbokkkkkkbokkkkkbkkbo
okkkkkkbokkkkbkkbokbkkkkbokkkkkbkkbokkbkkkbokkkbkkkbokkkkbkkkbokkkkkkbokkkkkkbbokkbkkkbokbkkkkkkbo
obkkkkbbokkkkkkkbokkkkkkbokkkbkkkkbokkkkkbbokkkkkkkbokbkkkkkkbokkkkbkbokbkkkkkbokkkkkkbokkkkkkkbbo
okkkbkkbokkbkkkkbokkkkbkbokkkkkkkkbokbkkkkbokbkkkkkbokkkkkkkbbokkbkkkbokkkkbkkbokbkkkkbokkkkbkkkbo
okkkkkkbokkkkkkbbokbkkkkbokbkkkkkbbokkkkkkbokkkkkbkbokkkbkkkkbokkkkkkbokkkkkkkbokkkkbkbokkkkkkkkbo
okbkkkkbokkkkkbkbokkkkkkbokkkkkkkkbokkkbkkbokkkkkkkbokkkkkkkkbokbkkkkbokkbkkkkbokkkkkkbokbkkkkkbbo
"""
MORE = """
okkkkkbbokkbkkkkbokkbkkbbokkkkkkbbbokkkkkkbokkkkkkbbokkkkkbbbbokkkkbbbokkkkkkbbokbkkkbbo
okkbkkkbokkkkkkbbokkkkkkbokbkkkkkkbokkkbkkbokkbkkkkbokkbkkkkkbokkkkkkbokkkkbkkbokkkkkkbo
okkkkkkbokkkkbkkbokbkkkkbokkkkkbkkbokbkkkkbokkkkkbkbokkkkkkbkbokkbkkkbokkkkkkkbokkbkkkbo
obkkkkbbokbkkkkkbokkkkkbbokkkkkkkkbokkkkkbbokkkkkkkbokkkkkkkkbokkkkkbbokbkkkkkbokkkkkbbo
okkkkkkbokkkkkkkbokkkbkkbokkbkkkkkbokkkkkkbokbkkkkkbokbkkbkkkbokkkkbkbokkkkkbkbokkkkkkbo
okkkbkkbokkkbkkbbokkkkkkbokkkkkkbkbokkbkkkbokkkkkkbbokkkkkkkbbokbkkkkbokkkkkkkbokbkkbkbo
okbkkkkbokkkkkkkbokbkkkkbokkkbkkkkbokkkkkkbokkkbkkkbokkkbkkkkbokkkkkkbokkbkkkkbokkkkkkbo
okkkkkbbokkbkkkkbokkkkkbbokkkkkkkbbokbkkkbbokkkkkkkbokkkkkkbkbokkkbkbbokkkkkkbbokkkkbbbo
okkkbkkbokkkkkbkbokkbkkkbokbkkkkkkbokkkkkkbokkbkkkkbokbkkkkkkbokkkkkkbokkkbkkkbokkbkkkbo
okkkkkkbokkkkkkkbokkkkkkbokkkkbkkkbokkkbkkbokkkkkbkbokkkkkbkkbokkkkkkbokkkkkkkbokkkkkkbo
"""


def plank(n, off):
    """typed row n of CTOP, slid along by off and cut to the table's 90"""
    r = rows(CTOP)[n][1:-1]
    return "o" + (r[off:] + r[:off])[:88] + "o"


put([r[:88] for r in rows(CFRONT)] + rows(MORE), 84, 80)
put(["." + "o" * 88 + "."] + [plank(*a) for a in (
    (5, 11), (2, 0), (3, 37), (4, 0),
    (5, 52), (1, 20), (7, 0), (2, 61), (4, 0),
    (5, 0), (6, 8), (10, 44), (1, 70), (8, 15), (3, 0), (4, 0),
    (5, 30), (7, 55), (10, 5), (9, 0), (6, 33), (11, 0))] + ["." + "o" * 88 + "."], 83, 56)
FLOUR = """
...W..W.......
.WWwWWW.W..W..
W.WWWWWWWW....
.WWwWWWwWWWW.W
..W.WWWW.WW...
"""
PIN = """
.....oooooooooo.....
.oooojijjijjijkoooo.
ojikojiwiiiwiijkojko
okkkojjjjijjjjkkokbo
.ooookkjkkkkjkbbooo.
.....oooooooooo.....
"""
put(FLOUR, 88, 63)
put(PIN, 150, 63)
shade([(69, 156, 166)])

if __name__ == "__main__":
    used = sorted({c for r in img for c in r})
    with open("bakery.txt", "w", newline="\n") as f:
        f.write("# bakery, the Cookbook's scene (planned by hand: game/art-src/farm/plans/bakery.py)\nSIZE %d %d\n" % (W, H))
        for c in used:
            f.write("%s=#%s\n" % (c, PAL[c]))
        for r in img:
            f.write("".join(r) + "\n")
    if len(sys.argv) > 1:
        from PIL import Image
        im = Image.new("RGB", (W, H))
        im.putdata([tuple(int(PAL[c][i:i + 2], 16) for i in (0, 2, 4)) for r in img for c in r])
        im.save(sys.argv[1])
