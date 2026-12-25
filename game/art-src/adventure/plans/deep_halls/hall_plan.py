# The reading hall of jars, the Archive's landmark, 112x96. Warm wood, paper and violet jar light. Letters: kit.py's PAL.
PIECES = {
 # ---- nine shelves' worth of books and jars, each typed, 28 x 10
 'b1': ["aaaaaaaaaaaaaaaaaajihaaaaaaa", "aaamlkaaaaaaaaaecbjihaaaaaaa", "RrqmlkaaaTtaaaaecbjihRrqaacb", "RrqmlkfedTtaaaaecbjihRrqBAcb",
        "yyymlkfedTtalkkecbjihyyyBAcb", "RrqnmlfedTtalkkyyyjihRrqBAcb", "RrqmlkyyyTtalkkecbjihRrqyyeb", "RrqmlkfedvTalkkecbrrrRrqBAcb",
        "yyymlkfedTtayyyecbjihyyyBAcb", "qqqkkkcccttakkkbbbhhhqqqAAbb"],
 'b2': ["aaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaajjiaaaaaaaaaaaaaaaaaamlaa", "ecbjjiaaaaaaaaaaaaaaTTtamlaa", "ecbjjiRqaaaaaaaaaaaaTTtamlkd",
        "yybjjiRqBAaaaaaaaaaaTTtamlkd", "ecbrriRqBAaaaaajjjjjTTtayyyd", "ecbjjiRyBAaaaajjihhhvvtamlkd", "ecbjjiRqBAaadcccccccTTtamlkd",
        "yybrriRqyAaaRrrrrrrqTTtamlkd", "bbbhhhqqAAaaqqqqqqqqtttakkkc"],
 'b3': ["aaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaafedaaaaaaaaaaaaa", "lkkaaaRrqaaafedaaaaaaaaajiaa", "lkkaaaRrqBBAfedaaaaaaRqajicb",
        "lkkfedRrqBBAyyyaaaaaRrqajicb", "yykfedyyyBBAfedaaaaRrqaayyeb", "lkkyyyRrqyyAfedaaaRrqaaajicb", "lkkfedRrqBBAfedaaRrqaaaajicb",
        "yykfedyyyBBAyyyaRrqaaaaajicb", "kkkcccqqqAAAcccaqqaaaaaahhbb"],
 'b4': ["aaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaTTtaaaaaaa", "aaaaaaaaaaaaaaaaaaTTtecbaaaa", "aaaaaaaaaaaaaaaRrqTTtecbmlaa",
        "aaaaaaaaajjiiaaRrqvvtyybmlji", "aaajjjjjihhhhaaRrqTTtecbmlji", "aajihhhhdcccccaRyqTTtecbyyji", "alllkkkkRrrrrqaRrqTTtecbmlrr",
        "ammlllkkdddcccaRrqvvtyybmlji", "akkkkkkkqqqqqqaqqqtttbbbkkhh"],
 'b5': ["aaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaecbaaaaaaaaaaaaaaaaaalkaa", "aaaecbRrqaaaaaaaaaaajjiaklka", "TTtecbRrqmlaaaaaaaaajjiaalka",
        "TTtyybRrqmlfeaaaaaaajjiaaklk", "vvtecbyyqmlfeaaaaaaarriaaalk", "TTtecbRrqyyfeajjjjjajjiaaakl", "TTtecbRrqmlyyjihhhhhjjiaaaal",
        "vvtyybyyqmlfedcccccarriaaaak", "tttbbbqqqkkccaqqqqaahhhaaaaa"],
 # a jar with a word asleep in it (lit in one colour, recoloured for the others), and a smaller squat one
 'jar': ["..ihb..", ".0hhb0.", ".65554.", "6mnmml4", "6n7nml4", "6mn7mk4", "6nmnlk4", "6mjjik4", "6ljjhk4", ".54433."],
 'pot': ["..iib..", ".65554.", "6mnmlk4", "6n7mlk4", "6mjjhk4", ".54433."],
 'dark': ["{a:28}"] * 10,
 # ---- a shelf board and the case's posts, one shelf high
 'board': ["ffeefefeeefeefffeefeedefeeefeefeed", "dcddcddcdcddddcddcdccddcdcddccdccb", "a0aaa0aaaa0aaaa0aaa0aaaa0aaa0aaaa0"],
 'board_r': ["feeefefeefeeefeeffeefefeeefeffee", "cdcddcdcddcddcddccdcdcddcdccdccb", "0aaa0aaaa0aaa0aaaa0aaa0aaaa0aaa0"],
 'post_l': ["0fec", "0eec", "0fdb", "0eec", "0edc", "0fec", "0edb", "0eec", "0fdc", "0eeb", "0edc", "0fec", "0ddb"],
 'post_r': ["dcb0", "ecb0", "dbb0", "dcb0", "dcb0", "ecb0", "dcba"[:3] + "0", "dbb0", "dcb0", "ccb0", "ecb0", "dcb0", "cbb0"],
 'crown_l': [
  "....00{0:26}00....", "...0ffjfffeffjffffefffjfffeffee00.....", "..0fefeeefeeeeefeeeeefeeeeefeeedcb0...",
  ".00edddcdddcddddcddddcdddcddddccbb00..", ".0fecbdcbdcbecbdcbecbdcbdcbecbdcbecb0.", ".0eccbccbccbccbccbccbccbccbccbccbcbb0.",
  "..0abbabbabbabbabbabbabbabbabbabbabb0."],
 'crown_r': [
  ".{0:33}.", ".0fjfffefffjfffeffffefeffjfeffeed0.", "0feeefeeeeefeeedeeefeedeeefeeedcbb0", "0edcddcdddcdcddcddcdddcdcddcddccbb0",
  "00cbcbbcbbcbbcbbcbcbbcbbcbbcbbcbb00", ".0abaabaabaabaabaaabaabaabaabaaba0."],
 'base_l': ["0feefefeeefeefefeefeedefeeefeefeeecb", "0dcddcddcdcddddcddcdccddcdcddccdccbb", "0cbccbcbccbcbbccbcbcbbcbccbcbbcbcbba", "0baabbabaabbaababbaabaabbabaabababa0",
            "{0:36}"],
 'base_r': ["0feefefeeefeefefeefeedefeeefeeeecb", "0dcddcddcdcddddcddcdccddcdcddcdcbb", "0cbccbcbccbcbbccbcbcbbcbccbcbcbbba", "0baabbabaabbaababbaabaabbabaababa0",
            "{0:34}"],
 # ---- between the cases: dark panels under an arch, the light of the great jar on them
 'arch': [
  "{0:13}....................000", "0ffeefffefee00000............0000fe0", "0eedeedeeededeeffe0000000000ffeede0b"[:36],
  "0dccddcdccddcdeedeefeeffefeefeedcdcb", "0cbccbcbccbcccddcddcdeddedcdedccbccb", "0bbbabbbabbbbccbcccbccdccccbccbbabbb",
  "0baaaaaaaaabbbbbccbbbcbbcbbbbbbaaaab", "0aa000000aaaaaabbbbabbabbbabaa000aaa", "0a00a00a0000000aaaaaaaaaaa00000a00aa"],
 'panel': [
  "aa0aaaa0aaa0aaakaaakaaakaa0aaaa0aaa0", "aa0aaaa0aaa0akkaaakkaaakka0aaaa0aaa0", "aa0aaaa0aak0kkkakkkkkakkkk0kaaa0aaa0", "aa0aaaa0akk0kkkkkkkkkkkkkk0kkaa0aaa0",
  "aa0aaaa0kkk0kkklkkkkkkklkk0kkka0aaa0", "aa0aaak0kkk0klkkkkkkkkkklk0kkka0aaa0", "aa0aakk0kkk0kkkkkkkkkkkkkk0kkkk0aaa0", "aa0aaak0kkk0lkkkkkkkkkkkkl0kkkk0aaa0",
  "aa0aakk0kkk0kkkkkkkkkkkkkk0kkka0aaa0", "aa0aaak0kkk0klkkkkkkkkkkkk0kkkk0aaa0", "aa0aaaa0kkk0kkkkkkkkkkkkkk0kkka0aaa0", "aa0aaaa0akk0kkklkkkkkkklkk0kkaa0aaa0",
  "aa0aaaa0aak0kkkkkkkkkkkkka0kaaa0aaa0", "aa0aaaa0aaa0akkakkkkkakkaa0aaaa0aaa0", "aa0aaaa0aaa0aakaaakkaaakaa0aaaa0aaa0", "aa0aaaa0aaa0aaaaaaaaaaaaaa0aaaa0aaa0"],
 # ---- the great jar, corked and wired with brass, a whole sentence asleep in it
 'great': [
  "........0000000.......",
  ".......0ijihihb0......",
  ".......0hihihhb0......",
  "......0hhihihbbb0.....",
  ".....0yYyfyffeedc0....",
  ".....0dedcdcdccbb0....",
  "......06555555440.....",
  "....0066555555544300..",
  "..00655llmmmmllk44300.",
  ".0655llmmmmmmmmllk4430",
  ".065mlmn7nmmmmmmllk430",
  "065mmmn77nmmmmmmmlk443",
  "065mnn77nmmmmmmmmllk43",
  "065mn7nnmmmmmmmmmllk43",
  "06mmn7nmmmmmmmmmmllk43",
  "06mnnnmmmmmmmmmmmllk43",
  "06mnnmmmmmmmmmmmmmlk43",
  "06mnmmmmmmmmmmmmmmlk43",
  "06mmmmmmmmmmmmmmmllk43",
  "06mmmmmmmmmmmmmmmlkk43",
  "065mmmmmmmmmmmmmllkk43",
  "065llmmmmmmmmmmmllk443",
  "065llmmmmmmmmmmllkk430",
  ".065lllmmmmmmnmllk4430",
  ".0655lllmmmmnmllkk4430",
  "..0055llllllllkk44300.",
  "...00feddcdccccbb00...",
  "....0eccbcbcbbbba0....",
  "....00000000000000...."],
 # ---- the long desk in front: an open book, loose pages, an inkwell with its quill, a green-shaded... no lamp: a small jar
 'desk': [
  "...{0:51}..", "..0fefjfeefffefefefffeeffjfefefeffefeefffefefeffeefefe0.", ".0feeefeeedeeefeedeeefeeedeefeeeefeedeefeeedeefeedeeedc0", ".0eedeeedeefeedeeeedeedefeedeeedeedeeedeefedeedeeeedecb0",
  "0fedeedeeedeeedeedeeedeeedeedeeeedeedeeedeeedeedeedddcb0", "0eeffefeeffefeefefeffeefefeefeffeefefeefeffefeefefeeccb0", "0cddccdccddcdccdcddcccddcdccdcddccdcdccddcccdcddcdccbbb0",
  "0bccbbcbcbbccbbcbcbbcbbccbbcbcbbcbcbbccbbcbbccbbcbcbbbb0", "0a0000000000000000000000000000000000000000000000000000a0", ".0fdccdccdccb0fedcddcddcdccdcddccdcb0feddcddcdccdcccba0.",
  ".0edbbbbbbbcb0eddcdccddccdcdcccddccb0edbbbbbbbbbbbbcba0.", ".0dcbccdccbcb0dcccdccdcccdccdccdcccb0dcbccdcccdccbbcba0.", ".0edbcdyfcbcb0ecdbbbbbbbbbbbbbbbdccb0edbcdccyfcdcbbcba0.",
  ".0dcbccbbcbcb0dcb00aa0aaa00aaa0abbcb0dcbccccbbcccbbcba0.", ".0dcbbbbbbbcb0dcb0aaaaaaaaaaaaaabbcb0dcbbbbbbbbbbbbcba0.", ".0ccccbcccbbb0ccb0aaaaaaaaaaaaaaabcb0cccbccbcccbccbbba0.",
  ".0edbbbbbbbcb0dcb00aaaaaaaaaaa0aabbb0edbbbbbbbbbbbbcba0.", ".0dcbcdccbbcb0ccb00000000000000aabcb0dcbcdccdccdcbbbba0.", ".0dcbccyfbbbb0dbb0............0aabbb0dcbcccdyfcccbbcba0.",
  ".0ccbbbbbbbcb0cbb0............0aabbb0ccbbbbbbbbbbbbbba0.", ".0bbabbabbabb0bba0............0aabaa0bbbabbabbabbabbaa0.", ".00000000000000000............0{0:24}."],
 'book': [
  "....0000000...0000000.....",
  "..00jj77jjj000j7jjjj7000..",
  ".0jj7jjjj7jji0jj77jjjjji0.",
  "0j7j333j33jjh0jj33j333jji0",
  "0jjjjjj7jjjih0j7jjjjj7jji0",
  "0jj33j333jjih0jj333j33jji0",
  "0j7jjjjjjjjih0jjjj7jjjjii0",
  "0jjj333j33jih0jj33j33jjii0",
  "0rijjjjjjjiihh0ijjjjjjiirq",
  "00rrRrrrrrrrq0qrrrRrrrrq00"],
 'quill': ["......77", ".....76n", "....77n.", "...j7n..", "...76n..", "..j7n...", "..j6....", "..i.....", ".0i00...", "04553100"[:7] + ".", "0B4A210.", "0AB1010.", ".00000.."],
 'pages': [
  "....j7jjjjj...",
  "..jj33j333ji..",
  ".jjjjj7jjjji..",
  ".jj333j33jih..",
  "..jjjjjjjiih..",
  "...ihhhhhh...."],
 'scroll': [
  "jjj7jjjjjji",
  "jijjjjj7jih",
  ".jj333j3ji.",
  ".j7jjjjjji.",
  ".jj33j33ji.",
  ".jjjjj7jji.",
  ".j7333j3ji.",
  ".jjjjjjjih.",
  ".jj33jjjjh.",
  ".ijj7jjji..",
  "..jjjjjih..",
  ".jiiiihhih.",
  ".hjjjjjiih.",
  "..hhhhhhh.."],
 'plate': ["..{0:23}..", "0jj7jjjjjj7jjjjjj7jjjjjjih0", "0j7jjjjjjjjjjjjjjjjjjj7jih0", "0jjjjjjjjjjjjjjjjjjjjjjjjh0", "0j7jjjjjjjjjjjjjjjjjjjjjih0", "0jjjjjjjjjjjjjjjjjjjjj7jih0", "0jjjjjjjjjjjjjjjjjjjjjjjih0",
           "0ijjjjjjjjjjjjjjjjjjjjjiih0", "0ijj7jjjjjjjjjjjj7jjjjjihh0", "0hiiijiijiiijiiiiijiiiihhb0", "..{0:23}.."],
 # ---- on top of the cases
 'pile': ["......0000000.....", ".....0nmmmllk0....", ".....0jjijiih0....", "...000kkkkkkk000..", "..0RRrRrrrrrrqqq0.", "..0jjjijjijiiihh0.", "...0qqqqqqqqqqq00.", ".0TTTTTvTTTTtt00..", ".0jjijjjijiiih0...", ".0tttttttttttt0..."],
 'lean': ["...00.......", "..0fd0.000..", "..0fed0RR0..", "..0yyd0Rrq0.", ".0Tfed0Rrq0.", ".0Tyyd0yyq0.", ".0tfed0Rrq0.", ".0Tfcd0Rrq0."],
 'rolls': ["....00...00.......", "...0jj0.0ji0..00..", "...0jih0jih0.0jj0.", "..00jih0jih000jih0", ".0fedjihfjihefjih0", ".0decbdcedcbdedcb0", ".0ecdbecdbecdbecb0", ".0cbdcbbdcbcdcbbb0", "..00000000000000.."],
 # ---- the library ladder, leaning on the left case: a rung every 8 px
 'rung': ["fd.......fd", "ed.......ed", "fdffefeefed", "ecdccdcdcec", "fdaaaaaaafd", "ed.......ec", "ed.......ed", "fc.......dc"],
 'shadow': ["..{s:101}", ".{s:106}", "{s:109}", "....{s:104}", "{.:12}{s:88}"],
}
FULL = ('b1', 'b2', 'b3', 'b4', 'b5', 'crown_l', 'crown_r', 'base_l', 'base_r', 'arch', 'panel', 'great', 'desk', 'book', 'plate', 'jar', 'board')
# the jars' colours: violet as typed; teal, gold, red, green, pale
TEAL = dict(m='U', n='v', l='u', k='T'); GOLD = dict(m='f', n='Y', l='y', k='d'); RED = dict(m='p', n='j', l='R', k='r')
GREEN = dict(m='z', n='6', l='X', k='x'); BLUE = dict(m='D', n='V', l='C', k='B')
def case(x, y, w, shelves):
    """A case's posts and boards round its typed shelves (13 px each)."""
    out = []
    for i, items in enumerate(shelves):
        for it in items: out.append((it[0], x + 4 + it[1], y + 13 * i + it[2]) + tuple(it[3:]))
        out += [('board' if w == 36 else 'board_r', x + 1, y + 13 * i + 10)]
    for i in range(len(shelves)): out += [('post_l', x, y + 13 * i), ('post_r', x + w - 4, y + 13 * i)]
    return out
B = lambda n: (n, 0, 0)
LEFT = [[B('b1')], [B('dark'), ('jar', 0, 0), ('jar', 8, 0, TEAL), ('pot', 15, 4, GOLD), ('jar', 21, 0, RED)], [B('b2')],
        [B('dark'), ('pot', 1, 4, GREEN), ('jar', 8, 0, GOLD), ('jar', 15, 0), ('pot', 22, 4, BLUE)], [B('b3')]]
RIGHT = [[B('dark'), ('jar', 1, 0, GOLD), ('pot', 8, 4), ('jar', 15, 0, BLUE)], [B('b4')], [B('dark'), ('pot', 0, 4), ('jar', 9, 0, GREEN), ('jar', 17, 0, RED)], [B('b5')]]
RUNGS = [('rung', 15 - (i + 1) // 3, 11 + 8 * i) for i in range(10)]
PICTURES = {'prop_reading_hall': ((112, 96), [
    [('shadow', 2, 90), ('arch', 38, 19), ('panel', 38, 28), ('panel', 38, 44), ('panel', 38, 60),
     ('lean', 18, 3), ('pile', 3, 1), ('rolls', 86, 17), ('jar', 79, 16, TEAL)]
    + case(2, 18, 36, LEFT) + [('crown_l', 1, 11), ('base_l', 2, 83)] + case(74, 31, 34, RIGHT) + [('crown_r', 74, 25), ('base_r', 74, 83)]
    + [('plate', 43, 17), ('@6', 45, 19, {'#': 'k'}), ('@10', 53, 19, {'#': 'k'}), ('@3', 61, 19, {'#': 'k'})]
    + [('great', 45, 34), ('@8', 52, 47, {'#': '7'})] + RUNGS
    + [('desk', 29, 69), ('book', 44, 63), ('quill', 72, 59), ('pages', 33, 67), ('scroll', 60, 73)]])}
