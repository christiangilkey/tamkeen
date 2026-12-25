# The great shaft (Echo mines' landmark, 80 x 80, footprint 5): the winding frame over the way down, its wheel, the
# ore bucket on its rope, lamps still lit, a ladder's head standing out of the dark. Typed by hand; letters: KEY in
# paint.py (Y T S R timber, dark to lit; J I H G F iron and stone; O L M lamplight).
import paint as P
R = P.run
WHEEL = (31, 2, [
    ".......GGGGG.......", ".....GGHHHHHII.....", "....GHHIhhhIHII....", "...GHIhhhThhhIII...", "..GHIhhhhThhhhIIJ..", ".GHIhhhhhShhhhhIJJ.", ".GHhThhhhShhhhVIJJ.",
    "GHIhhSThhShhTVhhIIJ", "GHhhhhSTSSTYhhhhIIJ", "GHhTTSSHGFHTTTTVIIJ", "GHhhhhTSHGTVhhhhIIJ", "HHIhhSThhShhTVhhIIJ", ".HIhThhhhThhhhVIJJ.",
    ".HHIhhhhhThhhhhIJJ.", "..HHIhhhhThhhhIJJ..", "...HIIhhhVhhhIJJ...", "....IIIhhhhhIJJ....", ".....IIIIJJJJJ.....", ".......JJJJJ......."])
AXLE = [(28, 12, ["RRS", "STT", "STY", "SSY", "STT", "STY", "STY", "TTY", "STY", "STY"]), (49, 12, ["RSS", "STT", "STY", "STY", "SST", "TTY", "STY", "TTY", "TYY", "TTY"])]   # the wheel's two bearers
# the legs: where each starts, row by row, from row 25 down
LEG_L = [28, 28, 27, 27, 27, 26, 26, 26, 25, 25, 25, 24, 24, 24, 23, 23, 23, 22, 22, 22, 21, 21, 21, 20, 20, 20, 19, 19, 19, 18, 18, 18, 17, 17, 17, 16, 16, 16, 15, 15, 15, 14, 14, 14, 13, 13, 13, 12, 12]
LEG_R = [47, 47, 48, 48, 48, 49, 49, 49, 50, 50, 50, 51, 51, 51, 52, 52, 52, 53, 53, 53, 54, 54, 54, 55, 55, 55, 56, 56, 56, 57, 57, 57, 58, 58, 58, 59, 59, 59, 60, 60, 60, 61, 61, 61, 62, 62, 62, 63, 63]
GRAIN_L = ["RSTTY", "RSTTY", "RTTTY", "SSTTY", "RSTTY", "RTSTY", "RSTYY", "STTTY", "RSTTY", "RSSTY", "RSTTT", "STTTY", "RSTTY"]
GRAIN_R = ["SSTTY", "STTYY", "STTTY", "STSTY", "TTTYY", "STTTY", "SSTTY", "STTYh", "STYTY", "STTTY", "TTTTY"]
FEET_SHADE = [(18, 50, ["h", "h"]), (17, 52, ["h", "h", "h"]), (18, 55, ["."]), (16, 57, [".h", ".h", "h."]), (17, 60, ["h"]), (16, 61, ["h", "h", "h"])]
TOPBEAM = (22, 21, [R("13RS9R2S8RS."), R("4SFG9ST5SFG8STTSS"), R("4SGI7STT6SGI6STT4Y"), R("5TY9TYY8TY6T3Y"), R("9Y3h14Yh8Y.")])
MIDBEAM = (18, 41, [R("9RS13RSS9RS7R."), R("3SFG8ST9STT8SFG6ST"), R("3TGI12TY11TGI9TYT"), R("13Yhh15Yh10Y.")])
KNEES = [(30, 26, ["ST.......", "RSTY.....", ".RSTY....", "..RSTY...", "...RST...", "....R...."]), (41, 26, [".......ST", ".....SSTY", "....SSTY.", "...SSTY..", "...STY...", "....Y...."])]
ROPE = (40, 21, ["QN", "NQ"] * 14)
BUCKET = (34, 48, ["....I.QN.I...", "...I.IHI..I..", "..I...N...J..", ".HGLGHwIGHLI.", "HGGHwLIHGIHIJ", "FGGGGHHHHIIIJ", "STTSTTYTTYYY.", "RSTTSTTTTYTY.", "GHHHHIIIIIJJ.", ".STTSTTYTTY..", ".STTTSTYTTY..", "..TTTTYYYY..."])
# the old boards round the way down are weathered grey-brown, so the frame in front of them stands out
PIT = (9, 50, [
    R("4.10Q2N14Q3N12Q4N9Q4."), R("3.8N2Z15N3Z10N5Z11N2h3."), R("3.12Z3h16Z2h10Z4h7Z2h3."), R("2.2N2Z52K2Z2h"),
    R("2.2N2Z5Zh6Zh4Zh7Zh5Zh6Zh5Zh7Z2Z2h"), R("2.2N2ZZN3Zh3ZN2Zh4Zh2ZNN3Zh5ZhNZ4ZhZZN2Zh5ZhZ2Z2h"), R("1.2QN2Z5Zh3ZhhZh4hhZZh3Zhh3ZhhhZhh3ZhZZ3hhhh3Zhh2Z2h"), R("1.2QN2Z5hh6hh4hh7hh5hh6hh5hh7h2Z2h"),
    R("1.2QN2Zhhhhhh3hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh2Z2h"), R("1.2QN2Z5hK6hK4hK7hK5hK6hK5hK7h2Z2h"), R("3QN2Z3hKKhh4KhhKKh5KhhK4hKKhhK4hhKKhhK4K4hhQNZh"), R("3QN2Z52K2NZh"),
    R("2QNN2Z52K2NZh"), R("3QN2Z52K2NZh"), R("3QN2Z52K2ZZh"), R("2QNN2Z52K2NZh"),
    R("8QN15Q2N11QN12Q3N9Q"), R("10N2Z14NZ13N3Z10NZ8N"), R("7Zh12Z3h16Z2h9Zh11Z"), R("20h3h24h2h13h"),
    R("1.9NZ13N2Z12NZ13N9Z1."), R("1.7Zh14Zh15Z2h12Z8h1."), R("1.18h2h21h3h16h1.")])
WARMTH = [(19, 54, ["QN.QNN", "NN.ZN."]), (53, 54, ["NQ.NQ.", "ZN.N.."]), (17, 66, ["ww.wRwwwR"]), (51, 66, ["RwwRww.ww"]), (21, 67, ["RR.QR"]), (53, 67, ["QR.R"])]     # the lamps' light on the boards
DEEP = [(36, 62, ["O"]), (39, 64, ["L"]), (44, 63, ["T"]), (45, 61, ["U"]), (37, 63, ["T"])]                                                                 # a lamp or two, a long way down
LADDER = (28, 45, ["RS.RT", "RS.RT", "RRSST", "STTTT", "RS.RT", "RT.ST", "RRSST", "STTTT", "RT.ST", "RT.ST", "RSSST", "STTTY", "ST.TY", "ST.TY", "STTTY", "TTYYY", "TY.Yh", "TY.Yh", "YYYhh", "Yh.hh", "hh.hh"])
LAMP = ["...I...", "...J...", "..IHI..", ".HGHIJ.", ".JLLOJ.", ".JLMLJ.", ".JMMLJ.", ".JLMOJ.", ".JOLOJ.", ".IHIIJ.", "..JJJ.."]
SIGN = (50, 29, ["QQQNQQQQQN", "QNNNNNNNNZ", "QNNNFNNNNZ", "NNNNFNNZNZ", "QNNNFNNNNZ", "QNFNFNFNNZ", "NNNFFFNNNZ", "QNNNFNNNZZ", "NZZZZZZZZZ"])     # the miners' chalk arrow: down
ORE_L = (2, 64, ["....HHI.......", "..GHHHIJ......", ".GHHwHHIIJ....", ".HHLLHIIJ.HI..", "GHHHHIIJJHHIJ.", "HHIHHIIJHHLwIJ", "HIIIIJJHHHHIIJ", "IIwIJJIIHIIIJJ", ".IIJJJIIIJJJJ."])
ORE_R = (66, 67, ["....HHI....", "...GHHIJJ..", "..HHHwIIJ..", ".GHHILLIJJ.", "HHHIIIIIJJJ", "HIIwIIJIIJJ", "IIIIIJJJJJ."])
SHADOW = [(72, 3, 79, '~'), (73, 3, 79, '~'), (74, 4, 79, '~'), (75, 6, 78, '~'), (76, 11, 74, '~'), (77, 20, 66, '~')]
def layers():
    sh, pit, fr, wh, ro, la, ore = ({} for _ in range(7))
    P.spans(sh, SHADOW)
    P.patch(pit, PIT[2], *PIT[:2])
    for x, y, r in WARMTH + DEEP: P.patch(pit, r, x, y)
    P.patch(pit, LADDER[2], *LADDER[:2])
    for x, y, r in AXLE: P.patch(fr, r, x, y)
    for x, y, r in KNEES: P.patch(fr, r, x, y)
    P.beam(fr, 25, LEG_L, GRAIN_L); P.beam(fr, 25, LEG_R, GRAIN_R)
    P.patch(fr, TOPBEAM[2], *TOPBEAM[:2]); P.patch(fr, MIDBEAM[2], *MIDBEAM[:2])
    P.patch(wh, WHEEL[2], *WHEEL[:2])
    P.patch(ro, ROPE[2], *ROPE[:2]); P.patch(ro, BUCKET[2], *BUCKET[:2])
    P.patch(la, LAMP, 21, 45); P.patch(la, LAMP, 49, 45); P.patch(la, SIGN[2], *SIGN[:2])
    P.patch(ore, ORE_L[2], *ORE_L[:2]); P.patch(ore, ORE_R[2], *ORE_R[:2])
    return [('shadow', sh), ('pit', pit), ('frame', fr), ('wheel', wh), ('rope_bucket', ro), ('lamps_sign', la), ('ore', ore)]
PICTURES = {'prop_great_shaft': ((80, 80), layers)}
if __name__ == '__main__':                                 # every row typed short must come out as wide as its neighbours
    for n in ('PIT', 'TOPBEAM', 'MIDBEAM', 'WHEEL', 'BUCKET', 'LADDER'): print(n, {len(r) for r in globals()[n][2]}, [len(r) for r in globals()[n][2]])
