# The `marsh` hill set (Mistmere): low, wet banks of peat, held together by pale roots, under a mat of olive turf. Two
# tiles tall at most. Typed by hand: every peat row, root, tuft and log, and where each goes.
#   .  lower ground   ~  the hill's own ground under a thin olive wash   0 1 3 4 5 6  peat, dark to light
#   y W w g G  turf, light to dark   a b c  roots and logs   t T k  water: dark, light, a glint
import snow
from expand import *
KEY = {'0': '#2e222f', '1': '#2e222f', '3': '#45293f', '4': '#4c3e24', '5': '#625565', '6': '#966c6c',
       'y': '#d5e04b', 'W': '#a2a947', 'w': '#676633', 'g': '#547e64', 'G': '#374e4a',
       'a': '#ab947a', 'b': '#966c6c', 'c': '#625565', 't': '#323353', 'T': '#0b5e65', 'k': '#9babb2'}
WASH = ('#a2a947', 92)
SHADOW = '#2e222f'
SHADOW_S = [150, 136, 122, 108, 92, 76, 58, 42, 28, 14]; SHADOW_S_SOLID = 4
SHADOW_E = [124, 100, 80, 58, 38, 20]; SHADOW_E_SOLID = 2

LIP = lines("""
~~~W~~~~~~~~g~~~~~~W~~~~~~W~~~~~~~~~~g~~~~~~W~~~~~~~~~W~~~~~~g~~
WWWWWWWyWWWWWWWWWWWWWWWWWWWWWWWWWWWWyWWWWWWWWWWWWWWWWWWyWWWWWWWW
wWWgwWWwWWgwWWwgWWwWWgwWWwWgwWWwWWgWwWWwgWWwWWgwWWwWWgWwWWwgWWwW
gwwGgwWgwwGgwwgGwwgwWgGwwgwWGgwwgwwGwwgGwwgwwgGwwgwWGgwwgGwwgwwg
gwGgwWgwgwWGgwgwGwgwWgwGwgwWGwgwwGwWgwgwwgGwgwWgGwgWwgwGwWgwgwGw
GgGGgwGgGgwGGgGgGgGgwGgGgGgwGGgGgGgwGgGggGGgGgwGGgGwGgGGgwGgGgGg""")
# wet clods of peat, lit from the top left, bedded in the dark bank
CLOD_A = """
    g55655
  5566g55554
 556655544444
55655444454443
5554444544444331
55444544444443331
5444444454443331
4445444444433311
 44444444333311
  333333333111
   1111111111"""
CLOD_B = """
   55565
 5556g5544
55565544443
55554444443
55444454433
54444444331
44454443331
 4443333311
  33331111
   11111"""
CLOD_C = """
     5556g55555
   555665555545444
  55665544444444443
 5565444454444544433
555444444444444443331
54445444444544433331
 4444444444443333311
  33334333333331111
    111111111111"""
CLOD_D = """
  5565
 5g65544
555544443
554444433
544444331
444433331
 3333311
  11111"""
BANK = lines("""
3333133333133331
3313333133333133
3333331333313333
1333133333331333""")
def bank(w): return [(BANK[y % 4] * 8)[:w] for y in range(41)] + ['1' * w, '0' * w][1:]
# roots: one hanging from the turf, one creeping along and diving back in, one gripping the foot
ROOT_T = """
 abc
 abbc
  abc1
   abc1
   abc1
  abc1
 abc1
 ab1 a1
 ab1  a1
  ab1
   a1"""
ROOT_T2 = """
  abc
  abc1
 abbc1
 abc1
 ab1
  ab1
   ab1
   1a1
    a1"""
ROOT_M = """
    aaaa
  abbbbbaaa      aa
 abc1111bbbaa  aabbb
ab1      1cbbaabbc1bb
a1         1cbbcc1  1b
            1111"""
ROOT_F = """
     ab1
     abc1
    abbc1
    abc1   aab1
   abbc1 aabbc1
  aabbbcabbcc1
 abbcc1abbc1
abbc1 1abc1
ab1    1ab1
a1      1abb
          1ab"""
DRIP = """
k
t
T
t"""
WET = """
  tt tttT
tTTkTTttTt"""
CLODS = [(-2, 5, CLOD_C), (20, 6, CLOD_A), (37, 5, CLOD_B), (49, 6, CLOD_A), (33, 8, CLOD_D), (14, 7, CLOD_D),
         (4, 17, CLOD_A), (19, 16, CLOD_B), (31, 18, CLOD_C), (52, 16, CLOD_A), (0, 23, CLOD_D), (12, 23, CLOD_D), (24, 22, CLOD_D), (46, 23, CLOD_D),
         (-6, 33, CLOD_A), (28, 32, CLOD_A), (47, 33, CLOD_B), (10, 32, CLOD_B), (18, 36, CLOD_C), (42, 37, CLOD_A), (2, 37, CLOD_D), (57, 38, CLOD_D),
         (11, 38, CLOD_D)]
ROOTS = [(12, 5, ROOT_T), (45, 5, ROOT_T2), (8, 24, ROOT_M), (44, 21, ROOT_M), (4, 35, ROOT_F), (39, 35, ROOT_F),
         (34, 11, DRIP), (62, 9, DRIP), (29, 27, DRIP), (24, 44, WET), (56, 44, WET)]
FACE = put(LIP + bank(64)[:42], CLODS + ROOTS); FACE[47:] = ['0' * 64]
FACE_TALL = text(FACE)

EW = lines("""
0553133133133133
0565313313313313
0556331331331331""")
EE = lines("""
3133133133133110
1331331331331110
3313313313333110""")
END_W = lines("""
0gWW~~~~~~~g~~~~
0gWWW~~WWWWWyWWW
0gWWWWWWWWWwWWWW
0wgWWwWWgWwWWgWw
05gwWgwWwgGwWgwg
05GgwGgwGgGgwGgG""") + [EW[y % 3] for y in range(42)]
END_W = put(END_W, [(1, 5, CLOD_B), (9, 7, CLOD_D), (1, 16, CLOD_A), (8, 23, CLOD_D), (1, 24, CLOD_D), (6, 32, CLOD_B), (1, 36, CLOD_A),
                    (10, 5, ROOT_T2), (2, 35, ROOT_F)], wrap=False)
END_W = END_W[:44] + ['.' + END_W[44][1:], '..' + END_W[45][2:], '...' + END_W[46][3:], '....' + '0' * 12]
END_W = [r if y < 44 else r[:y - 43] + '0' + r[y - 42:] for y, r in enumerate(END_W)]
END_W_TALL = text(END_W)
END_E = lines("""
~~g~~~~~~~~~WWg0
WWWWWWyW~~WWWWG0
WWWWWwWWWWWWWWG0
gWwWWgWWwWgWWgG0
wgwWgGwgwWwgwG10
gGgwGgGgwGgGG110""") + [EE[y % 3] for y in range(42)]
END_E = put(END_E, [(-3, 5, CLOD_A), (6, 7, CLOD_D), (0, 16, CLOD_B), (5, 21, CLOD_D), (-3, 24, CLOD_D), (3, 32, CLOD_B), (-4, 37, CLOD_A), (6, 38, CLOD_D),
                    (8, 5, ROOT_T2), (0, 42, WET)], wrap=False)
END_E = [r if y < 44 else r[:57 - y - 1 + 1 + 1][:58 - y] + '0' + '.' * (y - 43 + 0) for y, r in enumerate(END_E)]
END_E = [(r + '.' * 16)[:16] for r in END_E]; END_E[47] = '0' * 12 + '....'
END_E_TALL = text(END_E)

# the way up: pale logs bedded in the bank, dark trodden peat between them, a turf bank each side. Eight lines a step.
STEP = lines("""
66566656666665666566
56666666656666666665
66656665666665666656
aaaaaaaaaaaaaaaaaaaa
abaaabaabbbabbabbabb
bbbcbbbbcbbbbbcbbbbc
cccccccccccccccccccc
11111111111111111111""")
STEP2 = lines("""
66656666665666656666
65666665666666566656
66666566666656666566
aaaaaaaaaaaaaaaaaaaa
aabaaabaaaabaaabaaba
bcbbbbbcbbbbcbbbbcbb
cccccccccccccccccccc
11111111111111111111""")
KERB_W = lines("""
gwWwg1
GgWwG1
gwWgG1
GgwgG1
wWWwg1
gwWwG1
GgwgG1
GGgGG1""")
KERB_E = lines("""
1gwWwg
1GgwgG
1GGgGG
1gwWwg
1wWWwg
1gwWgG
1GgwgG
1GGggG""")
_steps = (STEP + STEP2) * 3
_w, _e = (KERB_W[2:] + KERB_W[:2]) * 6, (KERB_E[2:] + KERB_E[:2]) * 6
RAMP = lines("""
~~~~~WW666566656665666WW~~~~~~~~
WWWWWWWW6666656666656666WWWWWWWW
WWWWWWyW6656666566665666WWWWWWWW
wWgWwWaaaaaaaaaabaaaaaaaaaWwWWgW
gwGgwGbababbabbbbabbabbabbGwgwGw
GgGGg1bbbcbbbbcbbbbbcbbbbc1gGgGg""") + [a + b + c for a, b, c in zip(_w, _steps, _e)][6:]
RAMP[47] = '0' * 32
RAMP_S_TALL = text(RAMP)

# the back and side edges: turf hanging over, a narrow side of peat below it
W = dict(a='056gwW', b='055gwWw', c='056gWwW', d='065gwWW', e='055GgwW')
Ed = dict(a='Wwg310', b='WwgG10', c='WWwg310', d='WwgG310', e='WwgG10')
_l = lambda rows: text([r.ljust(16, '~') for r in rows]); _r = lambda rows: text([r.rjust(16, '~') for r in rows])
RIM_W = text(column(W, 'aebacdabecabdaebcabadcebaabdceab'))
RIM_E = text(column(Ed, 'abecadbaecbadabceabdacebadbceaba'))
RIM_N = text(lines("""
00.000000..000000000.0000000.000
gg0gggggg00ggggGgggg0gggggGg0ggg
WWgWWWWWWggWWWWgWWWWgWWWWWWWgWWW
WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
~~W~~~W~~~WWW~~~~W~~~~WW~~~~W~~~""") + ['~' * 32] * 11)
CORNER_NW = text(lines("""
....000000000000
..00ggggggGggggg
.05gWWWWWWgWWWWW
.05gWWWWWWWWWWWW
056gWWW~~WW~~~~~""") + [r.ljust(16, '~') for r in column(W, 'abcadeabcda')])
CORNER_NE = text(lines("""
000000000000....
gggGgggggggg00..
WWgWWWWWWWWWG10.
WWWWWWWWWWWWg10.
~~~~~WW~~WWWg310""") + [r.rjust(16, '~') for r in column(Ed, 'abcadebacda')])
INNER_NW = _l(['056gWW', 'ggggWWW', 'WWWWWW', 'WWWW'] + ['~'] * 12)
INNER_NE = _r(['WWg310', 'WWWggg', 'WWWWWW', 'WWWW'] + ['~'] * 12)
INNER_SW = _l(['~', 'WWW', 'WWWWW', 'gWwWWW', 'gwWgWWW', 'Gg5gWWW', '356gWW', '456gWW', '456wWWW', '455gWW', '456gWWW', '356gWW',
               '455GgW', '356gWWW', '056gWW', '056gWW'])
INNER_SE = _r(['~', 'WWW', 'WWWWW', 'WWWWwg', 'WWWgWwg', 'WWWg3Gg', 'WWg314', 'WWWG314', 'WWwg314', 'WWG313', 'WWWg314', 'WWg314',
               'WWgG13', 'WWWg313', 'WWg310', 'WWg310'])

FACE = tiles(short(lines(FACE_TALL)))
FACE_END_W = CORNER_SW = text(short(END_W)); FACE_END_E = CORNER_SE = text(short(END_E))
RAMP_S = text(short(RAMP))
_log = lambda t: swap(t, '7W35Ii2ab', 'WWcagWcba')      # the snow set's side ramps, their stones turned to logs and turf
RAMP_N, RAMP_W, RAMP_E = map(_log, (snow.RAMP_N, snow.RAMP_W, snow.RAMP_E))

# the turf's own marks: tufts of sedge, moss cushions, a pale stem or two
TOP = """
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~g~~~~~~~~~~~~~~~~~~~~~g~g~~~~~~~~~~~~~~~g~~~~~~~~g~~~~~~~~~~~~
~~g~gW~~~~~~~~~~~~~g~~~~~gggW~~~~~~~~g~~~~~gWg~~~~~ggW~~~~~~~g~~
~~ggg~~~~~~w~~~~~~~wg~~~~wgw~~~~~~~gggW~~~~wg~~~~~~gggg~~~~~~wg~
~~wGw~~~~~~~~~~~~~~~~~~~~~G~~~~~~~~wGw~~~~~~G~~~~~~~wGw~~~~~~~~~
~~~~~~~~~g~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~gWg~~~~~~~~gggg~~~~~~~g~~~~~~~~~~g~~~~~~~~~~~~~~~g~~~~~~
~~~~~~~~wgg~~~~~~~gWggwg~~~~~~wg~~~~~~~~~~~~~g~~~~g~~~~~gWgg~~~~
~~~~~~~~~G~~~~~~~~wgwgwG~~~~~~~~~~g~~~~~~~~~gWg~~~wg~~~~gggw~~~~
~~~~g~~~~~~~~~g~~~~gGgG~~~~~~~~~~gWgg~~~~~~~wgw~~~~~~~~~~wGw~~~~
~~~~wg~~~~~~~wg~~~~~~~~~~~~~~~~~~wggw~~~~~~~~G~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~g~~~~~~~GgG~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~g~g~~~~~~~~~~~g~~~wgW~~~~~~~~~~~~~~g~~~~~~~~g~g~~~~~~~g~~~
~~~~~~~gWgW~~~~~~~~~wg~~~~g~~~~~~~~~~~~~~wg~~~~~~~~gggW~~~~~wWg~~
~~~~~~~wgGw~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~wGw~~~~~~~g~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
"""
TOP_TINT = tiles([r.rstrip('~').ljust(64, '~') for r in lines(TOP)])[0]
