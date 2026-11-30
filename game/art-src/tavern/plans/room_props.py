"""The guild tavern's room, the furniture and fittings in front of its surfaces (method A: this plan is drawn through
the MCP with draw_pixels onto its own layer over room_surfaces_v2): the mantel with its candles, pot and jar, the logs
and andirons in the firebox, the window frame, sill and plant, the guild's banner on its rod, the two wall sconces, the
bar's shelves with bottles, jugs and mugs, the counter with its raised panels, a mug, a candle and a cloth on it, and
the three barrels. Every part is typed by hand below. The one outline (#120c18) goes round the outside of each part
only, where it meets the room (outline() below); parts that stand on another (a bottle on its shelf, a mug on the
counter) meet it with no line between. The candles stand right under the flames the game draws (tavernrules.js FLAMES),
so the flames now sit on their wicks.
"""
from tavern_common import HERE, PAL, Grid, rel, shift

W, H = 400, 200
t = Grid(W, H, PAL)
NO_OUTLINE = set()  # cells the outline must leave alone (the window's panes, the thin hook)


def part(x0, y0, rows):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            t.put(x0 + i, y0 + j, ch)


def strip(unit, n, start=0):
    return (unit * (n // len(unit) + 2))[start:start + n]


# ---------------------------------------------------------------- the mantel (x 22-94, y 73-77) and what stands on it
for y, unit, k in ((73, "IHIIHIIIHIIHIIIIHIIHIIIHI", 0), (74, "HGHHGHHHGHHHGHHGHHHHGHHGH", 5),
                   (75, "FFEFFFGFFEFFFFEFFGFFFEFFF", 9), (76, "EDEEEDEEEEDEEDEEEEDEEEDEE", 2),
                   (77, "CCBCCCCBCCCCCBCCCCBCCCCCB", 7)):
    part(22, y, [strip(unit, 73, k)])
CORBEL = ["GEDC", "GEDC", ".EDC", "..DC"]
part(24, 78, CORBEL)
part(89, 78, CORBEL)
CANDLE = ["!hg", "hhf", "hgf", "hhf", "ghf"]
part(30, 68, CANDLE)                     # under the flame at (29, 61)
part(84, 68, CANDLE)                     # under the flame at (83, 61)
POT = [  # an iron pot, lit on its upper left, on two little feet
    ".oiooonnnml.",
    ".mnmmmmllkk.",
    "noonmmmmllkj",
    "nonmmmmlllkj",
    "oonmmmllllkj",
    "nnmmmmlllkkj",
    "nmmmmlllkkjj",
    ".mmmllllkkj.",
    "..lllkkkjj..",
    "..k......k..",
]
part(41, 63, POT)
JAR = ["..gf..", ".gfe..", ".]{].", "{}{{].", "}{{{].", "}{{]].", "{{{]].", "}{{]].", "{{]]].", ".]]]]."]
JAR = [r[:5] for r in JAR]
part(63, 63, JAR)

# ---------------------------------------------------------------- the logs and andirons in the firebox (the fire burns over them)
part(39, 109, ["GHFFEFFEFFFEFFEFFFEFFEFFFEFFEFFEFFFEED",
               "HGEEDEEDEEEDEEDEEEDEEDEEEDEEDEEDEEEDDC",
               "FEDDCDDCDDDCDDCDDDCDDCDDDCDDCDDCDDDCCB"])
part(42, 112, ["GFFEFFFEFFEFFFEFFEFFEFFFEFFEFFEFFFEFEE",
               "FEEDEEEDEEDEEEDEEDEEDEEEDEEDEEDEEEDEDD",
               "EDDCDDDCDDCDDDCDDCDDCDDDCDDCDDCDDDCDCC"])
for ax in (44, 71):
    part(ax, 104, ["oi", "nm", "nm", "nm", "nl", "nl", "nl", "ml", "ml", "ml", "nmlk"])

# ---------------------------------------------------------------- the window: frame, mullion and transom, sill, a fern
part(136, 32, [strip("HHIHGHHHIHHGHHIH", 45, 0), strip("GGFGGGHGGFGG", 45, 3), strip("EEDEEEEDEEFE", 45, 1)])
part(136, 78, [strip("FFGFFEFFFGFF", 45, 2), strip("EEDEEEEFEEDE", 45, 5), strip("CCBCCCCCBCCC", 45, 0)])
for y in range(35, 78):
    part(136, y, ["HG" [y % 7 == 3] + "GF"[y % 5 == 1] + "ED"[y % 4 == 2]])
    part(178, y, ["FE"[y % 6 == 2] + "ED"[y % 5 == 3] + "CB"[y % 7 == 4]])
    part(157, y, ["GH"[y % 6 == 1] + "EF"[y % 5 == 2] + "CD"[y % 7 == 5]])
part(139, 55, [strip("GGHGGFGGGHGG", 18, 1), strip("EEFEEDEEEEFE", 18, 4), strip("CCDCCBCCCCDC", 18, 2)])
part(160, 55, [strip("GGHGGFGGGHGG", 18, 7), strip("EEFEEDEEEEFE", 18, 9), strip("CCDCCBCCCCDC", 18, 5)])
part(133, 81, [strip("IIHIIIHIIIIH", 51, 0), strip("HGHHGHHHGHHG", 51, 4), strip("FFEFFFFEFFFF", 51, 2),
               strip("DDCDDDCDDDDC", 51, 6)])
for x0 in (139, 160):
    for y0 in (35, 58):
        for y in range(y0, y0 + 20):
            for x in range(x0, x0 + 18):
                NO_OUTLINE.add((x, y))
FERN = [
    "..:..:..",
    ".:-:.-:.",
    ":-+-:-+.",
    ".+-:-+-:",
    "..+-+-..",
    ".,,;;;_.",
    ".;;;;__.",
    "..;;;_..",
    "..;;__..",
    "..;___..",
]
part(139, 71, FERN)

# ---------------------------------------------------------------- the banner: hook, rod with gold finials, cloth (the tag goes at 222, 52)
for y in range(22, 29):
    t.put(222, y, "n"); t.put(223, y, "k")
    NO_OUTLINE.update({(221, y), (224, y), (222, y), (223, y)})
part(221, 29, ["noml", "m..k"])
part(202, 31, [strip("GHGGHGGGHGGGGHGG", 41, 0), strip("EEFEEEEDEEFEEEEE", 41, 6), strip("CCCBCCCCCBCCCCCC", 41, 3)])
FINIAL = ["YXW", "XWV", "WVU"]
part(199, 31, FINIAL)
part(243, 31, FINIAL)
FOLD = "MNPQPNNNMMLNPQPNNNNMLNPQPNNNMMLNM"
assert len(FOLD) == 33
for y in range(34, 75):
    for i in range(33):
        x = 206 + i
        if y > 66 and abs(x - 222) < (y - 66) * 2:
            continue                       # the swallowtail
        ch = FOLD[i]
        if (y * 3 + i * 5) % 11 == 0:      # a little weave in the cloth
            ch = shift(ch, 1 if i % 2 else -1)
        if y < 36:
            ch = shift(ch, -1)             # in the rod's shade
        if i in (0, 32):
            ch = "L" if i == 32 else "M"
        t.put(x, y, ch)
for y in range(37, 66):                    # gold trim down both sides, and along the top
    t.put(208, y, "X" if y % 6 else "Y")
    t.put(236, y, "V" if y % 6 else "W")
for x in range(208, 237):
    t.put(x, 37, "X" if x % 5 else "Y")
    t.put(x, 38, "V" if x % 4 else "U")
for x in range(206, 239):                  # and along the swallowtail's edge
    for y in range(74, 60, -1):
        if t.g[y][x] != ".":
            t.put(x, y, "W" if x < 222 else "V")
            break

# ---------------------------------------------------------------- the sconces (under the flames at 122, 49 and 251, 49)
SCONCE = [
    "..!hg..",
    "..hgf..",
    "..hhf..",
    "..hgf..",
    "..hge..",
    "oinnnml",
    ".mlllk.",
    "...nk..",
    "..onk..",
    "..nmlk.",
    "..nmlk.",
    "..mlkj.",
]
part(121, 56, SCONCE)
part(250, 56, SCONCE)

# ---------------------------------------------------------------- the bar: shelves with bottles, jugs and mugs
for sy in (46, 70):
    part(262, sy, [strip("HIHHHGHHIHHHHGHHHIHH", 129, sy % 7), strip("FFGFFEFFFFGFFFEFFFFG", 129, sy % 5),
                   strip("DCDDDDCDDDDDCDDDDCDD", 129, sy % 3)])
    for bx in (268, 382):
        part(bx, sy + 3, ["nnmm", "nml.", "nm..", "nm..", "m...", "m..."])
GLASS = {"g": "()[", "a": "]{}", "r": "LNQ", "b": "%&|"}
BOTTLE = {
    "T": [".ce.", ".bd.", ".bd.", "sbbd", "sbbd", "sbdd", "sbbd", "bbbd", "sbbd", "sbdd", "bbdd", "bddd"],
    "M": [".ce.", ".bd.", "sbbd", "sbbd", "sbdd", "bbbd", "sbbd", "bbdd", "bddd"],
    "F": [".ce..", ".bd..", "sbbdd", "sbbbd", "bsbdd", "bbddd", ".bdd."],
}
JUG = ["..hg..", ".hhhg.", "h!hhgf", "hhhggf", "hhggff", "hgggff", ".gfff."]
MUG = ["h!hgf.", "GFEDCD", "onmmlC", "GFEDCD", "GFEDC.", "onmml.", "FEDCB."]


def shelf_item(x, base, kind, glass):
    if kind == "J":
        part(x, base - len(JUG) + 1, JUG); return 6
    if kind == "U":
        part(x, base - len(MUG) + 1, MUG); return 6
    rows = BOTTLE[kind]
    d, b, s = GLASS[glass]
    m = {"d": d, "b": b, "s": s, "c": "g", "e": "f"}
    part(x, base - len(rows) + 1, ["".join(m.get(c, c) for c in r) for r in rows])
    return len(rows[0])


for base, items in (
    (45, "Tg Ma U. Tr Mb Fg J. Mr Ta U. Tb Mg Fr Ma U. Tg Mr Fa"),
    (69, "J. Ma Tr Fg Mg J. Ta Mb U. Tg Fr Mr J. Ta Mg Tr Fb"),
):
    x = 265
    for it in items.split():
        x += shelf_item(x, base, it[0], it[1] if it[1] != "." else "") + 2
    assert x <= 390, x

# ---------------------------------------------------------------- the counter (x 254-399, y 96-128)
for y, unit, k in ((96, "IHIIIHIIHIIIIHIIHIII", 0), (97, "HHGHHHHGHHHGHHHHGHHH", 3), (98, "GFGGGFGGGGFGGGFGGGGF", 6),
                   (99, "EEDEEEEEDEEEEDEEEEEE", 1), (100, "CCBCCCCCCBCCCCCBCCCC", 4)):
    part(254, y, [strip(unit, 146, k)])
FRONT = ["bdbblbbdbbbdbblbbdbb", "dbbbdbblbbdbbbdbbbld", "bbldbbbdbbbldbbdbbbd", "bdbbbdbbldbbdbblbbdb"]
for y in range(101, 125):
    part(258, y, [rel(strip(FRONT[y % 4], 142, (y * 7) % 20), "D")])
    t.put(258, y, "E")
PANEL = ["bblbbdbbblbbdbb", "bdbbblbbdbbbdbl", "lbbdbbbdblbbdbb", "bbdbblbbbdbbblb"]
for px in (262, 284, 306, 328, 350, 372):
    for y in range(105, 124):
        for i in range(17):
            x = px + i
            if y == 105 or i == 0:
                ch = "F" if (x + y) % 6 else "G"
            elif y == 123 or i == 16:
                ch = "C"
            else:
                ch = rel(PANEL[y % 4][(i + px) % 15], "E")
            t.put(x, y, ch)
    for i in range(1, 18):                 # its shade on the stile below and to the right
        t.put(px + i, 124, "C")
    for y in range(106, 125):
        t.put(px + 17, y, "C")
part(258, 125, [strip("EEFEEEEDEEEFEEEEEEDE", 142, 2), strip("CCDCCCCBCCCCDCCCCCBC", 142, 5),
                strip("CCBCCCCCCBCCCCBCCCCC", 142, 1), strip("BBABBBBBABBBBBBABBBB", 142, 8)])
part(286, 90, MUG)
part(352, 90, MUG)
part(319, 94, [".!hg.", ".hgf.", "oinml", ".mlk."])   # under the flame at (319, 87)
part(368, 94, ["..hh!hhg..", "h!hhhgghhg", "ghhgfggfgf"])

# ---------------------------------------------------------------- the barrels, two side by side and a small one on top
BIG = [
    ".GHHIHHHGGGGGGFFFEE.",
    ".HFFEFFFEFFFEFFFEED.",
    ".GEEDEEEDEEEDEEEDDC.",
    "GHGFFEFFEEDEEDDCDCCB",
    "oiooonnnnnmmmmmlllkj",
    "mnmmmlllllkkkkkjjjjj",
    "GHGFFEFGEEDEEDDCDCCB",
    "GHFFFEFFEEDEDDDCDCCB",
    "GHGFGEFFEEDEEDDCCCCB",
    "GIGFFEFFEDDEEDDCDCBB",
    "GHGFFEFFEEDEEDCCDCCB",
    "GHGFFDFFEEDEEDDCDCCB",
    "GHGFFEFFEEDEEDDCDBCB",
    "GHFFFEFFEEDEDDDCDCCB",
    "GHGFFEGFEEDEEDDCDCCB",
    "GHGFFEFFEEDEEDDCCCCB",
    "GIGFFEFFEDDEEDDCDCBB",
    "oiooonnnnnmmmmmlllkj",
    "mnmmmlllllkkkkkjjjjj",
    "GHGFFEFFEEDEEDDCDCCB",
    "FGFEEDEEDDCDDCCBCBBA",
    ".FFEEDEEDDCDDCCBCBB.",
    ".EEDDCDDCCBCCBBABAA.",
    ".DDCCBCCBBABBAAAAAA.",
]
SMALL = [
    ".GHHIHHGGGGGFFE.",
    ".HFFEFFEFFEFFED.",
    ".GEEDEEDEEDEEDC.",
    "GHGFEFFEEDEDDCCB",
    "oiooonnnnmmmllkj",
    "mnmmlllllkkkjjjj",
    "GHGFEFFEEDEDDCCB",
    "GHFFEFGEEDEDDCCB",
    "GIGFEFFEDDEDDCBB",
    "GHGFDFFEEDEDCCCB",
    "GHGFEFFEEDEDDCCB",
    "GHFFEFFEEDDDDCCB",
    "oiooonnnnmmmllkj",
    "mnmmlllllkkkjjjj",
    "GHGFEFFEEDEDDCCB",
    "FGFEEDEEDDCDCCBA",
    ".FEEDEEDDCDCCBB.",
    ".DDCCBCCBBABAAA.",
]
for part_rows in (BIG, SMALL):
    assert len({len(r) for r in part_rows}) == 1, [len(r) for r in part_rows]
part(220, 104, BIG)
for y in range(104, 128):                  # the left barrel's shade where the right one stands in front of it
    if t.g[y][233] != ".":
        t.put(233, y, shift(t.g[y][233], -1))
part(234, 105, BIG)
part(228, 87, SMALL)
for x in range(229, 244):                  # the small one's shade on the lids under it
    for y in (105, 106):
        if t.g[y][x] != "." and y > 104:
            t.put(x, y, shift(t.g[y][x], -1))


# ---------------------------------------------------------------- the one outline, round the outside of every part
def outline():
    filled = [[ch != "." for ch in row] for row in t.g]
    for y in range(H):
        for x in range(W):
            if filled[y][x] or (x, y) in NO_OUTLINE:
                continue
            if any(0 <= x + dx < W and 0 <= y + dy < H and filled[y + dy][x + dx]
                   and (x + dx, y + dy) not in NO_OUTLINE
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                t.put(x, y, "O")


outline()
t.write("room_props_v2", HERE)
