"""worn_steps (The Lost Steps): old pilgrim stairs climbing north, laid as ground (64 x 64 corner sheet, 64 x 16 fill,
square edges as stone_floor). One step a tile: a broad pale tread, a thin bright front edge, a short dark front and a
small shadow under it. The middle tiles differ so no line runs long: a stone joint, a chipped edge with the chip lying
below, a sunken stone, and a plain step with snow blown into its corner. Every edge of the stairs is a step's own end,
dark or lit, with snow blown against it, so where the stair stops is plain.

Typed by hand, one letter a pixel: four middle tiles, and each kind of edge. A corner tile is the middle tile's
quarters that are stairs, each with the edges it needs. A tile here lies half a tile off the map's, so a step's front
is in its upper half and the next tread in its lower. Tile number = the corners that are stairs: north-west 1,
north-east 2, south-west 4, south-east 8."""
from kit import Layer

FILL = ["""
LLLLLLGLLLLLLLLL
LLLLLLGLLLLLWLLL
LLLWLLGLLLLLLLLL
WXXXWWGWXXWWWXXW
GGGGGGDGGGGGGGGG
GGGGGGDGGGGPGGGG
DDDDDDKDDDDDDDDD
BBGBBBBBBGBBBBBB
LLBLLLLLLLLLLBLL
LLLLLLLLLLLLLLLL
LLLWLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLBLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLWLL
LLLLLLLLLLLLLLLL
""", """
LLLLLLLLLLLLLLLL
LLWLLLLLLLLLLLLL
LLLLLLLLBGLLLLLL
WWXXXWWBGGGBWXXW
GGGGGGGGGPGGGGGG
GGPGGGGGGGGGGGGG
DDDDDDDDDDDDDDDD
BBBBBGBBWLGBBBBG
LLLLLLLLBGLLLLLL
LLLLLLLLLLLLLBLL
LLLLLLLLLLLLLLLL
LLBLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLWLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
""", """
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLWLL
XWWGLLLLLLLBWXXW
GGGDWXXWWWWGGGGG
GGGDGGGGGGGGGGPG
DDDKDDDDDDDDDDDD
BBBBGGGGGGBBBBBB
LLLLLBBBBLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLWLL
LLLLLLLLLLLLLLLL
LLLLBLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
""", """
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLWLLLLLL
WWXXWWXXXWWWXXXW
GGGGGGGGGGGGGGGG
GGGGPGGGGGGGGGGG
DDDDDDDDDDDDDDDD
BBBBBBXXXXWBBBBB
LLLLWXXXXXXXWLLL
LLLLLLWWXWWLLLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
LBLLLLLLLLLLLLLL
LLLLLLLLLLLLBLLL
LLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLL
"""]
# the edges: (x, y, letters) in the tile, for the quarter named
EAST = {"nw": (5, 0, "LBDhW\nLBDhX\nLBDXX\nXWDXW\nGGDWh\nGDDh.\nDDKhh\nGGDh."),
        "sw": (5, 8, "LBDh.\nLBDhh\nLBDh.\nLBDhW\nLBDWX\nLBDXX\nLBDXW\nLBDhh")}
WEST = {"ne": (6, 0, "..WL\n..WL\n.XWL\nWXXW\nXXWG\nXXBG\nWXGD\n.hGG"),
        "se": (6, 8, "..WL\n.WWL\n.XWL\nWXXL\n.XWL\n..WL\n..WL\n.WWL")}
SOUTH = {"nw": (0, 7, "hhhhhhhh\nWXXhhhWX\nXXXWhWXX\n.WW...W."), "ne": (8, 7, "hhhhhhhh\nhhhWXXhh\n.hWXXXXW\n...WXXW.")}
NORTH = {"sw": (0, 6, "..WXX...\nXXXXXWXX\nWXLWWLLX"), "se": (8, 6, "...XXW..\nXXWXXXXX\nXLLWLLXW")}
AT = dict(nw=(0, 0), ne=(8, 0), sw=(0, 8), se=(8, 8))
ACROSS = dict(nw="ne", ne="nw", sw="se", se="sw")
ALONG = dict(nw="sw", sw="nw", ne="se", se="ne")


def corner(layer, x0, y0, on):
    rows = FILL[0].strip("\n").split("\n")
    for q in on:
        x, y = AT[q]
        layer.stamp(x0 + x, y0 + y, "\n".join(r[x:x + 8] for r in rows[y:y + 8]))
    for edges, beside in ((NORTH, ALONG), (SOUTH, ALONG), (EAST, ACROSS), (WEST, ACROSS)):
        for q in on:
            if q in edges and beside[q] not in on:
                x, y, text = edges[q]
                keep = [(x + dx, y + dy, c) for dy, r in enumerate(text.split("\n")) for dx, c in enumerate(r) if c != "."]
                for px, py, c in keep:                # never over a quarter that is stairs itself
                    home = ("n" if py < 8 else "s") + ("w" if px < 8 else "e")
                    if home == q or home not in on:
                        layer.put(x0 + px, y0 + py, c)


sheet, fill = Layer(64, 64), Layer(64, 16)
for i in range(1, 16):
    corner(sheet, i % 4 * 16, i // 4 * 16, [q for q, bit in (("nw", 1), ("ne", 2), ("sw", 4), ("se", 8)) if i & bit])
for i, text in enumerate(FILL):
    assert [len(r) for r in text.strip("\n").split("\n")] == [16] * 16, i
    fill.stamp(i * 16, 0, text)
PIECES = dict(worn_steps=dict(steps=sheet), worn_steps_fill=dict(steps=fill))
