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

# the same cart from its end, for rolling up and down the screen: its wheels stand on the two rails (columns 11 12 and 19 20)
END_LOADS = [["......HHI...HI....", "....GHHHIJ.GHHI...", "..GHHwHHIJGHHwIIJ.", ".GHHHLLHIHHHLLHIIJ", "HHIHHHIIJHHIHHIIJJ"], ["............HI....", ".....HHI...GHHI...", "..GHHHHIIJGHHwIIJ.", ".GHHHwLHIHHHLLHIIJ", "HHIHHHIIJHHIHHIIJJ"],
         ["....H........H....", ".....GHI..GHHI....", "..GHHwHHIJGHwHIIJ.", ".GHHHLLHIHHHLHHIIJ", "HHIHHHIIJHHIHHIIJJ"], ["......HI..........", "....GHHHIJ.GHHI...", "..GHHwHHIJGHHHIIJ.", ".GHHHLHHIHHHwLHIIJ", "HHIHHHIIJHHIHHIIJJ"]]
END_BODY = ["GGGGGFGGGGGGGFGGGGHI", "HHHIHHHHHHHHHHIHHHIJ", ".RSGHSSSTSSSTSSGHTY.", ".RTHITSTTTTTTTTHITY.", ".SSHITTTSTTTTSTHITY.", ".YYHIYYYYYYYYYYHIYh.", "..RGHSSTSSSSTSSGHY..", "..SHITTTTTSTTTTHIY..", "..THITSTTTTTTSTHIY..", "..YHIYYYYYYYYYYHIh..", "...HHIIHHHHHHIIHIJ..", "....JJJJHIIJJJJJJ..."]
END_WHEEL = [["GHI", "HHJ", "GHI", "HIJ", "IIJ", ".J."], ["HHI", "GHI", "HHJ", "GHI", "IIJ", ".J."], ["GHI", "HIJ", "GHI", "HHJ", "HIJ", ".J."], ["HIJ", "GHI", "HIJ", "GHI", "HIJ", ".J."]]
END_SPARKS = [[(8, 20, ["w", "L"]), (23, 19, ["O"]), (14, 21, ["L"])], [(9, 21, ["M"]), (22, 20, [".w", "L."]), (17, 22, ["O"])], [(7, 21, ["L"]), (23, 21, ["wM"]), (15, 20, ["w"])], [(8, 19, ["O", "w"]), (22, 21, ["L"]), (24, 19, ["w"])]]
def runaway_cart_v(f):
    sh, d, g = {}, {}, {}; P.spans(sh, [(19, 5, 27, '~'), (20, 5, 27, '~'), (21, 6, 27, '~'), (22, 8, 25, '~')])
    P.patch(d, END_LOADS[f], 7, 1); P.patch(d, END_BODY, 6, 6); P.patch(d, END_WHEEL[f], 10, 16); P.patch(d, END_WHEEL[f], 19, 16)
    for x, y, r in END_SPARKS[f]: P.patch(g, r, x, y)
    for q in d: g.pop(q, None)
    return [('shadow', sh), ('cart', d), ('air', g)]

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

# ---- the rails glowing before a cart: a strip 40 px across the line (rows 0 to 39), 16 along it. The two hot rails lie on
# the rails of the ground (rows 15 16 and 23 24); an amber haze and a broken bright edge show all the ground a cart hits
HAZE = [(y, 0, 15, '@') for y in range(2, 38)]
EDGE = [["wwwwww..RRRRRR..", "RRRRRR..SSSSSS.."], ["wwwww..RRRRRR..w", "RRRRR..SSSSSS..R"], ["wwww..RRRRRR..ww", "RRRR..SSSSSS..RR"]]
HOT = [["MMWWMMLLMMMWWMML", "LLwwLLLwLLLLwLLL"], ["LMMMWWMMLLMMMWWM", "wLLLLwLLLwLLLLwL"], ["WMMLLMMWWMMLMMMW", "wLLwLLLLwLLLLLLw"]]
OVER = [["................", "...w........w...", "................", "........L.......", "..L..........O..", ".......M........", "...O.......L....", "....L.....L.....", ".....M...M...L..", ".L....L.LM..L...", "..M...MMM..M...."],
        ["................", "........w.......", "..O.............", "............L...", ".....L..........", "...........M...O", ".L.......L......", "..M.....L...L...", "...L...M...M....", "....M.LM..L..L..", "..L..MMM.M..M..."],
        ["................", ".....O.......w..", "................", ".w.......L......", "..............L.", "...L......M.....", "....L......L..O.", ".....M....L.....", "L.....L..M...L..", ".M..L.M.LM..M...", "..M..MMMM..M...."]]
UNDER = [["..M...MMM..M....", ".L....L.LM..L...", ".....M...M......", "....L.....L..O..", "...O.......L....", "................", "..L....M........", "............L...", ".......w........", "..w.............", "................"],
         ["..L..MMM.M..M...", "....M.LM..L.....", "...L...M...M....", "O.......L...L...", ".........L......", "...M............", "..........O.....", ".....w..........", ".............L..", "................", "................"],
         ["..M..MMMM..M....", ".M....M.LM..M...", "......L..M......", ".O...M....L.....", "...........L....", "...L............", "..............O.", "........L.......", "..w.............", "...........w....", "................"]]
MID = [["..w....L....w...", ".....M....L.....", "...L...ww.....L.", ".......ww..M....", "..M..L.....L....", "....w....L...w.."], ["....L....w....L.", ".M.......L......", "......ww....M...", "...L..ww........", ".......M..L..w..", "..w..L......M..."], [".L....w.....L...", "....M......w....", ".w.......ww...M.", ".....L...ww.....", "..M.....L....L..", ".....w....M....."]]
def rail_spark(f):
    d, g = {}, {}; P.spans(d, HAZE); P.patch(d, EDGE[f], 0, 0); P.patch(d, EDGE[f][::-1], 0, 38)
    P.patch(g, OVER[f], 0, 4); P.patch(g, HOT[f], 0, 15); P.patch(g, MID[f], 0, 17); P.patch(g, HOT[f], 0, 23); P.patch(g, UNDER[f], 0, 25)
    return [('haze', d), ('sparks', g)]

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

# ---- rock coming down, 48 across: the ring marks all the ground that hurts (it fills the picture to its edges), dust
# sifts down inside it, the shadow grows dark in the dust; then the rock, then rubble. Rows are typed to the middle; the
# lower half and the right half are the same rows turned over
RING_ROWS = [(0, 19, 23, 'w'), (1, 16, 23, 'w'), (2, 13, 18, 'w'), (3, 12, 15, 'R'), (4, 10, 13, 'R'), (5, 9, 11, 'w'), (6, 8, 10, 'w'), (7, 7, 8, 'R'), (8, 6, 7, 'R'), (9, 5, 6, 'w'), (10, 4, 6, 'w'), (11, 4, 5, 'w'), (12, 3, 4, 'R'), (13, 2, 4, 'R'), (14, 2, 3, 'w'), (15, 2, 3, 'w'), (16, 1, 2, 'w'), (17, 1, 2, 'R'), (18, 1, 2, 'R'), (19, 0, 1, 'w'), (20, 0, 1, 'w'), (21, 0, 1, 'w'), (22, 0, 1, 'R'), (23, 0, 1, 'R')]
DUST_ROWS = [(2, 19), (3, 16), (4, 14), (5, 12), (6, 11), (7, 9), (8, 8), (9, 7), (10, 7), (11, 6), (12, 5), (13, 5), (14, 4), (15, 4), (16, 3), (17, 3), (18, 3), (19, 2), (20, 2), (21, 2), (22, 2), (23, 2)]
SMALL = [(13, 20), (14, 18), (15, 16), (16, 15), (17, 15), (18, 14), (19, 14), (20, 13), (21, 13), (22, 13), (23, 13)]
BIG = [(5, 19), (6, 16), (7, 14), (8, 13), (9, 11), (10, 10), (11, 9), (12, 9), (13, 8), (14, 7), (15, 7), (16, 6), (17, 6), (18, 6), (19, 5), (20, 5), (21, 5), (22, 5), (23, 5)]
def halves(d, rows, ch=None):
    for r in rows:
        y, x0, x1, c = r if len(r) == 4 else (r[0], r[1], 23, ch)
        for yy in (y, 47 - y): P.spans(d, [(yy, x0, x1, c), (yy, 47 - x1, 47 - x0, c)])
CRACKS_R = [(12, 9, ["K.....", ".KK...", "..KKJ.", "...KKK"]), (31, 8, ["...K", "..KK", ".KK.", "KKJ."]), (9, 34, ["...KK", ".KKJ.", "KK...", "K...."]), (33, 33, ["KK...", ".JKK.", "...KK"]), (23, 4, ["K.", "KK", ".K", "KK", "K."]), (4, 23, ["KKK..", "..KKK"])]
GRIT = [[(14, 6, ["Q", ".", "u"]), (33, 9, ["G", ".", "Q"]), (22, 3, ["u"]), (7, 19, ["Q", "u"]), (39, 21, ["G"]), (28, 40, ["Q"]), (12, 37, ["u"]), (36, 34, ["Q"]), (19, 41, ["G"])], [(17, 8, ["Q", "u"]), (30, 5, ["G", ".", "Q"]), (6, 27, ["Q"]), (41, 25, ["u", "Q"]), (24, 42, ["G"]), (35, 37, ["Q", "u"]), (11, 14, ["G", "Q"]), (37, 14, ["u"]), (15, 39, ["Q"])]]
BOULDER = ["..........GGFGGHH...........", ".......GGGFGHHHHHHII........", ".....GGFGHHHHHHIHHHIII......", "....GFGHHHHHHIIHHHHHIIIJ....", "...GGHHHHHGHHIJJHHHHHIIIJ...", "..GFHHHHGHHHIIJIHHHHHHIIIJ..", ".GGHHHHHHHHIIJIHHHHIHHHIIJ..", ".GHHHHHHHHIIJJIHHHIIHHHHIIJ.",
           "GGHHIHHHHIIJIHHHHHHIJHHHHIIJ", "GHHIJIHHIIJIHHHHLHHHIJIHHIIJ", "GHHHIJIIIJIHHHHwLwHHHIIIIIJJ", "HHHHHIJJJIHHHHHHwHHIHHIIHIIJ", "HHIHHHIJJIHHHIHHHHHHIHHIIIJJ", "HHHHHHHIIJIHHHIIHHHHHHHIIIJJ", "HHHwHHHHIIJIIHHHIIHHHHIIIIJJ", "IHwLLHHHHIIJJIIHHIIIIIIHIIJJ",
           "IHHwHHHIHHIIIJJIIIIIIIIIIJJ.", ".IHHHHHHHHIIIIJJJIIIHIIIJJJ.", ".IIHHIHHHIIIIIIIJJJIIIIJJJ..", "..IIHHHIIIJIIIIIIIJJJJJJJ...", "...JIIIIIIIJJIIIIIIJJJJJ....", "....JJIIIIIIJJJIIJJJJJJ.....", "......JJJIIIIJJJJJJJJ.......", ".........JJJJJJJJJJ........."]
PUFF = [(1, 29, ["..QN..", ".QuQQN", "QuuQQN", ".QQNN."]), (40, 28, [".NQ...", "NQuQN.", "NQQuQN", ".NNQN."]), (5, 36, ["..QQN..", ".QuuQQN", "..NQNN."]), (35, 37, [".NQQN.", "QQuQQN", ".NNNN."]), (2, 18, ["G", ".", "H"]), (44, 16, ["H", ".", "G"]), (19, 40, ["QQuQQuQN..", ".NQNNQNNN."]), (7, 8, ["H.", "GI"]), (38, 7, ["GI", ".J"]), (3, 24, ["QN", "NQ"]), (43, 23, ["QN", "N."])]
STRAY = [(2, 20, ["GHI", "IIJ"]), (6, 12, [".GH.", "HHIJ", ".IJ."]), (14, 7, ["GHI", "HIJ"]), (28, 6, [".HHI", "GHIJ", ".IJ."]), (37, 11, ["GHI.", "HHIJ", ".JJ."]), (43, 20, ["HI", "IJ"]), (10, 41, ["GHI", "IIJ"]), (22, 42, [".GHI", "HHIJ"]), (36, 40, ["GHI", ".IJ"]), (3, 33, ["HI", "IJ"])]
BROKEN = ["................................", "............GHI.................", "...........GHHIJ.....HI.........", ".....HHI...HHIIJJ...GHIJ........", "....GHHIJ..IIIJJ....HIJJ...HI...", "....HHLIJJ..JJJ..GHI.JJ...GHIJ..", ".....IIJJ.....GGHHHIIJ....IIJJ..", "..............GHHwLHIIJ....JJ...", "..HI....GHHI..HHHHLIIIJJ........",
          ".GHIJ..GHHHIJ.HIHHIIIJJJ..GHI...", ".IIJJ..HHIHIIJIIIIIIJJJ..GHHIJ..", "..JJ...HIIIIJJJJJIIJJJJ..HHIIJJ.", "........JJIJJJ..JJJJJ....IIIJJ..", "...HHI....JJ..............JJJ...", "..GHHIJ.......HHI....GHI........", "..HIIJJ..HI..GHHIJ..GHHIJ...HI..", "...JJJ..HHIJ.IIIJJ..IIIJJ..HIIJ.", ".........JJ...JJJ....JJJ....JJ.."]
def rockfall(f):
    sh, a, d = {}, {}, {}
    if f < 2:
        halves(sh, DUST_ROWS, '0')
        for x, y, r in CRACKS_R: P.patch(sh, r, x, y)
        halves(sh, (SMALL, BIG)[f], '!'); halves(a, RING_ROWS)
        for x, y, r in GRIT[f]: P.patch(a, r, x, y)
    elif f == 2:
        halves(sh, BIG, '~'); P.patch(d, BOULDER, 10, 9)
        for x, y, r in PUFF: P.patch(a, r, x, y)
        for q in d: a.pop(q, None)
    else:
        halves(sh, SMALL, '~'); P.patch(d, BROKEN, 8, 18)
        for x, y, r in STRAY: P.patch(d, r, x, y)
    return [('shadow', sh), ('air', a), ('rock', d)]

PICTURES = {'rockfall': ((48, 48), rockfall, 4), 'runaway_cart_v': ((32, 24), runaway_cart_v, 4), 'prop_mine_cart': ((32, 24), mine_cart), 'prop_timber_prop': ((16, 48), timber_prop), 'prop_ore_heap': ((32, 16), ore_heap), 'prop_hook_lantern': ((16, 32), hook_lantern),
            'prop_winch': ((32, 32), winch), 'prop_arrow': ((32, 16), prop_arrow, 1, False), 'decal_chalk_arrow': ((64, 16), chalk_arrow, 1, False), 'runaway_cart': ((32, 24), runaway_cart, 4),
            'rail_spark': ((16, 40), rail_spark, 3, False), 'roof_settled': ((16, 16), roof_settled), 'collapsed_shaft': ((32, 32), collapsed_shaft, 3)}
