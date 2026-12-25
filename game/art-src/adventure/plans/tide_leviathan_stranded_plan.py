"""Tide leviathan, stranded, its four looping frames (128x96, faces left, ground on row 94). It leapt at the player, missed, and
landed hard on its back on the sand: the same long sea serpent as the standing picture, rolled over. Pale belly
up with its scutes following the curve, speckled flank, the purple back fins squashed out on the sand under it,
two front legs and two hind legs kicking in the air, jaw dropped open, gasping. It lies like this 4 seconds.

Transport only. The head above the mouth is today's head, copied unchanged from tide_leviathan_idle_1.txt
(rows 24-44, columns 0-36, moved down 42 rows). Everything else is typed by hand below:
  BODY  every column of the S-shaped body, typed as x: top row, bottom row, depth of the pale belly. The colours
        inside a column go pale belly (M, then E), then flank (C, B, A) from top to bottom, as in the standing picture.
  SEAMS the belly scutes: hand-picked columns, and which way each leans to follow the curve.
  FLANK hand-placed speckles and panel marks (K, A, E), counted down from the belly.
  FINS, LEGS, the jaw: typed shapes, put() as in the other plans.
An outline pass then closes the body's edge wherever a step in BODY left a gap.
Writes tide_leviathan_stranded_1.txt to _4.txt in the same form as the other leviathan plans (run with the frame
number, or with none for all seven). Frame 1 is the approved picture with the owner's two changes of 2026-12-25: a
lighter frill, a smoother far knee. Frames 2 to 7 are the same typed picture with typed changes each (ROCK, TURN and LEG_DY are explained where they are typed):
  PADDLE  how far each leg's paw has swung (px), falling to nothing at the hip: the leg's rows are set down shifted;
  JAW     how far the mouth has closed (rows): the head comes down that much and the mouth's rows under it go;
  SPECKS  the drops of water, typed per frame."""
import sys
if len(sys.argv) < 2:
    import subprocess
    for n in '1234567': subprocess.check_call([sys.executable, __file__, n])
    sys.exit()
FR = int(sys.argv[1])
# Frames 1-4 loop; 5-7 are the three it rolls through when it is hit lying there (jolted, rolled towards us, rolling back).
PADDLE = {1: (0, 0, 0, 0), 2: (5, -4, -4, 4), 3: (1, -1, -1, 1), 4: (-4, 4, 3, -3),         # near front, far front, near hind, far hind
          5: (-6, 5, 6, -5), 6: (3, -2, -3, 2), 7: (4, -3, -3, 3)}
JAW = {1: 0, 2: 1, 3: 2, 4: 1, 5: 2, 6: 0, 7: 1}
# ROCK: the belly (the top edge: it lies on its back) heaves: (first column, last column, rows up), and the legs ride on it.
ROCK = {1: [], 2: [(46, 74, 1)], 3: [(40, 45, 1), (46, 74, 2), (75, 82, 1), (93, 104, 1)], 4: [(46, 74, 1)],
        5: [(40, 45, 1), (46, 74, 3), (75, 82, 2), (83, 92, 1), (93, 104, 2)], 6: [], 7: [(46, 74, 1), (93, 104, 1)]}[FR]
lift = lambda x: sum(n for a, b, n in ROCK if a <= x <= b)
# TURN: how far it has rolled towards us: the pale belly reaches that many rows further down the side, the near legs
# come down across it and the far legs stand up behind.
TURN = {5: 2, 6: 9, 7: 4}.get(FR, 0)
LEG_DY = {5: (0, 1, 0, -1), 6: (9, 2, 8, 2), 7: (4, 1, 3, 1)}.get(FR, (0, 0, 0, 0))    # near front, far front, near hind, far hind
SPECKS = {1: [(0, 86, 'L'), (1, 84, 'R'), (0, 89, 'L'), (66, 53, 'R'), (70, 55, 'L'), (84, 62, 'R'), (88, 64, 'L'), (112, 58, 'R'), (116, 62, 'L')],
          2: [(0, 88, 'L'), (2, 86, 'R'), (64, 50, 'R'), (72, 57, 'L'), (86, 60, 'R'), (114, 56, 'R'), (118, 64, 'L')],
          3: [(1, 90, 'L'), (62, 48, 'L'), (74, 59, 'R'), (88, 58, 'L'), (116, 54, 'L')],
          4: [(0, 87, 'R'), (1, 85, 'L'), (65, 51, 'L'), (71, 54, 'R'), (85, 63, 'L'), (113, 60, 'L'), (117, 60, 'R')],
          5: [(0, 84, 'L'), (2, 82, 'R'), (1, 88, 'R'), (40, 56, 'L'), (44, 52, 'R'), (76, 50, 'L'), (80, 54, 'R'), (86, 56, 'L'), (110, 52, 'R'), (114, 55, 'L'), (120, 62, 'R')],
          6: [(0, 87, 'L'), (38, 60, 'R'), (82, 58, 'L'), (112, 58, 'R'), (118, 66, 'L')],
          7: [(1, 89, 'L'), (78, 56, 'R'), (116, 60, 'L')]}
def swing(leg, amp):
    """The leg's typed rows, each shifted: `amp` px at the paw (its top row), falling to none at the hip (its last row)."""
    r0, r1 = leg[0][0], leg[-1][0]
    return [(y, x + int(round(amp * (r1 - y) / float(r1 - r0))), s) for y, x, s in leg]
W, H = 128, 96
L = [['.'] * W for _ in range(H)]
def put(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ' and 0 <= x + i < W: L[y][x + i] = ch

src = open('tide_leviathan_idle_1.txt').read().split('\n')
legend = [l for l in src[2:] if len(l) > 1 and l[1] == '=']
idle = [l for l in src if l and not l.startswith('#') and not l.startswith('SIZE') and not (len(l) > 1 and l[1] == '=')]

# legs on the far side, behind the body (only the part above the body shows)
FAR_LEGS = [
  # front leg, far side: the paw up, the knee bent back
  [(46, 66, 'D D D'), (47, 65, 'DRDRDRD'), (48, 65, 'DIRRRID'), (49, 66, 'DIIIHD'), (50, 66, 'DIIHHD'), (51, 67, 'DIIHHD'),
   (52, 67, 'DIIIHHD'), (53, 67, 'DIIIHHD'), (54, 66, 'DIIIHHD'), (55, 66, 'DIIIHHD'), (56, 66, 'DIIIHHHD'),
   (57, 67, 'DIIIHHD'), (58, 68, 'DIIHHD')],
  # hind leg, far side
  [(50, 106, 'D D D'), (51, 105, 'DRDRDRD'), (52, 105, 'DFRRRFD'), (53, 106, 'DFFHFD'), (54, 106, 'DFHHFD'),
   (55, 105, 'DHHHFD'), (56, 105, 'DHHHFFD'), (57, 104, 'DHHHFFD'), (58, 104, 'DHHFFFD'), (59, 104, 'DHHFFFD'),
   (60, 104, 'DHFFFFD'), (61, 104, 'DHFFFFD')],
]
for i, leg in enumerate(FAR_LEGS):
    for y, x, s in swing(leg, PADDLE[FR][1 if i == 0 else 3]):
        put(x, y - lift(68 if i == 0 else 98) + LEG_DY[1 if i == 0 else 3], s)

# the body, column by column: x: (top row, bottom row, pale belly depth)
BODY = {
   30: (78, 93, 6),   31: (77, 93, 6),   32: (76, 93, 6),   33: (75, 92, 6),   34: (74, 92, 7),   35: (73, 92, 7),
   36: (71, 91, 7),   37: (70, 91, 7),   38: (69, 90, 7),   39: (68, 90, 7),   40: (66, 89, 7),   41: (65, 89, 7),
   42: (64, 88, 7),   43: (63, 88, 7),   44: (63, 88, 7),   45: (62, 88, 7),   46: (61, 87, 9),   47: (60, 87, 9),
   48: (60, 86, 9),   49: (59, 86, 9),   50: (59, 85, 9),   51: (58, 85, 9),   52: (58, 84, 9),   53: (57, 84, 9),
   54: (57, 83, 9),   55: (57, 83, 9),   56: (56, 83, 9),   57: (56, 82, 9),   58: (56, 82, 9),   59: (56, 82, 9),
   60: (56, 82, 9),   61: (56, 82, 9),   62: (56, 82, 9),   63: (57, 82, 9),   64: (57, 82, 9),   65: (57, 83, 9),
   66: (58, 83, 9),   67: (58, 83, 9),   68: (59, 84, 9),   69: (59, 84, 9),   70: (60, 85, 9),   71: (61, 85, 9),
   72: (61, 86, 9),   73: (62, 86, 9),   74: (63, 87, 9),   75: (63, 87, 9),   76: (64, 88, 9),   77: (65, 88, 9),
   78: (65, 89, 9),   79: (66, 89, 9),   80: (66, 89, 9),   81: (67, 90, 9),   82: (67, 90, 9),   83: (67, 90, 9),
   84: (68, 90, 9),   85: (68, 90, 8),   86: (68, 90, 8),   87: (68, 90, 8),   88: (68, 89, 8),   89: (67, 89, 8),
   90: (67, 89, 8),   91: (66, 88, 8),   92: (66, 88, 8),   93: (65, 87, 8),   94: (65, 87, 8),   95: (64, 86, 7),
   96: (64, 85, 7),   97: (63, 85, 7),   98: (63, 84, 7),   99: (62, 83, 7),  100: (62, 82, 7),  101: (61, 80, 5),
  102: (61, 79, 5),  103: (61, 78, 5),  104: (60, 77, 5),  105: (61, 76, 4),  106: (61, 75, 4),  107: (61, 74, 4),
  108: (61, 74, 4),  109: (63, 74, 4),  110: (63, 74, 3),  111: (64, 74, 3),  112: (64, 75, 3),  113: (65, 75, 3),
  114: (66, 76, 3),  115: (67, 77, 3),  116: (68, 78, 2),  117: (69, 79, 2),  118: (71, 80, 2),  119: (72, 81, 2),
  120: (74, 82, 2),  121: (76, 83, 2),  122: (78, 85, 1),  123: (80, 86, 1),  124: (82, 88, 1),  125: (84, 90, 1),
  126: (86, 91, 0),
}
for a, b, n in ROCK:
    for x in range(a, b + 1): BODY[x] = (BODY[x][0] - n, BODY[x][1], BODY[x][2] + n)
if TURN:
    for x in BODY: BODY[x] = (BODY[x][0], BODY[x][1], min(BODY[x][2] + (TURN if 40 <= x <= 104 else TURN // 2), BODY[x][1] - BODY[x][0] - 4))
SHINE = set(range(50, 63)) | set(range(97, 104))     # columns where the light from the top left catches the belly
for x, (t, b, p) in BODY.items():
    n = b - t                                         # rows inside the outline: t+1 .. b-1
    f = n - 1 - p                                     # flank rows
    for y in range(t, b + 1):
        d = y - t
        if d == 0 or y == b: c = 'D'
        elif d == 1: c = 'W' if x in SHINE else 'M'
        elif d <= p: c = 'M' if d == 2 and x in SHINE else 'E'
        else:
            k = d - p                                 # 1 .. f, down the flank
            c = 'C' if k <= 2 else ('A' if k > f - 2 else 'B')
        L[y][x] = c
# the tail tip, purple like the standing picture's
for x, y, c in [(123, 81, 'N'), (123, 82, 'Q'), (123, 83, 'N'), (123, 84, 'N'), (123, 85, 'H'), (124, 83, 'Q'), (124, 84, 'Q'),
                (124, 85, 'N'), (124, 86, 'N'), (124, 87, 'H'), (125, 85, 'Q'), (125, 86, 'N'), (125, 87, 'N'), (125, 88, 'H'),
                (125, 89, 'H'), (126, 87, 'Q'), (126, 88, 'N'), (126, 89, 'N'), (126, 90, 'H')]:
    L[y][x] = c

# belly scutes: (column at the top, lean) - lean +1 shifts right one column every two rows down, -1 left, 0 straight
SEAMS = [(35, 1), (40, 1), (45, 1), (50, 1), (55, 0), (60, 0), (65, 0), (70, -1), (75, -1), (80, -1), (85, 0),
         (90, 1), (95, 1), (100, 1), (104, 0), (108, 0), (112, 0), (116, -1)]
for x0, lean in SEAMS:
    t, b, p = BODY[x0]
    for d in range(1, p + 1):
        x = x0 + (d // 2) * lean
        if x not in BODY: continue
        y = BODY[x][0] + d
        L[y][x] = {'E': 'C', 'M': 'E', 'W': 'M'}.get(L[y][x], L[y][x])

# speckles and panel marks on the flank, like the standing picture: (x, rows below the belly, colour)
FLANK = [(38, 3, 'K'), (44, 5, 'K'), (47, 2, 'E'), (52, 6, 'K'), (55, 3, 'A'), (58, 9, 'K'), (61, 4, 'E'), (63, 7, 'A'),
         (64, 11, 'K'), (67, 3, 'K'), (69, 8, 'E'), (72, 5, 'A'), (74, 10, 'K'), (77, 3, 'E'), (79, 7, 'K'), (82, 4, 'A'),
         (84, 9, 'E'), (87, 3, 'K'), (89, 6, 'A'), (92, 4, 'K'), (94, 8, 'E'), (97, 3, 'A'), (99, 6, 'K'), (102, 2, 'E'),
         (105, 4, 'K'), (108, 2, 'A'), (111, 3, 'K'), (114, 2, 'E'), (41, 9, 'A'), (49, 10, 'E'), (57, 12, 'A'),
         (66, 12, 'E'), (76, 12, 'A'), (86, 11, 'K'), (42, 4, 'C'), (59, 5, 'C'), (71, 9, 'C'), (91, 9, 'C'),
         # two panel seams crossing the flank, as on the standing body
         (53, 2, 'A'), (53, 3, 'A'), (54, 4, 'A'), (54, 5, 'A'), (78, 5, 'A'), (78, 6, 'A'), (77, 7, 'A'), (77, 8, 'A')]
for x, k, c in FLANK:
    t, b, p = BODY[x]
    y = t + p + k
    if t < y < b: L[y][x] = c

# outline pass on the body columns only: a body pixel that touches empty space becomes outline, closing the
# steps between BODY columns (the purple tail tip counts as body here)
def is_body(x, y):
    return x in BODY and (L[y][x] in 'WMECBAK' or (x >= 122 and L[y][x] in 'NQH'))
# (the first column's left side is left open: the head is drawn over it, so the neck runs into the throat unbroken)
edge = [(x, y) for y in range(H) for x in BODY if is_body(x, y) and any(
    not (0 <= x + dx < W and 0 <= y + dy < H) or L[y + dy][x + dx] == '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
    if not (x == min(BODY) and dx == -1))]
for x, y in edge:
    L[y][x] = 'D'

# the back fins, squashed flat and splayed out on the sand under it along the whole length: one frill of
# swept-back spines. FRILL is typed per column from x 36: how far the fin reaches below the body's bottom edge
# (its outline included). Lighter since 2026-12-25: N only at the fin's root, then Q, and pale T near the tips.
FRILL_X0 = 36
FRILL = ('223422342345'        # x 36-47, the neck: small spines
         '345678345678'        # x 48-59, the chest: the big sail fins, flattened
         '345678345678'        # x 60-71
         '23452345'            # x 72-79, the bend, close to the sand
         '234423442344'        # x 80-91, the lowest point: squashed short
         '234567234567'        # x 92-103, the hip
         '234523452345233')    # x 104-118, the tail
for i, ch in enumerate(FRILL):
    x = FRILL_X0 + i; dep = int(ch); b = BODY[x][1]
    for k in range(1, dep + 1):
        y = b + k
        if y > 94: break
        c = 'N' if k == 1 else 'Q'
        if k == dep - 1 and dep >= 5: c = 'T'
        L[y][x] = c
FIN = set('HINQT')
fin_px = [(x, y) for x in range(FRILL_X0, FRILL_X0 + len(FRILL)) for y in range(BODY[x][1] + 1, 95) if L[y][x] in FIN]
fin_edge = [(x, y) for x, y in fin_px if any(L[y + dy][x + dx] == '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                                              if 0 <= y + dy < H)]
for x, y in fin_edge:
    L[y][x] = 'D'

# legs on the near side, in front of the body: thick at the hip, bent at the knee, three stubby claws
NEAR_LEGS = [
  # front leg, near side, kicking up from the chest
  [(44, 45, 'D D D'), (45, 44, 'DRDRDRD'), (46, 44, 'DLRRRLD'), (47, 45, 'DJJJID'), (48, 46, 'DJJIID'), (49, 46, 'DLJIID'),
   (50, 47, 'DLJIIHD'), (51, 47, 'DLJJIHD'), (52, 48, 'DLJJIHD'), (53, 48, 'DLJJIIHD'), (54, 49, 'DLJJJIIHD'),
   (55, 50, 'DLJJJIIHHD'), (56, 51, 'DLJJJJIIHHD'), (57, 51, 'DJJJJJIIIHHD'), (58, 52, 'DJJJJIIIIHHD'),
   (59, 53, 'JJJJIIIIHHH'), (60, 54, 'IJJIIIIHH'), (61, 55, 'IIIHHH')],
  # hind leg, near side, kicking up from the hip: the thigh up and back to the knee, the shin up to the foot
  [(49, 94, 'D D D'), (50, 93, 'DRDRDRD'), (51, 93, 'DIRRRID'), (52, 93, 'DIIIHD'), (53, 92, 'DIIIHFD'), (54, 91, 'DIIIHFD'),
   (55, 90, 'DIIIHHFD'), (56, 89, 'DIIIIHHFD'), (57, 89, 'DIIIIHHFFD'), (58, 89, 'DHIIIIHHFFD'), (59, 90, 'DHIIIHHHFFD'),
   (60, 91, 'DHIIIHHHFFD'), (61, 92, 'DHIIIHHHFFD'), (62, 93, 'DHIIHHHFFD'), (63, 93, 'DHIIHHHFFF'), (64, 94, 'DHHHFFFF')],
]
for i, leg in enumerate(NEAR_LEGS):
    for y, x, s in swing(leg, PADDLE[FR][0 if i == 0 else 2]):
        put(x, y - lift(56 if i == 0 else 96) + LEG_DY[0 if i == 0 else 2], s)

# today's head, unchanged, from the brow to the upper lip
for y in range(24, 45):
    for x in range(0, 37):
        if idle[y][x] != '.': L[y + 42 + JAW[FR]][x] = idle[y][x]

# the dropped jaw: upper lip, open mouth with its tongue, the lower jaw flat on the sand, and the throat into the body
put(3, 87 + JAW[FR], 'DDDDDDDDDDDDDDDDDDDD')
if JAW[FR] < 1: put(5, 88, 'GGGGGGGGGGGGGGGGD')
if JAW[FR] < 2: put(6, 89, 'GTTTTTGGGGGGGD')
put(4, 90, 'DMMWMMMMEEEEEEEECD')
put(4, 91, 'DEMMMMEEEEEEEECCBD')
put(5, 92, 'DDEEEEECCCCCBBBD')
put(7, 93, 'DDDDDDDDDDDDDDDDDDDDDDD')
put(23, 87, 'MEECCBB')
put(22, 88, 'MEECCBBB')
put(20, 89, 'EMEECCBBBA')
put(22, 90, 'EECCBBBA')
put(22, 91, 'BBBAAAAA')
put(21, 92, 'AAAAFFFFF')
# The tail's fluke (added 2026-12-25, so he has one tail in every picture: the dive and the leap show it): both lobes,
# purple with gold ribs, limp on the sand under the tail's end, its outline typed with it. As he kicks, its free end
# lifts a little: FLUKE_LIFT px at the lobes' tips, half that in the middle, none where it joins the tail.
FLUKE = ['..................DD', '..........DDDDD.DDQD', '.......DDDQQQQNDNNND', '....DDDQQNNUUNNNNNHD', '..DDTQQNNUUNNNNNNHD', '.DTTQNNDDDDDNNUNNHD', '..DDDDD..DDQQNNUNHD',
         '.....DDDDQQNNUUNNHD', '...DDTQQQNNUUNNHHD', '....DDDDDDDDDDDDD']
FLUKE_LIFT = {1: 0, 2: 1, 3: 2, 4: 1, 5: 2, 6: 0, 7: 1}[FR]
for j, row in enumerate(FLUKE):
    for i, ch in enumerate(row):
        if ch != '.':
            up = FLUKE_LIFT if i <= 8 else FLUKE_LIFT // 2 if i <= 14 else 0
            if L[85 + j - up][103 + i] == '.' or ch != 'D': L[85 + j - up][103 + i] = ch
# water flicked off the gasping mouth, and a splash where it hit the sand
for x, y, c in SPECKS[FR]: put(x, y, c)

out = ['# Tide leviathan stranded %d (128x96, faces left, ground on row 94): on its back after a missed leap, legs kicking, gasping' % FR,
       'SIZE 128 96'] + legend
out += [''.join(r) for r in L]
open('tide_leviathan_stranded_%d.txt' % FR, 'w', newline='\n').write('\n'.join(out) + '\n')
