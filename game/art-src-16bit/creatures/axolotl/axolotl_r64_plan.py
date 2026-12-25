"""Axolotl: standing frame, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline on row 60).
The same creature as today's: a pink axolotl, low and long on four short legs set wide, the belly close to the ground;
the tail sweeping up behind in one long curve with a pale fin; a pale frill on the back; three big feathery gills
fanning up and back from behind the jaw on the near side and two smaller ones on the far side; a wide flat head with
a shovel snout, carried level just above the back, a small gold eye and a long smile. No old pixel underneath: this
file reads no other picture.

Order of work: the big light and dark first (pale lilac-pink over the top third of body and head, a narrower band of
pink, rose below, the deepest shade cool and violet), then the parts, then the detail. Light from the top left;
lavender light off the water under the belly, the jaw and up the chest. Salmon and red only in the gills.

Typed by hand, part by part, far parts first. STRS places typed strings ('.' leaves what is there); COL a typed column.
An outline pass then closes the outer edge. Writes axolotl_r64_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'W': '#ffffff', 'h': '#eaaded', '1': '#ed8099', '2': '#cf657f', '3': '#a24b6f', 'd': '#6b3e75',
       'a': '#f68181', 'r': '#f04f78', 'k': '#c32454', 'q': '#831c5d',
       'c': '#ffffff', 'y': '#eaaded', 'o': '#cf657f', 'g': '#a884f3', 'e': '#f9c22b', 'E': '#f79617'}
L = [['.'] * W for _ in range(H)]
def strs(lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = ch

def col(x, y, letters):
    for i, ch in enumerate(letters): L[y + i][x] = ch

strs([# the tail: one long curve sweeping up behind, thin at the tip, thick at the root, lit on its outer side, a thin
      # pale fin along the outer edge and under the root, a lavender stripe where fin meets skin
      (20, 5, 'cc'), (21, 4, 'chh'), (22, 4, 'ch1'), (23, 3, 'chh1'), (24, 3, 'chh12'), (25, 2, 'chh12'), (26, 2, 'chh112'),
      (27, 2, 'chh112'), (28, 1, 'chhh12'), (29, 1, 'chh1123'), (30, 1, 'chh1123'), (31, 1, 'chh1123'), (32, 1, 'chhh123'),
      (33, 1, 'chhh1123'), (34, 1, 'cyhh1123'), (35, 1, 'cyhh1123'), (36, 1, 'cyhhh1123'), (37, 1, 'cyhhh1123'),
      (38, 2, 'cyhhh11223'), (39, 2, 'cyyhhh11223'), (40, 2, 'ccyhhhh111223'), (41, 3, 'cyyhhhhhh1111'), (42, 3, 'ccyyhhhhhhhhh'),
      (43, 4, 'cyyyghhhhhhhh'), (44, 4, 'ccyyg11111111'), (45, 5, 'ccyyg1111111'), (46, 6, 'ccyyyg111111'), (47, 7, 'cccyyg2222222'),
      (48, 8, 'yccyyyg22222'), (49, 10, 'yyccyyg2222'), (50, 12, 'yyyccyy333'), (51, 14, 'yyyyy')])

strs([# the two far gills, behind the head, in shade
      (17, 46, 'r'), (18, 45, 'rk'), (19, 44, 'r.kk'), (20, 45, 'rkkk'), (21, 45, 'rkkq.k'), (22, 44, 'r.kkqq'), (23, 45, 'rkkqq'),
      (24, 46, 'kkqq'), (25, 46, 'kqqq'),
      (18, 56, 'rr'), (19, 55, 'rkk'), (20, 54, 'r.kk'), (21, 55, 'rkkq'), (22, 54, 'rkkqq'), (23, 55, 'kkqq'), (24, 55, 'kqq'), (25, 54, 'kqq'),
      (26, 54, 'qqq')])

strs([# the pale frill on the back: small tufts leaning back, of different heights
      (33, 21, 'c'), (34, 20, 'cc'), (35, 15, 'c....ccy'), (36, 14, 'cc...cyy.c'), (37, 14, 'ccy.ccyyo.cc'), (38, 15, 'cyyccyyoo.cyy'),
      (39, 16, 'cyyyyyoo.ccyyo'), (40, 18, 'yyyyoo.cyyyo'), (41, 19, 'yyoo..yyo'), (42, 19, 'yo')])

strs([# the far legs, in shade, both down on the ground: hind, then front from under the chest
      (54, 28, '33dd'), (55, 28, '33d'), (56, 27, '333d'), (57, 26, '33.33.3d'), (58, 26, '3d.3d.dd'),
      (50, 48, '3d'), (51, 48, '33d'), (52, 48, '333d'), (53, 49, '33d'), (54, 49, '33d'), (55, 49, '33d'), (56, 48, '333d'),
      (57, 47, '33.33.3d'), (58, 47, '3d.3d.dd')])

strs([# THE BODY, BIG FORM FIRST: low and long. The back makes a shallow S lying down: it rises over the hips, dips a
      # little behind the shoulder, and the neck hardly rises. Pale over the top third, a narrower band of pink, rose
      # below, the deepest shade under the belly with lavender water light along it; the chest turns away to the right.
      (36, 39, '2222'),
      (37, 38, '22222222'),
      (38, 37, 'h1222222333'),
      (39, 19, 'hhhhhhh'), (39, 37, 'hhhhhhhhhh'),
      (40, 15, 'hhhhhhhhhhhhhh'), (40, 35, 'hhhhhhhhhhh12'),
      (41, 15, 'hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh12'),
      (42, 16, 'hhhhhhhhhhhhhhhhhhhhhhhhhhhhh1123'),
      (43, 16, 'hhhhhhhhhhhhhhhhhhhhhhhhhhhh11223'),
      (44, 16, '1111111111111hhhhhhhhhhhh11111223'),
      (45, 16, '111111111111111111111111111112233'),
      (46, 16, '111111111111111111111111111222233'),
      (47, 16, '222222222222211111122222222222333'),
      (48, 17, '22222222222222222222222222223333'),
      (49, 17, '22222222222222222222222222233333'),
      (50, 18, '2222222222222222222222223333333'),
      (51, 19, '33333333332222223333333333333'),
      (52, 20, '33333333333333333333333333dd'),
      (53, 21, '33333333333333333333333ddd'),
      (54, 22, 'ddd33333333333333333dddd'),
      (55, 24, 'gggggggggggggggggggg'),
      # THEN THE PARTS. The shoulder: a crease behind the swell over the front leg
      (43, 34, '1'), (44, 34, '2'), (45, 34, '2'), (46, 34, '3'), (47, 35, '3'),
      # the thigh's edge against the flank
      (45, 22, '2'), (46, 23, '2'), (47, 24, '3'), (48, 24, '3'), (49, 24, '3'), (50, 23, 'd'),
      # the grooves down the flank that every axolotl has, none the same length
      (47, 27, '3'), (48, 27, '3'), (49, 27, 'd'), (50, 27, 'd'), (46, 30, '2'), (47, 30, '3'), (48, 30, '3'), (49, 30, 'd'), (50, 30, 'd'),
      (51, 30, 'd'), (48, 33, '3'), (49, 33, 'd'), (50, 33, 'd'),
      # lavender light up the front of the chest
      (43, 48, 'g'), (44, 48, 'g'), (45, 48, 'g'), (46, 48, 'g'), (47, 48, 'g'), (48, 48, 'g'), (49, 48, 'g'),
      # THEN THE DETAIL: glints of wet skin, a few freckles
      (41, 21, 'W'), (41, 38, 'W'), (42, 26, '1'), (43, 30, '1'), (41, 24, '1'), (42, 41, '1'), (45, 27, '2'), (46, 38, '2')])

# The three near gills fan up and back from behind the jaw, each a pale stalk with soft filaments to both sides, every
# second one shorter, so the edge is a comb; the tips of the lower filaments hang free. Salmon where lit, crimson in
# shade, darkest at the root. A third larger than the first typing's. First the one that reaches back (columns): its
# lower filaments, in shade, hang longer than the upper ones,
col(17, 17, 'a'); col(18, 16, 'ahrr'); col(19, 18, 'hr'); col(20, 16, 'aahrrr'); col(21, 18, 'rhrk'); col(22, 16, 'aaahrrrrk')
col(23, 19, 'rhrk'); col(24, 16, 'aaaahrrrrk'); col(25, 19, 'rrhrkk'); col(26, 18, 'aaaahrrrrkk'); col(27, 20, 'rrhrkk')
col(28, 19, 'aaaahrrrkk'); col(29, 21, 'rrhrk'); col(30, 20, 'aaaahrrkk'); col(31, 23, 'rrhkk'); col(32, 22, 'aaahrkkk')
col(33, 24, 'rrhkk'); col(34, 23, 'aaahkkq'); col(35, 25, 'rrhkq'); col(36, 25, 'aahkq'); col(37, 27, 'rhq'); col(38, 27, 'khq')
# then the one that droops over the shoulder (columns),
col(39, 29, 'khq'); col(38, 29, 'ahk'); col(37, 29, 'aahkk'); col(36, 30, 'rhk'); col(35, 29, 'aaahkkk'); col(34, 31, 'rrhkk')
col(33, 29, 'aaaahkkkk'); col(32, 32, 'rrhkk'); col(31, 31, 'aaaahkkkk'); col(30, 33, 'rrhkk'); col(29, 32, 'aaaahkkk')
col(28, 34, 'rrhk'); col(27, 34, 'aaahkkk'); col(26, 36, 'rrhk'); col(25, 36, 'aahk'); col(24, 38, 'ak')
strs([# and in front of both the tall one (rows), leaning back
      (7, 35, 'a'), (8, 34, 'ahr'), (9, 35, 'rh'), (10, 33, 'aaahrr'), (11, 34, 'rrhk'), (12, 32, 'aaaaahrrr'), (13, 34, 'rrrhkk'),
      (14, 31, 'aaaaaahrrrr'), (15, 33, 'rrrrhkk'), (16, 31, 'aaaaaaahrrrr'), (17, 34, 'rrrrhkkk'), (18, 30, 'aaaaaaaahrrrr'),
      (19, 33, 'rrrrrhkkk'), (20, 32, 'aaaaaaahrrrk'), (21, 35, 'rrrrhkkk'), (22, 33, 'aaaaaahrrkk'), (23, 36, 'rrrhkkq'),
      (24, 35, 'aaaaahrkk'), (25, 37, 'rrrhkq'), (26, 36, 'aarrhkq'), (27, 38, 'rkhq'), (28, 38, 'kkh'),
      # tips of its lower filaments hanging free
      (19, 29, 'a'), (21, 31, 'a'), (23, 32, 'a'), (25, 34, 'a')])

strs([# THE HEAD, BIG FORM FIRST: wide and flat, the widest part of her, carried level; the top of the skull a little
      # higher than the snout with a soft dip between; a broad rounded shovel snout; pale on top, pink, rose under the
      # mouth, lavender light under the jaw
      (25, 43, 'hhhhhhhhhh'),
      (26, 41, 'hhhhhhhhhhhhhhhhh'),
      (27, 40, 'hhhhhhhhhhhhhhhhhhhh1'),
      (28, 39, '1hhhhhhhhhhhhhhhhhhh11'),
      (29, 39, '11hhhhhhhhhhhhh11111112'),
      (30, 39, '111111111111111111111222'),
      (31, 39, '211111111111111111111223'),
      (32, 39, '221111111111111111122233'),
      (33, 40, '2211222222222222dddd33'),
      (34, 40, '32111111112222223333'),
      (35, 41, '33322222222223333'),
      (36, 43, '333gggggggg33'),
      (37, 46, 'ggggggg'),
      # the long mouth line curls up at the end of the snout
      (32, 60, 'd'), (31, 61, 'd'),
      # the small gold eye under its lid, a white glint in it; the far eye's bump; a nostril; freckles
      (28, 49, 'OOOO'), (29, 49, 'eWeO'), (30, 49, 'EeeO'), (31, 49, '2222'),
      (27, 57, 'OO'), (28, 57, 'eO'), (29, 59, '3'), (26, 45, 'W'), (27, 44, '1'), (28, 46, '1'), (27, 53, '1')])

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
