"""The Geode warden, standing frame 1, SECOND VERSION (96x96, faces left, feet on row 90, middle x=48).
Beetle first, hill second. A big head with two long open sickle jaws (a quarter of its length), a dark neck joint,
a broad front plate that is the highest point, then a shell of three broken geode slabs that falls toward the back;
the first two have split apart and crystal shows in the gap. It stands high on three long jointed legs a side, with
spurs and hooked feet, so there is air under its belly. Warm greys above, violet and brown in the shade, ochre and
moss stains, and blue light from its cracks falling on the stone beside them.

NINE SOCKETS, new places (the brief let them move). From the feet's middle (48,90), in the order the fight keeps
them (the first three are the last to go): see SOCKETS below. Its crystals are its own picture now
(geode_crystals_1.txt: four shapes, rough at the foot, each foot sunk 2 px into its socket; no lean).

Typed by hand below:
  TOP     the top edge of the head-to-tail outline, a row for every column; BOT the lower edge of the plates.
  Inside a column a plate goes pale edge 5, 4, grey 3, 2, then the warm shade w and the violet v at the bottom.
  ROWS    everything else, typed 'y x tokens' (a letter and a count, as in handplan.py), far parts first:
          jaws, head, neck, legs, belly, rims, the split, ridges, stains, pits.
  CRACKS  typed points; each lights the stone on both sides of it.
An outline pass then closes every edge. Writes geode_warden_v2_1.txt."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 96, 96
LEG = {'O': '#2e222f', '1': '#3e3546', '2': '#625565', '3': '#7f708a', '4': '#9babb2', '5': '#c7dcd0',
       'v': '#45293f', 'w': '#694f62', 'x': '#966c6c', 'z': '#ab947a', 'g': '#374e4a', 'G': '#547e64',
       'j': '#484a77', 'c': '#4d65b4', 'b': '#4d9be6', 'B': '#8fd3ff', 'W': '#ffffff', 'e': '#a884f3', 'E': '#eaaded'}
L = [['.'] * W for _ in range(H)]
def rows(lines):
    for line in lines:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for tok in p[2:]:                                      # one token: a letter, or letter*count
            ch, n = (tok.split('*') + ['1'])[:2]
            for _ in range(int(n)):
                if ch == '_': L[y][x] = '.'
                elif ch != '.': L[y][x] = ch
                x += 1

# ---- far side first: the far jaw (upper in the picture), the three far legs ----
rows(['50 9 3*6', '51 7 3*3 2*8', '52 5 3*2 2*14', '53 4 3 2*3 1', '53 12 2*11', '54 3 3 2*2 1', '54 12 2 1', '54 15 2*9',
      '55 3 2*2 1', '55 17 2*7', '56 4 2 1', '56 19 2*5', '57 20 2*3 1', '58 21 2*2 1',
      '77 35 1*2 v', '78 35 1*2 v', '79 34 1*2 v', '80 34 1*2 v', '81 34 1 v', '82 33 1*2 v', '83 33 1 v', '84 33 1 v', '85 32 1*2 v',
      '86 32 1 v', '87 32 1 v', '88 29 1*4 v', '89 28 1 v', '90 28 v',
      '77 63 1*2 v', '78 63 1*2 v', '79 63 1 v', '80 62 1*2 v', '81 62 1 v', '82 62 1 v', '83 62 1 v', '84 61 1*2 v', '85 61 1 v',
      '86 61 1 v', '87 61 1 v', '88 58 1*4 v', '89 57 1 v', '90 57 v',
      '77 70 1*2 v', '78 71 1*2 v', '79 71 1 v', '80 72 1 v', '81 72 1 v', '82 72 1 v', '83 73 1 v', '84 73 1 v', '85 73 1 v',
      '86 74 1 v', '87 74 1 v', '88 72 1*4 v', '89 71 1 v', '90 71 v'])

# ---- the plates: the top row of every column, x 39..90 ----
TOP = {39: 56, 40: 53, 41: 51, 42: 49, 43: 47, 44: 46, 45: 45, 46: 44, 47: 43, 48: 43, 49: 43, 50: 43, 51: 44, 52: 45, 53: 46,
       54: 48, 55: 50,                                                         # the front plate, the highest point
       56: 50, 57: 48, 58: 47, 59: 46, 60: 46, 61: 47, 62: 47, 63: 48, 64: 49, 65: 51, 66: 52, 67: 54, 68: 55,   # slab A, a crag
       72: 55, 73: 54, 74: 55, 75: 56, 76: 57, 77: 58, 78: 60, 79: 61, 80: 63, 81: 64,                           # slab B
       82: 65, 83: 65, 84: 66, 85: 67, 86: 68, 87: 69, 88: 70, 89: 71, 90: 72}                                   # slab C, the tail
for x in (69, 70, 71): TOP[x] = 56
SEAM1 = lambda y: 55 + (y - 50) // 8             # front plate | slab A: the seams lean back
SEAM3 = lambda y: 81 + (y - 64) // 5             # slab B | slab C
RIDGE = [lambda y: 46 + (y - 43) // 5, lambda y: 60 + (y - 46) // 7, lambda y: 74 + (y - 54) // 5, lambda y: 84 + (y - 65) // 3]
BOT = 73
for x, t in TOP.items():
    for y in range(t, BOT + 1):
        if 69 <= x <= 71:                                                      # slabs A and B have split apart
            L[y][x] = 'O' if y < 62 or (x >= 70 and y < 67) else 'w' if y < 70 else 'v'
            continue
        slab = 0 if x <= SEAM1(y) else 1 if x <= 68 else 2 if x <= SEAM3(y) else 3
        r, d, u = RIDGE[slab](y), y - t, BOT - y
        if x == SEAM1(y) or x == SEAM3(y): c = '1'
        elif x == r: c = '5' if u > 10 else '4' if u > 3 else '3'              # the crest of the slab
        elif x < r: c = '5' if d == 0 else '4' if d <= 3 else '3' if u > 8 else '2' if u > 3 else 'w'   # the lit face
        else: c = '4' if d == 0 else '3' if d <= 1 else '2' if u > 12 else 'w' if u > 3 else 'v'        # the shaded face
        L[y][x] = c
    if x in (SEAM1(60) + 1, 72, SEAM3(68) + 1):                                # the next slab's edge catches the light
        for y in range(t + 1, t + 9): L[y][x] = '5'

rows([# the neck joint, the front plate's rims, the seams between the slabs
      '58 37 O 1', '59 37 O 1', '60 37 O 1', '61 37 O 1', '62 37 O 1', '63 37 O 1', '64 37 O 1', '65 37 O 1', '66 37 O 1',
      '67 37 O 1', '68 37 O 1', '69 37 O 1', '70 37 O 1', '60 38 w', '64 38 w', '68 38 w',
      '72 39 4*17', '73 39 1*17', '52 39 5', '53 39 5', '54 39 5', '55 39 5', '56 39 5', '57 39 5', '58 39 5', '59 39 5', '60 39 5',
      # inside the split: crystal, blue and violet; its light on the two faces of the gap
      '57 69 b B b', '58 70 b c', '59 69 e E', '60 69 E W e', '61 69 e E e', '62 70 e',
      '63 70 b B', '64 70 B W', '65 70 b B', '66 70 c b', '67 70 j c',
      '56 68 c', '57 68 b', '58 68 c', '59 68 c', '60 68 j', '61 68 j', '62 68 j', '63 68 j',
      '56 72 b', '57 72 c', '58 72 c', '59 72 j', '60 72 c', '61 72 j', '62 72 j', '63 72 c', '64 72 c',
      # age: ochre mineral stains, moss low on the shell
      '62 41 z*2', '63 40 z x z', '64 41 z*2', '65 42 z', '57 58 x z*2', '58 59 z*2', '70 84 z*2', '71 84 z x z', '72 85 z',
      '66 46 z', '67 46 z x', '68 47 z', '56 76 z', '57 75 z*2',
      '70 58 g G', '71 57 g G*2 g', '72 58 G g G', '73 60 G g', '71 76 G g', '72 75 g G*2', '73 77 G g', '70 45 g G', '71 44 G g G',
      '72 45 g G', '69 63 G', '70 64 g G',
      # the belly under the plates, in segments; the shade it throws
      '74 44 v*5 O v*5 O', '75 42 v*7 O v*5 O', '76 40 v*5 O v*5 O v*5 O v*5 O v*5 O v*5 O v*5 O v*5', '77 43 1*41', '78 47 O*34',
      # THE HEAD: big, dark, a pale edge along the top; a glowing eye
      '56 26 4*8', '57 24 4 x*10 w', '58 22 4 x*12 w*2', '59 22 x*12 w*3', '60 22 x*2 O*4 x*5 w*4', '61 22 x O e E E e O x*3 w*5',
      '62 22 x*2 O E W e O x*2 w*6', '63 22 x*3 O*3 x*2 w*6 v', '64 22 x*7 w*6 v*2', '65 22 x*2 w*10 v*3', '66 22 x w*10 v*4',
      '67 22 w*10 v*5', '68 22 w*8 v*7', '69 23 w*5 v*8', '70 25 v*9', '55 30 4', '54 29 4', '53 28 5', '52 27 5', '52 26 4', '53 25 4',
      '62 20 w', '63 19 x w', '64 19 x w', '65 20 w',
      # the near jaw (lower in the picture): a long sickle, lit along its top, hooked up at the tip, a tooth inside
      '69 20 5 4*2 3', '70 2 5 4', '70 18 5 4*2 3*2 2', '71 2 5 4 3', '71 16 5 4*2 3*3 2*2', '72 2 5 4 3*2', '72 9 5 4',
      '72 13 5 4*2 3*3 2*4', '73 3 5 4*2 3*10 2*4', '74 4 4*2 3*8 2*5', '75 6 3*5 2*5', '76 8 2*5',
      '53 12 3', '53 13 3',
      # the three near legs: thigh, a knee, a long shin with spurs, a hooked foot
      '74 38 x*4 w*2 v', '75 35 4 x*4 w*3 v', '76 32 4 x*4 w*3 v*2', '77 30 4 x*3 w*3 v*2', '78 28 4 x*3 w*2 v*2', '79 27 x*3 w*2 v*2',
      '80 26 4 x w*2 v', '80 31 v', '81 25 4 x w*2 v', '81 30 w v', '82 24 4 x w*2 v', '83 23 4 x w*2 v', '83 28 v', '84 22 4 x w*2 v',
      '84 27 w v', '85 21 4 x w*2 v', '86 20 4 x w v', '87 19 4 x w v', '88 14 4 x*4 w*2 v', '89 12 4 x w', '89 17 w v', '89 20 w v',
      '90 11 x v', '90 17 v', '90 20 v',
      '76 53 x*3 w*2 v', '77 51 4 x*2 w*2 v', '78 50 4 x*2 w*2 v', '79 49 4 x*2 w v', '80 48 4 x w*2 v', '81 48 x w*2 v', '81 52 v',
      '82 47 4 x w v', '82 51 w v', '83 47 4 x w v', '84 47 4 x w v', '85 46 4 x w v', '85 50 v', '86 46 4 x w v', '87 46 x w v',
      '88 42 4 x*3 w*2 v', '89 40 4 x w', '89 45 w v', '89 48 v', '90 39 x v', '90 45 v',
      '76 74 x*3 w*2 v', '77 76 4 x*2 w*2 v', '78 78 4 x*2 w*2 v', '79 80 4 x*2 w*2 v', '80 82 4 x w*2 v', '81 83 4 x w v',
      '82 84 4 x w v', '82 82 w', '83 84 4 x w v', '84 85 4 x w v', '85 85 4 x w v', '85 83 w', '86 86 4 x w v', '87 86 4 x w v',
      '88 84 4 x*3 w*2 v', '89 83 4 x w', '89 88 w v', '89 91 v', '90 82 x v', '90 88 v'])

rows(['74 41 3 2', '75 42 2', '74 48 3*2 2', '75 49 2', '74 58 2*2 w', '75 59 w', '74 66 2 w', '74 76 w*2 v', '75 77 v', '74 84 w v',
      '77 31 5 4', '78 29 5', '80 30 O', '81 29 O', '77 52 5', '79 52 O', '80 51 O', '78 79 5', '80 84 O', '81 85 O'])
CRACKS = [[(44, 52), (45, 53), (45, 54), (46, 55), (46, 56), (47, 57), (47, 58)], [(58, 64), (59, 65), (59, 66), (60, 67), (61, 68)],
          [(86, 70), (86, 71), (87, 72)], [(76, 62), (77, 63), (77, 64), (78, 65)], [(41, 66), (42, 67), (42, 68)],
          [(63, 54), (64, 55), (64, 56)]]
for cr in CRACKS:
    for i, (x, y) in enumerate(cr):
        L[y][x] = 'W' if i == len(cr) // 2 else 'B'
        if L[y][x + 1] in '2345wv': L[y][x + 1] = 'b' if i % 2 else 'c'
        if L[y][x - 1] in '2345wv': L[y][x - 1] = 'j'
        if L[y + 1][x + 1] in '2345wv': L[y + 1][x + 1] = 'j'

# ---- the nine sockets: a dark pit with a pale lower lip; (dx, dy) from the feet's middle, which crystal, which colour ----
FX, FY = 48, 90
SOCKETS = [(11, -44, 0, 'pink'), (-1, -47, 1, 'blue'), (25, -36, 0, 'blue'), (16, -41, 3, 'blue'), (30, -30, 2, 'pink'),
           (37, -23, 3, 'pink'), (14, -30, 3, 'pink'), (2, -36, 2, 'blue'), (28, -22, 2, 'blue')]
PIT = ['.OOO.', 'O1v1O', '.O4O.']
for dx, dy, _, _ in SOCKETS:
    for i, row in enumerate(PIT):
        for j, ch in enumerate(row):
            if ch != '.' and L[FY + dy - 1 + i][FX + dx - 2 + j] != '.' or (ch != '.' and i == 0): L[FY + dy - 1 + i][FX + dx - 2 + j] = ch

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Geode warden, standing 1, second version (96x96, faces left, feet row 90, middle x=48): nine bare sockets, no crystals.',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'geode_warden_v2_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('geode_warden_v2_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
