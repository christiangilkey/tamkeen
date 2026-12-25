# The Quiet Market's two wagons. Typed by hand, pixel by pixel, in the colour key of place.py. The long rows are cut into the
# wagon's own panels only so they can be read: each string is that panel's pixels.
PIECES = {}
def rows(*panels): return [''.join(p) for p in panels]

# a wooden wheel with an iron tyre and a gold hub (15 x 15)
WHEEL = ["....4444332....",
         "..44OOOOoon22..",
         ".4OOokkOkkon21.",
         ".4OkOkkOkknkn1.",
         "4OokkOkOknkkn21",
         "4OkkkkOOnkkkkn1",
         "4OkkkkGGokkkkn1",
         "4OOOOGYGgonnnn1",
         "4OkkkkGgnkkkkn1",
         "3OkkkOonnkkkkn1",
         "3OokOkkOkknkkr1",
         ".3OOkkkOkkknr1.",
         ".3oonkkokknrr1.",
         "..22onnnnrr11..",
         "....2221111...."]
LANTERN = ["..1..",
           ".132.",
           ".GYG.",
           "GY6Yg",
           "GYYGg",
           ".ggo.",
           ".121."]

# ================ Hollin's wagon, 64x64, 4 frames: the lanterns sway and the stove pipe smokes
ROOF = (2, 9, rows(
    ("....6TT.....", "....6TT.....", "....6TT.....", "....TTt.....", "....TTt....."),
    ("..66TTtTT...", "..6TTTtTTT..", "..6TTTtTT...", "..TTTTwtTT..", "..TTTtwtt..."),
    (".6TTTTtTTTTT", "6TTTTTtTTTTT", "TTTTTTtTTTTT", "TTTTTTwtTTTt", "TTTTTtwtttt."),
    ("6TTTTTtTTTTT", "TTTTTTtTTTTT", "TTTTTTtTTTTT", "TTTTTtwtTTtt", "TTTTttwttttt"),
    ("6TTT6TtTTTtT", "T6TTTTt6TTTT", "TTTTTTtTTTTT", "tTTTTtwtTTtt", "TTTtttwttttw"),
    ("6T6TTTtTTtTT", "TTTTTTtT6TTT", "VVlVTTtTTTTT", "TTTTTtwtTttt", "TTtttwwttttw"),
    ("6TTTTTtTtTTT", "TTT6TTtTTTTT", "VlVvTTtTTTtT", "TTTtTtwttTtt", "TTtttwwttttw"),
    ("6TTTTTtTTTTT", "TTTTTTtTTTTt", "VVvvTTtTTTTT", "TTTTttwtTttt", "TttttwwtttDd"),
    ("TTTTTTtTTTTt", "TTTTTTtTTTtT", "vVvkTTtTTTTT", "TtTTttwttttt", "TttttwwttDDd"),
    ("TTTTTtwTTTtt", "TTTTTtwTTTTt", "TTTTTtwTTTtt", "TTTtttwttttt", "ttttwwwttddd"),
    ("TtTTTtwtTTTt", "TTtTTtwtTTTt", "TTTTttwttTTt", "TTttttwttttw", "tttwwwwttttw"),
    ("TtTtttwttTtt", "TtTtttwttTtt", "TtTtttwttttt", "tttttwwttttw", "ttwwwwwwttww"),
    ("tttttwwttttt", "tttttwwttttt", "tttttwwttttw", "ttttwwwwttww", "twwwwwwwwwww"),
    ("GGGGGGGGGGGG", "GGGGgGGGGGGg", "GGGGGgGGGGgG", "GGgGGGgGGgGg", "gGggGggggggo"),
    ("DDdDDDdDDDdD", "DDdDDDdDDDdD", "DDdDDDdDDDdD", "DddDDddDddDd", "ddxddxdddxdd"),
    (".Dd.DDd.DDd.", "DDd.DDd.DDd.", "DDd.DDd.DDd.", "Ddx.Ddx.Ddx.", "ddx.ddx.ddx."),
    (".G...G...G..", ".G...G...G..", ".G...G...G..", ".g...g...g..", ".g...o...g..")))
# the red side, four parts: a lit window over a flower box, a painted lantern on a road, a curtained window, the door
SIDE = (6, 23, rows(
    ("xxxxxxxxxxxxx", "xxxxxxxxxxxxx", "xxxxxxxxxxxxx", "xxxxxxxxxxxxx"),
    ("kxdxxxdxxxdxx", "kxxxdxxxxxdxx", "kxdxxxxxdxxxx", "kxxxxkxxxxkxx"),
    ("GDdxDddxDddxD", "GDdxDddxDddxD", "GDdxDddxDddxd", "GddxGGGGGGxdo"),
    ("GDdOOOOOOOndd", "GDyyyyyyyyydd", "GDdOOOOOOOndd", "GddGGnnnnGgxo"),
    ("GbdOGYnYGgndd", "GbyvvvvvvvOdd", "GbdOvVGYVvndd", "GdxGonnknngxo"),
    ("GbdOYYnYYgndd", "GbyvvGGvvvOdd", "GbdOvVYYVvndd", "GdxGonGGnngxo"),
    ("GbdOnnnnnnnbd", "GbyvGYYGvvOdd", "GbdOVGYYGVndd", "GdxGoGYYgngxo"),
    ("GbdOGYnYGgndd", "GbyvGYYgvLOdd", "GbdOVGYYGVndd", "GdxGoGYYgngxo"),
    ("GbdOGGnGgfndd", "GbyvvggvLvOdd", "GbdOvGYYGvndd", "GdxGonggnngxo"),
    ("GbdnnnnnnnkDd", "GbyvLvvlvvOdd", "GbdOvVGGVvndd", "GdxGonnknngxo"),
    ("GDHzHcDzcHzbd", "GbyvvLLvvvOdd", "GbdnnnnnnnkDd", "GdxGonnknGgxo"),
    ("GdzDHzYHzHGzd", "GbyvvvvvvvOdd", "GbddkkkkkkxbD", "GdxGonnknngxo"),
    ("GdOOOOOOOOOnd", "GbOOOOOOOOodd", "Gbdxbddxbddxd", "GdxGonnknngxo"),
    ("GdnnnnnnnnnkD", "GbdxbddxbddxD", "GbdxddbxbddxD", "GdxGnnrkrngxo"),
    ("GbdxbddxbddxD", "GbdxbddxddbxD", "GbdxbddxddbxD", "GdxGnnrkrngxo"),
    ("GbdxbddxddbxD", "GbdxddbxbddxD", "GddxbddxbddxD", "GdxGnnrkrngxo"),
    ("GbdxbbdxbddxD", "GbdxbddxbbdxD", "GbdxbdbxbddxD", "GdxGnrrkrrgxo"),
    ("yOOOOOOOOOOOO", "yOOOOOOOOOOOO", "yOOOOOOOOOOOo", "yOOOOOOOOOoon"),
    ("onnnnnrnnnnnn", "onnnnnnnrnnnn", "onnnrnnnnnnnr", "onnnnrnnnrnrk"),
    ("kkrrrkkkrrkkk", "kkkkrrkkkkkkk", "krrkkkkkkkkkk", "kkkkkkkkkkkkk")))
AXLE = (21, 43, ["kkkkkkkkkk", "nnnnrnnnnk", "kkkkkkkkkk"])
STEPS = (46, 43, ["..kkkkkkkk..",
                  "..OOOOOOOo..",
                  "..nnnnrnnk..",
                  "..kkkkkkkk..",
                  "..kkkkkkkk..",
                  ".OOOOOOOOOo.",
                  ".nnrnnnnnnk.",
                  ".okkkkkkkkn.",
                  ".okkkkkkkkn.",
                  ".okkkkkkkkn.",
                  "OOOOOOOOOOOo",
                  "nnnnnrnnnnnk",
                  "okkkkkkkkkkn",
                  "okkkkkkkkkkn",
                  "okkkkkkkkkkn",
                  "rkkkkkkkkkkk"])
POT = (24, 46, ["..1...", ".1.1..", "322221", "533321", "433321", ".2221."])
CROOK = (5, 1, ["..oOOo..",
                ".oo..oo.",
                ".o....on",
                "1.....on",
                "......on",
                "......on",
                "......on",
                "......on",
                "......nk",
                "......nk",
                "......nk"])
BIG = ["...1...",
       "..432..",
       ".GGGGg.",
       ".GY6Gg.",
       "GY66YGg",
       "GY6YYGg",
       ".GYYgo.",
       ".oggoo.",
       "..121.."]
PIPE = (47, 4, ["43332", ".321.", ".431.", ".431.", ".321.", ".431.", ".431.", ".321."])
# where each lantern hangs (x, y), and its sway in px on each of the 4 frames
EAVES = [((1, 25), (0, 1, 0, 0)), ((17, 24), (0, 0, 1, 0)), ((30, 24), (0, -1, 0, 0)), ((43, 24), (0, 0, 0, -1)), ((58, 25), (0, 0, -1, 0))]
BIG_AT = [(2, 5), (3, 5), (2, 5), (1, 5)]
SMOKE = [(46, 0, ["..45....", ".4543...", "..44....", "..4....."]),
         (46, 0, ["...454..", "..45433.", "...43...", "..4....."]),
         (46, 0, [".5...44.", "...4433.", "..454...", "...4...."]),
         (46, 0, ["45....3.", "...45...", "..4543..", "..44...."])]
# a lantern's flame: brightest on some frames, a touch lower on others
LOW = {'6': 'Y'}
FLAME = [{}, LOW, {}, LOW]
def hollin(f):
    art = [PIPE, CROOK, SIDE, AXLE, POT, (8, 45, WHEEL), (30, 45, WHEEL), STEPS, ROOF, (*BIG_AT[f], BIG, FLAME[f])]
    art += [(x + sway[f], y, LANTERN, FLAME[(f + k) % 4]) for k, ((x, y), sway) in enumerate(EAVES)]
    return dict(art=art, air=[SMOKE[f]])
PIECES['prop_hollin_wagon'] = dict(size=(64, 64), shadow={57: (6, 62), 58: (5, 63), 59: (4, 63), 60: (6, 63), 61: (10, 62), 62: (18, 56)},
                                   frames=[hollin(f) for f in range(4)])

# ================ a caravan wagon, 48x48: a cream cover with red stripes, a teal blanket over the side, one lantern
COVER = (2, 3, rows(
    ("....6T.....", "....6T.....", "....TT.....", "....Tt....."),
    ("..66TtTT...", "..6TTtTT...", "..TTTtTT...", "..TTtwtt..."),
    (".6TTTtTTTT.", "6TTTTtTTTTT", "TTTTTtTTTTt", "TTTttwtttt."),
    ("6TTTTtTTTTT", "TTT6TtTTTTT", "TTTTTtTTTtt", "TTTttwttttt"),
    ("DDDPDdDDDDd", "DDDDDdDDDDd", "DDDDDdDDDdd", "DDdddxddddd"),
    ("DDDDDdDDDdD", "DPDDDdDDDDd", "DDDDDdDDDdd", "Dddddxddddx"),
    ("TTTTTtTTTTT", "TTTTTtTTTTt", "TTTTTtTTTTt", "TTttwwttttt"),
    ("6TTTTtTTtTT", "TTTTTtT6TTT", "TTTTTtTTTtt", "TTttwwttttw"),
    ("6T6TTtTTTTT", "TTTTTtTTTTT", "TtTTTtTTttt", "Tttttwttttw"),
    ("DDDDDdDDDDd", "DDDDDdDDPDd", "DDDDDdDDddd", "Dddddxddddx"),
    ("DDDDDdDDDdd", "DDDDDdDDDDd", "DDDdddDDddd", "ddddxxddddx"),
    ("TTTTttTTTTt", "TTTTttTTTTt", "TTTtttTTTtt", "Ttttwwttttw"),
    ("TTTTttTTTtt", "TtTTttTTTTt", "TTtttwTtttt", "tttwwwttttw"),
    ("TtTTtwtTTtt", "TTtTtwtTTtt", "Ttttwwttttt", "ttwwwwwttww"),
    ("tTtTwwttTtt", "ttttwwttttt", "tttwwwttttw", "twwwwwwwwww"),
    ("ttttwwttttt", "ttttwwttttw", "tttwwwwtttw", "wwwwwwwwwww"),
    (".w...w...w.", "..w...w...w", "...w...w...", "w...w...w..")))
BED = (1, 19, rows(
    ("yOOOOOOOOOO", "yOOOOOOOOOOO", "yOOOOOOOOOO", "yOOOOOOOOOon"),
    ("onnnnnnrnnn", "onnnnnnnrnnn", "onnnnrnnnnn", "onnnrnnnnnrk"),
    ("rkkkkkkkkkk", "rkkkkkkkkkkk", "rkkkkkkkkkk", "rkkkkkkkkkkk"),
    ("oOnnOnnnnnn", "oOnnnnOnnnnn", "oOnnnnnnnnn", "oonnnnnnnnnk"),
    ("onnrnnnnnnn", "onnnnnnrnnnn", "onnnnnnnrnn", "onnnnnrnnnrk"),
    ("rkkkkkkkkkk", "rkkkkkkkkkkk", "rkkkkkkkkkk", "rkkkkkkkkkkk"),
    ("oOnnnnnnOnn", "oOnnOnnnnnnn", "oOnnnnnnnnn", "oonnnnnnnnnk"),
    ("onnnnnrnnnn", "onnnnnnnnrnn", "onnrnnnnnnn", "onnnnnnnrnrk"),
    ("kkkkkkkkkkk", "kkkkkkkkkkkk", "kkkkkkkkkkk", "kkkkkkkkkkkk"),
    ("...nnnnnnnn", "nrnnnnnnnnnn", "nnnnrnnnnnn", "nnnnnnnk...."),
    ("...kkkkkkkk", "kkkkkkkkkkkk", "kkkkkkkkkkk", "kkkkkkkk....")))
BLANKET = (16, 19, ["aqaaaaaqaaq",
                    "aGqGqGqGqqQ",
                    "aqGqGqGqGqQ",
                    "aqqqqqqqqqQ",
                    "qTqDqTqDqqQ",
                    "aqTqDqTqdqQ",
                    "aqqqqqqqqQQ",
                    "qGqGqGqGqqQ",
                    "qqqqqqqqqQQ",
                    "T.t.T.t.t.w"])
KETTLE = (21, 31, ["...1..", "..1.1.", ".32221", "533321", "433321", ".2221."])
PIECES['prop_caravan_wagon'] = dict(size=(48, 48), shadow={42: (4, 46), 43: (3, 47), 44: (4, 47), 45: (8, 46), 46: (15, 40)},
                                    frames=[dict(art=[BED, COVER, BLANKET, KETTLE, (4, 29, WHEEL), (29, 29, WHEEL), (41, 18, LANTERN)])])
