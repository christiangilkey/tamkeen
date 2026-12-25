# The Geode chamber (Crystal grotto's landmark, 96 x 80, footprint 6): a boulder as big as a house, split open, its
# hollow lined with blue crystals round one great rose one. All typed by hand: the silhouette and the hollow row by row,
# every boulder lump and every crystal as its own little pixel plan. Letters: see KEY in paint.py.
import paint as P

# the boulder's silhouette: first row 5, then (first pixel, last pixel) for each row down
SHELL = [(45, 57), (41, 61), (38, 64), (35, 66), (31, 69), (29, 71), (28, 73), (26, 75), (24, 76), (23, 76), (22, 77),
         (21, 78), (20, 78), (20, 79), (19, 81), (19, 82), (18, 83), (18, 84), (18, 84), (17, 85), (15, 85), (13, 85),
         (12, 86), (11, 86), (10, 87), (10, 88), (9, 89), (9, 89), (8, 90), (8, 90), (8, 90), (8, 90), (8, 90), (8, 90),
         (9, 89), (9, 89), (8, 89), (6, 90), (5, 91), (4, 91), (4, 92), (3, 92), (3, 93), (3, 93), (2, 93), (2, 93),
         (2, 93), (2, 92), (2, 92), (3, 92), (3, 91), (4, 91), (4, 91), (5, 91), (4, 91), (4, 92), (3, 92), (3, 93),
         (2, 93), (2, 93), (2, 93), (2, 93), (2, 93), (2, 92), (2, 92), (3, 92), (3, 91), (3, 91), (4, 90), (5, 88), (8, 80)]
# the lumps it is made of, back to front: x, y, rows
LUMPS = [
    # over the crown, left of the middle
    (35, 5, ["..........GFGGGHHG......", "......GGGHHHHHHHHHHG....", "...FGGHHHHHGHHHHIHHHHI..", "GGGHHHHHHHHHHHHHHHIHHHII",
             "HHHHGGHHHHHHHIHHHHHHIIII", "HHHHHHHHHHIHHHHHGHHIHIIJ", "HHGHHHHHHHHHHHHHHHHHIIIJ", "HHHHHHIIHHHHHHHIIHHIIIIJ",
             "IHHHHHHHHHHGHHHHHHIIIIJ.", "IIHHIHHHHHHHHHIIHIIIIJJ.", ".IIIHHHHIIHHHIIIIIIIJJ..", "..JIIIIIIIIIIIIIJIJJJ...",
             "...JJJJJJIIJJJJJJJJ....."]),
    # the left shoulder
    (20, 9, ["...........GGGHH....", ".........FGHHHHHHH..", "........FGHHHHIHHHI.", "......GGHHHHHHHHHHII", "....FGHHHGGHHHHIHHII",
             "...FGHHHHHHHHHHHHIII", "..GGHHHIHHHHHHHHIIIJ", ".FGHHHHHHHHIHHHIIIIJ", "GGHHHHHHGHHHHHHHIIJ.", "FHHHHIHHHHHHHIIIIIJ.",
             "GHHHHHHHHHIHHHIIIJ..", "GHHGHHHHHHHHIIIIJJ..", "IHHHHHIIHHHIIIJJJ...", ".IIHHHHHIIIIIJJ.....", "..JJIIIIIJJJJJ......",
             "....JJJJJJ.........."]),
    # over the crown, right of the middle: in the shade already
    (56, 6, [".....H.........", "..HHHIIH.......", ".HHIIIIIIH.....", "HIIIIIIIIIIH...", "IIIHIIIIIIIIH..", "IIIIIIIJIIIIII.",
             "IJIIIIIIIIIIIJ.", "IIIIIIIIIHIIIIJ", ".IIIIHIIIIIIIIJ", ".JIIIIIIIJIIIJJ", "..JIIIIIIIIIJJ.", "...JJIJIIIJJJ..",
             ".....JJJJJJ...."]),
    # the right shoulder
    (67, 11, ["..HIIII.......", ".HIIIIIII.....", "HIIIHIIIII....", "IIIIIIIIII....", "IIIIIIJIIIJ...", "IJIIIIIIIIJ...", "IIIIIIIIIIJJ..",
              "IIIIJIIIIIIJ..", ".IIIIIIJIIIJJJ", ".JIIIIIIIIJJJJ", "..JIIIJIIJJJJ.", "...JIIIIJJJJ..", "....JJJJJJ...."]),
    # the right side, going down into the dark
    (73, 22, [".....IIIII..", "...IIIJIIII.", "..IIIIIIIJIJ", ".IIJIIIIIIJJ", ".IIIIIJIIJJJ", "IIIIIIIIJIJJJ", "IJIIIJIIIIJJJ", "IIIIIIIJJIJJJJ",
              ".IIJIIIIIJJJJJJ", ".JIIIIJIJJJJKJJJ", "..JIIIIIJJJJJJJJ", "...JJIJJJJJKJJJJJ", "....JJJJJJJJJJJJJ", ".....KJJKJJJJJKJJ",
              "......KKKJJJJJJJJ", "........KKKJKKJJJ"]),
    (78, 38, ["......IIIIJJ.", "....IIIJIIJJ.", "...IIIIIJIJJ.", "..IJIIIIIJJJ.", "..IIIIJIJIJJJ", ".IIIJIIIIJJJJJ", ".IIIIIIJJJJKJJ", ".IJIIIJIJJJJJJJ",
              ".IIIIIIJJIJJJJJ", ".IIJIIJJJJJJKJJJ", ".JIIIIIJJKJJJJJJ", ".JIJIJJJJJJJJJJJ", "..JIIIJJJJJJJKJJ", "..JJJJJKJJJJJJJJ",
              "...JJJJJJJJKJJJ.", "...KJJKJJJJJJJK.", ".....KKKJJKJJK..", "........KKKKK..."]),
    (81, 56, [".....IIJJJ.", "...IIIIJJJ.", "..IIJIJIJJJ", ".IIIIIIJJJJ", ".IIIJIJJJJJJ", "IIIIIIJJJJJJ", "IIJIIJJJKJJJJ", "IIIIIJJJJJJJJ", "IJIIJJIJJJJKJ",
              "IIIIJJJJJJJJJ", "JIIJIJJJKJJJJ", "JIIIJJJJJJJKJ", ".JJJJJKJJJJJ", ".JJJJJJJJJK."]),
    # the left flank: three big lumps catching the light
    (8, 24, [".........GGHH....", ".......FGHHHHH...", ".....GGHHHHHHHH..", "....FGHHHHGHHHI..", "...GGHHHIHHHHHHI.", "..GHHHHHHHHHHHII.",
             "..FHHGHHHHHIHHIII", ".GHHHHHHHHHHHHIII", ".GHHHHIIHHHHHIIIJ", "GHHHHHHHHGHHHHIIJ", "GHHHHHHHHHHHIIIIJ", "FHGHHHHHHHHHHIIJ.",
             "GHHHHIHHHHIHIIIJ.", "HHHHHHHHHHHIIIJ..", "HIHHHHHIIHIIIJJ..", ".IIIHHHIIIIJJJ...", ".JJIIIIIJJJJ.....", "...JJJJJJ........"]),
    (2, 41, ["......HHHHI........", "....GHHHHHHIIHHI...", "...GHHHHHHHHHHHHI..", "..FGHHGHHHIHHHHIII.", "..GHHHHHHHHHHHHHII.",
             ".GHHHHHHHHHHIHHIII.", ".GHIIHHHHGHHHHHIIIJ", ".HHHHHHHHHHHHHIIIIJ", "GHHHHHHHHHHHHHHIIJJ", "GHHGHHHIHHHHHIIIIJ.",
             "HHHHHHHHHHHHIIHIIJ.", "HHHHHHIHHHHHHIIIJJ.", "HIHHHHHHHHHIIIIJJ..", ".IIHHHHHHIIIIJJJ...", ".JIIIIIHIIIIJJ.....",
             "..JJJJIIIJJJ.......", ".....JJJJ.........."]),
    (2, 57, ["....HHHIIII.......", "...HHHIIIIIII.....", "..HHIIIIHIIIIII...", ".HHIIIIIIIIIIIII..", ".HIIIIIIIIIJIIIII.", "HHIIHIIIIIIIIIIIJ.",
             "HIIIIIIJIIIIIIIIIJ", "HIIIIIIIIIIIHIIIIJ", "IIIJIIIIIIIIIIIIJJ", "IIIIIIIIIJIIIIIIJJ", "IIIIIHIIIIIIIJIIJJ", "IIIIIIIIIIIIIIIJJ.",
             ".IIIIIJIIIIIIIIJJ.", ".JIIIIIIIIIIIJJJ..", ".JIIIIIIIIJIIJJ...", "..JJIIJIIIIJJJ....", "...JJJJJJJJJ......"]),
    # stones along the foot, in front of the hollow
    (15, 69, ["......HHHI..........", "...GGHHHHHHHI.......", "..GHHHHGHHHHHHHI....", ".GHHHHHHHHHIHHHHHI..", ".HHIHHHHHHHHHHHIHII.",
              "HHHHHHHIHHHHHHIIIIJ.", ".IHHHHHHHHIHIIIIIJJ."]),
    (70, 70, ["......IIIII........", "...IIIIJIIIIJ......", ".IIIIIIIIJIJJJJ....", "IIJIIIIIIIIJJJJJ...", "IIIIIIJIIJJJJJJJJ..", "JIIIIJIJJJJJJJJ....",
              ]),
]
# grain on the lumps: short strokes, chips and nicks, each where it lies
GRAIN = [(24, 15, ["GG.", "..I"]), (31, 14, ["II", ".I"]), (35, 13, ["GG"]), (28, 18, ["II.", ".JI"]), (23, 20, ["GH", ".I"]), (32, 20, ["JJ.", "..J"]), (30, 11, ["GG.", "..G"]),
         (39, 9, ["II.", ".II"]), (46, 12, ["GGG", "...G"]), (50, 8, ["II"]), (43, 14, ["II.", "..I"]), (53, 14, ["JJ"]), (48, 10, ["I..", ".II"]), (40, 13, ["GG"]), (54, 9, ["II", ".J"]),
         (58, 13, ["JJ.", "..J"]), (62, 12, ["HH"]), (65, 9, ["H.", "HH"]), (60, 16, ["JJ"]), (57, 10, ["HH.", "..H"]),
         (70, 14, ["HH.", "..H"]), (73, 19, ["JJ", ".J"]), (69, 20, ["JJ"]), (75, 16, ["JJ"]), (76, 25, ["HH", "H."]), (79, 29, ["JJ.", ".JJ"]), (75, 30, ["JJ"]), (82, 27, ["KJ"]),
         (81, 41, ["HH"]), (83, 44, ["JJ.", "..J"]), (87, 40, ["I.", "II"]), (88, 45, ["II"]), (86, 34, ["II.", "..I"]), (84, 58, ["HH", "H."]), (87, 62, ["II"]), (85, 65, ["II", ".J"]), (89, 58, ["I", "I"]),
         (11, 30, ["GGG", "G.."]), (15, 33, ["II.", ".JI"]), (18, 29, ["II"]), (12, 36, ["II", ".I"]), (16, 27, ["GG"]), (19, 36, ["JJ", "J."]), (14, 39, ["II"]), (10, 34, ["G", "G"]),
         (6, 45, ["GG.", "..G"]), (10, 47, ["II.", ".I."]), (15, 45, ["II"]), (5, 50, ["GG"]), (12, 53, ["II", "J."]), (7, 52, ["II.", ".JI"]), (17, 48, ["JJ"]), (13, 43, ["GG"]),
         (6, 61, ["HH.", "..H"]), (11, 60, ["JJ", ".J"]), (9, 65, ["JJ.", "..J"]), (15, 63, ["HH"]), (13, 68, ["JJ"]), (4, 70, ["JJ"]), (16, 58, ["JJ", "J."]), (10, 71, ["HH"]),
         (22, 72, ["GG.", "..I"]), (27, 73, ["II"]), (24, 75, ["II"]), (74, 73, ["HH"]), (80, 72, ["KJ"]), (84, 74, ["II"])]
# cracks over the shell
CRACKS = [(39, 17, ["KK....", "..KK..", "....KK"]), (17, 40, ["....KK", "..KK..", "KK...."]), (88, 66, ["..K", ".KJ", ".K.", "KJ."]), (24, 23, ["K....", "KK...", ".K...", ".KK..", "..JK.", "...KJ", "....K"]), (64, 14, ["...KK", "..KJ.", "..K..", ".JK..", ".K...", "K...."]),
          (13, 51, ["....KK", "..JK..", "KKK..."]), (83, 47, ["KK....", ".KJ...", "..KKK.", "....JK"])]

# the hollow, row by row from row 19. Eight stops: broken rim, agate, druse, dark | dark ends, druse ends, agate ends, rim ends
HOLLOW = [
    (39, 45, 0, 0, 0, 0, 55, 62), (36, 42, 46, 0, 0, 54, 58, 65), (34, 39, 43, 47, 52, 57, 60, 67), (33, 38, 41, 46, 55, 59, 62, 69),
    (32, 37, 40, 45, 57, 61, 64, 70), (31, 36, 39, 44, 58, 62, 65, 71), (29, 35, 38, 43, 59, 64, 66, 72), (27, 33, 37, 42, 61, 65, 67, 72),
    (26, 31, 35, 40, 62, 66, 68, 73), (25, 30, 33, 38, 63, 67, 69, 73), (25, 29, 32, 37, 64, 68, 69, 74), (25, 29, 31, 36, 64, 68, 70, 74),
    (24, 28, 31, 35, 65, 68, 70, 75), (24, 28, 30, 35, 65, 69, 71, 75), (24, 28, 30, 34, 66, 69, 71, 75), (24, 28, 30, 34, 66, 70, 72, 76),
    (23, 27, 30, 33, 67, 70, 72, 77), (23, 27, 29, 33, 67, 71, 73, 78), (22, 27, 29, 33, 67, 71, 74, 79), (22, 26, 29, 32, 68, 72, 75, 80),
    (21, 25, 28, 32, 68, 73, 75, 80), (21, 25, 27, 31, 69, 73, 76, 81), (20, 24, 27, 31, 69, 74, 76, 81), (20, 24, 26, 30, 70, 74, 76, 81),
    (20, 24, 26, 30, 70, 74, 76, 81), (19, 23, 26, 29, 71, 74, 76, 81), (19, 23, 25, 29, 71, 74, 76, 81), (19, 23, 25, 29, 70, 74, 75, 81),
    (19, 23, 25, 29, 70, 73, 75, 80), (20, 24, 26, 30, 70, 73, 75, 80), (20, 24, 26, 30, 70, 73, 75, 80), (20, 24, 27, 30, 70, 73, 75, 80),
    (21, 25, 27, 30, 70, 73, 75, 81), (21, 25, 27, 30, 71, 73, 76, 81), (21, 25, 27, 30, 71, 74, 76, 82), (21, 25, 27, 30, 71, 74, 77, 82),
    (20, 24, 26, 30, 72, 75, 77, 83), (20, 24, 26, 29, 72, 75, 78, 83), (20, 24, 26, 29, 72, 76, 78, 83), (19, 23, 25, 29, 73, 76, 79, 84),
    (19, 23, 25, 28, 73, 77, 79, 84), (19, 23, 25, 28, 73, 77, 79, 84), (19, 23, 25, 28, 73, 76, 79, 84), (20, 24, 25, 29, 72, 76, 78, 84),
    (20, 24, 26, 29, 72, 75, 78, 83), (21, 24, 26, 30, 71, 75, 77, 83), (21, 25, 27, 30, 70, 74, 77, 82), (22, 25, 28, 32, 68, 73, 76, 82),
    (22, 26, 29, 35, 65, 71, 75, 81), (23, 27, 31, 0, 0, 69, 74, 80), (24, 29, 0, 0, 0, 0, 71, 79), (25, 34, 0, 0, 0, 0, 66, 78), (27, 0, 0, 0, 0, 0, 0, 77),
    (29, 0, 0, 0, 0, 0, 0, 75), (32, 0, 0, 0, 0, 0, 0, 73), (35, 0, 0, 0, 0, 0, 0, 71), (40, 0, 0, 0, 0, 0, 0, 69)]
# the tones of those bands, by row: the upper left of the hollow turns from the light, the lower right faces it.
# (to row, left rim, left agate, left druse, right druse, right agate, right rim)
TONES = [(23, 'I', 'p', 'a', 'a', 'p', 'I'), (30, 'I', 'p', 'a', 'a', 'q', 'H'), (38, 'I', 'p', 'a', 'b', 'q', 'H'), (48, 'I', 'p', 'a', 'b', 'r', 'G'),
         (60, 'I', 'p', 'a', 'c', 'r', 'G'), (66, 'H', 'q', 'a', 'b', 'r', 'G'), (75, 'H', 'q', 'b', 'b', 'r', 'G')]
# where one tone of the rim runs ragged into the next: row, first, last
RAGGED = [(35, 72, 73, 'G'), (36, 75, 76, 'G'), (37, 74, 76, 'G'), (39, 76, 77, 'H'), (40, 81, 81, 'H'), (41, 79, 80, 'H'),
          (71, 51, 53, 'H'), (72, 51, 56, 'H'), (73, 51, 54, 'H'), (74, 51, 59, 'H'), (75, 51, 57, 'H'), (72, 59, 60, 'H'), (74, 62, 63, 'H'),
          (71, 47, 49, 'G'), (73, 48, 49, 'G'), (75, 46, 48, 'G'), (62, 22, 23, 'I'), (63, 20, 21, 'I'), (64, 21, 21, 'I')]
# flecks on the bands: a lighter and a darker grain, x per row
FLECKS = {
    'F': [(38, 77), (40, 79), (41, 78), (43, 80), (44, 77), (46, 78), (47, 77), (49, 79), (52, 78), (53, 80), (55, 81), (57, 80), (58, 82), (61, 81), (63, 80),
          (65, 79), (67, 78), (68, 77), (70, 74), (70, 73), (71, 64), (71, 65), (72, 58), (72, 70), (73, 50), (73, 51), (73, 62), (74, 56), (74, 66), (74, 67), (71, 52), (72, 46), (72, 47)],
    'H': [(37, 78), (42, 80), (45, 80), (48, 77), (51, 79), (54, 81), (56, 82), (59, 83), (60, 82), (64, 82), (66, 80), (69, 77), (69, 78), (71, 70), (72, 63), (73, 56), (73, 68),
          (74, 48), (74, 61), (71, 45), (18, 50), (19, 42), (21, 37), (22, 36), (24, 33), (27, 28), (31, 26), (36, 25), (40, 23), (46, 21), (52, 23), (57, 21)],
    'J': [(20, 38), (23, 34), (25, 31), (29, 27), (30, 26), (34, 25), (38, 24), (42, 21), (43, 22), (48, 22), (50, 21), (55, 22), (60, 20), (61, 21), (21, 63), (23, 67), (25, 70)],
    's': [(46, 75), (52, 75), (58, 78), (62, 78), (67, 73), (69, 66), (69, 67), (69, 45), (70, 52), (70, 53), (68, 72)],
    'q': [(21, 58), (24, 37), (28, 31), (33, 29), (39, 26), (45, 24), (51, 26), (56, 25), (63, 25), (69, 33), (69, 56), (70, 41), (70, 60)],
}
# the glow behind the great crystal: row, first, last
GLOW = [(31, 50, 53, 'h'), (32, 49, 55, 'h'), (33, 48, 57, 'h'), (34, 47, 58, 'h'), (35, 46, 59, 'h'), (36, 45, 60, 'h'), (37, 44, 60, 'h'), (38, 43, 61, 'h'),
        (39, 42, 61, 'h'), (40, 41, 62, 'h'), (41, 40, 62, 'h'), (42, 39, 63, 'h'), (43, 38, 63, 'h'), (44, 38, 64, 'h'), (45, 37, 64, 'h'), (46, 37, 65, 'h'),
        (47, 36, 65, 'h'), (48, 36, 65, 'h'), (49, 36, 66, 'h'), (50, 36, 66, 'h'), (51, 36, 66, 'h'), (52, 36, 66, 'h'), (53, 36, 66, 'h'), (54, 36, 67, 'h'),
        (55, 36, 67, 'h'), (56, 36, 67, 'h'), (57, 37, 67, 'h'), (58, 37, 67, 'h'), (59, 37, 67, 'h'), (60, 37, 67, 'h'), (61, 38, 66, 'h'), (62, 38, 66, 'h'),
        (34, 50, 54, 'p'), (35, 49, 55, 'p'), (36, 49, 56, 'p'), (37, 48, 57, 'p'), (38, 47, 57, 'p'), (39, 46, 58, 'p'), (40, 45, 58, 'p'), (41, 44, 59, 'p'),
        (42, 43, 60, 'p'), (43, 42, 60, 'p'), (44, 42, 60, 'p'), (45, 41, 61, 'p'), (46, 41, 61, 'p'), (47, 40, 61, 'p'), (48, 40, 62, 'p'), (49, 39, 62, 'p'),
        (50, 39, 62, 'p'), (51, 39, 62, 'p'), (52, 40, 63, 'p'), (53, 40, 63, 'p'), (54, 40, 63, 'p'), (55, 40, 63, 'p'), (56, 41, 63, 'p'), (57, 41, 63, 'p'),
        (58, 41, 63, 'p'), (59, 42, 62, 'p'), (60, 42, 62, 'p'), (61, 43, 61, 'p'),
        (39, 55, 56, 'q'), (42, 57, 57, 'q'), (44, 43, 44, 'q'), (46, 58, 59, 'q'), (36, 53, 53, 'q'), (41, 46, 46, 'r'), (45, 57, 57, 'r'), (49, 42, 42, 'r')]

# the crystals of the lining, each typed on its own: x, y, rows. First those turned from the light, then the bright ones.
LINING = [
    (47, 21, ["abccb", "abccb", "abcdb", "abcdb", "abcdb", "abcda", "abcda", ".bcda", ".bcd.", ".bcd.", "..cd.", "..c.."]),
    (42, 23, ["bccb..", "abccb.", "abcdb.", "abcdb.", ".bccb.", ".abcdb", ".abcd.", "..bcd.", "..acd.", "....c."]),
    (54, 23, ["..bccb", "..bcdb", ".abcdb", ".abcda", ".bccb.", ".bcdb.", "abcd..", "abcd..", ".bc...", ".c...."]),
    (35, 27, ["bcc.....", "accdb...", "abccdb..", ".abccdb.", "..abccdb", "...abccd", "....abcd", "......cd", "......."]),
    (59, 26, ["....bcc", "...bcdc", "..bcddb", "..bcdb.", ".bcddb.", ".bcdb..", "bccd...", "bcd....", "bc.....", "c......"]),
    (30, 34, ["bccb.....", "accddcb..", ".abbccddb", "..aabbccd", "....aabbc", "........."]),
    (62, 33, ["......bcd", "....ccded", "...cdeddb", "..cdedcb.", ".cdedcb..", "ddedcb...", "dddcb....", "ddba.....", ".a......."]),
    (27, 40, ["bccb.......", "cccddccb...", "bbbcccdddc.", "aabbbbcccdd", "...aaabbbb."]),
    (63, 41, [".......ccdd", "....cdddeed", "..cdeeeeddc", "ddeeedddccb", "ddddccccbb.", ".bbbbaa...."]),
    (25, 46, ["ccccb......", "dddddcccb..", "ccccccdddcc", "bbbbbbcccb.", "aaaaabb...."]),
    (62, 48, ["....cdddddd", "..ddeeeeeee", "deeeeeedddd", "deedddddccc", "cccccccbbb.", "..aaaaa...."]),
    (27, 51, ["ccb......", "ddddccb..", "cccccddcc", "bbbbccb..", "aabb....."]),
    (26, 56, ["....ccd.", "..ccddd.", "ccddccb.", "ddccbb..", "cbbaa..."]),
    (71, 54, ["....d..", "..ddeb.", "ddeedcb", ".ddecb.", "..dcb.."]), (72, 61, ["..de", ".dec", "ddcb", "dcb."]),
    (64, 55, ["dcc.......", "deddcb....", "ddeeddcb..", ".cddeeddcb", "..bcddeddc", "...abccddd", ".....abbcc"]),
]
HEART = [
    # the leaning ones behind
    (35, 50, ["r........", "sr.......", "srq......", "ssrq.....", "ssrrq....", ".ssrqp...", ".strrq...", "..ssrqp..", "..strrqp.", "...ssrqp.", "...strrqp",
              "....srrqp", "....strqp", "....ssrqp", "....strqp", "....ssrqp"]),
    (57, 48, ["......r.", ".....sr.", ".....srq", "....ssrq", "....srqp", "...ssrqp", "...srrq.", "..ssrqp.", "..srrqp.", ".ssrrqp.", ".ssrqp..", ".srrqp..",
              "ssrrqp..", "ssrqp...", "srrqp...", "srrqp..."]),
    # the great one
    (42, 34, [".....t.......", ".....tr......", "....ttr......", "....strr.....", "...sttrr.....", "...sstrrq....", "..ssstrrq....", "..sssttrrq...", ".sstsstrrqq..",
              ".ssssstrrrq..", "sssssstrrrqq.", "ssstsstrrrqqp", "ssssssurrrrqp", "ssssssursrrqp", "sssssstrrrrqp", "tssssstrrrrqp", "sssssstrrrsqp", "ssstsstrrrrqp",
              "sssssstrrrrqp", "sstsssurrsrqp", "ssssssurrrrqp", "stssssursrrqp", "sssssstrrrrqp", "ssrssstrrrrqp", "sssstsstrrrqp", "sssssstrrrrqp", "sssssstrrsrqp",
              "tssssstrrrqqp", "ssrssstrrrrqp", "ssstsstrsrrqp", "ssssssurrrrqp", "sssssstrrrqqp", "ssrssstrrrrqp", "srsssstrrrqqp", ".sssrstrrrqp."]),
    # two before it
    (38, 56, ["..t...", "..tr..", ".strq.", ".strq.", "sstrqp", "sstrqp", "stsrqp", "sstrqp", "sstrqp", "ssurqp", "sstrqp", ".strq."]),
    (53, 50, ["...t....", "...tr...", "..strq..", "..strq..", ".sstrrq.", ".sstrrq.", "ssstrrqp", "ssturrqp", "sssurrqp", "ststrrqp", "ssstrrqp", "sssurrqp", "ssstrrqp",
              "ssttrrqp", "ssstrrqp", "sssurrqp", "ssstrrqp", "ssstrqqp", ".sstrqp."]),
]
FRONT = [
    (26, 58, ["e......", "de.....", "dec....", "ddeb...", "cdecb..", ".ddecb.", ".cdecb.", ".cddeba", "..cdecb", "..cddcb", "...cdba"]),
    (33, 61, [".e..", ".ec.", "dec.", "decb", "dedb", "decb", "ddcb", ".dcb"]),
    (60, 60, ["..e..", ".dec.", ".decb", "ddecb", "dedcb", "ddecb", "ddcb.", ".dcb."]),
    (65, 57, [".....e..", "....dec.", "....decb", "...ddecb", "...decb.", "..ddecb.", "..dedcb.", ".ddecb..", ".ddecba.", ".dedcb..", "..ddcb.."]),
]
# the ones that broke out through the shell: behind it, and before its foot
BEHIND = [
    (69, 3, ["..e..", "..ec.", ".decb", ".decb", ".dedb", "ddecb", "ddecb", "ddecb", "ddecb", "ddecb"]),
    (72, 4, ["......ee", ".....ded", "....deec", "...ddecc", "...deecb", "..ddeccb", ".ddeecb.", ".ddeccb.", "ddeecb..", "ddeccb..", "ddecb...", "deccb..."]),
    (76, 10, [".........e", ".......dee", "......deec", ".....deecb", "...ddeecb.", "..ddeecb..", ".ddeccb...", "ddeccb....", "deccb.....", "dccb......"]),
]
BEFORE = [
    (4, 63, ["e.....", "de....", "dec...", "deec..", "ddecb.", "cdeeb.", ".ddecb", ".cdecb", ".cdeeb", "..ddcb", "..cdcb", "...dcb"]),
    (12, 66, ["..e..", ".de..", ".dec.", "ddecb", "ddecb", "dedcb", "ddecb", "ddecb", "ddecb", "ddeca", ".dcb."]),
    (19, 70, ["...ts", "..tsr", "..tsr", ".tsrq", ".tsrq", "ssrq.", "srq.."]),
    (36, 69, [".e..", "de..", "decb", "ddeb", "cdcb"]),
    (42, 71, [".d.", "dcb", "dcb", "ccb"]),
    (50, 70, [".t.", "tsq", "srq", "srq"]),
    (62, 68, ["...e", "..de", ".dec", ".dcb", "ddcb", "dcb."]),
    (29, 75, ["ed..", "ddcb", ".ccb"]), (60, 75, ["..de", "ddec", "ccb."]),
]
# glow-moss on the lumps
MOSS = [(26, 13, ["..yz......", ".yynyyz...", "yyyxynny..", "xyx..xyyx.", ".x....xy..", ".......y..", ".......x.."]),
        (43, 6, ["..yzn...", "yyynyyyx", ".xyyx.x.", "...x...."]),
        (9, 37, ["yzn...", "yyyy..", "xyynyx", ".xy.x.", "..y...", "..x..."]),
        (4, 54, ["..yzy..", "yynyyyx", "xyyx.yx", ".x...x."]),
        (59, 8, ["yzy...", "xyyyx.", "..xyyx", "....x."]), (80, 33, [".yyx..", "xyyyx.", "..xy..", "...x.."]), (85, 52, ["yyx..", ".xyyx", "...yx", "...x."])]
GLINTS = [(48, 38, ["W"]), (47, 45, ["W"]), (57, 56, ["u"]), (68, 50, ["W"]), (72, 60, ["W"]), (62, 62, ["W"]), (77, 8, ["W"])]
# the shadow on the floor, to the lower right
SHADOW = [(74, 80, 95, '~'), (75, 5, 95, '~'), (76, 5, 95, '~'), (77, 8, 93, '~'), (78, 16, 86, '~'), (79, 30, 70, '~')]

def layers():
    sh, be, d, h, li, he, fr, g = ({} for _ in range(8))
    P.spans(sh, SHADOW)
    for x, y, r in BEHIND: P.patch(be, r, x, y)
    P.spans(d, [(5 + k, a, b, 'I' if a + b < 97 else 'J') for k, (a, b) in enumerate(SHELL)])
    shell = set(d)
    for x, y, r in LUMPS + GRAIN + CRACKS: P.patch(d, r, x, y, shell)
    hole = set()
    for k, (r0, a0, d0, k0, k1, d1, a1, r1) in enumerate(HOLLOW):
        y = 19 + k; T = next(t for t in TONES if y <= t[0])[1:]; m = 50
        P.spans(h, [(y, r0, m, T[0]), (y, m + 1, r1, T[5])])
        if a0: P.spans(h, [(y, a0, m, T[1]), (y, m + 1, a1, T[4])])
        if d0: P.spans(h, [(y, d0, m, T[2]), (y, m + 1, d1, T[3])]); hole |= {(x, y) for x in range(d0, d1 + 1)}
        if k0: P.spans(h, [(y, k0, k1, 'K')])
    P.spans(h, RAGGED)
    for ch, at in FLECKS.items():
        for y, x in at: P.patch(h, [ch], x, y)
    P.spans(h, GLOW)
    for x, y, r in LINING: P.patch(li, r, x, y, hole)
    for x, y, r in HEART: P.patch(he, r, x, y)
    for x, y, r in FRONT: P.patch(fr, r, x, y)
    for x, y, r in BEFORE: P.patch(fr, r, x, y)
    for x, y, r in MOSS: P.patch(g, r, x, y, shell)
    for x, y, r in GLINTS: P.patch(g, r, x, y)
    return [('shadow', sh), ('crystals_behind', be), ('shell', d), ('hollow', h), ('lining', li), ('heart', he), ('front', fr), ('moss_glints', g)]
PICTURES = {'prop_geode_chamber': ((96, 80), layers)}
