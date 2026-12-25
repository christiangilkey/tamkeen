# The Archive's props, decals and effects. Letters: kit.py's PAL. Every piece is typed pixel by pixel.
PIECES = {
 'stack1': ["", "......00000.....", ".....0nmmlk0....", ".....0jijih0....", "....0kkkkkk00...", "...0RRrRrrrq0...", "...0jjijjiih0...", "..00qqqqqqq00...", "..0TTvTTTtt0....",
            "..0jijjijih0....", "..0ttttttttt0...", ".0feefeeddcc0...", ".0jjijjijiih0...", ".0ccbcccbbbb0ss.", "..0000000000sss.", "...ssssssssss..."],
 'stack2': ["", "", "", "", ".........0000...", "..000000077jj0..", ".077j7j0j7jjji0.", ".0j333jh033333i0", ".0j7jjjh0jjj7ji0", ".00RrrRr0rRrrq0.", "..0CCDCCCCCBBB0.",
            "..0jjijijjjiih0.", "..0BBBBBBBBAAA0s", "...00000000000ss", ".jj7jsssssssss..", "..hjjh.sss......"],
 'stack3': ["", "....00..........", "...0fd0..00.....", "...0fe000ml0....", "..0Rfec0mmlk0...", "..0Rrec0yymk0...", "..0yyec0mmlk0...", "..0Rrfc0mm0000..", "..0Rrec0m065550.",
            "..0Rryy06vUuT40.", "..0yyec06U7uT40.", "..0Rrec06UuTT40.", "..0qrdb0kujjh40.", "..0qqcb00k54430.", "...000000000000s", "....sssssssssss."],
 'wjar': [".....000000.....", "....0ijihhb0....", "....0hihhbb0....", "....0yfyfed0....", "....06555440....", "...0065554400...", "..065mmllkk430..", ".065mmmlllkk430.",
          ".06mnmmmmllkk40.", "065nnmmmmmllk430", "06mn7mmmmmmlkk40", "06mn7mmmmmmllk40", "06mnmmmmmmmllk40", "06mmmmmmmmmmlk40", "06mmmmmmmmmllk40", "06mmmmmmmmmllk40",
          "06mmmmmmmmmlkk40", "06mmmmmmmmllkk40", "06mlmmmmmmllkk40", "06mjj7jjjjiihk40", "06mj33j333jihk40", "065ljjjjjjiihk30", ".065lllllkkk430.", ".0055lllkk44300.",
          "..000555444000ss", "....ssssssssss.."],
 'wglow': ["..n..", "n...n", ".....", "n...n", "..n.."],
 # ---- the library steps: a tall pair of steps on brass castors, a book forgotten near the top
 'ladder': [
  "", "", "....0000000.....", "...0ffefeec0....", "...0edddcdb0....", "...0f00000d00...", "...0e0RRq0d0a0..", "...0e0jjh0c0a0..", "...0fffefed0a0..", "...0eccbccc0b0..",
  "...0e0aaa0d00a0.", "...0f0.0a0d0.a0.", "...0e0.0b0c0.a0.", "..0fd0.0a0fd0b0.", "..0ed0.0a0ec0a0.", "..0ffefeefec0a0.", "..0edccdccdb0b0.", "..0ed0aaa0ec0a0.", "..0fd0..0afd0.a0", "..0ed0..0bec0.a0",
  "..0ed0..0aec0.b0", "..0fd0..0afc0.a0", ".0ffeefeeffeb0a0", ".0edcdccddccb0a0", ".0ed00aaaa0ec0b0", ".0fd0....0bfd0a0", ".0ed0....0aec0a0", ".0ed0....0aec0a0", ".0fd0....0bfc0b0", ".0fefefeefefd0a0",
  ".0eccdccdccdb0a0", ".0ed0aaaaa0ec0a0", "0fed0.....0fed0b", "0eec0.....0eec0a", "0edc0.....0edb0a", "0fed0.....0fec0a", "0ffefeefefeffd0b", "0edccdccdccdcb0a", "0edc0aaaaa0edb0a", "0fed0.....0fec0a",
  "0edc0.....0edc0a", "0edc0.....0edb00", "0dcb0.....0dcb0.", "0dcb0.....0dcb0s", "00y00ss..s00y00s", "0fyd0ssssss0fyd0", ".0c0ssssssss0c0s", "..ssssssssssss.."],
 # ---- a quill as tall as a Muffle and a half, standing where it was dropped, its nib sunk in the ink
 'quill': [
  "", "...........00...", "..........0770..", ".........077n0..", "........0777n0..", ".......0776nn0..", ".......077n6m0..", "......0776n6m0..", "......077n66m0..", ".....07776nmm0..",
  ".....0776n6nm0..", "....0777n66m0...", "....0776nn6m0...", "....077n66nm0...", "...07776n6mm0...", "...0776n66nm0...", "...077n6n6m0....", "...0776n66m0....", "..07776n6nm0....", "..0776n66mm0....",
  "..077n66nm00....", "..0776n6nmm0....", "..07n66n6m0.....", "..0776n66ml0....", ".07776n6nm0.....", ".0776n66mml0....", ".077n6n6ml0.....", ".0776n66ml0.....", ".07n66nmm0......", ".0776n6ml00.....",
  ".0776n6mml0.....", ".077n66ml0......", ".0706n6ml0......", "..0n66mm0.......", "..076n6ml0......", "..06n6ml0.......", "..0m66m0........", "...0n6ml0.......", "...0m6m0........", "...006l0........",
  "....0j0.........", "....0ji0........", "....0ji0........", "....0ji0........", "....0ji0........", "....0jih0.......", "....0jih0.......", "....0jih0.......", "....0jih0.......", "....0iih0.......",
  "....0iih0.......", ".....0ih0.......", ".....0ih0.......", "....0yfed0......", "....0fedc0......", "....0ed0b0......", "....0ed0b0......", ".....0db0.......", "..000Adb00000...", ".0AAB0c0AAAAA00.",
  "0ABB4BA0AABBAAA0", "0AAABAAAAAAAAA00", ".000AAAAAA0000ss", "....000000ssss.."],
 # ---- the clock that ticks in the silence: a crooked hood, a pale face with no numbers, the pendulum swinging in its case
 'clock': [
  ".......00.......", "......0yf0......", "..00.0ffed0.00..", ".0ed0feddcb0db0.", ".0feffeeeeddcb0.", ".00ccbcccbcbb00.", "..0feddddddcb0..", "..0ed000000cb0..", "..0d0j7jjji0b0..", "..0d07j7jjji0b0.",
  "..0c0jj3jj3i0b0.", "..0d0j7j3jji0a0.", "..0d0jjj3j3h0b0.", "..0c0ijj3jih0a0.", "..0cb0ijjih0ba0.", "..0dcb00000bba0.", "..0feedeeddccb0.", "..00cbbcbbbab00.", "...0edccccbb0...", "...0d000000b0...",
  "...0d0a00a0b0...", "...0c0a00a0b0...", "...0d0a00a0a0...", "...0d0a00a0b0...", "...0c0a00a0b0...", "...0d0a00a0a0...", "...0d0a00a0b0...", "...0c0a00a0b0...", "...0d0a00a0b0...", "...0d0a00a0a0...",
  "...0c0a00a0b0...", "...0d0a00a0b0...", "...0d0aaaa0b0...", "...0c000000a0...", "...0dcccbbba0...", "..0feedeedccb0..", "..0eddcddccbb0..", "..0dc00000cba0..", "..0dc0cbb0cba0..", "..0cb0bba0bba0..",
  "..0dc00000cba0..", "..0ccbccbbbba0..", ".0feedeeddccbb0.", ".0dccbccbbcbba0.", ".0b000000000ba0s", "..0ssssssssss0ss", "..ssssssssssss..", ""],
 'pend1': ["..d...", "..y...", ".d....", ".y....", ".d....", ".y....", "yYy...", "yfyd..", ".yd..."], 'pend2': ["...d..", "...y..", "....d.", "....y.", "....d.", "....y.", "...yYy", "...yfd", "....d."],
 # ---- the Collector's own desk: near-black wood with gold on its edges, everything on it squared off and labelled
 'cdesk': [
  "..{0:44}..", ".0yffyfyffyfyyffyfyfyffyfyfyyfyffyfyffyfyyfyd0.", "0kklkkklkkkklkkkklkkklkkkkklkkklkkkklkkkklkkkk00", "0kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkaa0", "0klkkkklkkkkklkkkkkkklkkkkkkkklkkkkklkkkkklkaa00",
  "0kkkkkkkkklkkkkkkkkkkkkkkklkkkkkkkkkkkklkkkkaaa0", "0yfeyefyedyfeyefyeyfedyfeyefyedyfeyedyfeyefyedc0", "0aa0aaa0aaaa0aaa0aa0aaaaa0aaa0aa0aaaa0aaa0aaaa00", "00{0:44}00", ".0kaakaaakaaak0kaaakaakaaakaaaka0kaakaaakaakaa0.",
  ".0adfdfdfdfdca0kakkkkkkkkkkkkkaka0adfdfdfdfdca0.", ".0ad00a0000aca0akk0a00a000a00kkaa0ad0a000a00ca0.", ".0ac0jjj7j0aca0kak0a0mlk0a0a0kaka0ac0j7jjj0aca0.", ".0ad033333haba0akk00mn7mk0000kkaa0ad033333haba0.",
  ".0ac0ijjji0aca0kak0a0mlk0a0a0kaka0ac0ijjji0aca0.", ".0ad00a0yf0aca0kakkkkkkkkkkkkkaka0ad0a0yf0a0ca0.", ".0adcbcbcbcbca0akaakaakaakaakaaka0adcbcbcbcbca0.", ".0kaaaakaaaaka0k00000000000000aka0kaaaakaaaaka0.",
  ".0adfdfdfdfdca0a0............0aaa0adfdfdfdfdca0.", ".0ac0a00yf00ba0a0............0aka0ac0a0yf000ba0.", ".0adcbcbcbcbca0k0............0aaa0adcbcbcbcbca0.", ".0yfdyfdyfdyfc00..............00yfdyfdyfdyfdyc0.",
  ".00000000000000ssssssssssssssssss000000000000000", "...sssssssssssssssssssssssssssssssssssssssssssss"],
 'ledger': ["...0000000000000...", "..077j77j0j77jj7i0.", ".0j3333jji0j3333jjh0", ".0jjjjjji0jjjjjjjih0", "0jj333jji0jj3333jih0", "0jjjjjjjh0ijjjjjiih0", "0rrRrrrrq0qrrrrrrrq0"],
 'seal': [".rR.", "rRpr", "qrrq"], 'tag': [".jjj.", "j333j", "jjjji"],
 # ---- crumbs of ink an Index mite leaves, and half a label (never a real letter on them)
 'crumb1': ["", "", "....0...........", "...0A0....0.....", "....0....0a.....", "..............0.", ".......0........", "......0AA0......", ".......00.....a.", "..a.............", ".............0..", "....0a......0A0.", ".....0.......0..", ".........a......"],
 'crumb2': ["", ".........0......", "...a....0A0.....", "..0......0......", "................", ".............a..", "....00.......0..", "...0AB0.........", "....00..a.......", ".........0......", "..0.............", ".0A0.......00...", "..0.......0Aa...", "...........0....", "......a........."],
 'crumb3': ["", "", "............0...", "..0a.......0A...", "...0........0...", "................", "......a...0.....", ".....0A0........", "....0ABA0....a..", ".....0A0........", "..a...0.....0...", "...........a0...", "....0...........", "...0a....a......"],
 'crumb4': ["", "...0............", "..0A0.....a.....", "...0............", ".........00.....", "........0A0..a..", "..a......0......", "................", "....a........0..", "............0A0.", ".0.....0.....0..", ".......a0.......", "...a............", "..........0....."],
 'label1': ["", "", "", "....0000000.....", "...0j7jjj7j00...", "...033333333i0..", "...0jjjjjjj0....", "...0333333ji0...", "...0jjjjjj0.....", "...0ijijii0.....", "....0000000s....", ".....sssss......"],
 'label2': ["", "", "", "", "......0..000....", ".....0j00jj70...", "...00jj7jjjji0..", "....033333333i0.", "...0jjjjjjjjh0..", "....0j333333i0..", "...0jiijijiih0..", "....000000000s..", "......sssssss..."],
 'label3': ["", "", "", "...00000........", "..0jj7jj00......", "..03333333i0....", "..0jjjjjj0......", "...033333i0.....", "....0iij0...00..", ".....000...0ji0.", "......ss..033h0.", "..........0ji0..", "...........00s.."],
 'label4': ["", "", ".......000......", ".....00j7j0.....", "....0jjj3330....", "...0j7333jj0....", "...0333jj3i0....", "....0jj333h0....", "....0i33jh0.....", ".....0iih0s.....", "......000ss.....", "....r...........", "...rRq..........", "....q..........."],
 # ---- a sparkle off a word jar
 'spark1': ["", "", "", "...m....", "", "", ""], 'spark2': ["", "", "...n....", "..n7n...", "...n....", ""], 'spark3': ["...m....", "", "...7....", ".m777m..", "...7....", "", "...m...."], 'spark4': ["", "...m....", "", ".m.n.m..", "", "...m...."],
 'inkpot': ["......7", ".....76", "....7n.", "...j7..", "..0i00.", ".045310", "0BA4A10", ".00000."],
 'lampjar': ["..000..", ".0hb0..", ".0550..", "06nm40.", "0n7ml40", "0mnlk40", ".06440.", "0yffdc0", ".00000."],
 # ---- the crest of an ink wave: how it is cut through, back to front (kinds a to f), and for each of its 56 rows which cut
 # and how far it leans; the same list a quarter further on makes the next frame, so the swell runs along the crest
 'cut_a': ["0A0AA0AkBklmn0"], 'cut_b': ["A0AA0AkkBlmmn0"], 'cut_c': ["0AA0AAkkllm7n0"], 'cut_d': ["AA0A0kBkklmn70"], 'cut_e': ["0A0AA0kklBlmm0"], 'cut_f': ["A0A0AAkkklmmn0"],
 'back': ["0A0"], 'drop': ["A"], 'drops': ["0", "k"], 'blob': [".0.", "0m0", ".0."],
 # ---- books tipping off a shelf and landing in a heap
 'fall1': ["", ".00.............", "0RR00...........", "0rRRr00.........", "0qyrRRr0........", ".0qryRRj0.......", "..0qqrjji0......", "...00qjih0......", ".....0000.00....", ".........0Tt0...", "........0vTtt0..",
           ".......0TTvj0...", "........0Tji0...", ".........000....", "", ""],
 'fall2': ["", "", ".......000......", "......0RRr00....", ".....0RyRRrr0...", "....0jRRyrrq0...", "...0jijRrrq0....", "...0hjijrq0.....", "....0hhj00..00..", ".....000..00TT0.", ".........0TvTt0.",
           ".........0jTvt0.", "..........0ji00.", "...........00...", "", ""],
 'fall3': ["", "", "", "", "....00....00....", "..00j70..07j00..", ".0j7jj700jj7jj0.", "0j3333jjjj333ji0", ".0jjjjjijjjjih0.", "..00rRrrqrrr00..", "....00000000....", "............0...", "..........0TTt0.",
           ".........0jjit0.", ".....sssss0000..", "...ssssssssss..."],
 'fall4': ["", "", "", "", "", "........000.....", "......00j7j00...", ".....0j333jji0..", "..0000jjjjiih0..", ".0RRRr0rrrrq000.", "0RyRrrr0000TTvt0", "0jjijjih0TvTTtt0", "0rrqrqqq0jjijih0", ".00000000ttttt0s", "..sssssss00000ss",
           "....ssssssss...."],
}
W4 = [(0, 0), (0, -1), (0, -2), (0, -1)]
def jar(k):
    dx, dy = W4[k]
    return [('wjar', 0, 5), ('@10', 4 + dx, 16 + dy, {'#': '7' if k % 2 == 0 else 'n'})]
FX = ('jar_dust', 'ink_wave', 'falling_books')
CREST = ('a0 b0 c1 a1 d1 f2 c2 d2 b2 e1 a1 f1 c0 b0 e0 a-1 f-1 d-1 b-2 e-2 a-2 f-1 c-1 b0 d0 a0 e1 f1 '
         'c1 a2 b2 d2 e1 f1 a1 c0 b0 e0 f0 a-1 d-1 b-1 c-2 e-2 f-2 a-2 b-1 d-1 c0 e0 a0 f1 b1 d1 e1 c0').split()
SPRAY = [[('blob', 13, 8), ('drop', 14, 21), ('drops', 13, 37), ('drop', 15, 48)], [('drop', 14, 5), ('blob', 13, 23), ('drops', 14, 41), ('drop', 13, 52)],
         [('drops', 14, 11), ('drop', 13, 27), ('blob', 13, 38), ('drop', 15, 50)], [('drop', 15, 9), ('drops', 13, 24), ('drop', 14, 35), ('blob', 13, 51)]]
def wave(k):
    out = []
    for y in range(56):
        c = CREST[(y + 14 * k) % 56]; out += [('back', 0, y), ('cut_' + c[0], int(c[1:]) - 1, y)]
    return out + SPRAY[k]
PICTURES = {
 'prop_book_stack': ((16, 16), [[('stack1', 0, 0)], [('stack2', 0, 0)], [('stack3', 0, 0)]]),
 'prop_word_jar': ((16, 32), [jar(k) for k in range(4)]),
 'prop_ladder': ((16, 48), [[('ladder', 0, 0)]]),
 'prop_giant_quill': ((16, 64), [[('quill', 0, 0)]]),
 'prop_tall_clock': ((16, 48), [[('clock', 0, 0), ('pend1', 4, 21)], [('clock', 0, 0), ('pend2', 5, 21)]]),
 'prop_collector_desk': ((48, 32), [[('cdesk', 0, 8), ('ledger', 13, 5), ('inkpot', 34, 2), ('lampjar', 4, 1), ('seal', 40, 9)]]),
 'decal_ink_crumbs': ((16, 16), [[('crumb%d' % k, 0, 0)] for k in (1, 2, 3, 4)]),
 'decal_half_label': ((16, 16), [[('label%d' % k, 0, 0)] for k in (1, 2, 3, 4)]),
 'ink_wave': ((16, 56), [wave(k) for k in range(4)]),
 'falling_books': ((16, 16), [[('fall%d' % k, 0, 0)] for k in (1, 2, 3, 4)]),
 'jar_dust': ((8, 8), [[('spark%d' % k, 0, 0)] for k in (1, 2, 3, 4)]),
}
