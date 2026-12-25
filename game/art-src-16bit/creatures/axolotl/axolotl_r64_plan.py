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
An outline pass then closes the outer edge. Writes axolotl_r64_1.txt.

Room on the canvas: she fills it from the tail's outline in column 0 to the snout's outline in column 62, exactly as
today's does (0 to 62), so one free column stays at the right. The tail leaves no room to move her left. Frames that
push the head forward (walk, attack) have that one column; anything more must come from the body leaning, not from
the head sliding, or the frame needs a wider canvas."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'W': '#ffffff', 'h': '#eaaded', '1': '#ed8099', '2': '#cf657f', '3': '#a24b6f', 'd': '#6b3e75',
       'a': '#f68181', 'p': '#ed8099', 'r': '#f04f78', 'k': '#c32454', 'q': '#831c5d',
       'c': '#ffffff', 'y': '#eaaded', 'o': '#cf657f', 'g': '#a884f3', 'e': '#f9c22b', 'E': '#f79617'}
L = [['.'] * W for _ in range(H)]
def strs(lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = ch

def col(x, y, letters):
    for i, ch in enumerate(letters): L[y + i][x] = ch

strs([# the tail: one long curve sweeping up behind, thin at the tip, thick at the root, lit on its outer side, a thin
      # pale fin along the outer edge and under the root, a lavender stripe where fin meets skin; the white edge is
      # broken in places, mostly low down, so it is a wet glint and not a stripe
      (20, 5, 'cc'), (21, 4, 'chh'), (22, 4, 'ch1'), (23, 3, 'chh1'), (24, 3, 'chh12'), (25, 2, 'chh12'), (26, 2, 'chh112'),
      (27, 2, 'chh112'), (28, 1, 'chhh12'), (29, 1, 'yhh1123'), (30, 1, 'yhh1123'), (31, 1, 'chh1123'), (32, 1, 'chhh123'),
      (33, 1, 'chhh1123'), (34, 1, 'cyhh1123'), (35, 1, 'yyhh1123'), (36, 1, 'yyhhh1123'), (37, 1, 'cyhhh1123'),
      (38, 2, 'cyhhh11223'), (39, 2, 'yyyhhh11223'), (40, 2, 'ccyhhhh111223'), (41, 3, 'cyyhhhhhh1111'), (42, 3, 'ccyyhhhhhhhhh'),
      (43, 4, 'yyyyghhhhhhhh'), (44, 4, 'ccyyg11111111'), (45, 5, 'ccyyg1111111'), (46, 6, 'cyyyyg111111'), (47, 7, 'cccyyg2222222'),
      (48, 8, 'yccyyyg22222'), (49, 10, 'yyccyyg2222'), (50, 12, 'yyyccyy333'), (51, 14, 'yyyyy')])

strs([# the two far gills, behind the head, in shade: each a stalk with a few short filaments, in the dark tones
      (15, 46, 'k'), (16, 45, 'krk'), (17, 46, 'rk'), (18, 44, 'kkrkk'), (19, 46, 'rq'), (20, 44, 'kkkrkk'), (21, 46, 'qrq'),
      (22, 44, 'kkkrkkk'), (23, 46, 'qrqq'), (24, 45, 'kkrkq'), (25, 46, 'qrqq'),
      (16, 57, 'k'), (17, 56, 'krk'), (18, 57, 'rq'), (19, 54, 'kkkrkk'), (20, 55, 'qrq'), (21, 53, 'kkkrkkk'), (22, 55, 'qrq'),
      (23, 53, 'kkrkk'), (24, 54, 'qrqq'), (25, 53, 'kqrqq'), (26, 53, 'qqq')])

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
      (41, 21, 'W'), (41, 38, 'W'), (42, 26, '1'), (41, 24, '1'), (42, 41, '1'), (45, 27, '2'), (46, 38, '2'),
      # soft dips of pink coming up into the pale band of the back: by the tail's root, above the hip, behind the shoulder
      (43, 16, '11'), (43, 19, '111111'), (42, 21, '111'), (44, 30, '1111'), (43, 31, '11')])

# The three near gills fan up and back from behind the jaw, each a pale stalk with soft filaments to both sides. They
# are feathers, not combs: the filaments differ in length, two join here and there, a gap is left now and then, and
# some tips hang free. Pink where lit, hot pink in shade, crimson only in the deep gaps, darkest at the root. A third
# larger than the first typing's. First the one that reaches back (columns),
col(17, 17, 'p'); col(18, 16, 'phr'); col(19, 17, 'phrr'); col(20, 15, 'ppphrrr'); col(21, 18, 'rhr'); col(22, 16, 'ppphrrrr')
col(23, 17, 'p'); col(23, 19, 'rhrr'); col(24, 15, 'ppppphrrrr'); col(24, 26, 'r'); col(25, 19, 'rrhrr'); col(26, 18, 'pppphrrrrr'); col(27, 19, 'ppphrrk')
col(28, 20, 'ppphrrrr'); col(29, 22, 'rhr'); col(30, 19, 'ppppphrrr'); col(31, 23, 'rrhrk'); col(32, 22, 'ppphrrk')
col(33, 24, 'rrhrk'); col(34, 23, 'ppphrkq'); col(35, 25, 'rrhkq'); col(36, 25, 'prhkq'); col(37, 27, 'rhq'); col(38, 27, 'khq')
# then the one that droops over the shoulder (columns),
col(39, 29, 'rhq'); col(38, 29, 'phr'); col(37, 29, 'pphrr'); col(36, 30, 'rhr'); col(35, 29, 'ppphrrr'); col(34, 30, 'pprhrrk')
col(33, 29, 'pppphrrrr'); col(32, 33, 'rhrk'); col(31, 31, 'pppphrrrr'); col(30, 33, 'rrhrr'); col(29, 33, 'ppphrr'); col(29, 40, 'r')
col(28, 35, 'rhrk'); col(27, 34, 'ppphrrr'); col(26, 36, 'prhr'); col(25, 36, 'pphr'); col(24, 38, 'pr')
strs([# and in front of both the tall one (rows), leaning back
      (7, 35, 'a'), (8, 34, 'phr'), (9, 34, 'pph'), (10, 33, 'ppphrr'), (11, 35, 'rhr'), (12, 31, 'appppphrr'),
      (13, 33, 'pprrhrk'), (14, 32, 'ppppphrrrr'), (15, 35, 'rrhr'), (16, 30, 'apppppphrrr'), (17, 31, 'p.pprrrhrrk'),
      (18, 32, 'pppppphrrrrr'), (19, 34, 'rrrrhrk'), (20, 31, 'appppppphrrr'), (21, 30, 'p...prrrrhrkk'), (22, 34, 'ppppphrrr'),
      (23, 33, 'p.rrrrhkk'), (24, 36, 'pppphrr'), (25, 35, 'p.rrrhkq'), (26, 36, 'pprrhrq'), (27, 38, 'rrhq'), (28, 38, 'kkh')])

strs([# THE HEAD, BIG FORM FIRST: wide and flat, the widest part of her, carried level. Blunt and round, not pointed:
      # the skull keeps its height forward and the snout ends in a soft round front about 8 px tall; the lower jaw
      # comes nearly as far forward as the upper. The lilac cap is deep on the crown, lifts over the eye, comes down
      # along the top of the snout and thins at the tip. A round full cheek behind the mouth corner, pale on top,
      # pink turning under it. Lavender light under the jaw.
      (25, 42, '1hhhhhhhhhhhhh11'),
      (26, 40, '1hhhhhhhhhhhhhhhh111'),
      (27, 39, '1hhhhhhhhhh11hhhhh1111'),
      (28, 38, '2hhhhhhhh111111hhhhh1112'),
      (29, 38, '211111111111111hhhh11122'),
      (30, 38, '2111hhhhhh11111111111122'),
      (31, 38, '211hhhhhhh12222111111222'),
      (32, 38, '2211hhhh1113111111111222'),
      (33, 38, '322111111122333333333333'),
      (34, 39, '3222222222221111112233'),
      (35, 40, '33222222222222223333'),
      (36, 42, '333gggggggggg333'),
      (37, 45, 'gggggggggg'),
      # the smile: a long soft line that ends under the eye in a small upward hook, one darker pixel in its corner
      (33, 50, 'd'), (32, 49, '3'),
      # the small gold eye, a pixel larger, a white glint in it, its dark pupil looking forward; a soft shade under
      # it and no hard lid above; the far eye; a nostril; freckles
      (28, 49, 'eWeO'), (29, 49, 'eeOO'), (30, 49, 'Eee3'),
      (27, 57, '11'), (28, 57, 'eO'), (29, 59, '3'), (26, 44, 'W'), (27, 42, '1'), (26, 48, '1'), (27, 54, '1')])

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
