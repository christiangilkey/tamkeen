"""The Geode warden, standing frame 1, FOURTH VERSION (128x96, faces left, feet on row 90, feet's middle x=64).
A stag beetle of stone, a boss beside the Marid. Its jaws are a stag beetle's pincers: thick at the root, bowed, their
tips curving toward each other, uneven teeth on their inner edges, a round joint where each meets the head; the far
one is darker and partly behind the near one. A big head with a brow plate over a slanted glowing eye, a cheek seam
and chips; a neck joint, then four craggy slabs of geode, highest over the shoulders and falling to
the tail; two have split apart and crystal shows in the gap. It stands high on three thick legs a side, each with a
thigh, a knee, a shin with a spur and a hooked foot; the front pair braced forward.
Each slab has a lit face in pale and warm rose-brown and a shadow face in cold blue-violet. Blue light from its
cracks spills two pixels onto the stone.

NINE SOCKETS, new places, as (dx, dy) from the feet's middle (64,90) in the order the fight keeps them: SOCKETS below.
Its crystals are their own picture (geode_crystals_plan.py): five shapes that fan outward, one clearly the largest.

Typed by hand: TOP the top row of every column of the slabs; JAW for every column of a jaw its top and bottom row; ROWS everything else as 'y x tokens' (a letter, or
letter*count), far parts first; each LEG's rows typed once (the hind one is the middle one set down mirrored).
An outline pass closes every edge. Writes geode_warden_v4_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 128, 96
FX, FY = 64, 90
LEG = {'O': '#2e222f', '1': '#3e3546', '2': '#625565', '3': '#7f708a', '4': '#9babb2', '5': '#c7dcd0', '6': '#484a77', '7': '#323353',
       'v': '#45293f', 'w': '#694f62', 'x': '#966c6c', 'z': '#ab947a', 'g': '#374e4a', 'G': '#547e64',
       'j': '#484a77', 'c': '#4d65b4', 'b': '#4d9be6', 'B': '#8fd3ff', 'W': '#ffffff', 'e': '#a884f3', 'E': '#eaaded'}
L = [['.'] * W for _ in range(H)]
def rows(lines, dx=0, dy=0, mirror=None, dark=False):
    for line in lines:
        p = line.split(); y, x = int(p[0]) + dy, int(p[1]) + dx
        for tok in p[2:]:
            ch, n = (tok.split('*') + ['1'])[:2]
            for _ in range(int(n)):
                X = x if mirror is None else 2 * mirror - x
                if ch == '_': L[y][X] = '.'
                elif ch != '.': L[y][X] = ('1' if ch in '45x' else 'v') if dark else ch
                x += 1

LEG_FRONT = ['73 54 x*6 w*2 v', '74 51 4 x*6 w*2 v', '75 48 4 x*6 w*3 v', '76 46 4 x*5 w*3 v', '77 44 4 x*5 w*3 v', '78 42 5 4 x*4 w*3 v',
             '79 40 5 4 x*4 w*3 v', '80 39 O x*4 w*3 v', '81 37 4 x*3 w*3 v', '82 35 4 x*3 w*2 v', '83 34 4 x*3 w*2 v . w v', '84 32 4 x*3 w*2 v . . v',
             '85 31 4 x*2 w*2 v', '86 29 4 x*3 w*2 v', '87 27 4 x*3 w*2 v', '88 24 4 x*5 w*2 v', '89 21 4 x*2 w . . x*2 w*2 v', '90 20 x v . . . . w v']
LEG_MID = ['74 81 x*6 w*2 v', '75 80 4 x*5 w*2 v', '76 79 4 x*5 w*2 v', '77 78 4 x*4 w*3 v', '78 77 4 x*4 w*3 v', '79 76 5 4 x*3 w*3 v',
           '80 76 4 x*4 w*3 v', '81 77 O x*3 w*2 v', '82 77 4 x*2 w*2 v', '83 77 4 x*2 w*2 v', '84 76 4 x*2 w*2 v . v', '85 76 4 x*2 w*2 v . . v',
           '86 75 4 x*2 w*2 v', '87 75 4 x*2 w*2 v', '88 73 4 x*4 w*2 v', '89 71 4 x*2 w . . x w*2 v', '90 70 x v . . . w v']
# the far side: the front and hind legs again, dark, a little behind (the middle one is hidden)
rows(LEG_FRONT, dx=9, dy=-1, dark=True); rows(LEG_MID, dx=8, dy=-1, mirror=96, dark=True)
# THE JAWS, a stag beetle's: for every column, its top and bottom row. Thick at the root, bowed outward, the tips curving toward each other;
# teeth stand in from the inner edge (the far jaw's hang down, the near jaw's stand up), no two the same size.
FAR_JAW = {5: (59, 61), 6: (56, 61), 7: (54, 61), 8: (53, 59), 9: (52, 58), 10: (51, 58), 11: (51, 57), 12: (50, 58), 13: (50, 59), 14: (50, 57), 15: (50, 57),
           16: (50, 57), 17: (50, 57), 18: (51, 58), 19: (51, 60), 20: (52, 62), 21: (52, 61), 22: (53, 60), 23: (53, 61), 24: (54, 61), 25: (55, 62), 26: (56, 63),
           27: (56, 64), 28: (57, 65), 29: (58, 66), 30: (59, 66), 31: (59, 67), 32: (60, 67), 33: (60, 67)}
NEAR_JAW = {2: (68, 70), 3: (66, 72), 4: (65, 73), 5: (66, 74), 6: (67, 75), 7: (68, 76), 8: (69, 77), 9: (70, 78), 10: (68, 78), 11: (70, 79), 12: (72, 79),
            13: (73, 79), 14: (71, 80), 15: (72, 80), 16: (73, 80), 17: (73, 80), 18: (73, 80), 19: (73, 80), 20: (71, 80), 21: (69, 80), 22: (68, 80),
            23: (70, 80), 24: (72, 79), 25: (71, 79), 26: (71, 78), 27: (70, 78), 28: (69, 77), 29: (68, 77), 30: (67, 76), 31: (66, 76), 32: (66, 75), 33: (66, 75)}
for x, (t, b) in FAR_JAW.items():                               # the far one: darker, a dull light along its top
    for y in range(t, b + 1): L[y][x] = '3' if y == t else '2' if y - t <= 3 else '1'
rows(['58 31 O*4', '59 30 O 3 3 2 2 O', '60 29 O 3 2 2 2 1 1 O', '61 29 O 2 2 2 1 1 1 O', '62 29 O 2 2 1 1 1 1 O', '63 30 O 1 1 1 1 O', '64 31 O*4',     # its joint
      '53 13 3', '54 12 3 3', '55 20 2', '56 21 2'])

# ---- the slabs: the top row of every column, x 53..122 ----
TOPS = [52, 48, 45, 43, 41, 39, 38, 37, 36, 35, 35, 34, 34, 34, 34, 35, 35, 36, 37, 39, 41, 43,          # the front plate, x 53..74
        42, 39, 36, 34, 32, 31, 31, 32, 33, 34, 36, 37, 39, 41, 43, 45, 47, 49,                          # slab A, x 75..92: the highest crag
        50, 50, 50, 50,                                                                                  # the split, x 93..96
        46, 44, 43, 44, 45, 46, 48, 49, 51, 52, 54, 56, 58, 60,                                          # slab B, x 97..110
        58, 57, 58, 59, 60, 62, 63, 65, 67, 69, 71, 73]                                                  # slab C, the tail, x 111..122
TOP = {53 + i: t for i, t in enumerate(TOPS)}
SEAM1 = lambda y: 74 + (y - 45) // 8
SEAM3 = lambda y: 110 + (y - 60) // 5
RIDGE = [lambda y: 62 + (y - 35) // 5, lambda y: 81 + (y - 31) // 6, lambda y: 99 + (y - 43) // 5, lambda y: 113 + (y - 57) // 3]
BOT = 74
for x, t in TOP.items():
    for y in range(t, BOT + 1):
        if 93 <= x <= 96:                                                      # slabs A and B have split apart
            L[y][x] = 'O' if y < 60 or (x >= 94 and y < 66) else 'w' if y < 70 else 'v'
            continue
        slab = 0 if x <= SEAM1(y) else 1 if x <= 92 else 2 if x <= SEAM3(y) else 3
        r, d, u = RIDGE[slab](y), y - t, BOT - y
        if x == SEAM1(y) or x == SEAM3(y): c = '1'
        elif x == r: c = '5' if u > 12 else '4' if u > 4 else '3'              # the crest of the slab
        elif x < r: c = '5' if d == 0 else '4' if d <= 4 else '3' if u > 22 else 'x' if u > 9 else 'w' if u > 2 else 'v'   # the lit face: pale, then warm
        else: c = '4' if d == 0 else '3' if d <= 1 else '6' if u > 16 else '7' if u > 4 else 'v'                            # the shadow face: cold violet
        L[y][x] = c
    if x in (SEAM1(60) + 1, 97, SEAM3(68) + 1):                                # the next slab's edge catches the light
        for y in range(t + 1, t + 11): L[y][x] = '5'

rows([# the neck joint, the front plate's lit edge
      '56 51 O 1', '57 51 O 1', '58 51 O 1 w', '59 51 O 1', '60 51 O 1', '61 51 O 1', '62 51 O 1 w', '63 51 O 1', '64 51 O 1', '65 51 O 1', '66 51 O 1 w',
      '67 51 O 1', '68 51 O 1', '69 51 O 1', '70 51 O 1 w', '71 51 O 1', '72 51 O 1',
      # inside the split: crystal, blue and violet, and its light on both faces of the gap
      '51 93 b B', '52 93 B W b', '53 93 b B b', '54 94 b c', '55 93 e E', '56 93 E W e', '57 93 e E e', '58 94 e', '59 94 b B', '60 94 B W', '61 94 b B',
      '62 94 B W b', '63 94 b B', '64 94 c b', '65 94 j c',
      '51 91 j c', '52 91 c b', '53 91 c b', '54 91 j c', '55 91 j c', '56 91 c b', '57 91 j c', '58 91 j j', '59 92 j', '60 92 c', '61 92 c', '62 92 j',
      '51 97 b c j', '52 97 b c', '53 97 c j', '54 97 c j', '55 97 b c', '56 97 c j', '57 97 c', '58 97 j', '59 97 c j', '60 97 c', '61 97 j', '62 97 c',
      # age: ochre mineral stains on the lit faces, moss low on the shell
      '48 57 z*2', '49 56 z x z', '50 57 z*2', '51 58 z', '44 77 z*2', '45 76 z*3', '46 77 z', '62 55 z*2', '63 56 z', '60 100 z*2', '61 101 z',
      '68 114 z*2', '69 115 z', '40 66 z', '41 66 z*2',
      '70 58 g G', '71 57 g G*2 g', '72 58 G g G', '73 60 G g', '71 78 G g', '72 77 g G*2', '73 79 G g', '70 103 g G', '71 102 G g G', '72 103 g G',
      '69 85 G', '70 86 g G', '73 116 g G', '72 117 G',
      # pits and chips in the stone
      '46 62 w', '52 68 w w', '58 60 w', '40 83 7', '50 86 7 7', '58 104 7', '64 82 7',
      # the rim of the plates: broken teeth hanging over the belly; the belly in segments; the shade under it
      '75 56 v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*2', '76 58 v*4 O v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*6 O v*4',
      '77 60 1*58', '78 62 O*54',
      '75 57 3 w', '76 58 w', '75 66 x*2 w', '76 67 w', '75 78 7*2 v', '75 88 7 v', '75 101 7*2 v', '76 102 v', '75 114 7 v',
      # THE HEAD: big, dark warm stone, a pale edge along the top; a slanted glowing eye under a brow
      '58 36 4*10', '59 33 4 x*13 w', '60 31 4 x*15 w*2', '61 30 4 x*16 w*3', '62 29 x*17 w*4', '63 29 x*3 O*6 x*7 w*5',
      '64 29 x*2 O e E*3 e O x*5 w*6', '65 29 x*2 O E W*2 E e O x*4 w*6 v', '66 29 x*3 O e E e O x*5 w*6 v', '67 29 x*4 O*3 x*5 w*7 v*2',
      '68 29 x*10 w*8 v*3', '69 29 x*8 w*9 v*4', '70 29 x*6 w*10 v*5', '71 29 x*4 w*10 v*7', '72 30 w*10 v*10', '73 31 w*8 v*11', '74 32 w*5 v*12',
      '75 34 v*14', '76 37 v*10',
      '57 36 4', '56 35 4', '55 34 4', '54 33 5', '53 32 5', '56 40 2', '55 40 2', '54 41 2', '53 42 3', '52 43 3',          # feelers
      '60 44 w', '61 45 w', '62 46 w', '66 44 v', '67 45 v', '69 40 x', '70 41 x',                                           # plates of the head
      # the brow plate, a slab over the eye with a pale edge and its shadow under it; a cheek seam; chips
      '59 34 4*11', '60 31 5 4*13 3', '61 29 5 4 3*13 2', '62 30 v*15', '58 42 _ _', '59 42 v v',
      '64 41 v', '65 41 v', '66 40 v', '67 40 v', '68 39 v', '69 38 v', '70 37 v', '71 36 v', '72 35 v', '73 34 v', '68 38 4', '70 36 4', '72 34 4',
      '70 44 v', '71 45 v v', '66 46 w', '74 40 1', '68 31 w', '69 30 w w'])
# the near jaw, in front: lit along its top, dark underneath
for x, (t, b) in NEAR_JAW.items():
    for y in range(t, b + 1): L[y][x] = '5' if y == t else '4' if y - t <= 1 else '1' if y == b else '2' if b - y <= 2 else '3'
rows(['65 3 5', '66 2 5', '67 2 5', '68 2 4', '75 12 2*10', '76 14 2*6',                                    # the hook's lit edge; the bowed underside
      # its joint: a round boss where the jaw meets the head
      '67 31 O*5', '68 30 O 5 4 4 3 3 O', '69 29 O 5 4 4 3 3 3 2 O', '70 29 O 4 4 3 3 3 2 2 O', '71 29 O 4 3 3 3 2 2 2 O', '72 29 O 3 3 3 2 2 2 1 O',
      '73 29 O 3 3 2 2 2 1 1 O', '74 30 O 2 2 2 1 1 O', '75 31 O*5'])
# the three near legs, in front
rows(LEG_FRONT); rows(LEG_MID); rows(LEG_MID, mirror=96)

CRACKS = [[(60, 44), (61, 45), (61, 46), (62, 47), (62, 48), (63, 49), (63, 50), (64, 51), (64, 52)], [(84, 40), (85, 41), (85, 42), (86, 43), (86, 44), (87, 45)],
          [(79, 56), (80, 57), (80, 58), (81, 59), (82, 60), (82, 61), (83, 62)], [(103, 54), (104, 55), (104, 56), (105, 57), (105, 58)],
          [(116, 66), (116, 67), (117, 68), (117, 69)], [(56, 60), (57, 61), (57, 62), (58, 63)], [(68, 62), (69, 63), (69, 64), (70, 65)]]
STONE = '2345wvx67z'
for cr in CRACKS:
    for i, (x, y) in enumerate(cr):
        L[y][x] = 'W' if i == len(cr) // 2 else 'B'
        for dx, c in ((1, 'b' if i % 2 else 'c'), (-1, 'c'), (2, 'j'), (-2, 'j')):          # the light spills two pixels
            if L[y][x + dx] in STONE: L[y][x + dx] = c
        if L[y + 1][x + 1] in STONE: L[y + 1][x + 1] = 'j'

# ---- the nine sockets: a dark pit with a pale lower lip; (dx, dy) from the feet's middle; which crystal sits there ----
SOCKETS = [(17, -59, 0, 'blue'), (1, -56, 4, 'pink'), (35, -47, 3, 'blue'), (24, -49, 1, 'pink'), (41, -39, 3, 'pink'),
           (49, -32, 2, 'blue'), (20, -42, 2, 'pink'), (4, -44, 4, 'blue'), (38, -30, 2, 'blue')]
PIT = ['.OOOO.', 'O1vv1O', '.O44O.']
for dx, dy, _, _ in SOCKETS:
    for i, row in enumerate(PIT):
        for j, ch in enumerate(row):
            if ch != '.': L[FY + dy - 1 + i][FX + dx - 2 + j] = ch

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Geode warden, standing 1, fourth version (128x96, faces left, feet row 90, feet middle x=64): nine bare sockets, no crystals.',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'geode_warden_v4_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('geode_warden_v4_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
