"""Axolotl: standing frame, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline on row 60).
The same creature as today's: a pink axolotl on four short legs, the long tail curving up behind with a pale fin, a
pale frill along the back, three big feathery gills behind the head on the near side and two smaller ones on the far
side, a broad flat head with a gold eye and a small smile, three toes to a foot. No old pixel underneath: this file
reads no other picture.

Light from the top left: the back, the top of the head and the upper left of each gill catch it; lavender light off
the water runs under the belly and the jaw.

Typed by hand, part by part, far parts first. STRS places typed strings ('.' leaves what is there). An outline pass
then closes the outer edge. Writes axolotl_r64_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'W': '#ffffff', 'h': '#eaaded', '1': '#ed8099', '2': '#cf657f', '3': '#a24b6f', 'd': '#753c54',
       'a': '#f68181', 'r': '#f04f78', 'k': '#c32454', 'q': '#831c5d',
       'c': '#ffffff', 'y': '#eaaded', 'o': '#cf657f', 'g': '#a884f3', 'e': '#f9c22b', 'E': '#f79617'}
L = [['.'] * W for _ in range(H)]
def strs(lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = ch

def col(x, y, letters):
    for i, ch in enumerate(letters): L[y + i][x] = ch

strs([# the tail: a long curve up behind, thick at the root, with a pale fin along its outer edge and under its root
      (27, 3, 'cc'), (28, 2, 'ccc1'), (29, 2, 'cy112'), (30, 1, 'ccy112'), (31, 1, 'cyh1123'), (32, 1, 'cyh1123'),
      (33, 1, 'cyh11223'), (34, 1, 'cyh11223'), (35, 1, 'ccyh11223'), (36, 1, 'cyyh11223'), (37, 1, 'cyy1h11223'),
      (38, 1, 'cyy1h112233'), (39, 1, 'ccy11h112233'), (40, 1, 'cyy11h1112233'), (41, 2, 'cyy11hh1112233'),
      (42, 2, 'ccy111hh11112223'), (43, 3, 'cyy1111hhh1111222'), (44, 3, 'ccyy1111111111112'), (45, 4, 'ccyyg22111111111'),
      (46, 5, 'ccyyyg2222211111'), (47, 6, 'cccyyyg222222222'), (48, 7, 'yccyyyyg33333333'), (49, 9, 'yyccyyyyy3333'),
      (50, 11, 'yyyccyyyy'), (51, 13, 'yyyyy')])

strs([# the two far gills, behind the head, in shade
      (13, 46, 'r'), (14, 45, 'rk'), (15, 44, 'r.kk'), (16, 45, 'rkkk'), (17, 45, 'rkkq.k'), (18, 44, 'r.kkqq'), (19, 45, 'rkkqq'),
      (20, 46, 'kkqq'), (21, 46, 'kqqq'),
      (14, 56, 'rr'), (15, 55, 'rkk'), (16, 54, 'r.kk'), (17, 55, 'rkkq'), (18, 54, 'rkkqq'), (19, 55, 'kkqq'), (20, 55, 'kqq'), (21, 54, 'kqq')])

strs([# the pale frill along the back: small tufts leaning back, of different heights
      (33, 21, 'c'), (34, 20, 'cc'), (35, 15, 'c....ccy'), (36, 14, 'cc...cyy.c'), (37, 14, 'ccy.ccyyo.cc'), (38, 15, 'cyyccyyoo.cyy'),
      (39, 16, 'cyyyyyoo.ccyyo'), (40, 18, 'yyyyoo.cyyyo'), (41, 19, 'yyoo..yyo'), (42, 19, 'yo')])

strs([# the far legs, in shade: hind, then front
      (52, 27, '33ddd'), (53, 27, '333dd'), (54, 28, '33dd'), (55, 28, '33d'), (56, 27, '333d'), (57, 26, '33.33.3d'), (58, 26, '3d.3d.dd'),
      (44, 47, '333d'), (45, 47, '2333d'), (46, 48, '233d'), (47, 48, '233d'), (48, 49, '233d'), (49, 49, '233d'), (50, 49, '2333d'),
      (51, 49, '23333d'), (52, 48, '33.33.3d'), (53, 48, '3d.3d.dd')])

strs([# the neck and body: the back lit, the flank falling to shade, lavender water light under the belly
      (34, 42, '32222233'),
      (35, 41, '32222223'),
      (36, 39, 'h11222233'),
      (37, 36, 'hhh1112222333'),
      (38, 34, 'hhhh11111222233'),
      (39, 30, 'hhhhhhh1111111222233'),
      (40, 26, 'hhhhhhhWh111111111222233'),
      (41, 22, 'hhhhh11111111111111111222223'),
      (42, 20, 'hhhh11111111111111111111222223'),
      (43, 18, '1hhh1111111111111111112222222333'),
      (44, 18, '11111111111111222222222222333333'),
      (45, 18, '11111111112222222222222233333333'),
      (46, 19, '1111112222222222222223333333333'),
      (47, 20, '22222222222222223333333333333'),
      (48, 21, '2222222222233333333333333333'),
      (49, 22, '222222333333333333333333dd'),
      (50, 22, '33333333333333333333ddddd'),
      (51, 23, '33333333333333dddddddd'),
      (52, 24, 'ddddggggggggggggddd'),
      (53, 26, 'gggggggggggggg'),
      # freckles on the back and flank
      (41, 27, '2'), (42, 31, '2'), (43, 24, '2'), (45, 29, '1'), (44, 28, '2'),
      # the shoulder: a lit swell over the front leg, a crease behind it and one in front
      (40, 36, 'hhhh'), (41, 35, 'hhhhhh1'), (42, 35, 'hh11111'), (43, 35, '1111112'),
      (41, 34, '2'), (42, 34, '2'), (43, 34, '3'), (44, 34, '3'), (45, 35, '3'), (42, 43, '2'), (43, 43, '3'), (44, 44, '3'),
      # the thigh's edge against the flank
      (44, 22, '2'), (45, 23, '2'), (46, 24, '3'), (47, 24, '3'), (48, 24, '3'), (49, 23, 'd'),
      # the grooves down the flank that every axolotl has, none the same length
      (46, 27, '3'), (47, 27, 'd'), (48, 27, 'd'), (45, 30, '3'), (46, 30, '3'), (47, 30, 'd'), (48, 30, 'd'), (49, 30, 'd'),
      (46, 33, '3'), (47, 33, 'd'), (48, 33, 'd'),
      # glints of wet skin, and lavender light up the front of the chest
      (41, 24, 'W'), (39, 38, 'W'), (40, 49, 'g'), (41, 49, 'g'), (42, 49, 'g'), (43, 49, 'g'), (44, 49, 'g'), (45, 49, 'g')])

# The three near gills, feathery: each a pale stalk with filaments to both sides, every second one a little shorter, so
# the edge is a comb; salmon where lit, crimson in shade, darkest at the root. First the one that reaches back (columns),
col(23, 19, 'a'); col(24, 18, 'ahr'); col(25, 19, 'hk'); col(26, 16, 'aaahrr'); col(27, 19, 'rhk'); col(28, 16, 'aaaahrrr')
col(29, 19, 'rrhk'); col(30, 17, 'aaaahrrr'); col(31, 20, 'rrhk'); col(32, 18, 'aaaahrrr'); col(33, 21, 'rrhk')
col(34, 20, 'aaahrrk'); col(35, 23, 'rhk'); col(36, 22, 'aahkq'); col(37, 25, 'h'); col(38, 24, 'khq')
# then the one that droops over the shoulder (columns),
col(39, 27, 'khq'); col(38, 27, 'ahk'); col(37, 28, 'rhk'); col(36, 27, 'aahkk'); col(35, 28, 'rrhkk'); col(34, 27, 'aaahkkk')
col(33, 29, 'rrhkk'); col(32, 28, 'aaahkkk'); col(31, 30, 'rrhk'); col(30, 30, 'aahkk'); col(29, 32, 'rhk'); col(28, 32, 'aahk')
col(27, 34, 'ahk'); col(26, 35, 'a')
strs([# and in front of both the tall one (rows)
      (8, 36, 'a'), (9, 35, 'ahr'), (10, 35, 'rh'), (11, 33, 'aaaahrr'), (12, 35, 'rrhk'), (13, 32, 'aaaaahrr'), (14, 34, 'rrrhh'),
      (15, 32, 'aaaaaahrrr'), (16, 34, 'rrrrhk'), (17, 32, 'aaaaaahrrr'), (18, 34, 'rrrrhk'), (19, 33, 'aaaaahrrr'), (20, 35, 'rrrrhk'),
      (21, 34, 'aaaaahrrk'), (22, 36, 'rrrhkk'), (23, 35, 'aaarrhkkq'), (24, 37, 'rrkhk'), (25, 37, 'kkkhq')])

strs([# the head: broad and flat, a little domed, the top lit; the smile runs back under the eye and curls up at the tip of
      # the snout; lavender light under the jaw
      (21, 47, '1hhhhhh1'),
      (22, 45, '1hhWhhhhhh111'),
      (23, 44, '1hhhhh1111111112'),
      (24, 43, '11hh11111111111122'),
      (25, 42, '11111111111111111222'),
      (26, 42, '111111111111111111222'),
      (27, 42, '211111111111111222223'),
      (28, 42, '221111111111222222233'),
      (29, 42, '222111111222222223333'),
      (30, 42, '32221112222222223333'),
      (31, 43, '3222dddddddddddd33'),
      (32, 43, '33222222222222233'),
      (33, 44, '333333gggggggg'),
      (30, 59, 'dd'),
      # the gold eye under its lid, the far eye's bump, a nostril, a blush
      (24, 46, 'OOOOO'), (25, 47, 'eeO'), (26, 47, 'EeO'), (27, 47, '222'),
      (24, 57, 'OO'), (25, 57, 'eO'), (27, 60, 'd'), (28, 46, 'aaa')])

strs([# the near hind leg: a short thigh, an ankle, three toes
      (48, 15, '1111222'), (49, 15, '11111222'), (50, 15, 'h1112223'), (51, 16, 'h112223'), (52, 16, '1122233'), (53, 16, '112223'),
      (54, 16, '12223'), (55, 15, '112223'), (56, 14, '1122233'), (57, 13, '11.112.123'), (58, 12, '112.112.123'),
      (59, 12, '23'), (59, 16, '23'), (59, 20, '33'),
      # the near front leg
      (45, 37, 'h111122'), (46, 37, 'h1111223'), (47, 37, '11112223'), (48, 38, '1112223'), (49, 38, '1112223'), (50, 38, '112223'),
      (51, 38, '112223'), (52, 38, '11223'), (53, 38, '11223'), (54, 38, '11223'), (55, 37, '112223'), (56, 36, '1122233'),
      (57, 35, '11.112.123'), (58, 34, '112.112.123'), (59, 34, '23'), (59, 38, '23'), (59, 42, '33')])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Axolotl, standing 1, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline row 60).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'axolotl_r64_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('axolotl_r64_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
