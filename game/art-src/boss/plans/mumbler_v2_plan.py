"""The Mumbler, standing frame 1, SECOND design (96x96, faces left, feet on row 90, middle x=48). BODY ONLY.
A lean, shaggy night stalker built round its ears. It is blind and hunts by sound: a heavy fringe hangs over where its
eyes would be (no eyes, no lumps, no glint anywhere). A short muzzle that droops, a soft slack mouth. Round its neck
and chest a great shaggy ruff, and half hidden in the hair four small mouths, each a dark crack with two teeth, that
mutter out of step. High shoulders falling to the hips, long forelimbs with an elbow and a wrist and long fingers
spread flat on the floor to feel steps, hind legs with a real hock, long locks along the belly, the forearms and a
hanging tail. Dark blue-violet fur with a cold pale edge from the top left; the mouths are the warm spots.

EARS: their own picture (mumbler_ear_v2_plan.py). NEW ROOTS, in this frame: (26,36) and (38,36) (the head is narrower
than the first design's; was (31,24) and (67,28)). The other points still fall on it: hearing (30,40) on its brow.

Typed by hand, far parts first:
  COLUMN parts (ruff, torso, head, jaw): for every column its top and bottom row, typed as lists; ragged edges are
        typed too (a digit a column: how far a lock hangs). Inside a column: pale rim, light, fur, two rows of shade.
  ROW parts (legs, fingers): rows of y: (left, right).
  LOCKS  hand-placed strokes of hair: (x, y, length, lean, colour).
  ROWS   everything else, 'y x tokens' (a letter, or letter*count; '_' clears a cell).
An outline pass closes every edge. Writes mumbler_v2_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 96, 96
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'v': '#6b3e75', 'V': '#905ea9',
       'f': '#3e3546', 'r': '#9e4539', 'R': '#cd683d', 'T': '#ab947a', 'n': '#625565'}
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
def columns(x0, tops, bots, far=False):
    for i, (t, b) in enumerate(zip(tops, bots)):
        for y in range(t, b + 1):
            L[y][x0 + i] = ('f' if y > b - 2 else 'k' if y == t else 'f' if (y - t) < 3 else 'k') if far else \
                           ('p' if y == t else 'm' if y - t <= 3 else 'k' if y > b - 2 else 'd')
def span(d, far=False):
    for y, ss in d.items():
        for l, r in (ss if isinstance(ss, list) else [ss]):
            for x in range(l, r + 1):
                L[y][x] = ('k' if x == l else 'f') if far else ('m' if x == l else 'k' if x >= r - 1 else 'd')
def locks(ls):
    for x, y, n, lean, c in ls:
        for i in range(n):
            xx = x + (i * lean) // 3
            if L[y + i][xx] != '.' or i > 0: L[y + i][xx] = c
shift = lambda d, dx: {y: ([(l + dx, r + dx) for l, r in ss] if isinstance(ss, list) else (ss[0] + dx, ss[1] + dx)) for y, ss in d.items()}

HIND = {56: (74, 90), 57: (74, 90), 58: (73, 91), 59: (73, 91), 60: (72, 91), 61: (72, 91), 62: (72, 91), 63: (72, 91), 64: (72, 90), 65: (72, 90),
        66: (72, 89), 67: (73, 89), 68: (74, 88), 69: (75, 88), 70: (76, 88), 71: (77, 89), 72: (78, 89), 73: (79, 90), 74: (80, 90), 75: (81, 91),
        76: (82, 92), 77: (82, 91), 78: (82, 90), 79: (81, 89), 80: (80, 88), 81: (80, 87), 82: (79, 86), 83: (79, 86), 84: (78, 85), 85: (78, 85),
        86: (77, 84), 87: (75, 84), 88: (72, 85), 89: (70, 85), 90: [(69, 72), (74, 77), (79, 85)]}
FORE = {60: (46, 55), 61: (46, 55), 62: (46, 56), 63: (46, 56), 64: (47, 57), 65: (47, 57), 66: (48, 58), 67: (48, 59), 68: (49, 59), 69: (49, 58),
        70: (48, 56), 71: (48, 55), 72: (47, 54), 73: (47, 54), 74: (46, 53), 75: (46, 53), 76: (46, 52), 77: (45, 52), 78: (45, 51), 79: (45, 51),
        80: (45, 50), 81: (44, 50), 82: (44, 50), 83: (44, 49), 84: (43, 49), 85: (42, 49), 86: (39, 48), 87: (34, 47),
        88: [(24, 30), (32, 46)], 89: [(20, 27), (29, 35), (37, 45)], 90: [(18, 22), (27, 31), (36, 40), (43, 45)]}
span(shift(HIND, -13), far=True)
span(shift(FORE, -12), far=True)

# the torso: high at the shoulders, falling to the hips; the belly tucked up, with locks hanging from it
T_TOP = [40, 38, 37, 36, 36, 35, 35, 35, 35, 36, 36, 36, 37, 37, 38, 38, 39, 39, 40, 40, 41, 41, 42, 42, 43, 43, 44, 44, 45, 45, 46, 46, 46, 47, 47, 47,
         47, 48, 48, 48, 49, 49, 50, 51, 52, 54, 57]
T_BOT = [66, 67, 68, 68, 68, 68, 68, 67, 67, 66, 66, 65, 65, 64, 64, 63, 63, 62, 62, 62, 61, 61, 61, 60, 60, 60, 60, 60, 60, 61, 61, 62, 63, 64, 65, 66,
         66, 67, 67, 67, 67, 66, 66, 65, 64, 62, 60]
B_LOCK = '00000000' + '0213042031204130210312040' + '00000000000000'
columns(44, T_TOP, [b + int(j) for b, j in zip(T_BOT, B_LOCK)])
span({50: (88, 92), 51: (89, 93), 52: (90, 94), 53: (90, 94), 54: (91, 94), 55: (91, 95), 56: (91, 95), 57: (92, 95), 58: (92, 95), 59: (92, 95),
      60: (92, 95), 61: (93, 95), 62: (92, 95), 63: (93, 95), 64: (93, 94), 65: (92, 94), 66: (93, 94), 67: (93, 94), 68: (93, 93), 69: (92, 93), 70: (93, 93)})  # tail lock
span(HIND)
rows(['63 72 p', '64 72 p', '65 72 p', '66 72 m', '75 90 p', '76 91 p m', '77 90 m',             # the knee; the hock, a real joint
      '70 76 k*4', '71 77 k*4', '78 82 m', '79 81 m', '88 73 p*4', '89 71 p*3'])
span(FORE)
rows(['67 58 p m', '68 58 p m', '69 57 m',                                                          # the elbow
      '83 44 O', '84 44 O*5', '85 43 n*6',                                                          # the wrist, a crease
      '86 40 p*4', '87 35 p*5', '88 24 p*3', '88 33 p*4', '89 20 p*3', '89 29 p*3', '89 37 p*3', '90 18 P*2', '90 27 P*2', '90 36 P*2'])

# the ruff: a great shaggy collar round neck and chest; every column ends in a hanging lock
R_TOP = [46, 44, 42, 41, 40, 39, 38, 37, 36, 35, 35, 34, 34, 33, 33, 32, 32, 32, 31, 31, 31, 31, 31, 32, 32, 32, 33, 33, 34, 35, 36, 37, 39, 41, 43, 46, 50]
R_TUFT = '0010210010201001021001020100102010010'
R_BOT = [60, 63, 66, 67, 70, 68, 71, 73, 70, 72, 75, 72, 70, 74, 76, 73, 71, 75, 77, 74, 72, 76, 73, 71, 74, 72, 69, 71, 68, 66, 68, 65, 63, 64, 60, 58, 55]
columns(28, [t - int(j) for t, j in zip(R_TOP, R_TUFT)], R_BOT)
locks([(31, 44, 14, -1, 'm'), (34, 40, 20, -1, 'k'), (37, 38, 22, 0, 'm'), (40, 36, 26, -1, 'k'), (43, 35, 30, 0, 'v'), (46, 33, 34, 1, 'k'), (49, 33, 30, 0, 'm'),
       (52, 34, 32, 1, 'k'), (55, 36, 26, 1, 'm'), (58, 38, 22, 1, 'k'), (61, 42, 14, 1, 'v'), (39, 50, 16, -1, 'V'), (45, 54, 16, 0, 'm'), (51, 50, 18, 1, 'v'),
       (57, 46, 16, 1, 'k'), (36, 56, 10, -1, 'k'), (42, 62, 10, 0, 'k'), (48, 60, 12, 0, 'k'), (54, 58, 10, 1, 'm'), (33, 52, 12, -1, 'm'),
       (60, 66, 6, 1, 'k'), (66, 62, 6, 1, 'k'), (72, 60, 6, 1, 'm'), (56, 44, 10, 2, 'p'), (64, 42, 10, 2, 'm'), (72, 46, 8, 2, 'm'), (80, 49, 8, 2, 'k'),   # torso hair
       (76, 52, 9, 2, 'm'), (80, 56, 8, 2, 'k'), (84, 54, 9, 1, 'm'), (78, 62, 7, 1, 'k'), (86, 60, 8, 1, 'k'), (68, 46, 9, 2, 'k'), (60, 40, 9, 2, 'p'),
       (76, 46, 7, 2, 'p'), (84, 49, 6, 2, 'p'), (83, 78, 5, -1, 'm'), (85, 81, 4, -1, 'k'), (93, 56, 10, 0, 'm'), (94, 60, 8, 0, 'k'),      # haunch, shank, tail
       (50, 71, 6, 1, 'm'), (52, 75, 5, 1, 'k'), (48, 78, 4, 0, 'm'), (38, 72, 5, 1, 'f'), (36, 76, 4, 0, 'k')])                                               # forearm locks
rows(['70 56 m', '71 57 m', '72 57 k', '73 55 m', '74 56 k', '76 54 m', '77 54 k', '79 52 m', '80 53 k',     # locks off the back of the forearm
      # four small mouths, half hidden in the hair: a warm lip, a dark crack with one bar of teeth (never two dots: no eyes)
      '54 40 r*7', '55 40 O T*5 O', '56 41 O*5', '50 50 r*6', '51 50 O T*4 O', '52 51 O*4',
      '63 44 r*6', '64 44 O T*4 O', '65 45 O*4', '58 55 r*5', '59 55 O T*3 O', '60 56 O*3',
      '53 43 m', '54 45 m', '49 53 k', '50 55 k', '62 47 m', '57 56 k'])

# the head: narrow, held level with the shoulders; a short muzzle that droops; a slack jaw under it
H_TOP = [52, 50, 49, 48, 47, 46, 45, 44, 43, 42, 41, 40, 39, 38, 37, 36, 36, 35, 35, 35, 34, 34, 34, 34, 34, 34, 35, 35, 36, 37, 38, 40, 42]
H_BOT = [57, 59, 60, 60, 60, 60, 59, 59, 58, 58, 57, 57, 56, 56, 55, 55, 54, 54, 53, 53, 52, 52, 51, 51, 50, 50, 49, 49, 48, 48, 47, 46, 45]
J_TOP = [60, 60, 60, 60, 59, 59, 59, 58, 58, 57, 57, 56, 56]
J_BOT = [62, 63, 64, 64, 64, 64, 63, 63, 62, 62, 61, 60, 59]
columns(12, J_TOP, J_BOT)
columns(8, H_TOP, H_BOT)
rows(['52 8 O', '53 8 O*2', '54 8 O*2', '55 8 O n', '56 8 n',                                      # the nose
      '59 10 O*3', '60 11 O r*3 O r*2 O', '61 13 r T r r T r', '58 19 O*2', '57 21 O*2', '56 23 O',   # the soft mouth, open a little: two dull teeth
      '50 12 k', '51 12 k', '52 13 k', '47 16 m*3', '48 15 m*2', '56 12 n*4', '57 11 n*5'])
# the fringe: heavy hair over where its eyes would be. Typed: for each column from x 16, the row its strand ends on
FR_END = [46, 48, 47, 50, 49, 47, 51, 49, 48, 52, 50, 48, 51, 49, 47, 50, 48, 46, 48, 45, 44]
for i, e in enumerate(FR_END):
    x = 16 + i; t = H_TOP[x - 8]
    for y in range(t, e + 1):
        L[y][x] = 'P' if y == t else 'p' if y == t + 1 and i % 2 == 0 else 'O' if y == e else ('m', 'd', 'k')[i % 3]
rows(['40 30 p', '41 29 p', '42 24 p', '43 23 p', '39 34 p', '44 19 p'])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
assert L[36][26] != '.' and L[36][38] != '.'                  # the skull reaches both ear roots
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler, standing 1, second design, body only (96x96, faces left, feet row 90). Ear roots (26,36) and (38,36).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_v2_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_v2_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
