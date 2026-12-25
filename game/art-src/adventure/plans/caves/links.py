# The ways between two cave floors (Echo mines, Crystal grotto), each drawn centred on its spot on the floor. Typed by
# hand, pixel by pixel. Letters: KEY and SEE in paint.py. Lanterns stand by every stair ("go here"); the drop has a
# worn step on its near side and light coming up out of it ("jump in"). Shut ways lie under the violet fog.
import paint as P
LAMP = ["..I..", ".I.I.", ".JIJ.", "JLMLJ", "JOMLJ", "JOLwJ", ".JJJ."]

DOWN = [  # from (1, 1): steps going down and away, each one narrower and darker than the one before it
    "....GGGHH.FGGHHHHI.GHHII......",
    "..FGHHHHIGGHHHHHHHIGHHIIIHHI..",
    ".FGHHHHIJGHHHIHHHIJHHIIIIHIIJ.",
    ".GHHHIIJJIIIIIIIIJJIIIIIJIIIJ.",
    "GHHIIKKKKKKKKKKKKKKKKKKKKKIIIJ",
    "GHHIJJKKKKKKKKKKKKKKKKKKKIJIIJ",
    "GHIIJJKKKKJJJKJJJJJJKKKKKIIIIJ",
    "HHIIJJJKKKKKKKKKKKKKKKKKIIHIIJ",
    "HHIJJJJKKJJJIJJJJJIJJKKKIIHIJJ",
    ".HIJJIJKKJJJJJJKJJJJJKKKIHHIJ.",
    ".IJJJIJJKKKKKKKKKKKKKKKIIHHIJ.",
    ".GHIJIJKIIIHIIIIIIHIIIKIIHHIJ.",
    "GHHIJIJKIIIIIJIIIIIIIIKIHHHIIJ",
    "GHHIJJJKJJJJJJJJJJJJJJKIHHIIJJ",
    "HHIIJJKHHHGHHHHHHHIHHHHKIHIIJJ",
    "HHIIJJKHHHHHHHIHHHHHHHHKIHIIJJ",
    "HIIJJJKIIIIJIIIIIIIIJIIKIHIIJJ",
    ".IIJJKGGGGFGGGGGGGHGGGGGKIIJJ.",
    ".GHIJKGHGGGGGGHGGGGGGGHGKIHIIJ",
    ".HHIJKHHHHHHHIHHHHHHHHHHKIHIJJ",
    ".IIJJFGGFFGGGGGFGGGFGGGGGHIIJ.",
    "..JJ.GHGGGGHGGGGGGHGGGHG.IJJ..",
]
WARM = [(9, 13, ["N"]), (8, 15, ["QQQ", "NQ"]), (7, 18, ["wwwQQ", "QwQQ", "NNN"]), (6, 21, ["uwwwuwQQ", "QwQQQQ"]),
        (22, 13, ["N"]), (21, 15, ["QQQ", ".NQ"]), (20, 18, ["QQwww", ".QQwQ", "..NNN"]), (18, 21, ["QQwuwwwu", ".QQQwQQ"])]   # the lamps' light on the steps

UP = [  # from (1, 1): steps climbing away to an opening full of light: each narrower, brighter, with a lit top and a dark front
    ".........GGHHHHHHHHII.........",
    "........GHHLMMMMMMLIIJ........",
    "........GHLMMWWWWMMLIJ........",
    "........HHLMWWWWWWMLIJ........",
    "........HILMMWWWWMMLIJ........",
    ".......GHIuuuuWWuuuuIIJ.......",
    ".......HHJSSRSSSSRSSJIJ.......",
    "......GHIwwwuwwwwuwwwIIJ......",
    "......HHJTNNTNNNNNTNTJIJ......",
    ".....GHIwRwwwwwwRwwwRwIIJ.....",
    ".....HHJZNZZZZNZZZZZZZJIJ.....",
    "....GHIQQQQwQQQQQQQwQQQIIJ....",
    "....HHIQNQQQQQQNQQQQQNQIIJ....",
    "....HIJhJhhhhhhhhhJhhhhJIJ....",
    "...GHIGGHGGGGGGGGGGHGGGGIIJ...",
    "...HHIHHHHHHIHHHHHHHHHIHIIJ...",
    "...HIJKKKJKKKKKKKKKJKKKKJIJ...",
    "..GHIHHHHIHHHHHHHHHHHIHHHIIJ..",
    "..HHIIIHIIIIIIIIIHIIIIIIIIIJ..",
    "..HIJKKKKKJKKKKKKKKKKKJKKJIJ..",
    ".GHIIIIIIIIJIIIIIIIIIIIJIIIIJ.",
    ".IIJJJJJJJJJJJJJJJJJJJJJJJJJJ.",
]

# ---- the drop: 48 x 48
RIM = [(17, 29), (13, 33), (11, 36), (9, 38), (8, 39), (7, 40), (5, 41), (5, 42), (4, 43), (4, 43), (3, 43), (4, 43), (3, 43), (2, 44),
       (1, 45), (1, 46), (1, 46), (1, 46), (1, 46), (1, 45), (2, 44), (3, 44), (2, 44), (1, 45), (1, 46), (1, 46), (1, 46), (1, 46), (1, 45),
       (2, 44), (3, 44), (3, 44), (3, 43), (4, 43), (5, 42), (6, 42), (7, 41), (8, 39), (10, 38), (11, 36), (14, 33), (17, 30)]        # rows 3 to 44
PIT = [(19, 28), (16, 31), (14, 34), (12, 35), (11, 36), (10, 37), (9, 38), (8, 39), (8, 39), (7, 40), (7, 40), (6, 40), (6, 41), (6, 41),
       (6, 41), (5, 41), (6, 41), (6, 41), (6, 41), (6, 40), (7, 40), (7, 40), (7, 40), (8, 39), (8, 39), (9, 38), (10, 38), (11, 37), (12, 36),
       (13, 34), (15, 33), (18, 30)]                                                                                                  # rows 8 to 39
STONES = [  # the rim's worn stones, round from the top left: x, y, rows
    (14, 2, ["...GGHHH..", ".FGHHHHHI.", "GGHHHHHHII", "HHHIHHHII.", "HHHHHIIJ..", "IIIIJJ...."]), (24, 2, ["GGHHH......", "GHHHHHHI...", "HHHHHIHHHI.", "HIHHHHHIIIJ", "IHHHIIIIIJJ", "JIIIIIJJ..."]),
    (8, 5, [".....GGH", "...FGHHH", "..GHHHHI", ".GHHHHHJ", "GHHIHHI.", "HHHHII..", "IIIJJ..."]), (35, 6, ["HHI....", "HHHII..", "IHIIIIJ", "JIIIHIIJ", ".JIIIIJJ", "..JIIJJ.", "...JJJ.."]),
    (4, 10, ["...GGH", "..GHHH", ".GHHHI", "FGHHIJ", "GHHHI.", "GHIHJ.", "HHHI..", "IIJ..."]), (38, 13, [".HII..", "IIIIJ.", "JIHIIJ", ".IIIIJ", ".JIIIJ", "..IIJJ", "..JJJ."]),
    (1, 18, [".GHH.", "FGHHI", "GHHHJ", "GHIHI", "HHHIJ", "HHHI.", "IIJJ."]), (41, 19, ["HIIIJ", "IIIIJ", "IIHIJJ", "JIIIJJ", ".IIJIJ", ".JIIJJ", "..JJJ."]),
    (1, 25, ["GHHI.", "GHHHI", "HHIHI", "HHHHIJ", "IHHIIJ", ".IIIJ."]), (40, 26, ["..IIIJ", ".IIIIJJ", ".IIJIIJ", "HIIIIJJ", "IIIJJJ", "JJJJJ."]),
    (2, 31, [".HHHII.", "GHHHHII", "HHIHHHIJ", ".HHHHIIJ", "..IIIIJJ", "...IJJJ."]), (36, 32, ["....IIIJ", "..HIIIJJ", ".IIIJIJJ", "HIIIIJJ.", "IIJJJJ..", "JJJJ...."]),
    (6, 36, ["HHHI.....", "GHHHHII..", ".HHIHHHII", "..HHHHIII", "...IIIIJJ"]), (32, 37, ["....HHIII", "..HHIIIIJ", "IHIIIJIJ.", "IIIIIJJ..", "JJJJJJ..."]),
]
STEP = (14, 39, ["GF.................G", "GGGF..FFGGGGFFGG.GGH", "HGGGGGGGFGGGGGGGGGHI", "IHHGGHHGGGHHGGGHHHII", ".IHHHHHHHHHIHHHHIII.", "..JIIIHIIIIIIIIIJ..."])   # the worn flat step, near side
WALL = [(19, 8, ["IIHIIIHIII"]), (16, 9, ["IIIIHIIIIIIHIIII"]), (14, 10, ["JIIJJIIJJJIIIJJJIIIJJ"]), (12, 11, ["JIIJJJJJJJJJJJJJJKJJJJJJ"]), (11, 12, ["JIJJJKJJJKKJJJJKJJJJJKJJJI"]),
        (10, 13, ["JJJJ"]), (17, 13, ["J....JJ....JJ....JJJ"]), (9, 14, ["JJJ"]), (8, 15, ["JJ", "J."]), (7, 17, ["J", "J"]), (21, 14, ["JJ.....J"]),
        (33, 13, ["JJJII"]), (35, 14, ["JIIJ"]), (36, 15, [".JIH", "JJII"]), (37, 17, [".JII", "JJIH"]), (38, 19, ["JII.", ".JIH", ".JII", "JJII", ".JIH", ".JII", ".JII", "JJII"]),
        (38, 27, ["JII", ".JI", "JJI", ".JI"]), (37, 31, ["JJI", "JI."]), (36, 33, ["JJJ"]), (35, 34, ["JJJJ"])]     # the pit's far wall and its lit side
GLOW = (12, 18, ["......aaaaaaaa.......", "...aaaaaaaaaaaaa.....", "..aaaabbabbbaaaaaa...", ".aaabbbbbbbbbbbaaaa..", ".aabbbbHHbbbbbbbaaaa.", "aaabbHHHHHHHbbabbaaa.", "aabbbHHGGHHHHbbbbbaaa",
                 "aabbHHGGGGHHHHbbbbaa.", "aaabbHHGGGHHHbbbbaaa.", ".aabbbbHHHHbbbabbaa..", "..aabbbbbbbbbbbbaaa..", "...aaaabbabbbaaaa....", ".....aaaaaaaaaa......"])   # the lower floor, lit, far below
JOINTS = [(12, 7, ["KJ..", ".KJ.", "..KJ"]), (22, 3, ["K.", "KJ", ".K", ".K", ".J"]), (33, 5, ["..K", ".KJ", ".K.", "KJ."]), (39, 11, ["..KK", ".KJ.", "KJ.."]), (3, 16, ["KK..", ".JKK", "...J"]),
          (41, 19, ["..KKK", "KKJ.."]), (1, 24, ["KKK..", "..JKK"]), (41, 27, ["KKJ..", "..KKK"]), (3, 32, ["..KK", "KKJ."]), (38, 34, ["KJ..", ".KJ.", "..KK"]), (8, 38, ["..KK", ".KJ.", "KJ.."]),
          (33, 40, ["KJ.", ".K.", ".KJ"]), (17, 6, ["FF"]), (28, 4, ["GG"]), (6, 13, ["F", "G"])]                    # the dark joints between the stones, a few worn glints
GLINTS = [[(20, 25, "F"), (26, 22, "G"), (16, 29, "H"), (29, 27, "G"), (23, 17, "H")], [(20, 24, "G"), (26, 20, "F"), (17, 27, "G"), (29, 26, "H"), (24, 26, "F")],
          [(20, 22, "H"), (26, 18, "G"), (17, 25, "F"), (28, 28, "G"), (24, 25, "G")], [(21, 27, "G"), (26, 16, "H"), (17, 23, "G"), (28, 27, "F"), (24, 23, "H")]]  # motes rising in it, frame by frame

# ---- the fog: wisps that drift. Two shapes each, laid anew each frame
W1 = ["......2222......", "...222333322....", ".2233344433322..", "22333222333332..", ".222...22223332.", "...........22332", ".......2222332..", "........2222...."]
W2 = ["....2222........", "..22333322......", ".23344333322....", ".2333222333322..", "..222..2223333.2", ".........2223322", "...........222.."]
W3 = ["..222...", ".233322.", "23343332", ".2233322", "...222.."]
W4 = [".222....", "2333222.", ".2234332", "...2222."]
VEIL_STAIR = [(3, 9, 22), (4, 6, 25), (5, 4, 27), (6, 3, 28), (7, 2, 29), (8, 2, 30), (9, 1, 30), (10, 0, 30), (11, 0, 31), (12, 1, 31), (13, 1, 31), (14, 0, 30), (15, 2, 30), (16, 2, 29),
              (17, 3, 29), (18, 4, 28), (19, 6, 26), (20, 9, 23)]
VEIL_HOLE = [(6, 18, 28), (7, 14, 32), (8, 12, 35), (9, 10, 37), (10, 9, 38), (11, 8, 39), (12, 7, 40), (13, 6, 41), (14, 5, 41), (15, 5, 42), (16, 4, 42), (17, 4, 43), (18, 4, 43), (19, 3, 43),
             (20, 3, 43), (21, 3, 44), (22, 3, 44), (23, 3, 44), (24, 3, 44), (25, 3, 44), (26, 3, 43), (27, 4, 43), (28, 4, 43), (29, 4, 42), (30, 5, 42), (31, 5, 42), (32, 6, 41), (33, 7, 40),
             (34, 8, 40), (35, 9, 39), (36, 11, 37), (37, 13, 35), (38, 16, 32), (39, 19, 28)]
FOG_STAIR = [[(W1, 2, 2), (W2, 14, 11), (W3, 20, 4), (W4, 4, 15)], [(W2, 3, 2), (W1, 15, 10), (W3, 21, 3), (W4, 6, 15)],
             [(W1, 4, 3), (W2, 15, 12), (W4, 21, 4), (W3, 6, 14)], [(W2, 3, 3), (W1, 14, 11), (W4, 20, 5), (W3, 5, 14)]]
FOG_HOLE = [[(W1, 7, 9), (W2, 24, 13), (W1, 18, 22), (W2, 6, 26), (W3, 32, 29), (W4, 20, 33), (W4, 25, 7)], [(W2, 8, 9), (W1, 25, 14), (W2, 19, 22), (W1, 7, 25), (W4, 33, 29), (W3, 21, 32), (W4, 27, 7)],
            [(W1, 9, 10), (W2, 26, 14), (W1, 20, 23), (W2, 8, 25), (W3, 33, 28), (W4, 22, 33), (W3, 26, 7)], [(W2, 8, 10), (W1, 25, 13), (W2, 19, 23), (W1, 7, 26), (W4, 32, 28), (W3, 21, 33), (W3, 25, 7)]]

# ---- where a drop lands: a pool of pale light, 52 x 36: row, first, last of the outer, middle and inner light (0, 0: none)
LIGHT = [(1, 20, 30, 0, 0, 0, 0), (2, 15, 35, 0, 0, 0, 0), (3, 12, 39, 0, 0, 0, 0), (4, 9, 41, 21, 29, 0, 0), (5, 7, 43, 17, 33, 0, 0), (6, 6, 45, 15, 36, 0, 0), (7, 5, 46, 13, 38, 0, 0),
         (8, 4, 47, 12, 40, 0, 0), (9, 3, 48, 11, 41, 21, 28), (10, 2, 49, 10, 42, 19, 31), (11, 2, 49, 9, 42, 18, 33), (12, 1, 50, 8, 43, 17, 34), (13, 1, 50, 8, 43, 16, 35), (14, 1, 50, 7, 44, 16, 36),
         (15, 1, 50, 7, 44, 15, 36), (16, 1, 50, 7, 44, 15, 36), (17, 0, 50, 7, 45, 15, 37), (18, 1, 51, 7, 44, 15, 36), (19, 1, 50, 7, 44, 16, 36), (20, 1, 50, 8, 44, 16, 35), (21, 1, 50, 8, 43, 17, 35),
         (22, 2, 50, 9, 43, 18, 33), (23, 2, 49, 9, 42, 20, 31), (24, 3, 48, 10, 41, 23, 28), (25, 3, 48, 12, 40, 0, 0), (26, 4, 47, 13, 38, 0, 0), (27, 6, 46, 15, 36, 0, 0), (28, 7, 44, 18, 34, 0, 0),
         (29, 9, 42, 22, 29, 0, 0), (30, 11, 40, 0, 0, 0, 0), (31, 14, 37, 0, 0, 0, 0), (32, 17, 34, 0, 0, 0, 0), (33, 22, 29, 0, 0, 0, 0)]
MOTES = [[(19, 8, "F"), (30, 14, "F"), (25, 21, "G"), (14, 17, "G"), (36, 20, "H")], [(19, 11, "F"), (30, 17, "G"), (25, 24, "H"), (14, 20, "F"), (36, 10, "G")],
         [(20, 14, "G"), (31, 20, "F"), (26, 7, "F"), (14, 23, "H"), (35, 13, "F")], [(20, 17, "G"), (31, 23, "H"), (26, 10, "G"), (15, 13, "F"), (35, 16, "F")]]
# the shaft it falls down, slanting in from the upper left, and the brightest spot, each its own typed patch
SHAFT = (13, 0, ["666...66........", ".666..666.......", ".6666..66.......", "..6666.666......", "...666..666.....", "...6666.6666....", "....666..666....", "....6666.6666...", ".....7777.7777..",
                 ".....777777777..", "......777777777.", "......7777777777"])
CORE = (18, 13, ["....8888.8......", "..88888888888...", ".8888888888888..", "88888888888888.8", ".888888888888888", "..88888888888.8.", "...8.8888888....", "......88.8......"])
GRIT = [(17, 26, ["HI", ".J"]), (33, 25, ["I."]), (23, 29, ["GH.", "IJJ"]), (38, 18, ["HI"]), (11, 13, ["I", "J"])]        # crumbs fallen from the rim above

def stairs_down():
    d, l = {}, {}; P.patch(d, DOWN, 1, 1)
    for x, y, r in WARM: P.patch(d, r, x, y)
    P.patch(l, LAMP, 1, 12); P.patch(l, LAMP, 26, 12); return [('stairs', d), ('lamp', l)]
def stairs_up():
    d, l = {}, {}; P.patch(d, UP, 1, 1); P.patch(l, LAMP, 1, 8); return [('stairs', d), ('lamp', l)]
def hole(f):
    r, p, g = {}, {}, {}
    P.spans(r, [(3 + k, a, b, 'I' if k < 20 else 'J') for k, (a, b) in enumerate(RIM)]); rim = set(r)
    for x, y, s in STONES: P.patch(r, s, x, y, rim)
    for x, y, s in JOINTS: P.patch(r, s, x, y, rim)
    P.spans(p, [(8 + k, a, b, 'K') for k, (a, b) in enumerate(PIT)]); pit = set(p)
    for x, y, s in WALL: P.patch(p, s, x, y, pit)
    P.patch(p, GLOW[2], GLOW[0], GLOW[1], pit); P.patch(p, STEP[2], STEP[0], STEP[1])
    for x, y, c in GLINTS[f]: P.patch(g, [c], x, y)
    return [('rim', r), ('pit', p), ('motes', g)]
def fog(veil, wisps):
    def frame(f):
        v, w = {}, {}
        P.spans(v, [(y, a, b, '1') for y, a, b in veil])
        for rows, x, y in wisps[f]: P.patch(w, rows, x, y)
        for q in w: v.pop(q, None)
        return [('veil', v), ('wisps', w)]
    return frame
def hole_light(f):
    d, m = {}, {}
    for y, a, b, c, e, g, h in LIGHT:
        P.spans(d, [(y, a, b, '5')])
        if c: P.spans(d, [(y, c, e, '6')])
        if g: P.spans(d, [(y, g, h, '7')])
        if y % 2:                                          # each edge breaks into a loose pixel, every other row
            for x, ch in ((a + 2, None), (b - 2, None), (c - 2, '6'), (e + 2, '6'), (g - 2, '7'), (h + 2, '7')):
                if ch and x > 2 and (c if ch == '6' else g): P.patch(d, [ch], x, y)
                elif not ch: d.pop((x, y), None)
    P.patch(d, SHAFT[2], SHAFT[0], SHAFT[1]); P.patch(d, CORE[2], CORE[0], CORE[1])
    for x, y, r in GRIT: P.patch(m, r, x, y)
    for x, y, c in MOTES[f]: P.patch(m, [c], x, y)
    return [('light', d), ('motes', m)]
PICTURES = {'stairs_down': ((32, 24), stairs_down), 'stairs_up': ((32, 24), stairs_up), 'stairs_shut': ((32, 24), fog(VEIL_STAIR, FOG_STAIR), 4, False),
            'hole': ((48, 48), hole, 4, True), 'hole_shut': ((48, 48), fog(VEIL_HOLE, FOG_HOLE), 4, False), 'hole_light': ((52, 36), hole_light, 4, False)}
