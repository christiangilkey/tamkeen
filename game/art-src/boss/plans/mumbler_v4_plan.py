"""The Mumbler, standing frame 1, FOURTH typing: the listening pose (128x112, faces left, feet on row 106, middle
x=64). BODY ONLY; the ears are their own pictures (mumbler_ear_v4_plan.py).
A lean, shaggy night stalker that hunts by ear. Its head is down at the floor, chin by its fingertips, the brow well
under the shoulders; a long back, the belly tucked up behind the ribs. It is blind: a heavy fringe falls forward over
where its eyes would be, in six bent locks of different width with dark between them (no eyes, no lumps, no glint
anywhere). A short muzzle, a slack mouth. Round neck and chest a great shaggy ruff, its outer locks lit pale, its
hollows dark; in the hair four mouths, two large and two small, no two alike, that mutter out of step. Long forelimbs
with a wrist and long fingers flat on the floor to feel steps (one lifted a little), hind legs with a real hock, a
hanging tail. Dark blue-violet fur, a thin pale edge along the back; violet on the haunch and tail.

EARS, each its own picture: the FAR ear is drawn first, behind the body, its root on (41,66); the NEAR ear is drawn
last, in front of the body, its root on (53,68). Hearing (40,72), on its brow.

Typed by hand, far parts first:
  STEPS  for column parts (ruff, torso, head, jaw): 'from this column on, the edge is on this row'; ragged edges are
         typed a column at a time. Inside a column: bands of light from the top, bands of shade from the bottom.
  ROW parts (legs, fingers, tail): rows of y: (left, right).
  LOCKS  hand-placed strokes of hair: (x, y, length, lean, colour).
  FRINGE six locks: from which row on the lock's left edge is on which column, and how wide it is.
  ROWS   everything else, 'y x tokens' (a letter, or letter*count; '_' clears a cell).
An outline pass closes every edge. Writes mumbler_v4_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 128, 112
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'v': '#6b3e75', 'V': '#905ea9',
       'f': '#3e3546', 'r': '#9e4539', 'R': '#cd683d', 'T': '#ab947a', 'n': '#625565'}
ROOTS = ((41, 68), (53, 68))                                  # far ear (behind), near ear (in front)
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
FORE = {68: (70, 81), 69: (70, 81), 70: (70, 82), 71: (70, 82), 72: (71, 83), 73: (71, 83), 74: (72, 84), 75: (72, 85), 76: (73, 86), 77: (73, 86),
        78: (73, 85), 79: (72, 83), 80: (72, 82), 81: (71, 81), 82: (71, 80), 83: (70, 79), 84: (70, 79), 85: (70, 78), 86: (69, 78), 87: (69, 77),
        88: (69, 77), 89: (68, 76), 90: (68, 76), 91: (68, 75), 92: (67, 75), 93: (67, 75), 94: (67, 74), 95: (66, 74), 96: (66, 74), 97: (65, 73),
        98: (65, 73), 99: (64, 73), 100: (63, 73), 101: (61, 72), 102: (57, 72),
        103: [(36, 43), (51, 71)], 104: (42, 70), 105: [(45, 55), (58, 69)], 106: [(39, 47), (52, 59), (63, 69)]}       # the first finger is lifted: its tip is on row 103
span(shift(HIND, -12), far=True)
span(shift(FORE, -7), far=True)

# the torso: high at the shoulders, a long back falling to the hip; the belly tucked up behind the ribs, lean at the waist
T_TOP = [(64, 42), (65, 40), (66, 39), (67, 37), (68, 36), (70, 35), (72, 34), (77, 35), (80, 36), (82, 37), (84, 38), (86, 39), (88, 40), (90, 41), (93, 42),
         (95, 43), (97, 44), (100, 45), (103, 46), (106, 47), (110, 48), (112, 49), (113, 50), (114, 51), (115, 53), (116, 55), (117, 58), (118, 62)]
T_BOT = [(64, 84), (66, 86), (72, 85), (74, 84), (76, 82), (78, 80), (80, 77), (82, 74), (84, 71), (86, 69), (88, 67), (90, 66), (92, 65), (94, 64), (97, 65),
         (99, 66), (101, 68), (104, 70), (107, 72), (110, 74), (114, 75), (117, 74), (118, 70)]
XS = range(64, 119)
columns(64, [steps(T_TOP, x) for x in XS], [steps(T_BOT, x) for x in XS], [('P', 1), ('p', 1), ('m', 3)], [('O', 1), ('f', 3), ('k', 4)])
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
rows(['98 64 O', '99 63 O*6', '100 62 n*7',                                                           # the wrist, a crease
      '101 61 p*5', '102 57 p*5', '103 51 p*6', '103 36 P*3 p*4', '104 42 p*4 m*4', '105 45 p*3', '105 58 p*3', '106 39 P*2', '106 52 P*2', '106 63 p*2',
      '104 50 O', '105 56 O', '104 57 n', '104 64 n'])                                                # knuckles

# the ruff: a great shaggy collar from the shoulders down round the neck and chest; every column ends in a hanging lock
R_TOP = [(45, 60), (46, 54), (47, 51), (48, 49), (49, 47), (50, 45), (52, 43), (53, 42), (55, 40), (57, 38), (59, 37), (61, 36), (63, 35), (65, 34), (67, 33),
         (69, 32), (74, 33), (77, 34), (79, 36), (80, 38), (81, 42), (82, 48)]
R_TUFT = '00102100102010010210010201001020100102'
R_BOT = [70, 74, 77, 80, 79, 83, 86, 84, 88, 91, 88, 86, 90, 93, 90, 88, 92, 95, 92, 89, 93, 96, 93, 90, 92, 94, 91, 88, 90, 87, 84, 85, 81, 78, 76, 72, 66, 58]
XR = range(45, 83)
columns(45, [steps(R_TOP, x) - int(R_TUFT[x - 45]) for x in XR], R_BOT, [('P', 1), ('p', 2), ('m', 4)], [('f', 2), ('k', 6)])
locks([# hollows between the locks
       (50, 50, 26, -1, 'k'), (54, 46, 36, -1, 'f'), (58, 42, 42, 0, 'k'), (62, 38, 48, 0, 'f'), (66, 36, 50, 1, 'k'), (70, 34, 48, 1, 'f'), (74, 36, 42, 1, 'k'),
       (78, 40, 30, 1, 'f'), (56, 72, 12, -1, 'O'), (64, 76, 12, 0, 'O'), (72, 72, 12, 1, 'O'),
       # the outer locks, lit: pale blue-grey, fanning out
       (48, 58, 8, 0, 'p'), (50, 50, 16, 0, 'p'), (51, 50, 8, 0, 'P'), (53, 46, 20, -1, 'p'), (54, 46, 9, -1, 'P'), (56, 42, 18, -1, 'm'), (57, 42, 9, -1, 'p'),
       (60, 39, 20, -1, 'p'), (61, 39, 8, -1, 'P'), (64, 36, 14, 0, 'm'), (65, 36, 7, 0, 'p'), (68, 34, 16, 1, 'm'), (69, 34, 6, 1, 'p'), (72, 35, 12, 2, 'm'),
       (76, 37, 12, 2, 'm'), (79, 42, 9, 2, 'm'),
       (52, 74, 8, -1, 'm'), (55, 62, 9, -1, 'm'), (60, 84, 6, 0, 'm'), (62, 64, 10, 0, 'm'), (67, 86, 5, 0, 'm'), (70, 64, 10, 1, 'm'),
       (74, 78, 6, 1, 'm'), (78, 66, 8, 1, 'm'),
       (58, 58, 16, 0, 'v'), (66, 60, 16, 0, 'v'), (74, 60, 12, 1, 'v'),
       # torso hair: the back, the flank
       (78, 36, 10, 2, 'p'), (82, 38, 10, 2, 'm'), (86, 40, 10, 2, 'p'), (90, 42, 9, 2, 'm'), (94, 44, 9, 2, 'p'), (98, 45, 8, 2, 'm'), (102, 46, 8, 2, 'p'),
       (106, 48, 7, 2, 'm'), (110, 50, 7, 1, 'v'), (84, 48, 10, 2, 'k'), (88, 50, 10, 2, 'k'), (92, 52, 8, 2, 'k'), (86, 58, 7, 1, 'f'), (90, 58, 6, 1, 'f'), (96, 54, 8, 2, 'k'),
       # haunch, shank
       (106, 62, 10, 1, 'k'), (112, 66, 8, 1, 'k'), (96, 68, 8, 1, 'm'), (107, 96, 6, -1, 'm'), (109, 100, 5, -1, 'k'), (111, 91, 5, -1, 'm'),
       # a touch of violet on the haunch: three locks, never a patch
       (100, 62, 12, 2, 'v'), (104, 60, 14, 2, 'v'), (105, 60, 7, 2, 'V'), (109, 60, 12, 1, 'v'), (98, 70, 6, 1, 'k'), (102, 74, 5, 1, 'k'),
       # the tail
       (119, 62, 12, 1, 'v'), (121, 66, 12, 0, 'V'), (122, 70, 8, 0, 'k'), (120, 74, 8, 0, 'v'), (118, 60, 6, 1, 'p'),
       (72, 93, 5, 1, 'm')])
rows([# four mouths in the hair, no two alike: a warm lip, a dark crack, one bar of dull teeth (never two dots: no eyes)
      # 1: large, half open, tilted down to the right, low on the chest in front
      '74 53 r*5', '75 52 r O*4 r*4', '76 52 O T*4 O*3 r r', '77 53 O*4 T*3 O O', '78 54 O*8', '79 55 r r O*5', '80 57 r*5',
      # 2: large, half open, tilted down to the left, on the shoulder
      '54 73 r*5', '55 70 r*4 O*4 r', '56 69 r r O*3 T*4 O', '57 69 O O T*3 O*4', '58 69 O*8', '59 70 O*5 r r', '60 70 r*5',
      # 3: small, shut, tilted up to the right
      '87 62 r*3', '86 65 r*3', '88 62 O*3', '87 65 O*3', '88 65 O',
      # 4: small, tilted down to the right
      '72 76 r*3', '73 76 O T r r', '74 77 O T T O', '75 78 O O',
      '73 54 m', '72 55 p', '53 72 m', '85 64 m', '71 78 m'])

# the head, lowered to the floor: the brow well under the shoulders, a short muzzle, a slack jaw hanging a little open
H_TOP = [(15, 89), (16, 88), (17, 87), (18, 86), (19, 85), (20, 84), (22, 83), (23, 82), (25, 81), (26, 80), (28, 79), (29, 78), (31, 77), (32, 76), (33, 75),
         (35, 74), (36, 73), (37, 72), (38, 71), (39, 70), (40, 69), (41, 68), (43, 67), (45, 66), (50, 67), (52, 68), (54, 70)]
H_BOT = [(15, 93), (16, 95), (17, 96), (22, 95), (25, 94), (28, 93), (31, 92), (34, 91), (36, 90), (47, 89), (49, 88), (50, 86), (51, 84), (52, 82), (53, 80), (54, 78)]
J_TOP = [(21, 98), (26, 97), (30, 96), (33, 95), (36, 94), (38, 93), (40, 91)]
J_BOT = [(21, 99), (22, 100), (23, 101), (31, 100), (33, 99), (35, 98), (37, 97), (39, 96), (41, 95), (43, 94), (44, 93), (45, 92), (46, 91)]
XJ = range(21, 47); XH = range(15, 55)
columns(21, [steps(J_TOP, x) for x in XJ], [steps(J_BOT, x) for x in XJ], [('m', 1)], [('f', 1), ('k', 1)])
columns(15, [steps(H_TOP, x) for x in XH], [steps(H_BOT, x) for x in XH], [('P', 1), ('p', 1), ('m', 3)], [('k', 3)])
rows(['89 15 O', '90 15 O*2', '91 15 O*3', '92 15 O*3', '93 15 O*2 n', '94 16 n n',                   # the nose
      '96 17 O*5', '95 22 O*3', '94 25 O*3', '93 28 O*3', '92 31 O*3', '91 34 O*2', '90 36 O*3',       # the lip line
      '97 19 r*7', '96 26 r*4', '95 30 r*3', '94 33 r*3', '97 22 T T', '96 27 T T',                    # the open mouth: warm inside, dull teeth
      '86 20 k', '87 20 k', '88 21 k', '92 19 n*5', '93 18 n*6', '94 19 n*4',
      '84 44 k*5', '85 45 k*5', '86 46 k*3'])                                                         # the hollow of the cheek, behind the mouth
# the fringe: six bent locks of different width falling forward over the muzzle, dark between them
FRINGE = [  # first row, last row, left edge as steps of (row, column), width as steps of (row, width); back locks first
    (68, 84, [(68, 52), (74, 51), (78, 50), (81, 49), (83, 48), (84, 47)], [(68, 3), (76, 2), (82, 1)]),
    (66, 86, [(66, 47), (72, 46), (76, 45), (79, 44), (81, 43), (83, 42), (85, 41), (86, 40)], [(66, 4), (76, 3), (83, 2)]),
    (67, 85, [(67, 43), (73, 42), (77, 41), (80, 40), (82, 39), (84, 38), (85, 37)], [(67, 3), (78, 2), (84, 1)]),
    (69, 88, [(69, 38), (74, 37), (78, 36), (80, 35), (82, 34), (83, 33), (84, 32), (85, 31), (86, 30), (87, 29), (88, 28)], [(69, 5), (78, 4), (83, 3), (87, 2)]),
    (73, 88, [(73, 33), (77, 32), (80, 31), (82, 30), (84, 29), (86, 28), (87, 27), (88, 26)], [(73, 4), (82, 3), (86, 2)]),
    (77, 87, [(77, 29), (80, 28), (83, 27), (85, 26), (86, 25), (87, 24)], [(77, 3), (83, 2), (86, 1)])]
for y0, y1, xs, ws in FRINGE:
    for y in range(y0, y1 + 1):
        xl = steps(xs, y); w = steps(ws, y)
        if L[y][xl + w] != '.': L[y][xl + w] = 'k'
        if L[y][xl + w + 1] != '.' and w >= 3: L[y][xl + w + 1] = 'k'
    if L[y1 + 1][steps(xs, y1)] != '.': L[y1 + 1][steps(xs, y1)] = 'O'
for y0, y1, xs, ws in FRINGE:
    for y in range(y0, y1 + 1):
        xl = steps(xs, y); w = steps(ws, y); up = y < (y0 + y1) // 2
        for k in range(w):
            L[y][xl + k] = ('P' if up else 'p') if k == 0 else ('p' if up else 'm') if k == 1 and w >= 3 else 'm' if k < w - 1 or w <= 2 else 'd'

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
for rx, ry in ROOTS: assert L[ry][rx] != '.'                  # the skull reaches both ear roots
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler, standing 1, listening pose, body only (128x112, faces left, feet row 106, middle x 64). Far ear root (41,66), near ear root (53,68).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_v4_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_v4_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
