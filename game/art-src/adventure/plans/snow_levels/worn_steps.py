"""worn_steps (The Lost Steps): old pilgrim stairs climbing north, laid as ground (64 x 64 corner sheet, 64 x 16 fill,
square edges as stone_floor). Two steps a tile, each 8 px deep: snow caught at the
back of the tread, the pale worn tread, its lit lip, a dark riser below it.
Every edge is one of the steps' own ends, dark or lit, with snow blown against it, so where the stair stops is plain.

Typed by hand, one letter a pixel: four middle tiles, and each kind of edge. A corner tile is the middle tile's
quarters that are stairs, each with the edges it needs. Tile number = the corners that are stairs: north-west 1,
north-east 2, south-west 4, south-east 8."""
from kit import Layer

FILL = ["""
GGGGGGGGGGGGGGGG
BLLBBLLLBBBLLBLL
LLLLLLLBLLLLLLLL
LBLLLWLLLLLLLBLL
WWWXWWWWLWWWXWWW
BBLBBBBBGBBBBBBL
GGGGDGGGDGGGGGGG
DDDDKDDDKDDDDDDD
GGXXWGGGGGGGGGGG
WXXXXWBLLBBLLLBB
LWWWWBLLLLLLLLLL
LLLLLLLBLLWLLLLL
WXWWWLWWWWWWXWWW
BBBBBBBGBBLBBBBB
GGDGGGGGGGGGGDGG
DDKDDDDDDDDDDKDD
""", """
GGGGGGGGGGGGGGGG
LLBBLLLBBLLLBBLL
LLLLLLLLLLLLLLBL
LLLWLLLLLLLLLLLL
WWWWLLLLLLLWWWXW
BBBLWWWLWWWLBBBB
GGGGBBBGBBGGGGDG
DDDDDGGDGDDDDDKD
GGGGGGGGGGGGGGGG
BBLLLBBBLLLBBLLL
LLLLLLLLLLLLLLLL
LLLBLLLLLWLLLLBL
WWWWWXWWWWWLWWWW
BGBBBBBBBBBGBBBB
GDGGGGGGGGGDGGGG
DKDDDDDDDDDKDDDD
""", """
GGGGGGGGGGGGGGGG
BBLLLBBLBBLLLBBL
LLLLLLLBLLDLLLLL
LLLLLLLLLDLLLWLL
WWWWXWWWDLWWWWWW
BBBBBBBDGBBBBLBB
GGGDGGGDDGGGGGGG
DDDKDDDKDDDDDDDD
GGGGGGWXXXXXWGGG
LLBBWXXXXXXXXXWB
LLLLLWWXXXXWWBLL
LBLLLLLLWWLLLLLL
WWWWWWXWWWWWWWLW
BBBBGBBBBBBBBBBB
GGGGDGGGGGGGDGGG
DDDDKDDDDDDDKDDD
""", """
GGGGGGGGGGGGGGGG
LBBLLLLBBBLLLLBB
LLLLLLLLLLLLLLLL
LLLLLBLLLLLWLLLL
WWLLLWWWXWWWWWWW
BBDGLBBBBBBLBBBB
GGGDGGGGGDGGGGGG
DDDDDDDDDKDDDDDD
GGGGGGGGGGWXWGGG
BLLLLBBLLWXXXWLB
LLLLLLLLLLLWWLLL
LLWLLLLLLLLBLWWL
WWWWWXWWWWLWWWWW
BBBBBBBGBBBBBBBB
GGGGGGGDGGGGGGDG
DDDDDDDKDDDDDDKD
"""]
# the edges: (x, y, letters) in the tile, for the quarter named
EAST = {"nw": (5, 0, "GDDh.\nLBDhh\nLBDh.\nLBDhW\nWLBDX\nBGDXX\nGDDXW\nDDKWh"),
        "sw": (5, 8, "GDDhh\nLBDh.\nLBDhh\nBGDhW\nWLBDX\nBGDXW\nGDDXX\nDDKXW")}
WEST = {"ne": (6, 0, "..WG\n..WL\n.XWL\nWXWL\nXXXW\nXXXB\nWXXG\n.WWD"),
        "se": (6, 8, "..WG\n.WWL\n.XXL\n..WL\n.XXW\nWXXB\nXXWG\nWXWD")}
SOUTH = {"nw": (0, 8, "hXXhhhWh\nWXXXWhXX\n.WXW..W."), "ne": (8, 8, "hhhhWXXh\n.hWXXXXW\n...WXXW.")}
NORTH = {"sw": (0, 6, "..WXX...\nXXXXXWXX\nWXLLWLLX"), "se": (8, 6, "...XXW..\nXXWXXXXX\nXLLWLLXW")}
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
