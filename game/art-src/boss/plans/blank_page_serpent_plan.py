"""The Blank Page, standing frame 1, THE SERPENT (128x128, faces left, feet on row 126). The hub's idea of 2026-12-25,
after the hood, the flat sheet and the rearing sheet were all turned down: one very long strip torn from a page,
22 px tall, that folds back and forth as it rises, like a snake about to strike. From the floor up: a loose roll with
its torn end lying free along the floor (the whip); a long stretch going left; a fold; a long stretch going right; a
fold; a narrower neck rearing up and back; and the head reaching forward and down over the player, its end torn
lengthwise into two uneven jaws with ragged paper teeth, wet ink inside, ink running a little way down the neck like
veins, one drip. Two narrow violet eyes sit on the dark at the root of the tear.
Old parchment: pale on the front (p), its shade and its yellowed parts (b), stains, creases and worn edges (t); brown
on the back at each fold (s, d), a hard shadow inside each fold (c), a few warm glints where the paper turns (f).
Paper bends in planes, so every part is flat; the edges are torn, with a white fibre line (w) on the lit ones.

THE WRITING PLACES (the game writes the player's own words here in dark ink): one 46 x 18 block along each long
stretch, each one flat tone (asserted below): LOWER word x 56..101, rows 88..105; UPPER word x 40..85, rows 53..70.
The jaw's tip, for the ink drip: (27,47). The eyes: rows 12..15 at x 45..51, and rows 16..18 at x 54..58.

Typed by hand, far parts first. Straight edges are typed as steps ('from this column on, the top row is ...'), the
folds as rows y: (left, right), the roll, whip, ink and marks as runs 'y x tokens' (a letter, or letter*count; '_'
clears a cell, '.' skips). Teeth are typed as (column, length). An outline pass closes every edge.
Writes blank_page_serpent_1.txt."""
import os, sys
AGED = '--plain' not in sys.argv      # the paper ages from pale at the head to yellowed at the roll (the hub's pick of the two); --plain writes a trial file
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 128, 128
LEG = {'O': '#2e222f', 'p': '#c7dcd0', 'b': '#b2ba90', 'f': '#fdcbb0', 'w': '#ffffff', 't': '#ab947a', 's': '#966c6c', 'd': '#694f62', 'c': '#4c3e24',
       'i': '#323353', 'j': '#484a77', 'V': '#a884f3', 'E': '#eaaded'}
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
def tr(lines, m):
    return [' '.join(p if i < 2 else (m.get(p[0], p[0]) + p[1:]) for i, p in enumerate(l.split())) for l in lines]
LOW = {'p': 'b', 't': 't', 's': 's'} if AGED else {'p': 'p', 't': 'b', 's': 't'}      # the paper near the floor: front, shade, deep shade
R = lambda spec: {k: v for a, b, v in spec for k in range(a, b + 1)}
def steps(table, x):
    return [v for x0, v in table if x0 <= x][-1]
BLOCKS = {'lower': (56, 88), 'upper': (40, 53)}                                   # left column, top row; each 46 x 18

# ---- the whip: the torn end of the strip lying free along the floor, torn to a point ----
rows(tr(['119 72 p*26', '120 46 p*54', '121 28 p*72', '122 19 p*30 t*52', '123 14 t*88', '124 21 t*30 s*52', '125 36 s*66'], LOW))
rows(['119 80 w*3', '120 50 w*2', '121 30 w', '120 62 w', '119 72 _ _', '120 46 _', '120 58 _', '121 40 _', '125 60 _ _', '124 21 _', '122 19 _'])

# ---- the first long stretch (the lower word), rising a little to the left ----
TOP1 = [(44, 84), (53, 85), (70, 86), (87, 87), (104, 88)]
for x in range(44, 113):
    t = steps(TOP1, x)
    for y in range(t, t + 22): L[y][x] = LOW['t'] if y == t + 21 else LOW['p']

# ---- the left turn: the back of the paper in two planes, a hard shadow inside ----
LFL = R([(53, 54, 35), (55, 56, 34), (57, 58, 33), (59, 60, 32), (61, 62, 31), (63, 64, 30), (65, 66, 29), (67, 68, 28), (69, 78, 27), (79, 87, 28), (88, 94, 29),
         (95, 96, 30), (97, 97, 31), (98, 98, 33), (99, 99, 34), (100, 100, 36), (101, 101, 37), (102, 102, 38), (103, 103, 40), (104, 104, 41), (105, 105, 43)])
LFR = R([(53, 73, 35), (74, 74, 36), (75, 75, 37), (76, 77, 38), (78, 78, 39), (79, 79, 40), (80, 80, 41), (81, 82, 42), (83, 105, 43)])
for y in LFL:
    for x in range(LFL[y], LFR[y] + 1): L[y][x] = 's' if y <= 72 else 'd'
rows(['75 36 c c', '76 36 c c c', '77 37 c c', '78 37 c c c', '79 38 c c c', '80 38 c*4', '81 39 c*4', '82 39 c*4', '83 40 c*4', '84 40 c*4',
      '85 41 c c c', '86 41 c c c', '87 42 c c', '88 42 c c', '89 43 c', '90 43 c',
      '60 33 d', '64 31 d d', '68 30 d', '90 31 s', '94 32 s s', '99 37 s'])

# ---- the second long stretch (the upper word), rising a little to the right ----
TOP2 = [(36, 52), (47, 51), (68, 50), (90, 49)]
for x in range(36, 101):
    t = steps(TOP2, x)
    for y in range(t, t + 22): L[y][x] = 'b' if y == t + 21 else 'p'

# ---- the right turn, up into the neck ----
RFL = R([(23, 28, 107), (29, 35, 106), (36, 42, 105), (43, 44, 104), (45, 45, 103), (46, 47, 102), (48, 69, 101)])
RFR = dict({23: 107, 24: 107, 25: 108, 26: 109, 27: 109, 28: 110, 29: 111, 30: 111, 31: 112, 32: 113, 33: 114, 34: 114, 35: 115, 36: 116, 37: 116, 38: 117,
            59: 113, 60: 112, 61: 111, 62: 109, 63: 108, 64: 107, 65: 106, 66: 105, 67: 104, 68: 102, 69: 101})
RFR.update(R([(39, 45, 117), (46, 52, 116), (53, 58, 115)]))
for y in RFL:
    for x in range(RFL[y], RFR[y] + 1): L[y][x] = 's' if y <= 40 else 'd'
rows(['43 104 c c', '44 104 c c', '45 103 c c', '46 102 c c c', '47 102 c c', '48 101 c c c', '49 101 c c c', '50 101 c c c', '51 101 c c', '52 101 c c',
      '53 101 c', '54 101 c', '30 109 d', '34 111 d d', '50 112 s', '56 110 s s'])

# ---- the neck: narrower, rearing up and back, in two planes ----
NT = dict(R([(54, 62, 3), (63, 74, 4), (75, 77, 5), (78, 80, 6), (81, 83, 7), (84, 86, 8), (87, 89, 9), (90, 90, 10), (91, 91, 11), (92, 93, 12), (94, 94, 13),
             (95, 95, 14), (96, 97, 15), (98, 98, 16), (99, 99, 17), (100, 101, 18), (102, 102, 19), (103, 103, 20), (104, 105, 21), (106, 106, 22)]))
NB = dict(R([(54, 62, 20), (63, 72, 21), (73, 75, 22), (76, 78, 23), (79, 80, 24), (81, 83, 25), (84, 85, 26), (86, 86, 27), (87, 87, 28), (88, 88, 29),
             (89, 90, 30), (91, 91, 31), (92, 92, 32), (93, 93, 33), (94, 94, 34), (95, 96, 35), (97, 97, 36), (98, 98, 37), (99, 99, 38), (100, 100, 39),
             (101, 102, 40), (103, 103, 41), (104, 104, 42), (105, 105, 35), (106, 106, 28)]))
for x in NT:
    for y in range(NT[x], NB[x] + 1): L[y][x] = 't' if x == 89 else 'b' if (y == NB[x] and x < 104) else 'p'

# ---- the lower jaw: shorter, hanging open, thick at the root and thin at its tip; its upper side wet with ink ----
JAW_TOP = lambda x: 22 + (3 * (54 - x) + 2) // 4
for x in range(26, 59):
    if x >= 55: t, b = 21, 31 - (x - 54) * 2 + (1 if x == 55 else 0)
    else: t = JAW_TOP(x); b = t + 4 + (x - 26) * 6 // 28
    for y in range(t, b + 1): L[y][x] = 'O' if y - t <= 1 else 'p' if y - t <= 3 else 't' if y == b else 'b'
# ---- the upper jaw: long, deep at the root, hooked at the tip ----
UT = dict(R([(40, 53, 4), (36, 39, 5), (33, 35, 6), (30, 32, 7), (27, 29, 8), (25, 26, 9), (24, 24, 10), (22, 23, 11), (21, 21, 12), (19, 20, 13), (18, 18, 14),
             (16, 17, 15), (15, 15, 16), (14, 14, 17), (13, 13, 19), (12, 12, 20), (11, 11, 21), (10, 10, 22), (9, 9, 24), (8, 8, 25), (7, 7, 26), (6, 6, 29),
             (5, 5, 31), (4, 4, 34), (3, 3, 36), (2, 2, 39)]))
for x in range(47, 54): UT[x] = 3
UG = dict(R([(48, 53, 22), (42, 47, 23), (38, 41, 24), (34, 37, 25), (31, 33, 26), (28, 30, 27), (26, 27, 28), (24, 25, 29), (22, 23, 31), (20, 21, 32),
             (18, 19, 34), (16, 17, 35), (14, 15, 37), (12, 13, 38), (10, 11, 40), (8, 9, 41), (6, 7, 42), (4, 5, 43), (3, 3, 42), (2, 2, 41)]))
for x in UT:
    tw = 2 if x < 8 else 4 if x < 27 else 5 if x < 40 else 6                    # the top plane, one tone lighter than the side; a crease between them
    for y in range(UT[x], UG[x] + 1):
        L[y][x] = 't' if UG[x] - y <= 1 or (y - UT[x] == tw and 12 <= x <= 44) else 'p' if y - UT[x] < tw else 'b'
# the dark of the mouth at the root of the tear
for x in range(44, 54):
    for y in range(UG[x] + 1, JAW_TOP(x)): L[y][x] = 'O'
# ragged paper teeth, all different: (first column, length); upper ones hang from the gum, lower ones stand on the jaw
for x, n in [(5, 4), (9, 6), (14, 3), (18, 7), (23, 4), (27, 9), (32, 3), (36, 6), (41, 4), (46, 3)]:
    for k in range(n):
        for dx in ((0, 1, 2) if k < n // 2 else (0, 1) if k < n - 1 else (1,)):
            L[UG[x + 1] + 1 + k][x + dx] = 'w' if k == n - 1 else 'p'
for x, n in [(28, 4), (33, 7), (38, 4), (43, 6), (48, 3)]:
    for k in range(n):
        for dx in ((0, 1, 2) if k < n // 2 else (0, 1) if k < n - 1 else (0,)):
            L[JAW_TOP(x) - 1 - k][x + dx] = 'w' if k == n - 1 else 'p'

rows([# the crease bends down over the brow
      '10 45 t', '11 46 t', '12 46 t',
      # ink: a long smear that follows the tear back from the mouth, wide at the jaw and thinning out along the neck; the two slit eyes cut into it
      # (the upper one larger); veins run on from the smear's end along the neck; wet glints
      '10 46 i*5', '11 44 i*9', '12 43 i*12', '13 42 i*15', '14 42 i*18', '15 42 i*21', '16 43 i*23', '17 44 i*25', '18 45 i*27', '19 47 i*27', '20 50 i*25',
      '21 50 O*6', '22 50 O*5', '13 45 O*8', '14 44 O*11', '15 45 O*13', '16 46 O*14', '17 48 O*14', '18 50 O*14', '19 51 O*13', '20 51 O*11',
      '12 50 V V', '13 47 V E V', '14 45 V V V', '15 45 V', '16 57 V V', '17 55 V E', '18 54 V',
      '19 74 i*4', '20 78 i i', '21 80 i i', '22 82 i i', '23 84 i', '16 72 i i', '15 74 i i', '14 76 i i i', '14 80 i', '18 76 i i', '18 79 i', '19 80 i',
      '16 49 j', '19 55 j', '18 63 j',
      '24 51 j', '30 43 j', '36 35 j', '41 29 j'])

# ---- the loose roll: seen end on, two turns of paper, a thin dark spiral, a dark heart ----
RM = {'p': 'b', 't': 't', 's': 's', 'c': 'c', 'O': 'O'} if AGED else {'p': 'p', 't': 'b', 's': 't', 'c': 'c', 'O': 'O'}
ROLL = ['ppppppp', 'ppppppppptt', 'pppppppppppptts', 'pppppcccccccpttts', 'ppppccpppptttccttts', 'ppppcppppppttttttcttss', 'ppppcppppppptttttttcttss',
        'ppppcpppppccccctttttcttss', 'pppcpppppcppttctttttctss', 'pppcppppcpppttttctttttcts', 'ppptppppcppppttttttcttttcttss'[:27], 'pptcpppcppppcccttttcttttcss',
        'ptttpptcpptcOOOctttttttcsss', 'ptttptttptttcOOOctttttsctss'[:27], 'pttcpttcttttcOOOcttttttscss'[:27], 'pttcccctttttcccttttsctsscss'[:27], 'pttcttttcttttttttsctssscsss',
        'pttcttttcttttttsscssscsss'[:25], 'tttctttttctttssctsssscsss', 'ttttctttttccccctssssscsss'[:25], 'ttttctttttttsssssscssss', 'ttttcttttttssssscssss', 'ttttcctttsssscccssss'[:19],
        'ttttscccccccsssss', 'tttssssssssssss', 'sssssssssss', 'sssssss']
HALF = [3, 5, 7, 8, 9, 10, 11, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 12, 12, 12, 11, 10, 9, 8, 7, 5, 3]
for i, (row, h) in enumerate(zip(ROLL, HALF)):
    row = (row + 's' * 40)[:2 * h + 1]
    for j, ch in enumerate(row): L[99 + i][113 - h + j] = RM[ch]

rows([# a few warm glints where the paper turns
      '86 44 f', '89 44 f', '90 44 f', '94 44 f', '95 44 f', '100 44 f', '103 44 f',
      '54 36 f', '55 36 f', '59 36 f', '60 36 f', '65 36 f', '69 36 f', '70 36 f',
      '51 100 f', '52 100 f', '56 100 f', '57 100 f', '61 100 f', '62 100 f', '66 100 f',
      # the lighter fibre line along the torn edges; bites out of them
      '85 60 w*6', '86 78 w*3', '87 92 w*5', '84 46 w w', '51 49 w*5', '50 76 w*6', '50 68 w w', '49 92 w*3', '52 37 w w',
      '3 56 w*4', '4 66 w*5', '6 79 w w', '9 88 w', '4 42 w*4', '8 28 w w', '13 20 w',
      '85 58 _', '86 73 _', '87 90 _ _', '106 64 _', '107 83 _', '108 97 _', '51 57 _', '50 70 _', '50 88 _', '72 48 _', '71 66 _ _', '71 79 _', '70 95 _',
      '4 70 _', '7 82 _', '3 59 _', '21 60 _', '22 74 _', '26 85 _',
      # creases, stains, the ghosts of rubbed-out lines (no marks you can read), a hole or two: all outside the word blocks
      '86 50 t', '87 50 t', '88 50 t', '89 50 t', '90 50 t', '91 50 t', '92 50 t', '93 50 t', '94 50 t', '95 50 t', '96 50 t', '97 50 t', '98 50 t', '99 50 t',
      '100 50 t', '101 50 t', '102 50 t', '103 50 t', '104 50 t',
      '96 46 t t', '97 45 t t t', '98 46 t t t', '99 47 t', '89 46 t . t', '90 52 t . t', '93 45 t t . . . . t t', '101 46 t . t', '101 52 t t',
      '102 47 _ _', '103 47 _ _',
      '51 93 t', '52 93 t', '53 93 t', '54 93 t', '55 93 t', '56 93 t', '57 93 t', '58 93 t', '59 93 t', '60 93 t', '61 93 t', '62 93 t', '63 93 t', '64 93 t',
      '65 93 t', '66 93 t', '67 93 t', '68 93 t', '69 93 t',
      '54 88 t t', '55 87 t t t t', '56 88 t t t', '57 89 t t', '60 87 t t . t', '60 95 t . t t', '64 87 t . . t t', '64 96 t t', '68 88 t t . t',
      '66 96 _ _', '67 96 _ _', '53 38 t', '58 38 t', '63 38 t t', '68 38 t',
      '9 74 t', '10 74 t', '11 74 t', '12 74 t', '13 74 t', '14 74 t', '15 74 t', '16 74 t', '17 74 t', '18 74 t', '19 74 t',
      '8 78 t t', '9 78 t t t', '10 79 t', '14 80 t . t t', '18 82 t t', '18 92 t t', '22 96 t', '26 98 t t', '30 100 t',
      '12 34 t t', '13 33 t t t', '14 34 t', '18 26 t t', '24 14 t t'])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
rows(['48 27 i', '49 27 i', '50 27 i', '51 27 i', '52 27 i', '54 27 i', '57 27 i', '58 27 i'])                         # the drip, off the jaw's tip
for name, (bx, by) in BLOCKS.items():
    tones = {L[y][x] for y in range(by, by + 18) for x in range(bx, bx + 46)}
    assert len(tones) == 1, (name, tones)
assert not any(c != '.' for c in L[127]), 'below the feet row'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Blank Page, the serpent, standing 1 (128x128, faces left, feet row 126). Words: 46x18 at (56,88) and (40,53).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
NAME = 'blank_page_serpent_1.txt' if AGED else 'blank_page_serpent_plain_trial.txt'
open(os.path.join(HERE, NAME), 'w', newline='\n').write('\n'.join(out) + '\n')
print(NAME, sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
