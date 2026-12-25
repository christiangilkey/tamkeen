"""The Geode warden, standing frame 1 (96x96, faces left, feet on row 90, its middle at x=48).
The oldest beetle in the crystal grotto, whose geode shell became a hill: slow and stubborn, not evil. A clear beetle,
not a dome on stubs: a low head with curved mandibles, a front plate (pronotum) and a long shell whose back steps down
in overlapping plates, crust knobs on its ridge, cracks with geode light in them, and three jointed legs a side.
It lives in the dark: a pale top edge, glowing eyes, and bare sockets that glow where its crystals sat.

NINE SOCKETS at the brief's places (boss-art-needed.md section 6), from the feet's middle (48,90), facing left:
(0,-36) (-15,-30) (16,-29) (-27,-18) (28,-17) (-8,-20) (10,-18) (-19,-9) (21,-7). The game sets one crystal
(prop_crystal.png, 16x32, foot at the bottom) in each and takes them off one at a time; this picture has none.

Typed by hand below:
  SHELL, FRONT  every column of the shell and the front plate as x: (top row, bottom row). Inside a column the
                colours go pale edge, pale, lit, mid, shade from the top down, the lit bands narrower towards the back.
  SEAMS         the lower edges of the overlapping plates, hand-placed points; each is drawn as a dark line with a pale
                lip above it and a shadow under it.
  CRACKS        hand-placed pixels, glowing blue with a darker blue on their far side.
  SOCKET        one typed pit, stamped at each of the nine places.
  HEAD, JAWS, LEGS  typed shapes, put() as in the other plans.
An outline pass then closes every edge. Writes geode_warden_idle_1.txt."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 96, 96
FX, FY = 48, 90                                   # the feet's middle
LEG = {'D': '#2e222f', 'k': '#3e3546', 'g': '#625565', 'G': '#7f708a', 'p': '#9babb2', 'r': '#c7dcd0',
       'c': '#4d9be6', 'C': '#8fd3ff', 'W': '#ffffff', 'P': '#45293f', 'm': '#694f62', 's': '#966c6c',
       'V': '#a884f3'}
L = [['.'] * W for _ in range(H)]
def put(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ' and 0 <= x + i < W and 0 <= y < H: L[y][x + i] = ch

# ---- far legs (behind everything): short dark legs reaching down from under the shell ----
FAR = [(30, 86, ['DkD', 'DkD', 'DkkD', ' DkD']), (57, 86, ['DkD', 'DkD', 'DkD', 'DkkD']),
       (81, 85, ['DkD', ' DkD', ' DkD', ' DkkD', '  DD'])]
for x, y, rows in FAR:
    for i, s in enumerate(rows): put(x, y + i, s)

# ---- the shell: x: (top, bottom) ----
SHELL = {31: (61, 86), 32: (58, 86), 33: (56, 86), 34: (55, 86), 35: (54, 86), 36: (53, 86), 37: (52, 86), 38: (51, 86),
         39: (49, 86), 40: (48, 86), 41: (48, 86), 42: (49, 86), 43: (49, 86), 44: (48, 86), 45: (48, 86), 46: (48, 86),
         47: (48, 86), 48: (48, 86), 49: (48, 86), 50: (48, 86), 51: (48, 86), 52: (48, 86), 53: (49, 86), 54: (48, 86),
         55: (47, 86), 56: (48, 86), 57: (50, 86), 58: (50, 86), 59: (51, 86), 60: (52, 86), 61: (52, 86), 62: (53, 86),
         63: (53, 86), 64: (54, 86), 65: (55, 86), 66: (55, 86), 67: (54, 86), 68: (56, 86), 69: (58, 86),
         70: (61, 86), 71: (61, 86), 72: (62, 86), 73: (62, 86), 74: (63, 86), 75: (64, 86), 76: (65, 86), 77: (66, 86),
         78: (67, 86), 79: (70, 86), 80: (71, 86), 81: (72, 86), 82: (73, 85), 83: (75, 85), 84: (77, 84), 85: (79, 84),
         86: (81, 83), 87: (83, 83)}
FRONT = {14: (77, 85), 15: (74, 85), 16: (71, 86), 17: (69, 86), 18: (68, 86), 19: (67, 86), 20: (66, 86), 21: (65, 86),
         22: (64, 86), 23: (64, 86), 24: (62, 86), 25: (62, 86), 26: (63, 86), 27: (64, 86), 28: (64, 86), 29: (65, 86)}
def fill(cols, back):
    for x, (t, b) in cols.items():
        far = x > back
        lit, pale = (3, 1) if far else (6, 2)
        for y in range(t, b + 1):
            d, u = y - t, b - y
            c = 'r' if d == 0 else 'p' if d <= pale else 'G' if d <= pale + lit else 'k' if u <= 2 else 'g'
            if far and d == 0: c = 'p'
            L[y][x] = c
fill(FRONT, 99)
fill(SHELL, 66)
for y in range(61, 87): L[y][30] = 'D'               # the shell's front edge over the front plate

# ---- seams: the lower edges of the plates (dark line, pale lip above, shadow below) ----
SEAMS = [
    [(31, 66), (34, 65), (38, 64), (42, 63), (46, 63), (50, 62), (54, 62), (58, 62), (62, 63), (66, 64), (69, 61)],
    [(31, 77), (35, 76), (40, 75), (45, 75), (50, 74), (55, 74), (60, 75), (64, 76), (68, 77), (72, 78), (75, 77), (78, 74), (78, 70)],
    [(15, 79), (18, 78), (22, 77), (26, 77), (29, 78)],          # the front plate's own lower band
]
def line(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0)) or 1
    return [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)]
for pts in SEAMS:
    for a, b in zip(pts, pts[1:]):
        for x, y in line(a, b):
            if L[y][x] in 'rpGgk':
                L[y][x] = 'D'
                if L[y - 1][x] in 'Ggk': L[y - 1][x] = 'p'
                if L[y + 1][x] in 'rpGg': L[y + 1][x] = 'k'

# ---- cracks with geode light ----
CRACKS = [[(44, 56), (43, 57), (43, 58), (42, 59), (42, 60)], [(55, 65), (56, 66), (56, 67), (57, 68), (57, 69)],
          [(73, 66), (74, 67), (74, 68), (75, 69)], [(24, 73), (25, 74), (25, 75), (26, 76)],
          [(49, 79), (50, 80), (51, 80), (52, 81), (52, 82)], [(80, 79), (80, 80), (81, 81)], [(36, 69), (37, 70), (37, 71)]]
for cr in CRACKS:
    for i, (x, y) in enumerate(cr):
        L[y][x] = 'W' if i == len(cr) // 2 else 'C'
        if L[y][x + 1] in 'rpGgk': L[y][x + 1] = 'c'
        if L[y][x - 1] in 'rpGgk': L[y][x - 1] = 'D'

# ---- the nine sockets ----
SOCKET = ['.DDD.', 'DkcpD', 'DkkkD', '.DDD.']
SOCKETS = [(0, -36), (-15, -30), (16, -29), (-27, -18), (28, -17), (-8, -20), (10, -18), (-19, -9), (21, -7)]
for dx, dy in SOCKETS:
    sx, sy = FX + dx, FY + dy
    for i, row in enumerate(SOCKET):
        for j, ch in enumerate(row):
            if ch != '.': L[sy - 2 + i][sx - 2 + j] = ch

# ---- the head: low and forward, in front of the front plate, with big glowing eyes ----
HEAD = ['          DDDDDD  ',
        '       DDDrrsssmD ',
        '     DDrssmmmmmmPD',
        '   DDrsmmmmmmmmmPD',
        '  DrsmDDDDmmmmmPPD',
        ' DrsmDVVWVDmmmmPPD',
        ' DsmmDVVVVDmmmPPPD',
        'DsmmmmDDDDmmmmPPPD',
        'DsmmmmmmmmmmmPPPPD',
        'DmmmmmmmmmmmPPPPPD',
        ' DPmmmmmmmmPPPPPD ',
        '  DPPPPPPPPPPPPD  ',
        '   DDDDDDDDDDDD   ']
for i, row in enumerate(HEAD): put(3, 72 + i, row)
# the mandibles: the far one dark, peeking out below; the near one a big pale sickle from the cheek, hooking down and in
JAWS = [(6, 85, 'DD'), (5, 86, 'DkgD'), (5, 87, 'DkgD'), (5, 88, 'DkD'), (4, 89, 'DkD'), (3, 90, 'DD'),
        (6, 78, 'DDD'), (4, 79, 'DDrpD'), (2, 80, 'DDrpGD'), (1, 81, 'DrpGD'), (0, 82, 'DrpGD'), (0, 83, 'DrGD'),
        (0, 84, 'DpGD'), (0, 85, 'DpGD'), (1, 86, 'DGGD'), (2, 87, 'DGD'), (3, 88, 'DD')]
for x, y, row in JAWS: put(x, y, row)

# ---- near legs: a thick thigh up to a raised knee, then the shin down to a clawed foot ----
MID = [(41, 78, 'DDD'), (40, 79, 'DssmD'), (39, 80, 'DssmmPD'), (39, 81, 'DsmDmmPD'), (38, 82, 'DsmD DmmPD'),
       (38, 83, 'DmPD  DmmPD'), (37, 84, 'DsmD    DmmPD'), (37, 85, 'DmPD     DmPD'), (36, 86, 'DsmD       DD'),
       (36, 87, 'DmPD'), (35, 88, 'DsmD'), (34, 89, 'DsmPD'), (34, 90, 'D D D')]
def leg(rows, dx, mirror=False):
    for x, y, row in rows:
        if mirror:                     # the same leg turned to point back: shade stays on the far side
            row = row[::-1].replace('s', '#').replace('P', 's').replace('#', 'P')
            x = 83 - (x + len(row) - 1)
        put(x + dx, y, row)
leg(MID, -22)                          # the front leg, its foot under the head
leg(MID, 0)                            # the middle leg
leg(MID, 38, mirror=True)              # the hind leg, pointing back

# ---- outline pass: close every edge ----
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
add = [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
for x, y in add: L[y][x] = 'D'

# a feeler, after the outline pass so it stays one pixel thin: pale, so it shows in the dark
for i, (x, y) in enumerate([(9, 72), (8, 71), (7, 70), (6, 69), (5, 69), (4, 70), (3, 71)]): L[y][x] = 'p' if i > 3 else 'G'

used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Geode warden, standing 1 (96x96, faces left, feet row 90, middle x=48): nine bare sockets, no crystals.',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'geode_warden_idle_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('geode_warden_idle_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
