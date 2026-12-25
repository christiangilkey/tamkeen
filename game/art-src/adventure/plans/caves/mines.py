# The Echo mines' props, arrows and effects. Typed by hand, pixel by pixel (paint.py adds the 1 px outline to what
# stands up). Warm timber, iron and lamplight, ore with gold in it. Letters: KEY and SEE in paint.py.
import paint as P
LAMP = ["...I...", "...J...", "..IHI..", ".HGHIJ.", ".JLLOJ.", ".JLMLJ.", ".JMMLJ.", ".JLMOJ.", ".JOLOJ.", ".IHIIJ.", "..JJJ.."]

# ---- the ore cart: its load, its body, its wheels
LOAD = ["........HHI...GHH...........", ".....GHHHHIJ.GHHHII..HI.....", "...GHHwHHIJJGHHwHIIJHHIIJ...", "..HHHHLHIJHHHHLLHIJHHwHIIJ..", ".HIHHIIJJHHIIHHIIJJHHIIJJIJ."]
BODY = ["GGGFGGGGGGGGGGFGGGGGGGGGGHHI", "HHHHIHHHHHHHIHHHHHHHIHHHHIIJ", ".RSSTGHSSSTSSSSTSSSGHTSSTTY.", ".RSTTGITTSTTTSTTTTTGITTTTYY.", ".STTSHITTTTSTTTTSTTHITTTTYY.",
        "..YYYHIYYYYYYYYYYYYHIYYYYh..", "..SSTGHSSTSSSSTSSSSGHSSTTY..", "..STTGITTTTTSTTTTTTGITTTYY..", "..TTTHITTSTTTTTTSTTHITTYYh..", "...YYHIYYYYYYYYYYYYHIYYYh...", "...HHHHIHHHHHIHHHHHIHHIIJ...",
        "....JJJJJJJJJJJJJJJJJJJJ...."]
WHEEL = [["..GHHI..", ".GhIhHI.", "GhhIhhIJ", "HIIFIIIJ", "HhhIhhIJ", ".IhIhIJ.", "..IIJJ.."], ["..GHHI..", ".GhhIHI.", "GhIhIhIJ", "HhhFhhIJ", "HhIhIhIJ", ".IIhhIJ.", "..IIJJ.."],
         ["..GHHI..", ".GhhhHI.", "GIhIhIIJ", "HhIFIhIJ", "HIhIhIIJ", ".IhhhIJ.", "..IIJJ.."], ["..GHHI..", ".GIhhHI.", "GhIhIhIJ", "HhhFhhIJ", "HhIhIhIJ", ".IhhIIJ.", "..IIJJ.."]]
CART_SHADOW = [(20, 2, 31, '~'), (21, 2, 31, '~'), (22, 4, 30, '~'), (23, 8, 27, '~')]
def mine_cart():
    sh, d = {}, {}; P.spans(sh, CART_SHADOW)
    P.patch(d, LOAD, 2, 1); P.patch(d, BODY, 2, 6); P.patch(d, WHEEL[0], 5, 15); P.patch(d, WHEEL[0], 18, 15)
    return [('shadow', sh), ('cart', d)]
# rolling: the load jumps, the wheels turn, sparks fly back from them
JUMP = [(LOAD, 1), (["..............GHH...........", ".......HHI...GHHHII..HI.....", "...GHHHHHIJ.GHHwHIIJHHwIJ...", "..HHHwLHIJJHHHLLHIJHHHHIIJ..", ".HIHHIIJJHHIIHHIIJJHHIIJJIJ."], 1),
        (["..HI......................H.", ".HwIJ..GHHI..GHHI...HHI.....", "..IJ.GHHHHIJGHHwHIJHHHIIJ...", "..HHHHLwIJHHHHLLHIJHHwHIIJ..", ".HIHHIIJJHHIIHHIIJJHHIIJJIJ."], 1),
        (["............................", ".....GHHHIJ..HHII...HII.....", "...GHHwHHIJJGHHwHIIJHHwIJ...", "..HHHHLHIJHHHHLLHIJHHHHIIJ..", ".HIHHIIJJHHIIHHIIJJHHIIJJIJ."], 1)]
SPARKS = [[(3, 21, ["L.", ".w"]), (16, 21, ["wL"]), (0, 18, ["O"])], [(1, 20, ["w..", "..M"]), (15, 20, ["L.", ".O"]), (29, 21, ["w"])], [(2, 21, ["ML"]), (0, 19, ["O"]), (14, 21, ["w.L"])], [(3, 20, ["O.", ".L"]), (1, 21, ["w"]), (16, 20, ["M", "w"])]]
def runaway_cart(f):
    sh, d, g = {}, {}, {}; P.spans(sh, CART_SHADOW[:3])
    rows, y = JUMP[f]
    P.patch(d, rows, 2, y); P.patch(d, BODY, 2, 6); P.patch(d, WHEEL[f], 5, 15); P.patch(d, WHEEL[f], 18, 15)
    d = {p: c for p, c in d.items() if p[1] >= 0}
    for x, yy, r in SPARKS[f]: P.patch(g, r, x, yy)
    for q in d: g.pop(q, None)
    return [('shadow', sh), ('cart', d), ('sparks', g)]

# ---- a prop holding the roof up: cap, two short braces, the post with an iron band, miners' tally in chalk, wedge stones
PROP = ["RRRSRRRRSRRRRS", "RSSSTSSSSSTSTY", "STTTTSTTTTTTYY", "YTTYYTTTYYTYYh", ".RS.RSTTY.STY.", ".RSTRSTTYSTY..", "..RSRSTSYTY...", "...RRSTTYY....", "....RSTTY.....", "....RSTTY.....", "....RSSTY.....", "....RTSTY.....",
        "....GGHHI.....", "....HIIIJ.....", "....RSTTY.....", "....RSTTY.....", "....SSTYY.....", "....RSTTY.....", "....RSTFY.....", "....SFTFY.....", "....RFTGY.....", "....SGTTY.....", "....RSTFY.....", "....RTTFY.....",
        "....RSSGY.....", "....RSTTY.....", "....SSTTY.....", "....RSTYY.....", "....GGHHI.....", "....HIIIJ.....", "....RSTTY.....", "....RSTTY.....", "....STSTY.....", "....RSTTY.....", "....RSTYY.....", ".GH.RSTTY.....", "GHHIRSTTYHI...",
        "HHIIJTTYYHHIJ.", "IIIJHHIIJIIIJJ", ".JJJIIJJJJJJJ."]
def timber_prop():
    sh, d = {}, {}; P.spans(sh, [(44, 1, 15, '~'), (45, 1, 15, '~'), (46, 4, 14, '~')]); P.patch(d, PROP, 1, 5); return [('shadow', sh), ('prop', d)]

HEAP = ["............HHII............", "........GHHHHHIIJ...........", ".......GHHwHHIIJJJHHI.......", ".....GGHHHLLHIIJHHHHIIJ.....", "....GHHHHHHwIIJHHHwHHIIJ....", "...HHIHHIIIIJJHHIHLLIIIJJ...",
        "..GSHHHIJJJHHHIIHHIIwIJJJI..", ".GHHwHHHIJHHHSIIIIIJJJHHIIJ.", ".HHLLHHIIJHIHHwIIJJJHSHHIIJJ", "GHHHwHIIJJHHHLLwIJJHIIHwIIJJ", "HIHHHHIIJIIHHIIIJJIIHHLLIJJJ", "IIIHIIIJJIIIIIIJJIIIIIIJJJJJ", ".JJIIJJJ.JJJIJJJJ.JJJJJJJJJ."]
def ore_heap():
    sh, d = {}, {}; P.spans(sh, [(13, 1, 31, '~'), (14, 2, 31, '~'), (15, 6, 28, '~')]); P.patch(d, HEAP, 2, 1); return [('shadow', sh), ('heap', d)]

HOOK = ["....GGHHI.....", "...GHIIIHI....", "..GHI...JHI...", "..HHJ....HI...", "..RST....IJ...", "..RST.........", "..RST.........", "..RTT.........", "..SST.........", "..RST.........", "..RSY.........", "..RST.........", "..RTT.........",
        "..RST.........", "..GHI.........", "..HIJ.........", "..RST.........", "..SST.........", "..RSY.........", "..RST.........", "..RST.........", "..RTT.........", "..RST.........", ".HRSTHI.......", "GHHSYHHI......", "HHIIIIIIJ.....", ".IIJJIIJJ....."]
def hook_lantern():
    sh, d, l = {}, {}, {}; P.spans(sh, [(27, 1, 12, '~'), (28, 1, 13, '~'), (29, 2, 12, '~')])
    P.patch(d, HOOK, 1, 2); P.patch(l, LAMP, 8, 7); P.patch(d, ["w", ".", "w", "w"], 5, 11); return [('shadow', sh), ('pole', d), ('lamp', l)]

WINCH = ["...GHI..............GHI.....", "..RSTTY............RSTTY....", "..RSTTY.uQuQuQuQuQ.RSTTY....", "..RSTTYHQNQNQNQNQNHRSTTYHHI.", "..RSTTYHQNQNQNQNQNHRGHTYIGHI", "..RGHTYHQNQNQNQNQNHRHITY..HI", "..RHITYHQNQNQNQNQNHRSTTY..IH",
         "..RSTTYHNZNZNZNZNZHRSTTY..JI", "..RSTTYHNZNZNZNZNZHRSTTY..RS", "..RSSTY.ZhZhZhZhQh.RSTTY..RS", "..RSTTY.........QN.RSTTY..ST", "..RSTTY.........NQ.RSTTY....", ".RRSTTYY........QNRRSTTYY...", ".RSTTTTY........NQRSSTTTY...",
         ".RSTYSTTY.......QNRSTYSTTY..", "RSTY.RSTTY......NRSTY.RSTTY.", "RSTY..RSTY......HRSTY..RSTY.", "RSTY..RSTTY....HGSTY...RSTTY", "RRRRSRRRRRRRSRRRRRRRRSRRRRRS", "SSTSSSSTSSSSSSSTSSSSSTSSSSTY", "TTTYTTTTTTYTTTTTTTYTTTTTYTTY", "YhYYYYhYYYYYYhYYYYYYYhYYYYYh",
         ".JJ......................JJ."]
PAIL = ["..GHHI..", ".I....J.", "GGHHHHII", "HhhhhhIJ", "RSTTSTTY", "HHIIIIJJ", "STTSTTYY", ".TTTTYY."]
def winch():
    sh, d = {}, {}; P.spans(sh, [(28, 1, 31, '~'), (29, 2, 31, '~'), (30, 6, 28, '~')]); P.patch(d, WINCH, 2, 5); P.patch(d, PAIL, 8, 17); return [('shadow', sh), ('winch', d)]

# ---- chalk: the miners' arrows. Look 0 plain, look 1 glowing
ARROW = ["................", "................", "........FG......", ".........FFG....", "...........FF...", "............GFG.", ".FFGFFFFFFGFFFF.", ".GFFFFGFFFFFFGF.", "............FFG.", "..........GFF...", ".........FF.....", "........GF......", "................", "................"]
HALO = ["................", ".......4444.....", "......444444....", ".......4444444..", ".444444444444444", "4444444444444444", "4444444444444444", "4444444444444444", "4444444444444444", ".444444444444444", ".......4444444..", "......444444....", ".......4444.....", "................"]
def prop_arrow():
    d, h, g = {}, {}, {}; P.patch(d, ARROW, 0, 1)
    P.patch(h, [r.replace('4', '9') for r in HALO], 16, 1); P.patch(g, [r.replace('G', 'L').replace('F', 'M') for r in ARROW], 16, 1)
    for q in g: h.pop(q, None)
    return [('chalk', d), ('halo', h), ('glow', g)]
MARKS = [  # four floor marks, rubbed by boots: an arrow on, an arrow with its tail gone, a tally, a pick
    (0, ["................", "................", "................", "........G.......", ".........FG.....", "..........FF....", ".GFF.FFFGFFFF...", "..FFFF.FFFGFFG..", "..........FF....", ".........FG.....", "........G.......", "................"]),
    (16, ["................", "................", ".......G........", "......FF........", "....GFF.........", "...FFG..........", "..FFFFFG.FF..G..", "...GFFF.FFG.F...", ".....FF.........", "......GF........", ".......F........", "................"]),
    (32, ["................", "................", "................", "...F..G..F......", "...F..F..F..G...", "...G..F..FFF....", "...F..FGFF.F....", "...F.GFF.G.F....", "..GFFF.F.F.G....", "..F....F.G......", "................", "................"]),
    (48, ["................", "...GFFFG........", "..FF..FFF.......", ".FG.....FF......", ".F......GFF.....", "........F.FG....", ".......F...F....", "......FG...F....", ".....FF....G....", "....GF..........", "...FG...........", "................"])]
def chalk_arrow():
    d = {}
    for x, r in MARKS: P.patch(d, r, x, 2)
    return [('chalk', d)]

# ---- the rails shaking (each frame fills its whole tile: it is a warning)
SPARK = [["..L........w....", "...M......L...O.", "O...L....M...L..", ".L...w......M...", "..M.......O.....", "......L..M....ML", "....w.LMML.L....", "LLM..LMWWML.....", "....LMWWWWML.MLL", "..w..LMWWML.....", ".......LML..w...", "ML...M...L......",
          "....L..O..M...w.", "...M...L...L....", "..L........wM...", ".O....w......L.."],
         ["......L.....O...", ".w.....M.....L..", "..L.........M...", "...M..O.L..L..w.", "O.......M.......", "ML.w..LMM...L...", "...L.LMWWL....ML", "....LMWWWML..L..", ".ML.LMWWWML.....", "L....LMWWL..w...", "...w..LML....LM.", "..L.......M.....",
          ".M..L..w...L..O.", "O..M........M...", "...L....L....L..", ".....w..M......."],
         [".O....w....L....", "...L......M...w.", "....M..L.....O..", "ML......M...L...", "..L.w......M....", ".......LL.....w.", "O...LLMML..ML...", ".ML.LMWWML...L..", "....LMWWWML.....", "...L.LMWWML.LM..", "w.M...LMML.....L", ".L..w.....w.....",
          "...M...L...M....", "..L...M.....L.O.", ".w...O.......M..", "........L......."]]
def rail_spark(f):
    d = {}; P.patch(d, SPARK[f], 0, 0); return [('sparks', d)]

CRACKS = ["K....J......K...", ".KJ..KJ..JKJ....", "..KK..KKKK..KK.."]
SETTLED = ["RRRSRRRRSRRRRRRS", "RSSTGHSSTSGHSSTY", "TTTYHITTTTHITYTY", "YhYYYTTYYYYYYYYh", ".RS..RSTTY..STY.", "..RS.RSTTY.STY..", "...RSRSSTYSTY...", "....RRSTTYTY....",
           ".....RSTTY......", "...HIRSTTYHI....", "..HHIITTYIIIJ..."]
def roof_settled():
    c, d = {}, {}; P.patch(c, CRACKS, 0, 0); P.patch(d, SETTLED, 0, 4); return [('cracks', c), ('brace', d)]

# ---- the fallen-in shaft: rubble, half cleared, open with a ladder
MOUTH = ["..RRRRSRRRRRRRSRRRRRRRRSRR..", ".RSSSSTSSSSGHSSTSSSSSSTSSSY.", "RSTTTTTTSTTHITTTTTTSTTTTTTYY", "RSTYYYYYYYYYYYYYYYYYYYYYSTYY", "RSTYKKKKKKKKKKKKKKKKKKKKSTTY", "RTTYKKKKKKKKKKKKKKKKKKKKSTYY", "RSTYKKKKKKKKKKKKKKKKKKKKSTTY", "GHTYKKKKKKKKKKKKKKKKKKKKGHTY",
         "HITYKKKKKKKKKKKKKKKKKKKKHITY", "RSTYKKKKKKKKKKKKKKKKKKKKSTTY", "RSTYKKKKKKKKKKKKKKKKKKKKSTYY", "STTYKKKKKKKKKKKKKKKKKKKKSTTY", "RSTYKKKKKKKKKKKKKKKKKKKKTTTY", "RSTYKKKKKKKKKKKKKKKKKKKKSTTY", "RTTYKKKKKKKKKKKKKKKKKKKKSTYY", "RSTYKKKKKKKKKKKKKKKKKKKKSTTY",
         "RSTYKKKKKKKKKKKKKKKKKKKKSTTY", "RRRRSRRRRRRRRSRRRRRRSRRRRRRY", "SSTSSSSSTGHSSSSSSTSSSSGHSSTY", "TTTTTSTTTHITTTTSTTTTTTHITTYY", ".YYYhYYYYYYYYYhYYYYYYYYYYYh."]
BACKWALL = ["TTYTTTYTTTTYTTYTTTYT", "TYYTTYYTYTTYTYYTTYYT", "YYhYYYhYYYYhYYhYYYhY", "YhhYYhhYhYYhYhhYYhhY", "hhKhhKhhhKhhKhhhKhhK"]
RUBBLE_FULL = [".........HHI.............", "....GHH.GHHHI....HI......", "...GHHHIHHHIIJ.GHHHI.....", "..GHHHIIJHIIJJGHHHHIIJ...", ".HHHSSIIJJIJHHIHHwIIJJHI.", ".HHIIRSSJJHHHHIIIILIJHHIJ", "GHIIIJRSTHHHIIIJIIJJHHHIJ", "HHHIIJJRSTHIIIJJHHIJHIIJJ", "HHwIIJHHIRSTIJJHHHIIJIIJJ",
               "HILLIJHHHIIRSYHHIIIJJHIJJ", "IIIIJJHIIIJJRSTIIIJJHHIIJ", "HIIIJHHHIIJJJRSTIJJHHIIJJ", ".IIJJHHIIIJHHIRSTIJHIIIJ.", ".JIIJHIIIJJHHIIRSYJIIIJJ.", "..JJJIIIJJJIIIJJYYJJIJJ..", "...JJJJJ.JJJJJJ..JJJJJ..."]
RUBBLE_HALF = ["..................HH.....", ".................HHHI....", "...............GHHHIIJ...", ".HI............HHwIIJJHI.", ".HHI..........HHIIIIJHHIJ", "GHHIJ........HHIIIIJJHHIJ", "HHIIJ.......RSHHIIJJHIIJJ", "HHwIJHI......RSTHHIIJIIJJ", "HILLIJHHI.....RSTIIJJHIJJ", "IIIIJJHIIJ...HHRSTJJHHIIJ",
               "HIIIJHHHIIJHHHHIRSTJHIIJJ", ".IIJJHHIIIJHHIIJJRSTIIIJ.", ".JIIJHIIIJJHIIIJJJRSYIJJ.", "..JJJIIIJJJIIIJJJJJYYJJ..", "...JJJJJ.JJJJJJ..JJJJJ..."]
LADDER = ["RS...RT", "RRSSSST", "STTTTTT", "RS...ST", "RS...ST", "RRSSSST", "STTTTTY", "RT...ST", "RS...TY", "SSSTTTY", "TTTTYYY", "ST...TY", "TY...Yh", "TTYYYYh", "Yh...hh", "Yh...hh"]
def collapsed_shaft(f):
    sh, d = {}, {}; P.spans(sh, [(27, 3, 31, '~'), (28, 4, 31, '~'), (29, 7, 29, '~')])
    P.patch(d, MOUTH, 2, 6); P.patch(d, BACKWALL, 6, 10)
    if f == 0: P.patch(d, RUBBLE_FULL, 3, 8)
    if f == 1: P.patch(d, RUBBLE_HALF, 3, 10)
    if f == 2: P.patch(d, LADDER, 9, 7); P.patch(d, ["HHI", "HIIJ", "IIJJ"], 3, 24); P.patch(d, [".HI.", "HHIJ", "IIJJ"], 25, 25); P.patch(d, ["L", "O"], 20, 18); P.patch(d, ["w"], 22, 21)
    return [('shadow', sh), ('shaft', d)]

# ---- rock coming down: the ring of grit marks where (it fills the picture to its edges), the shadow grows, the rock, rubble
RING = ["...........wRwR.RwRw............", "........Rw............wR........", "......w..................R......", ".....R....................w.....", "....w......................R....", "...R........................w...", "..w..........................R..", "..R..........................R..", ".R............................w.", ".w............................R.",
        "................................", "R..............................w", "w..............................R", "R..............................R", "w..............................w", "................................", "................................", "R..............................w", "w..............................R", "R..............................R",
        "w..............................w", "................................", ".R............................R.", ".w............................w.", "..R..........................R..", "..w..........................w..", "...R........................R...", "....w......................R....", ".....R....................w.....", "......w..................R......", "........Rw............wR........", "...........RwRw.wRwR............"]
CRACK = [".K..........K...", "..KK...KJ..KK...", "...JK.KK..KK....", "....KKKJKKK..KK.", "..KKKJKKKJKKKKJ.", "KKJ..KK.KK......", ".....KJ..KKJ....", "....KK.....KK...", "...KJ........K..", "...K............"]
GRIT = [[(9, 5, ["Q"]), (21, 7, ["G"]), (14, 4, ["w", ".", "Q"]), (6, 15, ["G"]), (25, 17, ["Q", ".", "G"]), (17, 24, ["G"]), (10, 23, ["Q"])], [(8, 8, ["Q", ".", "G"]), (22, 4, ["G", ".", "Q"]), (15, 2, ["Q", "G"]), (5, 19, ["Q"]), (26, 13, ["G", "."]), (19, 26, ["Q"]), (11, 25, ["G"]), (24, 23, ["Q"])]]
SMALL = [(10, 13, 18, '~'), (11, 10, 21, '~'), (12, 9, 22, '~'), (13, 8, 23, '~'), (14, 8, 23, '~'), (15, 7, 24, '~'), (16, 7, 24, '~'), (17, 8, 23, '~'), (18, 8, 23, '~'), (19, 9, 22, '~'), (20, 10, 21, '~'), (21, 13, 18, '~')]
BIG = [(2, 12, 19, '~'), (3, 9, 22, '~'), (4, 7, 24, '~'), (5, 6, 25, '~'), (6, 5, 26, '~'), (7, 4, 27, '~'), (8, 4, 27, '~'), (9, 3, 28, '~'), (10, 3, 28, '~'), (11, 2, 29, '~'), (12, 2, 29, '~'), (13, 2, 29, '~'), (14, 2, 29, '~'), (15, 2, 29, '~'), (16, 2, 29, '~'), (17, 2, 29, '~'), (18, 2, 29, '~'), (19, 2, 29, '~'), (20, 2, 29, '~'),
       (21, 3, 28, '~'), (22, 3, 28, '~'), (23, 4, 27, '~'), (24, 4, 27, '~'), (25, 5, 26, '~'), (26, 6, 25, '~'), (27, 7, 24, '~'), (28, 9, 22, '~'), (29, 12, 19, '~')]
BOULDER = [".......GGFGHH.......", "....GGFGHHHHHHI.....", "...GFGHHHHIHHHIIJ...", "..GFHHHGHIJJHHHIIJ..", ".GGHHHHHIJIHHHHHIIJ.", ".GHHHHHIJIHHHHIHHIJ.", "GHHIHHHIJHHHHHHJIIIJ", "GHHHJHIJIHHHLHHIJIIJ", "HHHHIJJIHHHLwIHHIJIJ", "HHIHHHIJIHHHIHHHIIJJ", "HHHHHIIIJJIHHHHIIIJJ",
           "IHHwLHIIIJJJIHIIIJJJ", ".IHHLIIIIIIJJJIIIJJ.", ".IIHHIIIJIIIIJJJJJJ.", "..JIIIIJJIIIIIJJJJ..", "...JJJIIIIJJJJJJJ...", ".....JJJJJJJJJJ....."]
PUFF = [(0, 20, ["..QN..", ".QuQQN", "QuuQQN", ".QQNN."]), (26, 19, [".NQ...", "NQuQN.", "NQQuQN", ".NNQN."]), (3, 25, ["..QQN.", ".QuuQQ", "..NQN."]), (22, 26, [".NQQN.", "QQuQN.", ".NNN.."]), (2, 12, ["G", ".", "H"]), (29, 11, ["H", ".", "G"]), (12, 28, ["QQuQN..", ".NQNNN."])]
BROKEN = ["................................", "............GHI.................", "...........GHHIJ.....HI.........", ".....HHI...HHIIJJ...GHIJ........", "....GHHIJ..IIIJJ....HIJJ...HI...", "....HHLIJJ..JJJ..GHI.JJ...GHIJ..", ".....IIJJ.....GGHHHIIJ....IIJJ..", "..............GHHwLHIIJ....JJ...", "..HI....GHHI..HHHHLIIIJJ........",
          ".GHIJ..GHHHIJ.HIHHIIIJJJ..GHI...", ".IIJJ..HHIHIIJIIIIIIJJJ..GHHIJ..", "..JJ...HIIIIJJJJJIIJJJJ..HHIIJJ.", "........JJIJJJ..JJJJJ....IIIJJ..", "...HHI....JJ..............JJJ...", "..GHHIJ.......HHI....GHI........", "..HIIJJ..HI..GHHIJ..GHHIJ...HI..", "...JJJ..HHIJ.IIIJJ..IIIJJ..HIIJ.", ".........JJ...JJJ....JJJ....JJ.."]
def rockfall(f):
    sh, a, d = {}, {}, {}
    if f < 2:
        P.spans(sh, (SMALL, BIG)[f]); P.patch(a, RING, 0, 0); P.patch(a, CRACK, 8, 11)
        for x, y, r in GRIT[f]: P.patch(a, r, x, y)
    elif f == 2:
        P.spans(sh, BIG); P.patch(d, BOULDER, 6, 6)
        for x, y, r in PUFF: P.patch(a, r, x, y)
        for q in d: a.pop(q, None)
    else:
        P.spans(sh, [(y, x0, x1, c) for y, x0, x1, c in BIG if y > 9]); P.patch(d, BROKEN, 0, 8)
    return [('shadow', sh), ('air', a), ('rock', d)]

PICTURES = {'rockfall': ((32, 32), rockfall, 4), 'prop_mine_cart': ((32, 24), mine_cart), 'prop_timber_prop': ((16, 48), timber_prop), 'prop_ore_heap': ((32, 16), ore_heap), 'prop_hook_lantern': ((16, 32), hook_lantern),
            'prop_winch': ((32, 32), winch), 'prop_arrow': ((32, 16), prop_arrow, 1, False), 'decal_chalk_arrow': ((64, 16), chalk_arrow, 1, False), 'runaway_cart': ((32, 24), runaway_cart, 4),
            'rail_spark': ((16, 16), rail_spark, 3, False), 'roof_settled': ((16, 16), roof_settled), 'collapsed_shaft': ((32, 32), collapsed_shaft, 3)}
