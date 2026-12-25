"""Fawn: standing frame, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline on row 62).
The same creature as today's: a slender spotted fawn, two big leaves for ears, a mane of leaf sprigs down the back of
the neck onto the withers, three leaves for a tail, a pale bib down the neck and chest, a green eye, a dark nose,
small dark hooves. No old pixel underneath: this file reads no other picture.

She should look young and light, as if she might run: a shallow body with a round rump, a soft dip behind the shoulder
and a belly tucked up toward the hind legs; a slim neck leaning forward, narrower at the throat; a round forehead, a
short fine muzzle and a large eye set low; thin legs with a knee in front and a hock that points back, the far front
leg a little forward.

Order of work: the big light and dark first (gold where lit, following the round forms down over haunch and
shoulder; a narrow orange turn; tan as the large middle; a thin dusty turn; dark brown under the belly and down
the back edge of the far legs), then the parts, then the detail. Light from the top left.

Typed by hand, part by part, far parts first. STRS places typed strings ('.' leaves what is there). An outline pass
then closes the outer edge. Writes fawn_r64_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
# coat: h pale top edge, g gold, o orange turn, 1 tan, 2 dusty turn, d dark brown; s spots, c bib
# (both the pale of the top edge), w white; leaves Y A B C D from lit edge to midrib; k hoof and nose; e the eye's green
LEG = {'O': '#2e222f', 'h': '#fdcbb0', 'g': '#fbb954', 'o': '#e6904e', '1': '#ab947a', '2': '#966c6c',
       'd': '#4c3e24', 's': '#fdcbb0', 'c': '#fdcbb0', 'w': '#ffffff',
       'Y': '#cddf6c', 'A': '#91db69', 'B': '#1ebc73', 'C': '#239063', 'D': '#165a4c', 'k': '#3e3546', 'e': '#91db69'}
L = [['.'] * W for _ in range(H)]
def strs(lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = ch

strs([# the far legs, in shade: tan with a dark brown back edge (no grey, no red), a darker pixel at knee and hock, a
      # pale mark above the hoof. The far front leg stands a little forward.
      (42, 43, '111'), (43, 43, '11d'), (44, 43, '11d'), (45, 44, '11d'), (46, 44, '11d'), (47, 44, '11d'), (48, 45, '11d'),
      (49, 45, '11dd'), (50, 45, '1dd'), (51, 46, '1d'), (52, 46, '1d'), (53, 46, '1d'), (54, 46, '1d'), (55, 46, '1d'), (56, 46, '1d'),
      (57, 46, 'h1d'), (58, 46, 'kkkk'), (59, 46, 'kkkk'),
      (43, 25, '11d'), (44, 25, '11d'), (45, 25, '11d'), (46, 24, '11d'), (47, 23, '11d'), (48, 22, 'd1d'), (49, 22, '11d'),
      (50, 23, '1d'), (51, 23, '1d'), (52, 23, '1d'), (53, 24, '1d'), (54, 24, '1d'), (55, 24, '1d'), (56, 24, '1d'), (57, 24, 'h1d'),
      (58, 24, 'kkkk'), (59, 24, 'kkkk')])

strs([# the tail: three separate broad leaves, each with a lit edge and a midrib. One stands up,
      (21, 15, 'A'), (22, 14, 'YA'), (23, 14, 'YAC'), (24, 13, 'YACB'), (25, 13, 'YAACB'), (26, 13, 'YAACB'), (27, 13, 'AAACBB'),
      (28, 14, 'AACBB'), (29, 14, 'AACBB'), (30, 15, 'ACBB'), (31, 15, 'ACB'), (32, 16, 'CB'), (33, 16, 'CC'),
      # one leans up and back,
      (24, 6, 'YA'), (25, 6, 'YAA'), (26, 6, 'YAAC'), (27, 7, 'AAACB'), (28, 8, 'AACBB'), (29, 9, 'ACCB'), (30, 10, 'ACBB'),
      (31, 11, 'ACB'), (32, 12, 'ACB'), (33, 13, 'CBB'), (34, 14, 'CB'),
      # and one lies back, its midrib along it
      (35, 9, 'YYAAAA'), (36, 7, 'YAAAAAAAB'), (37, 5, 'YAACCCCCCCB'), (38, 6, 'ABBBBBBBBC'), (39, 8, 'BBBBBCC'), (40, 10, 'CCCC')])

strs([# THE BODY, BIG FORM FIRST: a round rump, a soft dip behind the shoulder, the belly tucked up toward the hind
      # legs. The gold follows the round forms and runs down haunch and shoulder in two soft tongues into the near legs,
      # with a narrow orange turn into the tan;
      # under the belly a thin dusty turn, then dark brown along the lowest edge.
      (31, 20, 'hhhhhh'), (31, 37, 'hgggggccc'),
      (32, 19, 'hgggggggh'), (32, 35, 'hhgggggggccc'),
      (33, 18, 'hggggggggghhhhhhhggggggggcccc'),
      (34, 17, 'hgggggggggggggggggggggggggcccc'),
      (35, 16, 'hgggggggggggooooogggggggggccwcc'),
      (36, 16, 'ggggggggggoo11111ooogggggggcwwc'),
      (37, 15, 'ggggggggooo1111111111ooogggggcwc'),
      (38, 15, 'ggggggggoo11111111111oogggggccc'),
      (39, 15, 'gggggggoo11111111111111oogggo1cc'),
      (40, 16, 'gggggoo112222222221111ogggo122'),
      (41, 16, 'gggoo1222ddddddddd22222ogg12'),
      (42, 17, 'ggo1122dd'), (42, 30, 'ddddddddogg122'),
      (43, 18, 'go122dd'), (43, 34, 'ddddddd22'),
      (44, 37, 'ddddd'),
      # tufts breaking the bib's edge on the chest
      (33, 42, 'c'), (35, 41, 'c'), (37, 43, 'c'),
      # THEN THE DETAIL: the spots, in two loose rows that follow the curve of the back and the haunch, of different
      # sizes, none in a straight line, fading out toward the belly
      # (white where they lie on the gold, the pale of the bib where they lie on the tan, so both show at game size)
      (33, 21, 'ww'), (34, 21, 'w'), (33, 25, 'w'), (35, 24, 'ww'), (34, 28, 'ww'), (35, 31, 's'), (36, 31, 's'), (34, 34, 'ww'),
      (35, 34, 'w'), (33, 38, 'w'), (34, 40, 'ww'),
      (36, 18, 'ww'), (37, 18, 'w'), (37, 22, 'w'), (38, 21, 's'), (37, 26, 'ss'), (38, 30, 's'), (37, 34, 'ss'), (38, 38, 's'),
      (36, 39, 'w'), (39, 24, 's'), (39, 33, 's')])

strs([# the neck: slim, leaning forward from the shoulder, narrower at the throat; the pale bib curves down its front
      # and widens toward the chest, a white stripe in it, one tuft breaking its edge
      (30, 38, 'hggoocwc'), (29, 39, 'hggocwc'), (28, 40, 'hggccwc'), (27, 40, 'hggocwc'), (26, 41, 'hgocwc'), (25, 41, 'hggocwc'),
      (24, 42, 'hgocwc'), (23, 42, 'hgoccc'), (22, 43, 'hgoccc'), (21, 43, 'hgo1cc'), (20, 43, 'go11cc1')])

strs([# the ears: two big leaves. The near one: a lit edge along its top, a midrib, two veins, a small notch below
      (2, 31, 'BAAYYYYY'), (3, 31, 'BBCAAAAYYY'), (4, 32, 'BBBCCAAAAAY'), (5, 33, 'BBBBCAAAAAY'), (6, 33, 'BBBBBCAAAAY'),
      (7, 34, 'BBBBBCCAAAY'), (8, 35, 'BBBBBBCAAY'), (9, 37, 'BBBBBCAA'), (10, 37, 'BBBBBCAA'), (11, 39, 'BBCA'),
      (5, 35, 'C'), (7, 37, 'C'), (4, 39, 'B'), (6, 41, 'B'),
      # the far one, a step darker
      (1, 55, 'ABBC'), (2, 53, 'ABBDCC'), (3, 52, 'ABBDCC'), (4, 50, 'ABBBDCCC'), (5, 49, 'ABBBDCCC'), (6, 49, 'ABBDCCC'),
      (7, 49, 'BBDCC'), (8, 48, 'BBBDCC'), (9, 48, 'BBDCCC'), (10, 48, 'BDCC'), (11, 47, 'DCCC')])

strs([# the head: a round forehead, a short fine muzzle of soft cream, gold cheeks (no dark mask), tan only under the jaw
      (10, 45, 'hhhhh'), (11, 43, 'hhhgggggg'), (12, 42, 'hgggggggggg'), (13, 42, 'hggggggggggg'), (14, 41, 'hggggggggggggo'),
      (15, 41, 'gggggggggggccccc'), (16, 41, 'ggggggggggcccccckO'), (17, 41, 'oggggggggoccccccOO'), (18, 42, 'oogggooocccccccc'),
      (19, 43, '1oooooccccc11'),
      # a small mouth, a nostril's shade
      (18, 54, '222'), (16, 56, '1'),
      # the eye is the heart of her: large, set low, a dark lash line over it, a white glint, its lower half her green,
      # a pale ring under it
      (13, 46, 'OOOO'), (14, 46, 'OwOO'), (15, 46, 'OeeC'), (16, 46, 'hhhh'), (12, 45, 'O')])

strs([# the leaf mane: small pointed leaves of different sizes, overlapping, down the back of the neck; the last and
      # largest lies back on the withers
      (18, 39, 'YA'), (19, 37, 'YAAAB'), (20, 36, 'YACCBB'), (21, 38, 'BBBCC'),
      (23, 38, 'YAAA'), (24, 35, 'YAAAAAB'), (25, 34, 'AACCCBB'), (26, 36, 'BBBCC'),
      (27, 37, 'YAB'), (28, 36, 'ACBB'),
      (29, 33, 'YYAAAA'), (30, 31, 'YAAAAAA'), (31, 29, 'AACCCCCC'), (32, 30, 'BBBBB')])

strs([# the near front leg: a forearm, a knee in front, a thin cannon, a fetlock, a small hoof; gold down its lit front,
      # a darker pixel at each joint, a pale mark above the hoof
      (43, 37, 'ggo12'), (44, 37, 'ggo12'), (45, 38, 'gg12'), (46, 38, 'gg12'), (47, 38, 'g11'), (48, 38, 'g11'), (49, 38, 'g11'),
      (50, 38, 'hg12'), (51, 38, 'g12d'), (52, 38, 'g12'), (53, 38, 'g1'), (54, 38, 'g1'), (55, 38, 'g1'), (56, 38, 'g1'), (57, 38, 'g1'),
      (58, 38, 'g1d'), (59, 38, 'h1'), (60, 38, '2kkk'), (61, 37, 'kkkkk'),
      # the near hind leg: a thigh, a hock that points back, a thin cannon, a small hoof
      (44, 18, 'ggo12d'), (45, 18, 'gg112'), (46, 18, 'gg12'), (47, 17, 'gg12'), (48, 16, 'gg12'), (49, 15, 'hg12'), (50, 15, 'g12d'),
      (51, 16, 'g12'), (52, 16, 'g1'), (53, 16, 'g1'), (54, 17, 'g1'), (55, 17, 'g1'), (56, 17, 'g1'), (57, 17, 'g1'), (58, 17, 'g1d'),
      (59, 18, 'h1'), (60, 18, '2kkk'), (61, 17, 'kkkkk')])

# ---- tidy pass (the hub, 2026-12-25: no scattered single pixels, every pixel belongs to a shape you can name). Typed by hand: (x, y, tone) ----
TIDY = [(54, 14, 'g'), (56, 16, 'c'), (43, 19, 'o'), (49, 20, 'c'),                                    # face: four loose shade pixels on the bridge of the nose, beside the nose, under the cheek, on the chin
        (44, 31, 'w'), (45, 32, 'w'), (45, 33, 'w'), (45, 34, 'w'), (44, 35, 'c'), (45, 35, 'w'),      # chest: the white blaze runs unbroken from the throat into the chest patch
        (25, 33, 'g'), (38, 33, 'g'), (21, 34, 'g'), (34, 35, 'g'), (18, 37, 'g'),                     # spots: every spot on the back is a pair now; five odd single ones go,
        (40, 36, 'w'), (21, 37, 'w'),                                                                  # two single ones become pairs
        (21, 38, 'g'), (30, 38, '1'), (38, 38, 'g'), (24, 39, '1'), (33, 39, '1'),                     # belly: five single pale spots go; the three pairs stay
        (34, 4, 'C'), (35, 5, 'B'), (37, 7, 'B'), (39, 4, 'A'), (41, 6, 'A'),                          # the near ear leaf: its midrib is one line; the loose dashes beside it go
        (54, 2, 'A'), (37, 28, 'B'),                                                                   # the far ear leaf's lit edge joins up; the small neck leaf has one shade
        (8, 36, 'Y'), (6, 37, 'Y'), (15, 36, 'C'),                                                     # the lowest tail leaf: its lit edge is one line, its root one shade
        (22, 48, '1'), (18, 50, '2'), (41, 51, '2'), (19, 58, '1'), (40, 58, '1'), (18, 60, 'k'), (38, 60, 'k'),   # legs: loose shade pixels at the knees, pasterns and hooves
        (15, 50, 'h'), (38, 49, 'h'),                                                                  # the lit knee of each near leg is 2 px
        (25, 57, 'h'), (47, 57, 'h'), (19, 59, 'h'), (39, 59, 'h')]                                    # the pale fetlock above every hoof is 2 px
for x, y, c in TIDY:
    assert L[y][x] != '.', (x, y)
    L[y][x] = c

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Fawn, standing 1, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline row 62).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'fawn_r64_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('fawn_r64_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
