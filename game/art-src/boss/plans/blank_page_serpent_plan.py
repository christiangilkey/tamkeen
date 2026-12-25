"""The Blank Page, standing frame 1, THE SERPENT (128x128, faces left, feet on row 126). The hub's idea of 2026-12-25,
after the hood, the flat sheet and the rearing sheet were all turned down: one very long strip torn from a page,
22 px tall, that folds back and forth as it rises, like a snake about to strike. From the floor up: the torn end
lying free along the floor (the tail); an upright scroll the strip rolls itself into; a long stretch going left; a
fold; a long stretch going right; a fold; a narrower neck rearing up and back; and the head reaching forward and down over the player, its end torn
lengthwise into two uneven jaws with ragged paper teeth, wet ink inside, one drip. THE FACE IS DRAWN ON WITH A PEN (the
owner, 2026-12-25): a glaring eye under a hard brow, hatching for its shadow, a grin ticked with teeth that runs on past
the end of the tear, a gum line and a nostril; the only violet is one glint in the pupil.
Old parchment: pale on the front (p), its shade and its yellowed parts (b), stains, creases and worn edges (t); brown
on the back at each fold (s, d), a hard shadow inside each fold (c), a few warm glints where the paper turns (f).
Paper bends in planes, so every part is flat; the edges are torn, with a white fibre line (w) on the lit ones.

ONE SHEET, SEEN FROM ONE SIDE (the owner, 2026-12-25: the old roll was seen end on while the strip faced us, so the
strip just stopped on it). The strip always shows us its front, its width running up and down. At each turn it BENDS
(the hub: creased folds made envelopes of him): the outer edge is one round arc from one stretch to the next, and where
the paper turns over we see its back (brown) as a crescent between two curved lines. At the bottom the strip curls round an upright scroll as tall as the strip is wide: its top and
bottom edges run into the scroll's rims, the wall only gets darker as it turns away, and because we look a little
down on it the turns show on top as a flat spiral. The loose end comes off the scroll's outside low down at the back
and lies along the floor, tapering to a torn point.

THE WRITING PLACES (the game writes the player's own words here in dark ink): one 46 x 18 block along each long
stretch, each one flat tone (asserted below): LOWER word x 56..101, rows 88..105; UPPER word x 40..85, rows 53..70.
The jaw's tip, for the ink drip: (27,47). The eye: its white rows 7..15 at x 44..65, the pupil rows 9..13 at x 49..57.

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

# ---- the two bends (the hub, 2026-12-25: 'paper that rears up bends, it isn't creased'). Each bend's outer edge is one round arc from
# ---- one stretch to the next; where the paper turns over we see its back as a crescent between two curved lines, never a triangle.
# the left bend, rows 52..105: its outer edge (first column of each row), the end of the gap between the two stretches, and the two curved lines
LOUT = R([(52, 52, 41), (53, 53, 37), (54, 54, 35), (55, 55, 34), (56, 56, 33), (57, 57, 32), (58, 58, 31), (59, 60, 30), (61, 62, 29), (63, 64, 28),
          (65, 67, 27), (68, 71, 26), (72, 85, 25), (86, 89, 26), (90, 92, 27), (93, 94, 28), (95, 96, 29), (97, 98, 30), (99, 99, 31), (100, 100, 32),
          (101, 101, 33), (102, 102, 34), (103, 103, 35), (104, 104, 37), (105, 105, 41)])
LGAP = R([(74, 74, 40), (75, 75, 38), (76, 76, 37), (77, 80, 36), (81, 81, 37), (82, 82, 38), (83, 83, 40)])     # the gap starts at this column
LUP = R([(58, 59, 32), (60, 61, 33), (62, 63, 34), (64, 66, 35), (67, 73, 36)])       # the upper stretch's front begins here; left of it, the back
LLOW = R([(84, 90, 36), (91, 93, 35), (94, 95, 34), (96, 97, 33), (98, 99, 32)])      # the lower stretch's front begins here: it lies in front of the back
# the right bend, rows 29..70: its outer edge (last column of each row), the end of the gap under the neck, and the two curved lines
ROUT = R([(29, 29, 117), (30, 31, 118), (32, 34, 119), (35, 56, 120), (57, 59, 119), (60, 61, 118), (62, 62, 117), (63, 64, 116), (65, 65, 115),
          (66, 66, 114), (67, 67, 113), (68, 68, 111), (69, 69, 109), (70, 70, 106)])
RGAP = R([(43, 43, 105), (44, 44, 106), (45, 46, 107), (47, 47, 106), (48, 48, 105)])                             # the gap ends at this column
RUP = R([(31, 32, 118), (33, 34, 117), (35, 35, 116), (36, 36, 115), (37, 37, 114), (38, 38, 112), (39, 39, 110), (40, 40, 108), (41, 41, 107),
         (42, 42, 106)])                                                              # the neck's front ends before this column; from it on, the back
RLOW = R([(49, 49, 107), (50, 54, 108), (55, 57, 109), (58, 59, 110), (60, 61, 111), (62, 63, 112), (64, 65, 113), (66, 66, 114)])   # the upper stretch's front ends before this column

# ---- the lower stretch (the lower word): from the scroll to the left bend, where it comes forward round the bend ----
TOP1 = [(19, 84), (53, 85), (70, 86), (87, 87)]
for x in range(25, 102):
    t = steps(TOP1, x)
    for y in range(t, t + 22):
        if x < LOUT.get(y, 0) or (y in LLOW and x < LLOW[y]): continue
        L[y][x] = 'p' if (y in LLOW and x == LLOW[y]) else LOW['t'] if y == t + 21 else LOW['p']      # its curved end catches the light

# ---- the upper stretch (the upper word), between the two bends: it rolls over at the left, and lies in front at the right ----
TOP2 = [(19, 52), (47, 51), (68, 50), (90, 49)]
for x in range(25, 121):
    t = steps(TOP2, x)
    for y in range(t, t + 22):
        if x < LOUT.get(y, 0) or (y in LUP and x < LUP[y]): continue
        if x > ROUT.get(y, 999) or (y in RLOW and x >= RLOW[y]): continue
        roll = x - LUP[y] if y in LUP else x - LOUT[y] + 1 if 52 <= y <= 57 else 9
        L[y][x] = 't' if roll == 0 else 'b' if (roll <= 2 or y == t + 21) else 'p'

# ---- the back of the paper in each bend: three shades, lighter on the outside of the curve, darkest where it tucks in behind the stretch in front ----
for y in range(58, 100):
    x1 = LUP[y] if y in LUP else LGAP[y] if y in LGAP else LLOW[y]
    for x in range(LOUT[y], x1):
        L[y][x] = 'c' if (y in LLOW and x1 - x <= 2) else 's' if x - LOUT[y] <= 2 else 'd'
for y in range(31, 67):
    x0 = RUP[y] if y in RUP else RGAP[y] + 1 if y in RGAP else RLOW[y]
    for x in range(x0, ROUT[y] + 1):
        L[y][x] = 'c' if (y in RLOW and x - x0 <= 1) else 's' if ROUT[y] - x <= 2 else 'd'

# ---- the neck: narrower, rearing up and back, in two planes ----
NT = dict(R([(54, 62, 3), (63, 74, 4), (75, 77, 5), (78, 80, 6), (81, 83, 7), (84, 86, 8), (87, 89, 9), (90, 90, 10), (91, 91, 11), (92, 93, 12), (94, 94, 13),
             (95, 95, 14), (96, 97, 15), (98, 98, 16), (99, 99, 17), (100, 101, 18), (102, 102, 19), (103, 103, 20), (104, 105, 21), (106, 106, 22)]))
NB = dict(R([(54, 62, 20), (63, 72, 21), (73, 75, 22), (76, 78, 23), (79, 80, 24), (81, 83, 25), (84, 85, 26), (86, 86, 27), (87, 87, 28), (88, 88, 29),
             (89, 90, 30), (91, 91, 31), (92, 92, 32), (93, 93, 33), (94, 94, 34), (95, 96, 35), (97, 97, 36), (98, 98, 37), (99, 99, 38), (100, 100, 39),
             (101, 102, 40), (103, 103, 41), (104, 104, 42), (105, 105, 35), (106, 106, 28)]))
for x, v in zip(range(107, 121), [23, 23, 24, 25, 25, 26, 27, 27, 28, 28, 29, 30, 32, 35]): NT[x] = v     # the neck's top edge runs on into the right bend's outer arc
for x in range(105, 121): NB[x] = 42                                               # and the neck runs on to the curved line where it rolls over
for x in NT:
    for y in range(NT[x], NB[x] + 1):
        if y in RUP and x >= RUP[y]: continue                                      # the back of the paper (above)
        roll = RUP[y] - 1 - x if y in RUP else 9
        L[y][x] = 't' if (x == 89 or roll == 0) else 'b' if (roll <= 2 or (y == NB[x] and x <= 104)) else 'p'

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

# ---- THE FACE IS DRAWN ON (the owner, 2026-12-25: 'maybe it should look like it was drawn on... like, sketched. It's still scary'). One pen:
# ---- 1 px lines, 2 px where it is pressed, in the outline's ink (O) with thin strokes in j. Paper shows between the strokes.
SIDE = [(54, 10), (57, 12), (60, 14), (63, 16), (66, 18)]                           # the head's shaded side runs out along the neck in steps, not in one straight cut
for x in range(54, 69):
    for y in range(steps(SIDE, x), NB[x] + 1): L[y][x] = 'b'
rows([# the white of the eye is the bare paper, under a hard brow
      '7 60 p*6', '8 56 p*9', '9 52 p*12', '10 48 p*15', '11 44 p*18', '12 44 p*17', '13 45 p*15', '14 46 p*12', '15 48 p*8',
      # the brow: one hard stroke pressed in twice, low over the snout and high at the back; both strokes run on past its ends
      '5 60 O*4', '6 56 O*8', '7 52 O*8', '8 48 O*8', '9 44 O*8', '10 41 O*7', '11 41 O*3', '12 39 j j', '13 38 j', '4 64 O j', '6 64 j j',
      # the lower lid, one line; it runs past the outer corner
      '12 43 O', '13 44 O', '14 45 O', '15 46 O O', '16 48 O*8', '15 56 O O', '14 58 O O', '13 60 O', '12 61 O', '11 62 O', '10 63 O', '9 64 O', '8 65 O',
      '7 66 j', '6 67 j',
      # the pupil hangs from the brow and glares down: scribbled round and round until it is nearly black, paper still showing in one place; the one
      # violet glint; two loose strokes of the scribble, one each side
      '9 52 O*5', '10 49 O O V V O O O O O', '11 49 O*6 p O O', '12 50 O*7', '13 52 O O O',
      '11 58 j', '12 57 j', '13 56 j', '12 48 j', '13 49 j', '14 50 j',
      # one small run of ink from the lid
      '17 51 O', '18 51 O', '19 51 i',
      # the grin is drawn on past the end of the tear, up the cheek, with teeth ticked across it
      '20 54 O O', '19 56 O*3', '18 59 O*3', '17 62 O O', '16 64 O O', '15 66 O', '14 67 j',
      '18 57 j', '20 57 j', '17 60 j', '19 60 j', '16 63 j', '18 63 j', '14 66 j', '16 66 j',
      # a nostril on the snout
      '27 10 O O', '28 9 O . . O', '29 10 j j',
      # the root of the tear stays dark; wet glints inside the mouth
      '21 50 O*6', '22 50 O*5',
      '24 51 j', '30 43 j', '36 35 j', '41 29 j'])
# hatching where the shadow would be, each stroke typed: (first column, first row, length), drawn down and to the left
for x, y, n, ink in [(42, 13, 2, 'j'), (44, 15, 3, 'j'), (46, 17, 3, 'j'), (48, 18, 3, 'j'),
                     (68, 8, 4, 'O'), (70, 9, 4, 'j'), (72, 10, 4, 'j'), (71, 13, 3, 'j')]:
    for k in range(n): L[y + k][x - k] = ink
# the gum line: a pen line following the torn edge of the upper jaw three rows in, lifted off the paper here and there
for a, b in ((11, 17), (20, 29), (32, 40)):
    for x in range(a, b + 1): L[UG[x] - 3][x] = 'O' if x in (20, 21, 32, 33) else 'j'

# ---- the scroll: the same strip curling round, upright, seen from the same side as the strip and a little from above ----
GL = 'p' if AGED else 'w'                                                          # the paper's lit edge
FRONT = R([(102, 102, 88), (103, 103, 89), (104, 105, 90), (106, 108, 91), (109, 115, 92), (116, 118, 91), (119, 120, 90), (121, 121, 89), (122, 122, 88)])   # the strip's top edge, running on as the near rim
FAR = R([(102, 102, 86), (103, 103, 85), (104, 105, 84), (106, 108, 83), (109, 115, 82), (116, 118, 83), (119, 120, 84), (121, 121, 85), (122, 122, 86)])                                   # the far rim
WALL = R([(102, 112, LOW['p']), (113, 116, LOW['t']), (117, 121, LOW['s']), (122, 122, 'd')])   # the wall only turns: lit where it faces us, darker as it turns away
DARKER = {LOW['p']: LOW['t'], GL: LOW['t'], LOW['t']: LOW['s'], LOW['s']: 'd', 'd': 'd'}
for x in FRONT:
    for y in range(FAR[x], FRONT[x] + 1): L[y][x] = GL
    for y in range(FRONT[x] + 1, FRONT[x] + 22): L[y][x] = DARKER[WALL[x]] if y == FRONT[x] + 21 else WALL[x]      # the strip's lower edge runs on as the lower rim
# the top: two turns drawn as curves (the hub: three read as a grate). The outer turn goes round the far side and the right and comes back along
# the front; where the strip leaves, at the left, it is open and the inner turn shows as one short curve; a dark heart. Paper between the lines: 2 px.
rows(tr(['84 109 t*7', '85 106 t t t . . . . . . . t t t', '86 105 t . . . . . . . . . . . . . t', '87 104 t . . c . . . . c c . . . . . . t',
         '88 107 c . . . . . . . . . . . t', '89 108 c . . . . . . . t t t', '90 109 c t*6'], {'t': LOW['t']}))
rows(['94 110 t', '95 110 t', '96 110 t', '97 110 t', '99 110 t', '100 110 t', '101 110 t', '106 110 t', '107 110 t', '108 110 t', '109 110 t',     # one worn crease down the wall
      '82 112 _', '83 117 _'])                                                                                                                     # a ragged rim
rows(['102 110 t t', '103 109 t t t t', '104 110 t t t', '105 111 t'])              # a stain

# ---- the tail: the loose end lying along the floor in front of the scroll, widest under it, torn to a point ----
TAILROWS = {112: (97, 126), 113: (93, 126), 114: (89, 126), 115: (85, 126), 116: (81, 126), 117: (77, 126), 118: (73, 126), 119: (68, 126), 120: (46, 125),
            121: (28, 124), 122: (19, 122), 123: (14, 118), 124: (21, 110), 125: (36, 100)}
tail = {}
for y, (a, b) in TAILROWS.items():
    for x in range(a, b + 1):
        if not (x in FRONT and y < FRONT[x] + 23): tail.setdefault(x, []).append(y)
for x, ys in tail.items():
    for y in ys:
        k = max(ys) - y
        L[y][x] = LOW['p'] if len(ys) == 1 else (LOW['t'] if k == 0 else LOW['p']) if len(ys) < 4 else LOW['s'] if k == 0 else LOW['t'] if k == 1 else LOW['p']
    if 103 <= x <= 121: L[min(ys)][x] = LOW['t']                                   # the scroll's shadow on it
rows(['118 74 w w', '115 86 w w', '120 50 w w', '121 30 w', '122 19 _', '124 21 _', '120 46 _', '121 28 _'])
# where it comes off the scroll's outside, low down at the back, and drops to the floor
FLAP = {99: (120, 122), 100: (119, 124), 101: (119, 125), 102: (120, 126), 103: (120, 126), 104: (120, 126), 105: (121, 126), 106: (121, 126), 107: (121, 126),
        108: (121, 126), 109: (122, 126), 110: (122, 126), 111: (122, 126)}
for y, (a, b) in FLAP.items():
    for x in range(a, b + 1): L[y][x] = LOW['s'] if (x <= 121 or (x == 126 and y >= 102)) else LOW['t']

rows([
      # the lighter fibre line along the torn edges; bites out of them
      '85 60 w*6', '86 78 w*3', '87 92 w*5', '84 46 w w', '51 49 w*5', '50 76 w*6', '50 68 w w', '49 92 w*3', '52 43 w w',
      '3 56 w*4', '4 66 w*5', '6 79 w w', '9 88 w', '4 42 w*4', '8 28 w w', '13 20 w',
      '66 27 _', '79 25 _', '80 25 _', '91 27 _', '46 120 _', '47 120 _', '55 120 _',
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
