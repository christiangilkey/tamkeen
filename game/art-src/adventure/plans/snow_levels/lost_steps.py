"""The Lost Steps' standing pieces (adventure-areas-art-brief.md 11), typed by hand, one letter a pixel. What blocks
the way is darker than the pale stairs a player walks on."""
from kit import Layer
from high_pass import strip


def grid(text):
    rows = text.strip("\n").split("\n")
    assert len({len(r) for r in rows}) == 1, [(i, len(r)) for i, r in enumerate(rows)]
    return text


# ---- where the fog came from: an old lookout. Beyond its wall two horned peaks, and the fog pouring out of the cleft
# between them and banking up behind the stones. The fog stops dead at the wall: nothing of it lies on the ground.
W, H = 96, 64
peaks = Layer(W, H).rows(3, """
37 XX
36 XXW
35 XXXWi
34 XXXWcn
34 XXWXccnn................XX
33 XXXWWcnnN...............XWi
32 XXWXWccnnN.............XXXWn
31 XXXXWccnnnNN...........XXWWcnn
31 XXWWcccnnnNN..........XXXWccnnN
30 XXXWWccnnnnNNN.........XXWWccnnNN
29 XXWXXWccnnnnNNN........XXXWccnnnNN
28 XXXWWWcccnnnnNNN......XXWXWccnnnNNN
28 XWXWWccccnnnnnNNN.....XXXWWccnnnnNNN
27 XXXWWccXccnnnnnNNN....XXWXWccnnnnnNNN
26 XXWXWcccXWcnnnnnNNN..XXXXWWcccnnnnnNNN
25 XXXWWcccXXcnnnnnnNNN.XXXWXWccXcnnnnnNNNN
25 XWXWccccXWccnnnnnNNNpAXXWWccXXccnnnnnNNNN
24 XXXWWcccXXcccnnnnnNNNpAXWWcccXWcnnnnnnNNNN
23 XXWXWccccXWcccnnnnnNNNpAEWWccXXccnnnnnnNNNNN
22 XXXWWccccXXccnnnnnnnNNNpAAEWccXWccnnnnnnnNNNNN
22 XWXWccccXXWccnnnnnnnNNNpAEEAccXXccnnnnnnnnNNNNN
21 XXWWccccXXWcccnnnnnnnNNNpAEEAAcXWccnnnnnnnnnNNNNN
20 XXWWcccnXWccccnnnnnnnNNNjpAEEAAccccnnnnnnnnnnNNNNNN
19 XWXWcccnnccccnnnnnnnnnNNjpAEXEAAcccccnnnnnnnnnnNNNNNN
18 XXWWcccnnncccnnnnnnnnnNNNjpAEXEEAAccccnnnnnnnnnnnnNNNNNN
17 XWXWccnnnnccnnnnnnnnnnNNNjpAAEXXEAApccnnnnnnnnnnnnnnNNNNNN
16 XXWWccnnnnnnnnnnnnnnnnNNNjppAEEXXEEAApnnnnnnnnnnnnnnnnNNNNNNN
15 XWXWcnnnnnnnnnnnnnnnnnnNNjpAAEEXXEEAAppnnnnnnnnnnnnnnnnnNNNNNNN
15 nnnnnnnnnnnnnnnnnnnnnnNNjpAAEEXXXEEAAApnnnnnnnnnnnnnnnnnnNNNNNNN
15 nnnnnnnnnnnnnnnnnnnnnNNjppAAEEXXEEAAAppnnnnnnnnnnnnnnnnnnNNNNNNN
15 jnnnnnnnnnnnnnnnnnnnnNNjppAAEEEXEEAAAppjnnnnnnnnnnnnnnnnnNNNNNNNN
15 jjjnnnnnnnnnnnnnnnnnNNjjpppAAEEEEAAApppjjnnnnnnnnnnnnnnnnNNNNNNNj
15 jjjjjjnnnnnnnnnnnnnNNjjjpppAAAEEEAAAppppjjnnnnnnnnnnnnnnNNNNNNNjj
15 jjjjjjjjnnnnnnnnnnNjjjjppppAAAAEAAAAppppjjjjnnnnnnnnnnnNNNNNNNjjj
15 jjjjjjjjjjjjjjjjjjjjjjpppppAAAAAAAAppppppjjjjjjjjjjjjjjjjjjjjjjjj
15 jjjjjjjjjjjjjjjjjjjjjjppppppAAAAAAppppppppjjjjjjjjjjjjjjjjjjjjjjj
15 jjjjjjjjjjjjjjjjjjjjjjppppppppAAppppppppppjjjjjjjjjjjjjjjjjjjjjjj
15 jjjjjjjjjjjjjjjjjjjjjjjppppppppppppppppppjjjjjjjjjjjjjjjjjjjjjjjj
15 jjjjjjjjjjjjjjjjjjjjjjjjppppppppppppppppjjjjjjjjjjjjjjjjjjjjjjjjj
15 jjjjjjjjjjjjjjjjjjjjjjjjjjppppppppppppjjjjjjjjjjjjjjjjjjjjjjjjjjj
""")
# spurs and gullies down the far faces
peaks.stamp(37, 12, """
...N....
..cN....
..cnN...
.cn.N...
.c..nN..
cn...N..
c....nN.
n.....N.
""", True).stamp(30, 23, """
.....cN...
....ccNN..
...cc.nN..
..cc...NN.
..c.....N.
.cc.....NN
""", True).stamp(62, 17, """
..N.....
.cnN....
.c.N....
cc.nN...
c...N...
n...nN..
.....N..
.....nN.
""", True).stamp(57, 26, """
....cN....
...cc.N...
..cc..NN..
.cc....N..
.c.....NN.
""", True)
peaks.outline()
fog = Layer(W, H)
FOG_A = """
......EAAA........
....EEAAAApp......
...EAAAAAAAppp....
..EAAEEAAAApppj...
.EAAEAAAAApppppj..
.AAAAAAAAppAppppj.
AAAAAAAppppppppjj.
AAAAAppppApppjpjjj
pAApppppppppjjpjjV
pppppppjpppjjjjjVV
pjpppjjppjjjjVjVVV
"""
FOG_B = """
........EEAA..........
......EEAAAAApp.......
....EEAAAEAAAAppp.....
...EAAAEEAAAAAApppj...
..EAAAAAAAAAAApppppj..
.EAAAAAAAAAppAApppppj.
.AAAAEAAApppppppppjjj.
AAAAAAAppppppAppppjjjj
AAAAppppppApppppjjjjjV
pApppppppppppjjppjjVVV
pppppjpppppjjjjjjjVVVV
pjppjjppjjpjjVjjVVVVVV
"""
FOG_C = """
.....EAA......
...EAAAApp....
..EAAAAApppj..
.EAAEAApppppj.
.AAAAAppApppjj
AAAApppppppjjj
pAppppppjpjjVV
ppppjpppjjjjVV
"""
for x, y, text in [(27, 32, FOG_A), (62, 31, FOG_B), (13, 35, FOG_C), (39, 33, FOG_B), (55, 36, FOG_C), (20, 37, FOG_C),
                   (74, 37, FOG_C), (30, 38, FOG_C), (66, 39, FOG_C), (47, 39, FOG_C)]:
    fog.stamp(x, y, grid(text))
WALL = ["""
......XXXXXX....XXXXXXXXX.....
..XXXXXXXXXXXXXXXXXXXXXXXXXXXX
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
XWXXXXWWXXXXXXWXXXXXXXWWXXXXXX
LLWXWWLLWXXWWLLWWXXXWLLLWWXXWW
LLLLLWLLLLLLLLLDLLLWLLLLLLBLLL
BLBBBBLBBBBGBBBDBBBBBLBBBBBBGB
DDDDDDDDDDDDDDDKDDDDDDDDDDDDDD
GBBLBBBDBLLBBBGBBDLLLBBBBBGDLL
LLBBBBGDLLBBBBBBGDLBBBBGBBGDLB
LBBBGBGDLBBBGBBBGDBBBBBBBGGDBB
BGGBGGGDGBGGGBGGGDGGBGGGGGGDGB
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
BBLDLLBBBBGBDLLLBBBBGDLLBBBBBG
BBGDLBBBBBBGDLBBBBGBGDLBBBGBBG
BGGDBBGBBBGGDBBBBBBGGDBBBBBGGG
XWXXGGBGGXXXXXGGGGXXXXXXGGGGXX
XXXXXXXXXXXWXXXXXXXXXWXXXXXXXX
""", """
..XXXXXXX........XXXXXXXXX....
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
XXXWXXXXXXXWWXXXXXXXWXXXXXXWXX
WXWLLWXXWWWLLLWWXXXWLLWXXWWLLW
LLLLLLLWLDLLLLLLLLLBLLLLLLLDLL
BBBLBBBBBDBBBBGBBLBBBBBBGBBDBB
DDDDDDDDDKDDDDDDDDDDDDDDDDDKDD
BBBBGDLLBBBBBGBDBLLBBBBGDLLBBB
BGBBGDLBBBGBBBGDLLBBBBGGDLBBBB
BBBGGDBBBBBBBGGDLBBGBBBGDBBBGB
GGBGGDGGBGGGGGGDGGGGBGGGDGGBGG
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
DLLBBBBBGDLLBBBGBDLLLBBBBGBDLL
DLBBGBBBGDLBBBBBGDLBBBGBBBGDLB
DBBBBBBGGDBBGBBGGDBBBBBBGGGDBB
XXXGGXXXXXXXGGGXXXXXXXGGGXXXXX
XXXXXXXXWXXXXXXXXXXXXXXXXXWXXX
""", """
.....XXXXXX......XXXXXXX......
XXXXXXXXXXXXXXXXXXXXXXXXXXXX..
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXW
XXXXWWXXXXXXXXWXXXXXXXWWXXXXWG
WXXWLLLWXXWWWLLLWWXXWLLLWXXWGG
LLLLLLLLLLDLLLLLLLWLLLLLBLLLGD
BBBGBBBBBBDBBBLBBBBBBBBBBBGGGD
DDDDDDDDDDKDDDDDDDDDDDDDDDDDDD
BGDLLBBBBBGBDLLBBBBGBDLBBBBGGD
BGDLBBBBGBGBDLBBBBBBGDLBBBGGDD
GGDBBGBBBBGGDBBBGBBGGDBBGBBGDD
GGDGGGGBGGGGDGGGGBGGGDGGGGGGDD
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
BBBBGDLLBBBBBGDLLBBBBBBGDBBBGD
BGBBGDLBBBBGBGDLBBBGBBBGDBBGDD
BBBGGDBBBBBBGGDBBBBBBBGGDBGGDD
XXXXXXXGGGXXXXXXXXXGGGXXXXXGXX
XXXXXXXXXXXXWXXXXXXXXXXXXXXXWL
"""]
wall = Layer(W, H)
for k, text in enumerate(WALL):
    wall.stamp(3 + 30 * k, 43, grid(text))
PILLAR_W = """
....XXXXX....
..XXXXXXXXXX.
.XXXXXXXXXXXX
.XWXXXXWWXXXX
.LLWXWLLLWXWG
LLLLLLLLBLBBG
LBLLBLLLBBBGD
GBBGBBGBBGGDD
.DDDDDDDDDDD.
.LLLBLBBBBGD.
.LWLLBBGBBGD.
.LLBLBBBBGGD.
.GGBGGGBGGDD.
.DDDDDDDDDDD.
.LLLLBBBBBGD.
.LLBLLBBGBGD.
.LWLBBBBBGGD.
.LLLBGBBBBGD.
.GBGGGGBGGDD.
.DDDDDDDDDDD.
.LLBLBBBBGGD.
.LLLLBBBBBGD.
.WLLBBGBBGGD.
.LLLLBBBBBGD.
.GGGBGGGBGDD.
.DDDDDDDDDDD.
.LLLLBBGBBGD.
.LBLLBBBBGGD.
.LLWLBBBBBGD.
.LLLBBGBBGGD.
.GBGGGGGBGDD.
.DDDDDDDDDDD.
LLLLLBBBBBBGD
LLWLLLBBGBBGD
LLLLBBBBBBGGD
XLLXXBXXBBXXX
"""
PILLAR_E = """
XXX..........
XXXXX........
WXXXXX.......
LWXXXXX......
LLWWXXXX.....
LLLBWXXXXX...
LWLBBBWXXXX..
LLLLBBBGWXXX.
LLBLBGBBGGDX.
GGBGGGGBGGDD.
DDDDDDDDDDDD.
LLLBLBBBBGGD.
LLLLBBGBBBGD.
LWLBBBBBBGGD.
LLLLBBBBGBGD.
GBGGGGGBGGDD.
DDDDDDDDDDDD.
LLLLBBBBBBGD.
LBLLBBGBBGGD.
LLLBBBBBBBGD.
LLWLBBBGBGGD.
GGBGGGBGGGDD.
DDDDDDDDDDDD.
XLLXXXBBXXXX.
"""
wall.stamp(4, 8, grid(PILLAR_W)).stamp(79, 20, grid(PILLAR_E)).outline()
shade = Layer(W, H).rows(61, "94 hh\n94 hh\n20 " + "h" * 74)
fog_view = dict(shadow=shade, peaks=peaks, fog=fog, wall=wall)

RAILING = """
..XXXX..................XXXX..
.XXXXXXXXXXX...........XXXXXX.
.WXXWXXXXXXXXX........XXXWXXW.
.LLWLLWXXWXXXXW......XXWLLWBG.
.LWLLBDLLLWLLLBG....WLLDLLBBG.
.GBBBGDBBBBBBBGD....GBBDGBBGD.
..LLBD.DDDLBDDD......DDDLLBD..
..LLBD....LBD...........LWBD..
..LWBD....LBD...........LLBD..
..LLBD....LBD....XXX....LLBD..
..LBBD....LBD..XXXXXXX..LBBD..
.LLLBBD...LBD.WLLWLLXXLLLLBBD.
XLBBBGDXXXLBDXLLBBLBGGDLBBBGDX
XXXWXXXXXXXXXXGGDGGDDXXXXWXXXW
"""
broken_railing = strip(32, 16, [(1, 1, RAILING)])
# The carved milestone: a round stone wheel on a square foot, the Muffle script's curl cut in its face, three dots for
# the third rest up the stair. (High pass's milestone is a plain rubbed slab; this one still says something.)
MILESTONE = """
....XXXXXX....
..XXXXXXXXXX..
.XXXXXXXXXXXX.
.XWLWWXXWWLWX.
LWLLLLWWLBBBWG
LLLLDDDDDBBBGG
LWLDLLLLLDBBGD
LLDLLDDDLBDBGD
LLDLDLLBDBDBGD
LLDLDLDDBBDGGD
LLDBDBBBBDBBGD
BLLDBDDDDBBGGD
BLLBDBBBBBBGDD
.BLBBBBGBBGGD.
..GBBBBBBGDD..
...DGGGGDDD...
...LLLBBBGD...
...LWLBBBGD...
...LLBBGBGD...
...LLLBBGGD...
...LLBBBBGD...
..XXWLBBXXXX..
.XXXXXXXXXXXX.
.LLWLLWLLWBGG.
.LLLBBBBBBBGD.
.LLLDLDBDBBGD.
.GGGGGGGGGGDD.
XXDDDDDDDXXXXX
XXXXXXXXXXXWWL
"""
milestone = strip(16, 32, [(1, 2, grid(MILESTONE), [(4, 31, "h" * 12), (15, 30, "h")])])

# The washing shrine: a spring let through a standing rock into a wide stone basin. Our own patterns only (a ring cut
# round the spout, dots, a wave line); no roof, ladle, statue, writing or sign of any faith. Four frames of the water.
BASIN = """
.........XXXXXXXXX............
......XXXXXXXXXXXXXXX.........
.....XXXXXXXXXXXXXXXXXX.......
....XXXXXXXXXXXXXXXXXXXXX.....
....XWXXXXXWWXXXXXXXXXXXX.....
....LLWXXXWLLWWXXXWWXXXWX.....
....LLLWWWLLLLLWWWLBWXWBG.....
....LWLLLLLLLBLLLBBBBWBGGD....
...LLLLLLBLLLLLBBBBBBBBGGD....
...LLLLLLLLDDDDDDBBBBBGBGD....
...LWLLLLLDLLLLLLDBBGBBGGD....
...LLLLLLDLLDDDDLBDBBBGGDD....
...LLBLLLDLDKKKKDBDBBBBGGD....
..LLLLLLLDLDKKKKDBDBBBGGGD....
..LLLLLBLDLDKKKKDBDBGBBGGDD...
..LWLLLLLLDBDKKDBDBBBBBGGDD...
..LLLLLLLBLDDLLDDBBBBBGGGDD...
..LLLLBLLLLLLLBBBBBBBBBGGDD...
..LLDLLDLLDLLLBBBBDBBDGBDDD...
..LLLLLLLLLBBBBBBBBBGBBGGDD...
..BLLLLLLLLLLBBBBBBBBBGGGDD...
..LLLBLLLLLBBBBBBBBBBBGGGDD...
..BLLLLLLBLBBBBBGBBBBGGGDDD...
.XXBLLLLLLBBBBBBBBBBGGGGDDXX..
.XXXXLLBLBBBBBBBBBBGGGGXXXXX..
.XXXLLWLLLLWLLLLLLLLLBBBBXXX..
.LLLLDDDDDDDDDDDDDDDDDDBBBGG..
.LLDDcccccccccccccccccccDBGD..
LLDcccbbbbbbbbbbbbbbbbcccDBGD.
LLDccbbbbbbbbbbbbbbbbbbccDBGD.
LLLDcccbbbbbbbbbbbbbbcccDBBGD.
LWLLDDcccccccccccccccccDBBBGD.
LLLLLLDDDDDDDDDDDDDDDDBBBBGGD.
LLWLLLLLWLLLLBLLLLBBBBBBBBGGD.
BLLLLLBLLLLLLLLBBBBBBBBBBGGGD.
.DDDDDDDDDDDDDDDDDDDDDDDDDDD..
.LLLBLLLBBBBBBBBBBBBBBGBBGGD..
.LLDDLLLDDLBBBDDBBBBDDBBBGDD..
.LDLLDLDLBDBBDBBDBBDBBDBGGDD..
.LLLLBDDLBBDDBBBBDDBBBBDGGDD..
.BLLLBBBLBBBBBBBBBBBGBBBGGDD..
XXGGBGGGGBGGGGGGGGGGGGGGDDDXX.
XXXXXXGGGDXXXXXXGGGGXXXXXXXXX.
XXXXXXXXXXXXXXXXXXXXXXXXXXXWL.
"""
# ice hanging from the rim, the same in every frame
ICE = """
i.X................X.i
X.i................i..
i.....................
"""
# each frame: the fall (from the spout into the pool), then rings on the pool
WATER = [("""
..iXbi..
..iXbi..
..bXib..
..iibX..
..iXbX..
..bXbi..
..iXib..
..iibi..
..bXbX..
..iXbX..
..iXib..
..bXbi..
.XiXbiX.
XiXXXXiX
.iXiXiX.
..iiii..
""", """
..................
...i.........ii...
.ii............i..
..................
"""), ("""
..iXbi..
..bXbi..
..iXib..
..iXbi..
..bibX..
..iXbX..
..iXbi..
..bXib..
..iibi..
..iXbX..
..bXbX..
..iXib..
X.iXbi.X
.XiXXiX.
XiXiXXiX
.i.ii.i.
""", """
.................
..ii..........i..
i..............ii
...i.........i...
"""), ("""
..bXbi..
..iXbi..
..iXbi..
..bXib..
..iXbi..
..iibX..
..bXbX..
..iXbi..
..iXib..
..bibi..
..iXbX..
..iXbX..
.XbXib.X
X.XXXXi.
.iXXiXiX
i..ii..i
""", """
..i..........i....
.i..............i.
..................
..ii.........ii...
"""), ("""
..iXib..
..bXbi..
..iXbi..
..iXbi..
..bXib..
..iXbi..
..iibX..
..bXbX..
..iXbi..
..iXib..
..bibi..
..iXbX..
X.iXbX..
.iXXXXX.
XiXiXiX.
..iiii.i
""", """
...i.........i....
..................
ii..............i.
.....i.....i......
""")]
washing_shrine = dict(shadow=Layer(128, 48), stone=Layer(128, 48), water=Layer(128, 48))
for k, (fall, rings) in enumerate(WATER):
    for (x, y), c in Layer(32, 48).stamp(1, 2, grid(BASIN)).outline().p.items():
        washing_shrine["stone"].put(k * 32 + x, y, c)
    washing_shrine["water"].stamp(k * 32 + 3, 38, ICE).stamp(k * 32 + 6, 30, rings).stamp(k * 32 + 11, 17, grid(fall))
    washing_shrine["shadow"].stamp(k * 32 + 8, 47, "h" * 22).stamp(k * 32 + 30, 45, "hh\nhh")

PIECES = dict(prop_fog_view=fog_view, prop_broken_railing=broken_railing, prop_milestone=milestone,
              prop_washing_shrine=washing_shrine)
