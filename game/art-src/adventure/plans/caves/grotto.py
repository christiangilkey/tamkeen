# The Crystal grotto's props, ink marks and effects. Typed by hand, pixel by pixel (paint.py adds the 1 px outline to
# what stands up). Letters: KEY and SEE in paint.py; the singing crystal is violet (v i m o), so it is never taken
# for the blue crystals of the geodes.
import paint as P

# ---- a stalactite broken off the roof and stuck point-down in the floor: its broken top shows the rings it grew by
FALLEN = ["....GGFGGHH...", "..GGFQNNQGHHI.", ".GFQNuQQuNQHHI", ".GGQQNuuNQNHIJ", ".HGHQNNNQHHIIJ", ".GHHGHHHHHIIJJ", ".GHHHGHHHIHIJJ", ".GGHHHHIHIIIJ.", ".HGHHHHHHIIJJ.", "..GHIHHHIHIJJ.", "..GHHHHHHIIJ..", "..IIHHIIIIJJ..",
          "..GGHHHHIIJ...", "...GHHHIHIJ...", "...GHHHHIJJ...", "...HGHIHIJ....", "...IIHHIJJ....", "....GHHIIJ....", "....GHHIJ.....", "....HHIIJ.....", ".....GHIJ.....", ".....HHJ......", ".....HIJ......"]
STUCK = ["..............", ".HI.......HHI.", "HHIJ.KKK.GHIIJ", "IIJJIKKJIHIIJJ", ".JJGHIIGHIJJJ.", "...JJJJJJJJ..."]
DUST = [(25, 0, ["K...", ".KK."]), (28, 13, ["KK."])]
def stalactite():
    sh, d, c = {}, {}, {}
    P.spans(sh, [(27, 1, 15, '~'), (28, 1, 15, '~'), (29, 3, 14, '~')])
    P.patch(d, FALLEN, 1, 2); P.patch(d, STUCK, 1, 23); P.patch(d, ["..e", ".de", "ddc", "dcb", "ccb"], 11, 21); P.patch(d, ["yzn.", "yyyx", ".x.x"], 1, 9)
    return [('shadow', sh), ('stone', d)]

# ---- glow-worm threads: a crooked old root out of the floor, threads of lit beads hanging from it
ROOT = ["......QNNNZ...", "....QNNZZNNZ..", "...QNZZ..ZNNZ.", "..QNZ.....ZNNh", "..QNZ......ZZh", ".QNZh.......Zh", ".QNZ........h.", ".NNZ..........", ".QNZ..........", ".QNZh.........", "..NNZ.........", "..QNZ.........", "..QNZh........", "..QNZh........",
        ".QNNZh........", ".QNZZh........", ".QNNZh........", ".QNZZh........", "..NNZh........", "..QNZh........", "..QNZZh.......", ".QNNZZh.......", ".QNZNZhh......", "QNZQNZZZh.....", "NZhNZhZNZhh...", "Zh.Zh..hZZh..."]
THREADS = [(5, 5, ["y", "n", "y", "z", "y", "n", "y", "z", "8", "z", "y", "n"]), (8, 4, ["y", "y", "n", "y", "z", "y", "y", "n", "y", "z", "y", "n", "z", "8", "z"]), (10, 5, ["y", "n", "y", "y", "z", "y", "n", "y", "z", "8"]),
           (12, 7, ["y", "y", "n", "y", "z", "y", "n", "y", "y", "z", "y", "z", "8", "z"])]
BEADS = [(4, 12, [".n.", "n8n", ".n."]), (7, 16, [".n.", "n8n", ".n."]), (9, 13, [".n.", "n8n", ".n."]), (11, 18, [".n.", "n8n", ".n."])]
def glow_thread():
    sh, d, a = {}, {}, {}
    P.spans(sh, [(27, 1, 14, '~'), (28, 2, 14, '~'), (29, 5, 12, '~')]); P.patch(d, ROOT, 1, 3)
    fix = lambda rows: [r.replace('8', 'f') for r in rows]
    for x, y, r in THREADS + BEADS: P.patch(a, fix(r), x + 1, y)
    return [('shadow', sh), ('root', d), ('air', a)]

# ---- the singing crystal: look 0 quiet, look 1 answered. Three frames of its hum
SING = [".....o.......", "....om.......", "....omi......", "...omm.......", "...ommi......", "..oommiv.....", "..ommmiiv....", "..omommiv..o.", "..oommiiv.om.", "..ommmiiv.omi", "..oommiiv.omi", "..omommiivomv", "..oommiiv.omv", "o.ommmiiv.miv", "om.oommiivoiv",
        "omiommmiivomv", "omiomommivoiv", "omvoommiivomv", "omiommmiivmiv", ".mvoommiivoiv", ".mivmmiiv.iv.", "HHHIJHHHIIJJ.", "IIHHIIIJIIIJJ", ".JJJJJJJJJJJ."]
QUIET = {'o': 'm', 'm': 'i', 'i': 'v', 'v': 'h'}
HUM = [["............"], [(1, 6, ["i", "i", "."]), (12, 5, ["i", "i"])], [(0, 4, [".i", "i.", "i.", ".i"]), (13, 3, ["i.", ".i", ".i", "i."])]]
RINGS = [[(0, 5, [".o", "m.", "m.", ".o"]), (13, 4, ["o.", ".m", ".m", "o."])], [(0, 2, ["..m", ".o.", "m..", "m..", "m..", ".o.", "..m"]), (13, 1, ["m..", ".o.", "..m", "..m", "..m", ".o.", "m.."])],
         [(1, 4, ["o", "o"]), (13, 3, ["o", "o"]), (3, 0, ["m.m"]), (9, 0, ["m.m"])]]
def singing(f):
    lit = f >= 3; k = f % 3; sh, d, a = {}, {}, {}
    P.spans(sh, [(28, 1, 15, '~'), (29, 2, 15, '~'), (30, 5, 13, '~')])
    rows = SING if lit else [r if j > 20 else ''.join(QUIET.get(c, c) for c in r) for j, r in enumerate(SING)]
    P.patch(d, rows, 1, 5)
    glow = [(5, 9 + 5 * k, ["W"] if lit else ["o"]), (3, 23 - 4 * k, ["W"] if lit else ["m"])]      # a glint climbing it
    for x, y, r in glow: P.patch(d, r, x, y, set(d))
    if lit:
        P.patch(d, ["W", "o", "o"], 6, 8 + k); P.patch(d, ["oW"], 4, 18 - k)
        for x, y, r in RINGS[k]: P.patch(a, r, x, y)
    for q in d: a.pop(q, None)
    a = {q: c for q, c in a.items() if q[0] < 16}
    return [('shadow', sh), ('crystal', d), ('air', a)]

# ---- ink marks: the Quill knight's ruled lines, still wet, going down
INK = [(0, ["................", "..v.............", "..ivv...........", "....ivvv........", "...a...ivvvm....", "..viv.....ivvv..", "....vvvi.....mvv", ".......vvvm.....", "..........ivvv..", "....v........iv.", "...vmv..........", "....a.....v.....", "................"]),
       (16, ["................", "......v..v......", "......v..i......", "......i..v......", "......v..v......", "......v..va.....", "......m..v......", "...v..v..v..v...", "...iv.v..i.vv...", "....vvi..vvi....", ".....vmivmv.....", "......vvvv......", ".......vv......."]),
       (32, ["................", ".....vvvv.......", "...vvi..ivv.....", "..vi......iv....", "..v...vv...v....", "..i..vmmv..v....", "..v..vmiv.iv....", "..iv..vv.vv.....", "...vvi..vi......", ".....vvv....v...", "...........ivv..", "............v...", "................"]),
       (48, ["................", ".........v......", "...v....vmv.....", "..vivv...v......", ".....ivvv.......", "..vvi...ivv.v...", "....vvvm..ivv...", ".......vvvi.....", "..va.....ivvv...", "...v........v...", "..........a.....", "................"])]
def ink_marks():
    d = {}
    for x, r in INK: P.patch(d, r, x, 2)
    return [('ink', d)]

# ---- air: a drop forming, falling, landing; a glint on a crystal
DRIP = [["...bb...", "...cd...", "..cdec..", "..cdWc..", "...cc..."] + ["........"] * 11, ["........"] * 5 + ["...c....", "...d....", "..cde...", "..cWd...", "...c...."] + ["........"] * 6, ["........"] * 10 + ["...c....", "...d....", "..cde...", "..cWd...", "...c....", "........"],
        ["........"] * 10 + ["..e..d..", "........", ".d.e..c.", "..d.We..", ".cddddc.", "..bccb.."]]
def drips(f): d = {}; P.patch(d, DRIP[f], 0, 0); return [('drop', d)]
GLINT = [["........", "........", "...e....", "..eWe...", "...e....", "........", "........", "........"], ["...e....", "...e....", "...W....", "eeWWWee.", "...W....", "...e....", "...e....", "........"],
         ["...W....", ".d.W.d..", "..eWe...", "WWWWWWW.", "..eWe...", ".d.W.d..", "...W....", "........"], ["........", "...d....", "........", ".d.W.d..", "........", "...d....", "........", "........"]]
def crystal_glint(f): d = {}; P.patch(d, GLINT[f], 0, 0); return [('glint', d)]

# ---- where the makings dig down: a hole ringed with fresh ink, and the same hole open, a ladder of ink-stained rungs
SPLASH = ["............KKK.............", ".......KKK.KvvKKKK..........", "..K..KKvvvKvvivvvvKKK..K....", ".KmK.KvivvvvvvvvvvivvKKKK...", "..KKKvvvvvKKKKKKKvvvvvvvK...", "...KvvvvKKKKKKKKKKKKvvivvK..", "..KvvivKKKKKKKKKKKKKKKvvvvK.", "..KvvvKKKKKKKKKKKKKKKKKvvvK.",
          ".KvvvKKKKKKKKKKKKKKKKKKvvvvK", ".KvivKKKKKKKKKKKKKKKKKKKvivK", "KvvvvKKKKKKKKKKKKKKKKKKKvvvK", "KvvvvKKKKKKKKKKKKKKKKKKKvvvK", ".KvvvKKKKKKKKKKKKKKKKKKvvvK.", ".KvmvvKKKKKKKKKKKKKKKKvvvvK.", "..KvvvvKKKKKKKKKKKKKvvvvivK.", "..KKvvivvKKKKKKKKKvvvvmvKK..",
          "...KKvvvvvvvvvvvvvvivvvKK...", ".KK.KKKvvvmvvvvvvvvvvKK..KK.", "KviK...KKKvvvvivvKKKK...KvvK", ".KK.......KKKKKKK........KK."]
RAGGED = [(8, 9, ["hh...hhhh...hhh.", ".vh.hh..hhh...hh", "..h......h......"]), (24, 12, ["h.", "vh", "h.", "h.", "vh"]), (7, 12, ["h", "v", "h"])]
LINES = [(1, 2, ["m"]), (4, 24, ["v..v...v..", ".v..v...v.", "..v..i...v"]), (17, 24, ["...v..v..v", "..v..v..i.", ".i..v..v.."]), (2, 4, ["vvvvv", "....i"]), (24, 3, ["vvvvvv", "i....."])]        # the ruled lines, all pointing in
SKIN = [(8, 14, ["vvvivvvvvvv.....", ".vvvvvvvvivvvv..", "..vvvmvvvvvvvv..", "...vvvvvvivvv..."]), (12, 15, ["m"]), (18, 16, ["o"])]                 # as found: ink still closes most of it
RUNGS = ["IH...IH", "IHHHHHH", "IvvKvvv", "IH...IH", "IH...IH", "IHHvHHH", "IvKvvvK", "IH...IH", "II...II", "IvvHHHH", "KKvvvvK", "Ih...Ih", "hh...hh", "hhhhhhh", "Kh...Kh"]
def ink_shaft(f):
    d, g = {}, {}; P.patch(d, SPLASH, 2, 5)
    for x, y, r in RAGGED: P.patch(d, r, x, y)
    for x, y, r in LINES: P.patch(g, r, x, y)
    if f == 0:
        for x, y, r in SKIN: P.patch(d, r, x, y)
    else: P.patch(d, RUNGS, 12, 6); P.patch(d, ["m", "i"], 21, 17); P.patch(d, ["i"], 9, 16)
    for q in d: g.pop(q, None)
    return [('lines', g), ('hole', d)]

PICTURES = {'prop_stalactite': ((16, 32), stalactite), 'prop_glow_thread': ((16, 32), glow_thread), 'prop_singing_crystal': ((16, 32), singing, 6), 'decal_ink_marks': ((64, 16), ink_marks, 1, False),
            'drips': ((8, 16), drips, 4, False), 'crystal_glint': ((8, 8), crystal_glint, 4, False), 'ink_shaft': ((32, 32), ink_shaft, 2, False)}
