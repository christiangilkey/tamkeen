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
# stone in four steps, warm: tan where lit, pink-brown in the middle, plum-brown in the dark, dark brown underneath; a few
# peach pixels on the top edges; olive only where it is damp under the moss. Gold only in the eyes and their glow.
LEG = {'O': '#2e222f', 'h': '#fdcbb0', '1': '#ab947a', '2': '#966c6c', '3': '#694f62', 'd': '#4c3e24', 'o': '#676633',
       'A': '#cddf6c', 'a': '#91db69', 'r': '#a2a947', 'm': '#239063', 'M': '#165a4c',
       'W': '#fbff86', 'g': '#f9c22b', 'e': '#f79617', 'c': '#c7dcd0', 'y': '#9babb2'}
L = [['.'] * W for _ in range(H)]
def strs(lines, swap=None):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = (swap or {}).get(ch, ch)
def col(x, y, letters):
    for i, ch in enumerate(letters): L[y + i][x] = ch

strs([# the far front leg, under the head, in shade: a shank and two round toe stones, a claw tip on each
      (42, 51, '3333d'), (43, 50, '33333dd'), (44, 50, '33333dd'), (45, 50, '3333ddd'), (46, 50, '3333ddd'), (47, 50, '333dddd'),
      (48, 50, '333dddd'), (49, 50, '333dddd'), (50, 50, '33ddddd'), (51, 50, '3dddddd'), (52, 50, 'ddddddd'),
      (53, 50, '333'), (54, 49, '33333'), (55, 49, '333dd'), (56, 49, '33ddd'), (57, 49, 'ddddy'),
      (53, 56, '33'), (54, 55, '3333'), (55, 55, '33dd'), (56, 55, '3ddd'), (57, 55, 'dddy')])

strs([# THE BIG FORM FIRST: the whole boulder as one round mass in four steps, each one a large connected area: lit at
      # the top left under the moss (1), the middle (2), dark toward the belly and the right (3), darkest underneath and
      # under the head (d). Damp olive only right under the moss (o). The back edge low down gets a rim of light.
      (26, 10, 'oooooooooooooooooooooooooooooooooooooo'),
      (27, 9, 'oooooooooooooooooooooooooooooooooooooooo'),
      (28, 8, '111111111111111111111122222222223333333dd'),
      (29, 8, '111111111111111111111122222222223333333dd'),
      (30, 7, '111111111111111111111112222222222333333ddd'),
      (31, 7, '111111111111111111111122222222222333333ddd'),
      (32, 7, '111111111111111111111122222222222333333ddd'),
      (33, 7, '111111111111111111111222222222223333333ddd'),
      (34, 7, '11111111111111111112222222222222333333dddd'),
      (35, 7, '11111111111111111222222222222223333333dddd'),
      (36, 7, '11111111111111122222222222222233333333dddd'),
      (37, 7, '1111111111112222222222222222233333333ddddd'),
      (38, 7, '1111111112222222222222222223333333333ddddd'),
      (39, 7, '111111222222222222222222233333333333dddddd'),
      (40, 7, '11122222222222222222222333333333333ddddddd'),
      (41, 7, '1222222222222222222233333333333333dddddddd'),
      (42, 7, '12222222222222222333333333333333dddddddddd'),
      (43, 7, '122222222222223333333333333333dddddddddddd'),
      (44, 7, '122222222233333333333333333ddddddddddddddd'),
      (45, 8, '1222233333333333333333ddddddddddddddddddd'),
      (46, 9, '13333333333333333ddddddddddddddddddddddd'),
      (47, 10, '13333333333ddddddddddddddddddddddddddd'),
      (48, 12, '33ddddddddddddddddddddddddddddddddd'),
      (49, 14, 'ddddddddddddddddddddddddddddddd'),
      (50, 17, 'dddddddddddddddddddddddddd'),
      # (those rows are typed from four numbers each: where the row starts and where the middle, the dark and the darkest
      # begin; the three edges curve, bulging to the lower right.)
      # peach where the top of the rump catches the sun, and along the top edge
      (28, 9, 'hhhhh'), (29, 8, 'hhhh'), (30, 8, 'hhh'), (31, 8, 'hh'), (28, 21, 'hhh'), (29, 22, 'h'), (28, 26, 'hh'),
      # worn planes in the lit stone: short strokes of shade with light above them, following the roundness
      (33, 9, '222'), (32, 9, 'hh'), (36, 17, '222'), (35, 18, 'hh'), (39, 9, '22'), (34, 21, '22'), (33, 22, 'h'),
      # THEN THE PARTS: only three cracks, uneven, following the roundness. They split the shell into a rump, a flank and
      # a shoulder plate. Each crack: shade on its left, the dark line, a lit edge on its right.
      # the rump's crack
      (27, 18, 'd'), (28, 17, '2dh'), (29, 16, '2dh'), (30, 16, '2dh'), (31, 15, '2dh'), (32, 15, '2d1'), (33, 14, '2dh'), (34, 14, '2d1'),
      (35, 14, '2d1'), (36, 13, '2d1'), (37, 13, '2d1'), (38, 13, '2d1'), (39, 13, '2d1'), (40, 13, '2d1'), (41, 14, '3d1'), (42, 14, '3d2'),
      (43, 14, '3d2'), (44, 15, '3d2'), (45, 15, '3d2'), (46, 16, '3d'), (47, 16, '3d'),
      # the shoulder plate's edge, the long one: it comes down the flank and the front leg comes out from under it
      (27, 33, 'd'), (28, 32, '2d1'), (29, 31, '2d1'), (30, 31, '2d1'), (31, 30, '2d1'), (32, 30, '2d1'), (33, 29, '2d1'), (34, 28, '2d1'),
      (35, 27, '2d1'), (36, 27, '2d1'), (37, 26, '3d1'), (38, 26, '3d1'), (39, 25, '3d1'), (40, 25, '3d1'), (41, 25, '3d1'), (42, 24, '3d2'),
      (43, 24, '3d2'), (44, 24, 'dd2'), (45, 24, 'dd2'), (46, 24, 'dd2'), (47, 25, 'dd2'), (48, 25, 'dd3'), (49, 26, 'dO'),
      (50, 27, 'OOOOOOOOOOOOOOOO'),
      # a short chip near the head
      (27, 41, 'd'), (28, 41, 'd2'), (29, 42, 'd2'), (30, 42, 'd'), (31, 43, 'd'),
      # the shell's rim where the neck comes out of it
      (28, 43, '21'), (29, 43, '21'), (30, 43, '21'), (31, 44, '1'), (32, 43, '21'), (33, 43, '21'), (34, 43, '21'), (35, 43, '21'), (36, 43, '21'),
      (37, 43, '32'), (38, 43, '32'), (39, 43, '32'), (40, 43, '32'), (41, 43, '32'),
      # THEN THE DETAIL: pits, and specks of moss that have taken hold
      (30, 11, '2'), (32, 20, '22'), (34, 10, '2'), (35, 19, '2'), (31, 25, '2'), (37, 9, '22'), (29, 13, '2'), (31, 9, 'h'), (32, 8, 'h'),
      (36, 30, '1'), (39, 22, '11'), (41, 18, '1'), (34, 35, '1'), (38, 30, '3'), (42, 20, '33'), (36, 33, '3'),
      (40, 36, 'd'), (44, 28, 'dd'), (46, 20, 'd'), (42, 33, '2'), (45, 22, '2'), (38, 39, 'd'),
      (30, 22, 'r'), (31, 22, 'm'), (35, 9, 'r'), (33, 37, 'm')])

strs([# the head, which is Pebble's face: it comes out of the shell with a fold at the neck; a heavy brow that juts forward
      # and throws a shadow, the dark slit with the two amber eyes and their glow on the cheek, a lit nose and cheek, the
      # mouth with two small teeth standing up over the lip, a jaw that sits a little back. No straight right side.
      (21, 49, '1hh111'),
      (22, 47, '11h1111122'),
      (23, 46, '1111111111222'),
      (24, 45, 'd11111111122223'),
      (25, 45, 'd111111112222233'),
      (26, 45, 'd1hh1111h11111122'),
      (27, 45, 'd11111111111112223'),
      (28, 45, 'd22211111111222233'),
      (29, 46, 'ddddddddddddddd33'),
      (30, 46, 'OOOOOOOOOOOOOOd'),
      (31, 46, 'OgWWgOOOOOgWgOd'),
      (32, 46, 'OeggeOOOOOegeOd'),
      (33, 46, '3e11e11111e1e1h2'),
      (34, 46, '3111111111111112'),
      (35, 46, '3221c11111c11222'),
      (36, 46, 'ddddcyddddcyddd'),
      (37, 47, '322222222223'),
      (38, 47, '332222222233'),
      (39, 48, '3333333333'),
      (40, 49, 'dddddddd'),
      (41, 50, 'dddddd')])

strs([# the near hind leg: a rounded thigh stone from under the rump, a fold, two round worn toe stones with a claw tip each
      (47, 9, '1111222'), (48, 7, '1111122223'), (49, 6, '111112222233'), (50, 6, '111122222333'), (51, 6, '112222223333'),
      (52, 7, '2222233333d'), (53, 7, 'ddddddddddd'),
      (54, 7, '1111'), (55, 6, '111122'), (56, 6, '112223'), (57, 6, '22233c'), (58, 7, '3333y'),
      (54, 14, '11111'), (55, 13, '1111122'), (56, 13, '1112223'), (57, 13, '222233c'), (58, 14, '33333y'),
      # the near front leg, out from under the shoulder plate, its top in the plate's shadow; three toe stones of
      # different sizes, a claw tip on each
      (51, 27, 'dddddddddddddddd'), (52, 26, '3333333333333333dd'), (53, 26, '222222223333333ddd'), (54, 26, '2222222333333333dd'),
      (55, 26, '1111'), (56, 25, '111122'), (57, 25, '112223'), (58, 25, '22233c'), (59, 26, '3333y'),
      (55, 33, '11111'), (56, 32, '1111122'), (57, 32, '1112223'), (58, 32, '222233c'), (59, 33, '33333y'),
      (55, 41, '111'), (56, 40, '11122'), (57, 40, '11223'), (58, 40, '2233c'), (59, 41, '333y')])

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
