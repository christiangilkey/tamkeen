"""Pebble, the mossy stone tortoise: standing frame, typed from an empty grid in the 64 colours (64x64, faces right,
lowest outline on row 60). The same creature as today's: a low boulder of broken planes under a dome of moss with a twig
and a bud, a square head with two amber eyes glowing in a dark slit under a heavy brow, two small teeth, three stout
stone legs. No old pixel underneath: this file reads no other picture.

More in it than before: the body as eight flat facets with three cracks along their edges, moss in tufts with strands
hanging over the stone, a lit muzzle under the brow, round toe stones with claws. Light from the top left.

Typed by hand, part by part, far parts first. STRS places typed strings ('.' leaves what is there); COL a typed column;
FACETS holds, for each row of the body, the typed columns where a tone begins (the rows are written out from them);
a TUFT is one of three typed clumps of moss put at a typed place (the ones in shade one tone darker). An outline pass
then closes the outer edge. Writes pebble_r64_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
# stone in four steps, warm: tan where lit, pink-brown in the middle, dark brown in the shade and underneath (plum-brown
# only on the feet and the far leg); a few
# peach pixels on the top edges; olive only where it is damp under the moss. Gold only in the eyes and their glow.
LEG = {'O': '#2e222f', 'h': '#fdcbb0', '1': '#ab947a', '2': '#966c6c', '3': '#694f62', 'd': '#4c3e24', 's': '#4c3e24', 'o': '#676633',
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

# THE BODY, BIG FORM FIRST, AS STONE: flat planes that meet at hard edges, the way a boulder breaks. Eight facets, each
# one tone, neighbours a full step apart: the rump's top (lit), the rump's side (middle), its foot (shade); the upper
# flank (middle), the lower flank under its overhang (shade); the shoulder plate's big face (lit, the brightest thing
# on the body, a pale lip along its top and its raised left edge), the plate's side toward the head (middle), its
# underside (shade); darkest under the belly and the head. The three cracks run along the edges between the planes.
# Typed as numbers: for each row the columns where a tone begins (x, tone), then the column where the row ends.
FACETS = {
    26: ([(11, 'o')], 47), 27: ([(11, 'o'), (19, 'd'), (20, 'o'), (33, 'd'), (34, 'o'), (41, 'd'), (42, 'o')], 48),
    28: ([(10, 'h'), (15, '1'), (18, 'd'), (19, '2'), (33, 'd'), (34, 'h'), (41, 'd'), (42, '2'), (45, 'd')], 48),
    29: ([(9, '1'), (18, 'd'), (19, '2'), (32, 'd'), (33, 'h'), (34, '1'), (41, 'd'), (42, '2'), (45, 'd')], 48),
    30: ([(8, '1'), (17, 'd'), (18, '2'), (32, 'd'), (33, 'h'), (34, '1'), (41, 'd'), (42, '2'), (45, 'd')], 48),
    31: ([(7, '1'), (17, 'd'), (18, '2'), (31, 'd'), (32, 'h'), (33, '1'), (40, 'd'), (41, '2'), (45, 'd')], 48),
    32: ([(7, '1'), (16, 'd'), (17, '2'), (30, 'd'), (31, 'h'), (32, '1'), (40, 'd'), (41, '2'), (45, 'd')], 48),
    33: ([(7, '1'), (16, 'd'), (17, '2'), (30, 'd'), (31, 'h'), (32, '1'), (40, 'd'), (41, '2'), (45, 'd')], 48),
    34: ([(7, '1'), (15, 'd'), (16, '2'), (29, 'd'), (30, 'h'), (31, '1'), (39, '2'), (45, 'd')], 48),
    35: ([(7, '1'), (15, 'd'), (16, '2'), (28, 'd'), (29, 'h'), (30, '1'), (39, '2'), (45, 'd')], 48),
    36: ([(7, '2'), (9, '1'), (14, 'd'), (15, '2'), (28, 'd'), (29, 'h'), (30, '1'), (39, '2'), (45, 'd')], 48),
    37: ([(7, '2'), (11, '1'), (14, 'd'), (15, '2'), (27, 'd'), (28, '1'), (38, '2'), (45, 'd')], 48),
    38: ([(7, '2'), (13, '1'), (14, 'd'), (15, '2'), (24, 's'), (26, 'd'), (27, '1'), (38, '2'), (45, 'd')], 48),
    39: ([(7, '1'), (8, '2'), (15, 'd'), (16, '2'), (21, 's'), (26, 'd'), (27, '1'), (38, '2'), (45, 'd')], 48),
    40: ([(7, '1'), (8, '2'), (15, 'd'), (16, '2'), (18, 's'), (25, 'd'), (26, '1'), (37, '2'), (45, 'd')], 48),
    41: ([(7, '1'), (8, '2'), (15, 'd'), (16, 's'), (25, 'd'), (26, '1'), (35, '2'), (41, 's'), (45, 'd')], 48),
    42: ([(7, '1'), (8, '2'), (16, 'd'), (17, 's'), (25, 'd'), (26, '1'), (32, 's'), (45, 'd')], 48),
    43: ([(8, '1'), (9, '2'), (12, 's'), (16, 'd'), (17, 's'), (25, 'd'), (26, '1'), (29, 's'), (45, 'd')], 48),
    44: ([(8, '1'), (9, '2'), (10, 's'), (16, 'd'), (17, 's'), (21, 'd'), (26, 's'), (40, 'd')], 48),
    45: ([(9, '1'), (10, 's'), (17, 'd'), (18, 's'), (19, 'd'), (26, 's'), (34, 'd')], 48),
    46: ([(10, '1'), (11, 's'), (17, 'd'), (26, 's'), (29, 'd')], 48),
    47: ([(11, 's'), (17, 'd')], 46), 48: ([(13, 'd')], 46),
    # the belly line rises in the middle, between the legs
    49: ([(15, 'd'), (21, '.'), (24, 'd')], 44), 50: ([(18, 'd'), (19, '.'), (26, 'd')], 42)}
for y, (starts, end) in FACETS.items():
    for i, (x, tone) in enumerate(starts):
        stop = starts[i + 1][0] if i + 1 < len(starts) else end + 1
        if tone != '.': strs([(y, x, tone * (stop - x))])

strs([# the three shade planes (s) are the warm dark brown of the belly, not the plum of the feet; so they don't melt
      # into the darkest part, a 1 px edge of the middle tone runs where a shade plane meets it, and the two cracks
      # that pass between shade planes are drawn in the outline colour there
      (43, 21, '2222'), (44, 19, '22'), (45, 18, '2'),
      (42, 44, '2'), (43, 40, '22222'), (44, 34, '222222'), (45, 29, '22222'), (46, 26, '222'),
      (43, 16, 'O'), (44, 16, 'O'), (45, 17, 'O'), (46, 17, 'O'), (44, 25, 'O'), (45, 25, 'O'), (46, 25, 'O'),
      # the plate's lower edge over the front leg
      (49, 27, 'O'), (50, 27, 'OOOOOOOOOOOOOOOO'),
      # the shell's rim where the neck comes out of it
      (28, 43, '31'), (29, 43, '31'), (30, 43, '31'), (31, 43, '31'), (32, 43, '31'), (33, 43, '31'), (34, 43, '31'), (35, 43, '31'), (36, 43, '31'),
      (37, 43, '32'), (38, 43, '32'), (39, 43, '32'), (40, 43, '32'), (41, 43, '32'),
      # a speck of moss that has taken hold
      (30, 22, 'r'), (31, 22, 'm')])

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

# ---- tidy pass (the hub, 2026-12-25: no scattered single pixels, every pixel belongs to a shape you can name). Typed by hand: (x, y, tone) ----
TIDY = [(48, 25, 'm'),                                    # a speck of rock inside the moss rim over his head
        (54, 26, 'h'),                                    # the second highlight on top of his head is a 2 px dash now, like the first
        (60, 33, '1'),                                    # a loose pale pixel at the tip of his snout
        (21, 29, 'm'), (22, 30, 'm'), (22, 31, 'M')]      # the longest moss strand darkens toward its tip, as the others do
for x, y, c in TIDY:
    assert L[y][x] != '.', (x, y)
    L[y][x] = c

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Pebble, standing 1, typed from an empty grid in the 64 colours (64x64, faces right, lowest outline row 60).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'pebble_r64_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('pebble_r64_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
