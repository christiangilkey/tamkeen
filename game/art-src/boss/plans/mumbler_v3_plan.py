"""The Mumbler, standing frame 1, THIRD typing: the second design, a quarter larger, with more range of light
(128x112, faces left, feet on row 106, middle x=64). BODY ONLY; the ears are their own pictures.
A lean, shaggy night stalker built round its ears. It is blind and hunts by sound: a heavy fringe hangs over where its
eyes would be (no eyes, no lumps, no glint anywhere). A short muzzle that droops, a slack mouth. Round neck and chest a
great shaggy ruff, its outer locks lit pale blue-grey, its hollows dark; in the hair four small mouths, no two alike in
size or tilt, one half open, that mutter out of step. High shoulders falling to a clear haunch, the belly tucked up and
dark, long forelimbs with an elbow and a wrist and long fingers flat on the floor to feel steps (one lifted a little),
hind legs with a real hock, a hanging tail. Dark blue-violet fur; a touch of violet on the haunch and tail.

EARS: mumbler_ear_v3_plan.py. ROOTS in this frame: (35,42) and (47,41). At each root a tuft of the fringe stands up
over the skull, so the ear's foot disappears into hair. Hearing (40,48) on its brow.

Typed by hand, far parts first:
  STEPS  for column parts (ruff, torso, head, jaw): 'from this column on, the edge is on this row'; ragged edges are
         typed a column at a time. Inside a column: bands of light from the top, bands of shade from the bottom.
  ROW parts (legs, fingers, tail): rows of y: (left, right).
  LOCKS  hand-placed strokes of hair: (x, y, length, lean, colour).
  ROWS   everything else, 'y x tokens' (a letter, or letter*count; '_' clears a cell).
An outline pass closes every edge. Writes mumbler_v3_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 128, 112
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'v': '#6b3e75', 'V': '#905ea9',
       'f': '#3e3546', 'r': '#9e4539', 'R': '#cd683d', 'T': '#ab947a', 'n': '#625565'}
ROOTS = ((35, 42), (47, 41))
L = [['.'] * W for _ in range(H)]
def rows(lines):
    for line in lines:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for tok in p[2:]:
            ch, n = (tok.split('*') + ['1'])[:2]
            for _ in range(int(n)):
                if ch == '_': L[y][x] = '.'
                elif ch != '.': L[y][x] = ch
                x += 1
steps = lambda table, x: [v for a, v in table if a <= x][-1]
def columns(x0, tops, bots, lit, shade, body='d'):
    """lit: bands from the top [(colour, rows)]; shade: bands from the bottom, outermost first"""
    for i, (t, b) in enumerate(zip(tops, bots)):
        for y in range(t, b + 1):
            c = body; k = y - t
            for col, n in lit:
                if k < n: c = col; break
                k -= n
            k = b - y
            for col, n in shade:
                if k < n: c = col; break
                k -= n
            L[y][x0 + i] = c
def span(d, far=False):
    for y, ss in d.items():
        for l, r in (ss if isinstance(ss, list) else [ss]):
            for x in range(l, r + 1):
                L[y][x] = ('k' if x == l else 'f') if far else ('m' if x == l else 'f' if x == r else 'k' if x >= r - 2 else 'd')
def locks(ls):
    for x, y, n, lean, c in ls:
        for i in range(n):
            xx = x + (i * lean) // 3
            if L[y + i][xx] != '.' or i > 0: L[y + i][xx] = c
shift = lambda d, dx: {y: ([(l + dx, r + dx) for l, r in ss] if isinstance(ss, list) else (ss[0] + dx, ss[1] + dx)) for y, ss in d.items()}

HIND = {63: (94, 114), 64: (93, 115), 65: (92, 115), 66: (92, 116), 67: (91, 116), 68: (91, 116), 69: (90, 116), 70: (90, 116), 71: (90, 116), 72: (90, 115),
        73: (90, 115), 74: (90, 114), 75: (90, 113), 76: (91, 113), 77: (92, 112), 78: (93, 112), 79: (94, 112), 80: (95, 112), 81: (96, 113), 82: (97, 113),
        83: (98, 114), 84: (99, 114), 85: (100, 115), 86: (101, 116), 87: (102, 116), 88: (103, 117), 89: (104, 117), 90: (104, 116), 91: (104, 115),
        92: (103, 114), 93: (102, 113), 94: (102, 112), 95: (101, 111), 96: (101, 110), 97: (100, 109), 98: (100, 109), 99: (99, 108), 100: (99, 108),
        101: (98, 107), 102: (97, 107), 103: (95, 107), 104: (92, 107), 105: (89, 108), 106: [(87, 91), (93, 97), (99, 108)]}
FORE = {68: (58, 69), 69: (58, 69), 70: (58, 70), 71: (58, 70), 72: (59, 71), 73: (59, 71), 74: (60, 72), 75: (60, 73), 76: (61, 74), 77: (61, 74),
        78: (61, 73), 79: (60, 71), 80: (60, 70), 81: (59, 69), 82: (59, 68), 83: (58, 67), 84: (58, 67), 85: (58, 66), 86: (57, 66), 87: (57, 65),
        88: (57, 65), 89: (56, 64), 90: (56, 64), 91: (56, 63), 92: (55, 63), 93: (55, 63), 94: (55, 62), 95: (54, 62), 96: (54, 62), 97: (53, 61),
        98: (53, 61), 99: (52, 61), 100: (51, 61), 101: (49, 60), 102: (45, 60),
        103: [(24, 31), (39, 59)], 104: (30, 58), 105: [(33, 43), (46, 57)], 106: [(27, 35), (40, 47), (51, 57)]}       # the first finger is lifted: its tip is on row 103
span(shift(HIND, -17), far=True)
span(shift(FORE, -15), far=True)

# the torso: high at the shoulders, a low back, the hip bone, then the rump; the belly tucked up and dark, with locks hanging from it
T_TOP = [(59, 44), (60, 41), (61, 39), (62, 38), (63, 37), (65, 36), (70, 37), (73, 38), (76, 39), (78, 40), (81, 41), (83, 42), (86, 43), (88, 44), (91, 45),
         (93, 46), (96, 47), (99, 48), (102, 47), (108, 48), (110, 49), (112, 51), (113, 53), (114, 55), (115, 58), (116, 61), (117, 65)]
T_BOT = [(59, 82), (62, 84), (66, 85), (70, 84), (73, 83), (76, 82), (78, 81), (81, 80), (83, 79), (86, 78), (88, 77), (90, 76), (93, 75), (98, 76), (100, 77),
         (102, 79), (104, 81), (106, 83), (110, 84), (113, 83), (115, 81), (116, 79), (117, 76)]
B_LOCK = '00000000000' + '021304203120413021031204031' + '000000000000000000000'
XS = range(59, 118)
columns(59, [steps(T_TOP, x) for x in XS], [steps(T_BOT, x) + int(B_LOCK[x - 59]) for x in XS], [('p', 1), ('m', 3)], [('O', 1), ('f', 4), ('k', 5)])
span({58: (113, 118), 59: (114, 119), 60: (115, 120), 61: (116, 121), 62: (116, 121), 63: (117, 122), 64: (117, 122), 65: (118, 122), 66: (118, 123),
      67: (118, 123), 68: (119, 123), 69: (119, 123), 70: (119, 123), 71: (119, 123), 72: (120, 123), 73: (119, 123), 74: (120, 123), 75: (120, 122),
      76: (119, 122), 77: (120, 122), 78: (120, 122), 79: (120, 121), 80: (119, 121), 81: (120, 121), 82: (120, 120), 83: (119, 120), 84: (120, 120)})   # the tail, a hanging lock
span(HIND)
rows([# the haunch: its dark edge curving over the belly, the knee, the hock (a real joint), the toes
      '63 93 f*3', '64 92 f f', '65 91 f', '66 91 f', '67 90 f', '62 96 k*6', '61 100 k*8',
      '71 90 p', '72 90 p p', '73 90 p m', '74 90 m',
      '78 95 f*5', '79 96 f*5', '80 97 f*4', '81 98 f*4',
      '87 115 P', '88 116 P p', '89 116 p m', '90 115 m', '86 113 m m', '94 103 p', '95 102 p', '96 102 m',
      '104 93 p*5', '105 90 p*4', '106 87 P*2', '106 93 p*2',
      ])
span(FORE)
rows(['75 72 P', '76 73 P p', '77 73 p m', '78 72 m',                                                # the elbow
      '98 52 O', '99 51 O*6', '100 50 n*7',                                                           # the wrist, a crease
      '101 49 p*5', '102 45 p*5', '103 39 p*6', '103 24 P*3 p*4', '104 30 p*4 m*4', '105 33 p*3', '105 46 p*3', '106 27 P*2', '106 40 P*2', '106 51 p*2',
      '104 38 O', '105 44 O', '104 45 n', '104 52 n'])                                                # knuckles

# the ruff: a great shaggy collar round neck and chest; every column ends in a hanging lock. Lit pale along its top and its outer (left) locks
R_TOP = [(37, 58), (38, 55), (39, 53), (40, 51), (41, 49), (42, 47), (43, 46), (44, 44), (45, 43), (46, 42), (47, 41), (48, 40), (50, 39), (52, 38), (54, 37),
         (56, 36), (58, 35), (60, 34), (66, 35), (69, 36), (71, 37), (73, 38), (75, 40), (77, 42), (79, 45), (81, 48), (82, 51), (83, 55), (84, 60)]
R_TUFT = '001021001020100102100102010010201001021001020100'
R_BOT = [68, 72, 75, 73, 77, 80, 77, 82, 85, 81, 84, 87, 84, 81, 85, 88, 85, 82, 86, 90, 87, 84, 88, 90, 87, 84, 88, 86, 83, 86, 88, 85, 82, 85, 82, 80,
         82, 79, 77, 79, 76, 74, 75, 72, 70, 68, 66, 64]
XR = range(37, 85)
columns(37, [steps(R_TOP, x) - int(R_TUFT[x - 37]) for x in XR], R_BOT, [('P', 1), ('p', 2), ('m', 4)], [('f', 2), ('k', 6)])
locks([# hollows between the locks: long dark strokes
       (41, 54, 20, -1, 'k'), (45, 48, 30, -1, 'f'), (49, 44, 36, 0, 'k'), (53, 42, 40, -1, 'f'), (57, 40, 44, 0, 'k'), (61, 38, 46, 1, 'f'), (65, 40, 42, 0, 'k'),
       (69, 42, 38, 1, 'f'), (73, 46, 30, 1, 'k'), (77, 50, 22, 1, 'f'), (81, 56, 12, 1, 'k'),
       (47, 70, 10, -1, 'O'), (55, 74, 12, 0, 'O'), (63, 72, 12, 0, 'O'), (71, 68, 10, 1, 'O'), (51, 72, 12, -1, 'f'), (59, 76, 10, 0, 'f'), (67, 74, 10, 1, 'f'),
       # the outer locks, lit: pale blue-grey strokes on the left and along the top
       (40, 56, 14, -2, 'p'), (44, 50, 22, -2, 'p'), (45, 50, 12, -2, 'P'), (48, 46, 26, -2, 'p'), (49, 46, 10, -2, 'P'), (52, 43, 18, -1, 'm'), (53, 43, 9, -1, 'p'),
       (56, 41, 22, -1, 'p'), (57, 41, 8, -1, 'P'), (60, 39, 14, 0, 'm'), (61, 39, 7, 0, 'p'), (64, 39, 18, 1, 'm'), (65, 39, 6, 1, 'p'), (68, 41, 12, 2, 'm'),
       (72, 44, 14, 2, 'm'), (76, 48, 9, 2, 'm'), (80, 53, 8, 2, 'm'),
       (42, 66, 10, -1, 'p'), (46, 70, 10, -1, 'm'), (50, 60, 9, -1, 'm'), (54, 80, 6, 0, 'm'), (58, 62, 10, 0, 'm'), (62, 82, 5, 0, 'm'), (66, 58, 10, 1, 'm'),
       (70, 76, 6, 1, 'm'), (74, 66, 8, 1, 'm'),
       (52, 56, 16, 0, 'v'), (60, 54, 18, 0, 'v'), (68, 56, 14, 1, 'v'),
       # torso hair: the back, the flank, the belly
       (74, 39, 12, 2, 'p'), (78, 41, 12, 2, 'm'), (82, 43, 12, 2, 'p'), (86, 45, 10, 2, 'm'), (90, 46, 10, 2, 'p'), (94, 48, 10, 2, 'm'), (98, 49, 9, 2, 'p'),
       (88, 54, 12, 2, 'k'), (84, 52, 12, 2, 'k'), (80, 54, 12, 2, 'm'), (92, 56, 10, 2, 'k'), (86, 62, 10, 1, 'f'), (80, 66, 10, 1, 'f'), (90, 66, 8, 1, 'f'),
       (76, 60, 10, 1, 'k'), (104, 49, 8, 2, 'p'), (108, 50, 8, 2, 'm'), (112, 54, 8, 1, 'v'),
       # haunch, shank
       (106, 62, 10, 1, 'k'), (112, 66, 8, 1, 'k'), (96, 68, 8, 1, 'm'),
       # a touch of violet on the haunch: three locks, never a patch
       (100, 62, 12, 2, 'v'), (104, 60, 14, 2, 'v'), (105, 60, 7, 2, 'V'), (109, 60, 12, 1, 'v'), (98, 70, 6, 1, 'k'), (102, 74, 5, 1, 'k'), (107, 96, 6, -1, 'm'), (109, 100, 5, -1, 'k'), (111, 91, 5, -1, 'm'),
       # the tail
       (119, 62, 12, 1, 'v'), (121, 66, 12, 0, 'V'), (122, 70, 8, 0, 'k'), (120, 74, 8, 0, 'v'), (118, 60, 6, 1, 'p'),
       # forearm locks
       (64, 84, 8, 1, 'm'), (66, 89, 6, 1, 'k'), (62, 95, 5, 0, 'm'), (48, 88, 6, 1, 'f'), (46, 93, 5, 0, 'k')])
rows(['82 70 m', '83 71 m', '84 71 k', '86 68 m', '87 69 k', '90 66 m', '91 66 k', '94 64 m', '95 65 k',     # locks off the back of the forearm
      # four small mouths in the hair, no two alike: a warm lip, a dark crack, one bar of dull teeth (never two dots: no eyes)
      # 1: the large one, half open, tilted down to the right
      '59 45 r*5', '60 44 r O*4 r*4', '61 44 O T*4 O*3 r r', '62 45 O*4 T*3 O O', '63 46 O*8', '64 47 r r O*5', '65 49 r*5',
      # 2: small, shut, tilted up to the right
      '52 64 r*3', '51 67 r*3', '53 64 O*3', '52 67 O*3', '53 67 O',
      # 3: wide and thin, level
      '76 54 r*8', '77 54 O T*6 O', '78 55 O*6',
      # 4: small, tilted down to the right, low on the chest
      '68 71 r*3', '69 71 O T r r', '70 72 O T T O', '71 73 O O',
      '58 47 m', '57 48 p', '50 66 m', '75 56 m', '74 57 k', '67 73 m'])

# the head: narrow, held level with the shoulders; a short muzzle that droops; a slack jaw under it
H_TOP = [(14, 59), (15, 57), (16, 56), (17, 55), (18, 54), (19, 53), (20, 52), (21, 51), (23, 50), (24, 49), (25, 48), (26, 47), (27, 46), (28, 45), (29, 44),
         (30, 43), (31, 42), (33, 41), (34, 40), (36, 39), (38, 38), (40, 37), (46, 38), (48, 39), (49, 40), (50, 41), (51, 43), (52, 45), (53, 47), (54, 50)]
H_BOT = [(14, 65), (15, 68), (16, 69), (20, 68), (22, 67), (24, 66), (26, 65), (28, 64), (30, 63), (32, 62), (34, 61), (36, 60), (38, 59), (40, 58), (42, 57),
         (44, 56), (46, 55), (48, 54), (50, 53), (52, 52), (53, 51), (54, 50)]
J_TOP = [(19, 69), (23, 68), (26, 67), (28, 66), (30, 65), (32, 64)]
J_BOT = [(19, 71), (20, 73), (21, 74), (26, 73), (28, 72), (30, 71), (31, 70), (32, 69), (33, 67), (34, 66)]
XJ = range(19, 35); XH = range(14, 55)
columns(19, [steps(J_TOP, x) for x in XJ], [steps(J_BOT, x) for x in XJ], [('m', 1)], [('f', 1), ('k', 2)])
columns(14, [steps(H_TOP, x) for x in XH], [steps(H_BOT, x) for x in XH], [('P', 1), ('p', 1), ('m', 3)], [('k', 3)])
rows(['59 14 O', '60 14 O*2', '61 14 O*3', '62 14 O*3', '63 14 O*2 n', '64 14 n n',                   # the nose
      '68 17 O*4', '69 18 O r*4 O r*3 O', '70 21 r T T r r T T r', '71 22 O*6',                        # the slack mouth, open a little: dull teeth
      '67 27 O*2', '66 29 O*2', '65 31 O*2', '64 33 O',
      '57 19 k', '58 19 k', '59 20 k', '60 21 k', '54 22 m*4', '55 21 m*3', '64 18 n*5', '65 17 n*6', '66 18 n*4',
      '62 24 k*3', '63 23 k*3', '61 28 k k', '60 30 k'])
# the fringe: heavy hair over where its eyes would be. Typed: for each column from x 24, the row its strand ends on
FR_END = [57, 59, 58, 61, 60, 58, 62, 60, 59, 63, 61, 59, 64, 62, 60, 63, 61, 59, 62, 60, 58, 61, 59, 57, 58, 56, 54]
for i, e in enumerate(FR_END):
    x = 24 + i; t = steps(H_TOP, x)
    for y in range(t, e + 1):
        L[y][x] = 'P' if y == t else 'p' if y <= t + 2 and i % 2 == 0 else 'O' if y == e else ('m', 'd', 'k')[i % 3]
# a tuft of the fringe stands up at each ear root. Typed: for each column, the row its strand starts on
for x0, tops in ((31, [39, 37, 38, 35, 36, 34, 37, 36, 38]), (43, [34, 32, 33, 31, 33, 32, 35, 34, 36])):
    for i, t in enumerate(tops):
        for y in range(t, steps(H_TOP, x0 + i) + 5):
            L[y][x0 + i] = 'P' if y == t else 'p' if y == t + 1 else ('m', 'd', 'k')[(i + (x0 & 1)) % 3]
rows(['45 38 p', '46 37 p', '48 31 p', '49 30 p', '44 43 p', '51 26 p'])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
for rx, ry in ROOTS: assert L[ry][rx] != '.'                  # the skull reaches both ear roots
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler, standing 1, body only, a quarter larger (128x112, faces left, feet row 106, middle x 64). Ear roots (35,42) and (47,41).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_v3_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_v3_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
