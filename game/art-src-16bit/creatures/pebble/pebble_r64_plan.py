"""Pebble, the mossy stone tortoise: standing frame, typed from an empty grid in the 64 colours (64x64, faces right,
lowest outline on row 60). The same creature as today's: a low boulder of stacked slabs under a dome of moss with a twig
and a bud, a square head with two amber eyes glowing in a dark slit under a heavy brow, two small teeth, three stout
stone legs. No old pixel underneath: this file reads no other picture.

More in it than before: the slabs in three bands with chipped corners and warm cracks, moss in tufts with strands
hanging over the stone, a lit muzzle under the brow, toes as separate plates. Light from the top left.

Typed by hand, part by part, far parts first. STRS places typed strings ('.' leaves what is there); COL a typed column;
a TUFT is one of three typed clumps of moss put at a typed place (the ones in shade one tone darker). An outline pass
then closes the outer edge. Writes pebble_r64_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
# stone: gold where the sun catches an edge, tan, olive in the shade, dark brown, and a violet dark for cracks and deep shade
LEG = {'O': '#2e222f', 'h': '#fbb954', '1': '#ab947a', '2': '#676633', '3': '#4c3e24', 'd': '#3e3546',
       'A': '#cddf6c', 'a': '#91db69', 'r': '#a2a947', 'm': '#239063', 'M': '#165a4c',
       'W': '#fbff86', 'g': '#f9c22b', 'e': '#f79617', 'c': '#c7dcd0', 'y': '#9babb2'}
L = [['.'] * W for _ in range(H)]
def strs(lines, swap=None):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = (swap or {}).get(ch, ch)
def col(x, y, letters):
    for i, ch in enumerate(letters): L[y + i][x] = ch

strs([# the far front leg, under the head, in shade
      (43, 50, '3333333'), (44, 50, '3333333'), (45, 50, '3333333d'), (46, 50, '3333333d'), (47, 50, '3333d33d'), (48, 50, '3333d3dd'),
      (49, 50, 'dddd3ddd'),
      (50, 49, '2233333333'), (51, 49, '333d333d33'), (52, 49, '333d333d3d'), (53, 49, '333d33dddd'), (54, 49, '33dd3ddddd'),
      (55, 49, '3333.333dd'), (56, 49, '333..33dd')])

strs([# the body: one low rounded boulder under the moss, cracked like a shell: a big slab in the middle and six round it,
      # the cracks running out from its corners to the edge. Each slab is lit along its upper left and falls to shade at
      # its lower right; the lower ones lie in shade. First the stone in the moss's shadow:
      (26, 10, 'dddddddddddddddddddddddddddddddddddddd'),
      (27, 9, '33333333' 'd' '333333333333333333333' 'd' '333333333'),
      (28, 8, 'hh11111122' 'd' 'hh11111111111111122' 'd' 'h111122233'),
      (29, 8, 'h1111111122' 'd' '1h1111111111111222' 'd' '1111222333'),
      (30, 7, '111111111222' 'd' '11111111h11112222' 'd' '11122222333'),
      (31, 7, '1111111112222' 'd' '1111111111222222' 'd' '11222223333'),
      (32, 7, '11111111222222' 'd' '21111122222223' 'd' '122222233333'),
      (33, 7, '111111222222223' 'dddddddddddddd' '2222222333333'),
      # the big slab, the brightest thing on the body, lit along its top
      (34, 7, '11112222222223' 'd' 'hhhhhhhhhhhh11' 'd' '222222333333'),
      (35, 7, '1112222222223' 'd' 'h1hh1111h1111111' 'd' '22223333333'),
      (36, 8, '122222222233' 'd' 'h1111111111111112' 'd' '2233333333'),
      (37, 7, '222222222333' 'd' '1111111111111111122' 'd' '2333' 'ddddd'),
      (38, 7, '222222223333' 'd' '111h1111111111111122' 'd' 'ddd' '23333'),
      (39, 7, '22222333333' 'd' '111111111111111111222' 'd' '22333333'),
      (40, 7, '2333333' 'dddd' 'd' '11111111112111112222' 'd' '223333333'),
      (41, 7, 'ddddddd' '22222' 'd' '2111111111111122223' 'd' '233333333'),
      (42, 8, '22222222333' 'd' '221111111111222233' 'd' '3333333333'),
      (43, 7, '2222222333333' 'd' '22211111112222333' 'd' '33333333dd'),
      (44, 7, '22222333333333' 'd' '222222222223333' 'd' '333333333dd'),
      (45, 8, '22233333333333' 'd' '2222222333333' 'd' '3333333333dd'),
      (46, 8, '333333333333333' 'dddddddddddddd' '333333333ddd'),
      # the lower slabs and the underside, curving up to both ends
      (47, 9, '3333333333333' 'd' '22223333333333' 'd' '3333333ddd'),
      (48, 10, '33333333ddd' 'd' '3333333333333ddd' 'd' '3333dddd'),
      (49, 12, '3333333dd' 'd' '333333333333ddddd' 'd' 'ddddd'),
      (50, 14, 'ddddddddddddddddddddddddddddd'),
      # pits in the stone, a glint on the big slab, specks of moss that have taken hold
      (31, 12, 'd'), (30, 27, 'd'), (31, 42, 'd'), (44, 11, 'd'), (48, 28, 'd'), (42, 43, 'd'), (36, 30, '2'), (37, 14, 'h'),
      (34, 23, 'cc'), (37, 15, 'r'), (38, 15, 'm'), (33, 41, 'r'), (43, 25, 'r'), (44, 25, 'm'), (30, 10, 'r')])

strs([# the head: a block with worn corners; a brow that juts a pixel, the dark slit with the two amber eyes and their
      # glow on the stone under them, a lit muzzle, the mouth with two small teeth standing up over the lip, a rounded
      # jaw; one crack down the forehead
      (22, 49, 'hhhhhhh'),
      (23, 47, '1hhhhhhhhh1'),
      (24, 46, '11h1111d111122'),
      (25, 45, '2111111d11112223'),
      (26, 45, '21111111d1122223'),
      (27, 45, '211h1111111122233'),
      (28, 45, '22111111112222333'),
      (29, 46, 'd333333333333333'),
      (30, 46, 'OOOOOOOOOOOOOd3'),
      (31, 46, 'OgWWgOOOOOgWgOd'),
      (32, 46, 'OeggeOOOOOegeO3'),
      (33, 46, 'dOeOOOOOOOOeOd3'),
      (34, 46, '21hhhhhhhh12233'),
      (35, 46, '211111111222333'),
      (36, 46, '222c2222c222333'),
      (37, 46, 'dddcydddcyddd33'),
      (38, 47, '2222222222333'),
      (39, 47, '2111111122233'),
      (40, 48, '22222223333'),
      (41, 49, '333333333'),
      (42, 50, 'ddddddd')])

strs([# the near hind leg: a stump with a lit top, an ankle crease and three toes of different widths, notched apart
      (47, 8, 'hhhh1111122'),
      (48, 7, '1h1111112222'),
      (49, 6, '11111111222223'),
      (50, 6, '11121112222233'),
      (51, 6, '21111222222333'),
      (52, 7, 'dddddd3ddddd3'),
      (53, 6, '1111d11111d112'),
      (54, 6, '1122d11222d223'),
      (55, 6, '2222d22222d233'),
      (56, 6, '2223d22233d333'),
      (57, 6, '2333.23333.333'),
      (58, 6, '333..3333..33'),
      # the near front leg: wider, nearer to us
      (50, 27, 'hhhhhhhhhhhhh122'),
      (51, 25, '1h111111111112222223'),
      (52, 25, '11111211122222222233'),
      (53, 26, 'dddddd3ddddddddddd3'),
      (54, 25, '111111d1111111d11112'),
      (55, 25, '111122d1111222d11223'),
      (56, 25, '112222d1122222d22233'),
      (57, 25, '222233d2222333d23333'),
      (58, 25, '233333.2333333.3333'),
      (59, 26, '3333...33333...33')])

strs([# the moss: a dome over the back, lit at the top left, in shade to the right; its lower edge ragged
      (9, 26, 'aaaaaarrr'),
      (10, 22, 'aaaaaaaaaarrrrrrm'),
      (11, 19, 'aaaaaaaaaaaarrrrrrrrmmm'),
      (12, 17, 'aaaaaaaaaaaaarrrrrrrrrrmmmm'),
      (13, 15, 'aaaaaaaaaaaaaarrrrrrrrrrrmmmmmm'),
      (14, 14, 'aaaaaaaaaaaaaarrrrrrrrrrrrmmmmmmm'),
      (15, 13, 'aaaaaaaaaaaaaarrrrrrrrrrrrrmmmmmmmm'),
      (16, 12, 'aaaaaaaaaaaaarrrrrrrrrrrrrrmmmmmmmmmm'),
      (17, 11, 'aaaaaaaaaaaarrrrrrrrrrrrrrrmmmmmmmmmmmm'),
      (18, 10, 'aaaaaaaaaaarrrrrrrrrrrrrrrrmmmmmmmmmmmmmm'),
      (19, 10, 'aaaaaaaaarrrrrrrrrrrrrrrrrmmmmmmmmmmmmmmm'),
      (20, 9, 'aaaaaaaarrrrrrrrrrrrrrrrrrmmmmmmmmmmmmmmmmm'),
      (21, 9, 'aaaaaarrrrrrrrrrrrrrrrrrrmmmmmmmmmmmmmmmmmm'),
      (22, 9, 'rrrrrrrrrrrrrrrrrrrrrrrrmmmmmmmmmmmmmmmmmmmm'),
      (23, 9, 'rrrrrrrrrrrrrrrrrrrrmmmmmmmmmmmmmmmmmmmmmmMM'),
      (24, 9, 'rrmrrrrmmrrrrmMrrrmmrrrrmmMmmmrrmmMmmmmmMMm'),
      (25, 9, 'rmM.mrmmM..mrmM.mmrmM..mmmM.mrmmM.mmmmM.mMM')])
# strands of moss hanging over the stone, no two the same length
col(10, 26, 'rrmmM'); col(11, 26, 'rmM'); col(14, 26, 'rmmM'); col(20, 26, 'rmM'); col(21, 26, 'rrmM'); col(27, 26, 'mM')
col(33, 26, 'rmmmM'); col(34, 26, 'mM'); col(40, 26, 'rmM'); col(44, 26, 'mmmM'); col(45, 26, 'mM'); col(50, 26, 'mM')

T1 = ['.AAAAA.', 'AAaaaar', 'aaarrrm', '.rmmmm.']
T2 = ['.AAA.', 'Aaaar', '.rmm.']
T3 = ['.AAAA.', 'Aaaaar', 'aarrrm', '.mmmM.']
SHADE = {'A': 'a', 'a': 'r', 'r': 'm', 'm': 'M'}
def tuft(x, y, t, shade=False):
    strs([(y + j, x, row) for j, row in enumerate(t)], SHADE if shade else None)
tuft(24, 8, T1); tuft(32, 9, T2)
tuft(18, 12, T3); tuft(27, 13, T1); tuft(36, 12, T3)
tuft(13, 15, T1); tuft(21, 16, T2); tuft(31, 17, T3); tuft(40, 15, T1, True)
tuft(10, 19, T3); tuft(17, 20, T1); tuft(25, 20, T3); tuft(35, 21, T1, True); tuft(43, 19, T3, True); tuft(47, 21, T2, True)

strs([# a forked twig with one leaf, and a bud about to open
      (5, 24, 'd.d'), (6, 24, 'd.dA'), (7, 25, 'daa'), (8, 25, 'd'),
      (5, 36, 'W'), (6, 35, 'AWA'), (7, 36, 'm'), (8, 36, 'm')])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Pebble, standing 1, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline row 60).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'pebble_r64_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('pebble_r64_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
