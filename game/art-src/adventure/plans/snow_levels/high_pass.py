"""High pass's rocks and travellers' marks (adventure-canyon-art-brief.md (a)), typed by hand, one letter a pixel.
Each picture is a strip of looks (or frames) side by side. The dark outline is added outside the typed shape; the soft
ground shadow (h) is typed."""
from kit import Layer


def strip(w, h, cells):
    """cells: for each look, (x, y, typed rows[, shadow rows as (x, y, letters)])."""
    out, shade = Layer(w * len(cells), h), Layer(w * len(cells), h)
    for k, (x, y, text, *sh) in enumerate(cells):
        rows = text.strip("\n").split("\n")
        assert len({len(r) for r in rows}) == 1, (k, [(i, len(r)) for i, r in enumerate(rows)])
        cell = Layer(w, h).stamp(x, y, text).outline()
        for (px, py), c in cell.p.items():
            out.put(k * w + px, py, c)
        for sx, sy, letters in (sh[0] if sh else ()):
            shade.stamp(k * w + sx, sy, letters)
    return dict(shadow=shade, drawing=out)


# A big rock under a thick cap: its west face scoured bare by the wind, a split running down it.
ROCK_A = """
..........XXXXXXX...........
.......XXXXXXXXXXXX.........
.....XXXXXXXXXXXXXXXX.......
....XXXXXXXXXXXXXXXXXX......
...LXXXXXXXXXXXXXXXXXXX.....
..LLWXXXXXXXXXXXXXXXXXXX....
.LLLLWXXXXXWWXXXXXXXXXXXX...
.LWLLLWXXXWLLWXXXXXXXWXXX...
LLLLBLLWWWLLLBWXXXXWWBWXX...
LLLLLLLLLLLBBBBWXXWBBGGWXX..
LWLLLBLLLLBBBDBBWWBBGGGDWX..
LLLLLLLLLLBBDGBBBBBGGGGDDW..
LLBLLLLLLBBBDLBBBGBGGDGDDD..
LLLLLLBLLBBDGLBBBBGGGGGDDD..
LLLWLLLLBBBDLBBBBBGGGDGGDDD.
LLLLLLLLBBDDLBBGBBGGGGGDDDD.
LBLLLLBBBBDGBBBBBGGGGGGDDKD.
LLLLLLLBBGDLBBBBGGGDDDDDDDD.
BLLLBLBBBGDBBBGBGGDGGGDDDDDD
BBLLLLBBGDDBBBBBGDGBBGGGDDDD
BBBLBBBBGDBBGBBGDGBLBBGGGDDD
GBBBBBBGGDBBBBGGDBBBBGGGDDDX
XXBBGBBGDDGBBGGGDBBGGGGGDXXX
XXXXGGGGDDGGGGGDDGGGGGXXXXXX
XXXXXXGGDDXXXXGGDGGXXXXXWXXW
.WXXXWXXXXXXWXXXXXXXXXWWWLL.
"""
# A taller one in two lumps, snow lying deep in the lap between them.
ROCK_B = """
..............XXXXXX........
...........XXXXXXXXXXX......
.........XXXXXXXXXXXXXXX....
........XXXXXXXXXXXXXXXXX...
........XXXXXXXXXXXXXXXXXX..
.......LWXXXXXWWXXXXXXXXXX..
.......LLWWXXWLLWXXXXWWXXX..
......LLLLLWWLLLBWXXWBGWXX..
......LWLLLLLLLBBBWWBBGGWXW.
......LLLLBLLLBBBBBBGBGGDWD.
......LLLLLLLLBBBGBBBGGGDDD.
..XXXXXLLLLLBLBBBBBBGGGDDDD.
.XXXXXXXXLLLLBBBBBDDGGGGDDD.
XXXXXXXXXXLLLBBGBDGGGGDGDDD.
XXXXXXXXXXXLBBBBDLBBGGGGDDDD
WXXXXWWXXXXWBBBDBBBBGGDDDDDD
LWXXWLLWXXXWBBBDLBBBGGGGDDDD
LLWWLLLBWWGDBBBDBBGBBGGGDDKD
LLLLLLBBBGGDBBDLBBBBGGDGDDDD
LWLLLBBBBGDDGBDBBBBGGGGGDDDX
LLLLBBBGGGDDBBDBGBGGGGGDDXXX
BLLBBBBGGDDGBXXXBGGGGDXXXXXX
XBBBBGGGDXXXXXXXXXGGXXXXWXXW
.XXXXXXXXXXWXXXXXXXXXXXWWWL.
"""
FOOT = [(8, 31, "h" * 20), (30, 29, "hh"), (30, 30, "hh")]
snow_rock = strip(32, 32, [(2, 4, ROCK_A, FOOT), (2, 6, ROCK_B, FOOT)])

LOW_A = """
...........XXXXXX.............
......XXXXXXXXXXXXXXX.........
...XXXXXXXXXXXXXXXXXXXXX......
.LXXXXXXXXXXXXXXXXXXXXXXXXX...
LLLWXXXXWWXXXXXXXWWWXXXXXXXXX.
LLLLWWWWLLWXXXWWWLBBWXXXWWXXX.
LWLLLLLLLLBWWWBBBBBBBWWWGGWXXW
LLLLBLLBBBDBBBBGBBBDGGGGGDDWWD
BLLBBBBBBDGLBBBBBBDGBBGGGGDDDD
BBBBGBBBGDBBBGBBGGDBBGGGDGDDDD
XXXBBBGGDDGXXGGGDXXXXGGDDDXXXX
.WXXXXXGXXXXXXXXXXWXXXXXXXXWL.
"""
LOW_B = """
..................XXXXXX......
...............XXXXXXXXXXX....
....XXXXXX....XXXXXXXXXXXXXX..
..XXXXXXXXXX.LXXXXXXXXXXXXXXX.
.XXXXXXXXXXXLLWXXXXXWWXXXXXXX.
LXXXXXXXXXXXXLLWWXXWBBWXXWWXXX
LLWXXXWWXXXXXWLLLWWBBBBWWGGWWX
LLLWWWLLWXXXWBDLLLBBBGBBGGGDDW
LLLLLLLBBWWWGDLLBBBBBBGBGGDDDD
BLLWLLBBBBBGGDBLBBBGBBGGGGDDDD
BBBLBBBGBBGGDDBBBBBBBGGGDGDDDD
XXBBBGBBGXXXXXGGGGBGGGGDDXXXXX
.XXXXBXXXXXXWXXXXXXXXXXXXXXWL.
"""
snow_rock_low = strip(32, 16, [(1, 3, LOW_A, [(10, 15, "h" * 21)]), (1, 2, LOW_B, [(10, 15, "h" * 21)])])

# A boulder with ice at its foot (i, b), and one lying flatter.
BOULDER_A = """
....XXXXXX....
..XXXXXXXXXX..
.XXXXXXXXXXXX.
LWXXXXWWXXXXX.
LLWXXWLBWXXWXX
LLLLWLBBBWWGGW
LWLLLBBGBBGGDD
LLLBBBDBBGGDDD
BLBBBDLBGGGDDD
iBBBBDBGGDGDDi
XiiGBGGGGDDibX
.XXXXWXXXXWWL.
"""
BOULDER_B = """
......XXXXX...
...XXXXXXXXXX.
..XXXXXXXXXXXX
.LXXXXXXWWXXXX
LLWXXWWWLBWXXW
LLLWWLLBBBBWWD
LWLLLDBBGBGGDD
LLLBDLBBBGGGDD
BLBBDBBGGGDGDD
iiBBBBGGXXXDbi
.XXXXXXXXXXXW.
"""
snow_boulder = strip(16, 16, [(1, 3, BOULDER_A, [(5, 15, "h" * 11)]), (1, 4, BOULDER_B, [(5, 15, "h" * 11)])])

# The way post: frost down its windward side, a board pointing on, a torn red pennant (two frames of it blowing).
POST = """
.....XX.......
....XXXX......
....WtrV......
....WtrV......
....ttrV......
....WtrV......
....WtrV......
....ttrV......
....WtrV......
....WtrV......
....ttrV......
..XXXXXXXXXX..
.XXWXXXXWXXXX.
.ttrttttrttttt
.trDrDrDDrDrrr
.rrDDrrDrrDrV.
.VVVrVVVVVVV..
....WrVV......
....WtrV......
....ttrV......
....WtrV......
....ttrV......
....WtrV......
....ttrV......
...XWtrV......
.XXXXXrVXX....
XXXXXXXXXXXX..
.XWXXXXWXXWWL.
"""
PENNANT = ["""
MM......
MMMMM.MM
MoMMMMMM
MMoMMMMm
MMMMMmm.
MMmMMMm.
mMm.mMMm
mm....m.
m.......
""", """
MM......
MMMM....
MoMMMM..
MMMoMMMM
MMMMMMMM
mMMMmMMm
.mMm.mm.
..mm..m.
........
"""]
pass_post = dict(shadow=Layer(32, 32), drawing=Layer(32, 32))
for k, flag in enumerate(PENNANT):
    cell = Layer(16, 32).stamp(8, 4, flag).stamp(1, 2, POST).outline()
    for (x, y), c in cell.p.items():
        pass_post["drawing"].put(k * 16 + x, y, c)
    pass_post["shadow"].stamp(k * 16 + 5, 30, "hhhhhhhhhhh\n.hhhhhhhhh.")

CAIRN = """
......XXX.....
.....XXXXX....
.....WXXWWX...
....LLWWBBG...
....BBBBGGD...
.....GGGDD....
...XXXLLXXX...
..XXWLLLWXXX..
..LWLBBBBWGG..
..BBBGBBGGGD..
...GGGGGDDD...
..XXLLLLLBXX..
.LXWLLBBBBWXX.
.LLBBBBGBBGWG.
.BBBBBBBGGGGD.
..GGDGGGGDDD..
.LLLLLDLLLBXX.
LWLLBBGLBBBBXX
LLBBBGDBBGBBGW
BBBBGGDBBBGGDD
XGGGGDDGGGGDXX
XXXXXXXXXXXXWW
.XWXXXXWXXWWL.
"""
snow_cairn = strip(16, 32, [(1, 7, CAIRN, [(4, 31, "h" * 12), (15, 30, "h")])])

# A milestone whose name the weather has worn off, snow blown up against one side.
STONE = """
....XXXXXX....
..XXXXXXXXXX..
.XXXXXXXXXXXX.
.WXXXXWWXXXWX.
.LWWWWLLWWWGW.
.LLLLLBBBBGGD.
.LWLLBBBBBGGD.
.LLBDDBGDBGDD.
.LLDBBGBBDGGD.
.LLBDGBBGGGGD.
.LLLBBBBBBGGD.
.LWLBGDGBGGDD.
.LLLGBBBGBGGD.
.LLBBBBGBBGDD.
XLLLBBBBBGGGD.
XXLLBBGBBBGGD.
XXXLBBBBGBGDD.
XXXWLBBBBGGGD.
XXWXXBGBBGGDD.
XXXXXWBBGGGDD.
XWXXXXXBGGGDDX
XXXXWXXXXXGXXX
.XXXXXWWXXXXWL
"""
pass_stone = strip(16, 32, [(1, 7, STONE, [(4, 31, "h" * 12), (15, 30, "h")])])

# A low frozen shrub: bare branches fanning out of the drift, every tip white with rime, a few dark berries left.
# Too fine for an outline: its own dark wood is its edge, as the dry bush's.
BRUSH_A = """
................
.....Li.........
..i..tL..iL..i..
..tL.rPL.rP.LP..
i.LtLXrPiXPiP..i
tL.trXLPVPXLP.LP
.tLXtrXPVPLXPLP.
..trXtPXPVPXPVLi
iLXtPmXPVXPVXPLP
.ttPXrPVPPVmPVV.
..trPVXPVVPVXPV.
..XtPPVPVVPVPVVX
.XXXVPVVVVVPVXWL
XXWXXXVVXVVXXXWL
.LWWXXXXXXXWLLhh
...hhhhhhhhhhhh.
"""
BRUSH_B = """
................
..........iL....
...Li..i..tP..i.
i..tP.LtL.rPiLP.
tLi.tLXrPXPLXP..
.rtLXrXLPVPXPV.i
..rtXtPXPVXPVLLP
iL.trXPmVPXPXPV.
.ttLrPXPVXPVPV..
..rtPXPVPPVXmVLi
...rtPVXPVVPXVP.
..XXrPPVPVVPVVXX
.XXWXVPVVVVPVXWL
XXXXXXVXVVXXWXWL
.LWXXXXXXXXWLLhh
...hhhhhhhhhhhh.
"""
frost_brush = dict(drawing=Layer(32, 16).stamp(0, 0, BRUSH_A).stamp(16, 0, BRUSH_B))

# Dead grass poking through, its tips rimed: flat on the ground, no outline, a small dark root.
frost_grass = dict(drawing=Layer(64, 16))
for k, (x, y, text) in enumerate([(3, 4, """
....W....
.W..t..W.
.t..t..t.
..t.tt.tW
W.t.rt.rt
.trtrrtr.
..rrVrrV.
.WXVVVXWh
..WXXWWh.
"""), (5, 6, """
..W.....
..t..W..
W.t..t.W
.trt.r.t
..rtrrt.
..rVrVVh
.WXWVXWh
"""), (2, 3, """
.W.........
.t..W......
..t.t......
..rtr......
.WVrVh..W..
..WXWh..t.W
......W.r.t
......trtr.
.......rVrh
......WXVWh
"""), (4, 5, """
W...W...
t..Wt..W
.t.tr..t
.rttr.t.
..rrtrr.
.WVrVVXh
..WXXWh.
""")]):
    frost_grass["drawing"].stamp(k * 16 + x, y, text)

PIECES = dict(prop_snow_rock=snow_rock, prop_snow_rock_low=snow_rock_low, prop_snow_boulder=snow_boulder,
              prop_pass_post=pass_post, prop_snow_cairn=snow_cairn, prop_pass_stone=pass_stone,
              prop_frost_brush=frost_brush, decal_frost_grass=frost_grass)
