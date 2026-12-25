# The geode prop (Crystal grotto, 32 x 32, footprint 2, two looks side by side). Typed by hand, pixel by pixel, as small
# patches (x, y, rows) laid back to front; paint.py adds the outline. Letters: see KEY in paint.py.
# Look 0: the top knocked off a stone, blue crystals standing in it. Look 1: a stone split in two, rose between.
import paint as P
BACK0 = [(3, 8, ["....GHH...............", "...GHHHHI.............", "..FGHHHIIp............", "..GHHHIIphq.....II....", ".FGHHIIphhhq..qpIIIJ..",
                 ".GHHHIIphKKhqqhhpIIIJ.", ".GHHHIphhKKKKKKKhpIIJ.", "GHHHHIphKKKKKKKKhhpIJJ", "GHHHIIphKKKKKKKKKhqIIJ", "HHHHIIpKKKKKKKKKKhqGIJ",
                 "HHHHIIpKKKKKKKKKKhrGIJ", "HHHHIIpKKKKKKKKKKhrGIJ", "HHHHIIpKKKKKKKKKKhrGIJ", "HHHHIIpKKKKKKKKKKhrGIJ"])]
CRYSTALS0 = [
    (18, 6, ["....ee.", "...ded.", "...dec.", "..ddeb.", "..decb.", ".ddecb.", ".ddeb..", ".decb..", "ddecb..", "ddecb..", "ddeb...", "decb...", "decb...", "ddcb..."]),
    (7, 9, ["d......", "de.....", "dec....", "ddeb...", "cdecb..", ".ddecb.", ".cdecb.", "..ddecb", "..cdecb", "..cddcb", "..ddecb", "...ddcb", "...cdcb"]),
    (12, 2, ["..e...", "..ec..", ".dec..", ".decb.", ".decb.", "ddeccb", "ddeccb", "dedccb", "ddeccb", "ddeccb", "ddecdb", "dWeccb", "ddeccb", "ddecdb", "dedccb",
              "ddeccb", "ddeccb", "ddeccb", "cdeccb", "cddccb"]),
    (17, 14, ["..e.", ".de.", ".dec", "ddec", "dedc", "ddec", "ddcb", "ddcb"]), (9, 17, ["..t..", ".tsr.", ".tsrq", "stsrq", "stsrq", "ssrq."]),
    (20, 16, ["..d", ".ed", "dec", "dec", "dcb", "dcb"])]
FRONT0 = [(2, 17, ["GHHHHHIp....................", "GHHHHHIIq.............qrGIJ.", "HHHIHHHIIqq..........qrGIIJJ", "HHHHHHHHHIIqq....qqqrrGHIIJJ", "HHHGHHHIHHHHIqqqrrrGGFHIIJJJ",
                   "HHHHHHHHHHHHHHGGFGGHHHIIIJJJ", "HIIHHHHGHHHIHHHHHGHIIIIJJJKJ", ".HHHHHHHHHHHHIIHHHIIIJIIJJJ.", ".IHHHIIHHHGHHHHHIIIIIIJJJJJ.",
                   ".IIHHHHHHHHHIIIIIIIJIIJJJJ..", "..IIIIHHHIIIIIJIIIIIJJJJJ...", "...JJIIIIIIIIIIIJJJJJJJ.....", ".....JJJJJJ..JJJJJJJJ......."]),
          (3, 19, ["yzn..", "yyyyx", ".yx.x", ".x..."]), (6, 9, [".zy", "yyx", ".x."]), (26, 26, ["..e", ".de", "dec", "dcb"])]

HOLLOW1 = [(9, 13, ["....KK.......", "...KKKK...K..", "..KKhhKK.KKK.", "..KhhphKKKhKK", "..KhpphhKhhhK", "..KhppphhhphK", "..KhpppphhphK", "..KhppppphphK",
                   "..KhppppppphK", "..KhppppppphK", "..KhpppppphKK", "..KKhhhhhhKK.", "...KKKKKKKK.."])]
CRYSTALS1 = [
    (18, 9, [".....t.", "....ts.", "...ssrq", "...srrq", "..tsrq.", "..ssrq.", ".tsrrq.", ".ssrq..", "tsrrq..", "ssrqp..", "ssrq...", "srrq..."]),
    (13, 5, ["...t...", "..ts...", "..ttr..", ".sttrq.", ".sstrq.", "ssstrrq", "ssstrrq", "stsurrq", "ssstrrq", "ssWtrrq", "ssstrsq", "sssurrq", "stsurrq", "ssstrrq",
             "ssstrrq", "ssrtrrq", "ssstrrq", "sssurrq", "sssurqq", ".sstrq."]),
    (12, 19, ["..e..", ".dec.", ".decb", "ddecb", "dedcb", "ddcb."]), (18, 18, ["..t.", ".tsr", ".tsr", "tssr", "stsq", "ssrq", "srrq"])]
FRONT1 = [
    (1, 10, ["......GGHH......", "....FGHHHHI.....", "...GGHHHHIIq....", "..GHHHIHHHIIq...", ".FGHHHHHHHHIq...", ".GHHHGHHHIHIpq..", ".GHHHHHHHHHIIp..", "GHHHHHHIIHHHIpq.",
              "GHHIHHHHHHHHIIp.", "HHHHHHHGHHHHIIpq", "HHHHHIHHHHIHIIp.", "HIHHHHHHHHHHIIqr", "HHHHHGHHHHHIIIqr", "HHHIHHHHIIHHIIGr", ".HHHHHHHHHHIIJHG", ".IHHHHIHHIIIIJJH",
              ".JIIIHHIIIIIJJJ.", "..JJIIIIIJJJJ...", "....JJJJJJ......"]),
    (17, 14, ["......HHII...", "....rGHIIIJ..", "....rGHIIIIJ.", "...rGGHIIIIJJ", "..qrGHIIIJIJJ", "..rGGHIIIIIJJ", "..rGHIJIIIJJJ", ".qrGHIIIIIJJJ", ".rGGHIIIJIJJJ",
              "qrGHIIIIIJJKJ", "rGGHIIJIIJJJJ", "GFGHIIIIJJJJ.", "HGHIIIIIJJJJ.", ".JIIIJJJJJ...", "...JJJJJ....."]),
    (12, 25, ["..IHHI..", ".HHGHIIJ", "IIHIIIJJ", ".JJJJJJ."]),
    (3, 14, ["..yzn", ".yyyx", "xyx.x", ".x..."]), (25, 17, ["yyx.", ".xyx", "...x"]), (9, 28, [".ts", "tsr", "srq"]), (27, 28, ["ed.", "dcb"])]
SHADOW = [(27, 3, 31, '~'), (28, 4, 31, '~'), (29, 6, 31, '~'), (30, 10, 28, '~')]
def layers():
    sh, back, cr, fr = {}, {}, {}, {}
    for dx in (0, 32): P.spans(sh, [(r, a + dx, b + dx, c) for r, a, b, c in SHADOW])
    for d, sets in ((back, (BACK0, HOLLOW1)), (cr, (CRYSTALS0, CRYSTALS1)), (fr, (FRONT0, FRONT1))):
        for dx, s in zip((0, 32), sets):
            for x, y, r in s: P.patch(d, r, x + dx, y)
    return [('shadow', sh), ('back', back), ('crystals', cr), ('front', fr)]
PICTURES = {'prop_geode': ((64, 32), layers)}
