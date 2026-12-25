"""The Nasnas as half a reed spirit of Mistmere, standing: nasnas_reed_idle_1.txt, 96 x 96, feet on row 94.
Run from podcast-studio: python game/art-src/boss/plans/nasnas_reed_plan.py
Half a being from old tales, grown out of the marsh. One arm, one leg, half a face. Not wounded: nothing red, nothing
torn like flesh.
  the mask   half a plank of weathered grey driftwood (a made-up shape: slanted top, one corner), grain, a crack from
             the brow down, a raised brow, one cold teal eye hole, half a carved mouth with its corner up, moss below
  the hair   five reed plumes of unequal length, one snapped and hanging
  the body   one long, slightly bent bundle of reeds, separate stalks from shoulder to hip, tied with root at the
             neck and the waist; broken ends at the stooped shoulder, unequal cut ends at the hip; a dim marsh light caught inside the chest, glowing through the gaps
  the limbs  one long arm of two roots wound round each other, knotted at the elbow and wrist, three root fingers,
             water dripping from them; one knotted leg like a heron's, its knee bent backward, on three spread toes
  the open side  frays: wood splinters and reeds end at different lengths, their tips turning to mist
  the mist half  one soft shape of drifting streaks, mostly the darker mist tone: his own mask turned round, a second
             eye barely glowing, an arm reaching forward and down to grab; it fades before the ground
Typed: every stalk's line, tone and length; the ties; the mask's two edges row by row and every carved line; each
plume, knot and foot as a small picture; both roots of the arm and where each passes in front; the mist's edge row by
row, its rows of dashes, the loose streaks, the frayed tips. The script sets them in place, draws the dark line round the solid half and leaves
the open side without one."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
S = 96
LEG = {'O': '#2e222f', 'a': '#625565', 'c': '#7f708a', 'd': '#9babb2', 'e': '#c7dcd0', 'f': '#3e3546',                 # outline; driftwood
       'g': '#165a4c', 'h': '#239063', 'j': '#1ebc73',                                                               # moss
       'i': '#313638', 's': '#374e4a', 'b': '#547e64', 'l': '#92a984', 'L': '#b2ba90', 'y': '#a2a947', 'Y': '#676633', 'w': '#4c3e24',   # reeds, green and dry
       'k': '#694f62', 't': '#966c6c', 'r': '#ab947a', 'q': '#45293f',                                                # roots and plumes
       'T': '#8ff8e2', 'U': '#30e1b9', 'V': '#0eaf9b', 'W': '#ffffff',                                                # the eye
       '1': '#f79617', '2': '#f9c22b', '3': '#fbff86', '4': '#cddf6c',                                                # the marsh light
       '5': '#8fd3ff', '6': '#4d65b4',                                                                                # water
       'm': '#c7dcd0', 'n': '#9babb2', 'v': '#0b8a8f'}                                                                # mist, and the second eye
G = [['.'] * S for _ in range(S)]
ok = lambda x, y: 0 <= x < S and 0 <= y < S
def put(x, y, c):
    if ok(x, y) and c != '.': G[y][x] = c
def stamp(x, y, rows, flip=False):
    for j, r in enumerate(rows):
        for i, c in enumerate(r[::-1] if flip else r): put(x + i, y + j, c)
def dots(pts):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        out += [(int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n)))) for i in range(n + 1)]
    return out
def at(pts, y):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if y0 <= y <= y1: return x0 + (x1 - x0) * (y - y0) / float(max(y1 - y0, 1))
def halo(cells):
    for x, y in cells:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if ok(x + a, y + b) and (x + a, y + b) not in cells and G[y + b][x + a] != '.': G[y + b][x + a] = 'O'

# ---------------------------------------------------------------------------------------------- the plumes (behind)
TALL = ['..r.', '.rt.', '.rtr', 'rrtk', '.rtk', 'rttk', '.rtk', 'rtk.', '.tk.', '.t..']
SHORT = ['.r.', 'rtk', 'rtk', '.tk', '.t.']
SIDE = ['..r.r...', '.rtrtrt.', 'rttkttkt', '.kkrkk..']
HANG = ['..tk..', '.rtk..', '.rtkt.', 'rttkk.', '.rtkt.', 'rrtk..', '.rtk..', '..rk..', '..r...']
for pts in ([(45, 16), (44, 12), (44, 9)],                                     # the tall one
            [(49, 15), (50, 11)],                                              # a short one
            [(37, 16), (33, 13), (30, 12)],                                    # one sticking out sideways from behind the corner
            [(41, 18), (38, 13), (36, 10), (33, 12), (31, 15)],                # the snapped one
            [(52, 15), (54, 11), (55, 8)]):                                    # one on the open side, its head already mist
    for x, y in dots(pts): put(x, y, 'l')
put(36, 9, 'L'); put(37, 10, 'L')                                              # the snap
stamp(42, 0, TALL); stamp(49, 7, SHORT); stamp(22, 10, SIDE); stamp(28, 15, HANG)

# --------------------------------------------------------------------------- the leg and the foot (behind the reeds)
THIGH = [(45, 62), (45, 71), (50, 80)]                                         # down and back to the heron's backward knee
for y in range(62, 81):
    x = int(round(at(THIGH, y))); tones = 'rrtkk' if y < 77 else 'rttk'
    for i, c in enumerate(tones): put(x - 2 + i, y, 'k' if i == (y % 5) and i < 3 else c)          # a groove winds round it
stamp(48, 80, ['..rrt.', '.rrttk', 'rrtqtk', '.ttkkk', '..kk..'])                 # the knee, a knot
SHIN = [(50, 84), (47, 88)]
for y in range(84, 89):
    x = int(round(at(SHIN, y)))
    put(x - 1, y, 'r'); put(x, y, 't' if y % 3 else 'k'); put(x + 1, y, 'k')
FOOT = ['.........rtk......',
        '..qrrrrrrrtk......',
        '....ttttttttk.....',
        '.......rrtkkrr....',
        '.....rrtk....trr..',
        '...rrtk........trr',
        '..qtk...........tq']                                                    # three spread toes
stamp(37, 88, FOOT)

# ------------------------------------------------------------------------------------- the body: reeds, lengthwise
GREEN, DRY, YELLOW, DEEP = 'lbs', 'Llb', 'yYw', 'bsi'
STALKS = [([(34, 42), (36, 50), (38, 60), (39, 67)], GREEN),               # 1 and 2 start at the shoulder with a broken end
          ([(37, 40), (39, 50), (40, 60), (41, 66), (41, 70)], DRY),
          ([(41, 44), (41, 50), (43, 60), (43, 66), (44, 72)], GREEN),
          ([(44, 44), (44, 50), (45, 60), (46, 68)], YELLOW),
          ([(46, 44), (46, 50), (48, 60), (48, 66), (48, 70)], GREEN),
          ([(49, 44), (49, 50), (50, 60), (51, 64)], DEEP),                           # 6, 7 and 8 end early on the open side, each at its own height
          ([(51, 44), (52, 50), (53, 57)], DEEP),
          ([(54, 46), (55, 52)], DEEP)]
for y in range(39, 78):
    here = sorted((at(p, y), tones) for p, tones in STALKS if at(p, y) is not None)
    for k, (x, tones) in enumerate(here):
        x = int(round(x)); nxt = int(round(here[k + 1][0])) if k + 1 < len(here) else x + 3
        for q in range(x, max(nxt, x + 1)):
            put(q, y, tones[0] if q == x else tones[2] if q == nxt - 1 and nxt - x > 1 else tones[1])
for x, y, c in ((34, 41, 'L'), (35, 41, 'L'), (33, 42, 'L'), (37, 39, 'L'), (38, 39, 'L'), (36, 40, 'L'),                    # the broken ends at the shoulder, pale where they snapped
                (39, 67, 'L'), (40, 67, 'L'), (41, 70, 'L'), (42, 70, 'L'), (44, 72, 'L'), (45, 72, 'L'), (46, 68, 'L'), (47, 68, 'L'), (48, 70, 'L'), (49, 70, 'L')): put(x, y, c)   # and the cut ends at the hip
NODES = [(38, 49), (37, 55), (42, 52), (44, 64), (47, 48), (49, 63), (50, 56), (45, 65), (41, 64)]                   # joints on the stalks
for x, y in NODES: put(x, y, 'L'); put(x, y + 1, 'i')
TIE = ['rtk', 'tkr', 'krt']
def tie(y, x0, x1, tail):
    for x in range(x0, x1 + 1):
        for j in range(3): put(x, y + j, TIE[j][x % 3])
    for x, yy, c in tail: put(x, yy, c)
tie(43, 42, 53, [])
tie(59, 39, 51, [(38, 61, 't'), (37, 62, 't'), (37, 63, 'k'), (36, 64, 't'), (36, 65, 'k')])        # a loose end hangs from the waist
# the marsh light caught in the chest: it shows through the gaps between the stalks
for x, y, c in ((45, 50, '1'), (45, 51, '2'), (45, 52, '3'), (45, 53, '3'), (45, 54, '2'), (45, 55, '1'), (48, 49, '1'), (48, 50, '2'), (48, 51, '3'), (48, 52, 'W'), (48, 53, '3'), (48, 54, '2'), (48, 55, '1'),
                (51, 51, '1'), (51, 52, '2'), (51, 53, '2'), (51, 54, '1'), (46, 51, '4'), (46, 52, '4'), (46, 53, '4'), (47, 52, '2'), (47, 53, '2'), (49, 51, '4'), (49, 52, '4'), (49, 53, '4'), (44, 52, '4'), (44, 53, '4')):
    put(x, y, c)

# ------------------------------------------------------------------------------------------------------ the arm
A = [(36, 46), (33, 50), (32, 54), (29, 58), (30, 62), (27, 66), (28, 70), (26, 74)]           # the lighter root
B = [(39, 47), (35, 51), (31, 53), (32, 58), (28, 61), (29, 66), (26, 69), (27, 73)]           # the darker root
FRONT_B = [(51, 54), (59, 62), (67, 70)]                                                       # rows where the darker root passes in front
arm = {}
for y in range(46, 75):
    xa, xb = at(A, y), at(B, min(73, max(47, y)))
    over_b = any(a <= y <= b for a, b in FRONT_B)
    for which in ((0, 1) if over_b else (1, 0)):
        x = int(round(xa if which == 0 else xb))
        arm[(x, y)] = 'r' if which == 0 else 't'; arm[(x + 1, y)] = 't' if which == 0 else 'k'
KNOT = ['.rrt.', 'rrttk', 'rtqtk', 'ttkkk', '.kk..']
for kx, ky in ((29, 53), (25, 68)):
    for j, r in enumerate(KNOT):
        for i, c in enumerate(r):
            if c != '.': arm[(kx + i, ky + j)] = c
for pts, tones in (([(26, 75), (24, 78), (21, 82)], 'r'), ([(27, 75), (26, 80), (25, 84)], 't'), ([(28, 75), (29, 78), (30, 81)], 't')):   # three root fingers
    for x, y in dots(pts): arm[(x, y)] = tones
halo(set(arm))
for (x, y), c in arm.items(): put(x, y, c)
for x, y, c in ((25, 86, 'W'), (25, 87, '5'), (25, 88, '6'), (21, 84, '5'), (21, 90, '5'), (21, 91, '6')): put(x, y, c)       # water drips from the fingers

# ------------------------------------------------------------------------------------------------------ the mask
MASK_L = {14: 50, 15: 47, 16: 44, 17: 41, 18: 39, 19: 38, 20: 37, 21: 36, 22: 36, 23: 35, 24: 35, 25: 35, 26: 35, 27: 36, 28: 36, 29: 37, 30: 37, 31: 36, 32: 35, 33: 35, 34: 36, 35: 37, 36: 38, 37: 39, 38: 41, 39: 43, 40: 45, 41: 47, 42: 49}
MASK_R = {14: 53, 15: 52, 16: 54, 17: 53, 18: 55, 19: 53, 20: 54, 21: 52, 22: 54, 23: 55, 24: 53, 25: 54, 26: 52, 27: 53, 28: 55, 29: 54, 30: 52, 31: 54, 32: 53, 33: 55, 34: 53, 35: 54, 36: 52, 37: 53, 38: 54, 39: 52, 40: 53, 41: 52, 42: 51}
mask = {(x, y) for y in MASK_L for x in range(MASK_L[y], MASK_R[y] + 1)} | {(40, 18), (39, 17), (38, 17), (38, 16), (37, 16), (37, 15), (36, 15), (36, 14), (35, 13), (36, 13), (38, 18), (37, 17), (37, 18), (38, 19), (36, 16)}   # and its one corner
halo(mask)
for x, y in mask:
    up = (x, y - 1) not in mask; left = (x - 1, y) not in mask or (x - 2, y) not in mask; below = (x, y + 1) not in mask or (x - 1, y + 1) not in mask
    put(x, y, 'e' if up and (x - 1, y) not in mask else 'd' if up or (left and y <= 26) or (left and 31 <= y <= 33) else 'a' if (below and y >= 34) or (left and 27 <= y <= 30) else 'c')
for (x0, y0), (x1, y1) in (((39, 19), (39, 22)), ((43, 17), (44, 20)), ((47, 16), (47, 19)), ((51, 16), (51, 19)), ((43, 31), (43, 32)), ((51, 28), (51, 31)), ((40, 38), (41, 39)),
                           ((45, 39), (46, 41)), ((50, 38), (50, 41)), ((41, 23), (41, 24)), ((53, 22), (53, 25))):
    for x, y in dots([(x0, y0), (x1, y1)]): put(x, y, 'a')                      # the grain
for x, y in dots([(37, 24), (42, 22), (48, 21)]): put(x, y, 'e'); put(x, y + 1, 'a'); put(x, y - 1, 'd')        # the raised brow
for x, y in [(x, 25) for x in range(39, 48)]: put(x, y, 'a')                  # the hollow round the eye
for y, a, b in ((26, 41, 45), (27, 40, 46), (28, 41, 46), (29, 43, 45)):
    for x in range(a, b + 1): put(x, y, 'T')
for x, y, c in ((43, 27, 'W'), (44, 27, 'W'), (41, 26, 'U'), (45, 26, 'U'), (40, 27, 'U'), (46, 28, 'U'), (43, 29, 'U'), (45, 29, 'V'), (41, 28, 'U')): put(x, y, c)
for x, y in dots([(40, 25), (45, 25)]) + dots([(39, 26), (39, 27), (40, 28), (42, 29), (42, 30), (46, 30), (47, 29), (47, 27), (46, 25)]): put(x, y, 'O')          # the eye hole's carved rim
for x, y in dots([(49, 21), (50, 24), (49, 27), (50, 30), (49, 33), (51, 36)]): put(x, y, 'f'); put(x + 1, y, 'd')                                                   # the crack from the brow down
for x, y in dots([(36, 29), (37, 31), (39, 33), (42, 35), (47, 35), (52, 33)]): put(x, y, 'O')                                                                                 # half a carved mouth, its corner up
for x, y in dots([(40, 35), (42, 36), (47, 36), (52, 34)]): put(x, y, 'd')
for x, y in dots([(38, 31), (40, 33), (43, 34), (47, 34)]): put(x, y, 'a')
put(35, 28, 'O'); put(36, 28, 'a')
MOSS = [(36, 34, 'j'), (37, 35, 'h'), (36, 35, 'g'), (38, 36, 'j'), (39, 37, 'h'), (38, 37, 'g'), (40, 38, 'j'), (41, 38, 'h'), (40, 39, 'g'), (42, 39, 'h'), (43, 40, 'j'), (44, 40, 'h'), (43, 41, 'g'), (45, 41, 'h'), (46, 42, 'j'),
        (47, 42, 'h'), (46, 43, 'g'), (38, 38, 'h'), (38, 39, 'g'), (42, 40, 'g'), (42, 41, 'h'), (35, 13, 'j'), (36, 13, 'h'), (37, 15, 'h'), (48, 42, 'g'), (49, 43, 'h')]
for x, y, c in MOSS: put(x, y, c)

# ----------------------------------------------------------------------- the dark line round it; none on the open side
solid = {(x, y) for y in range(S) for x in range(S) if G[y][x] != '.'}
right = {y: max(x for x, yy in solid if yy == y) for y in {y for x, y in solid}}
for x, y in {(x + a, y + b) for x, y in solid for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} - solid:
    if not ok(x, y): continue
    open_side = 13 <= y <= 70 and x >= 49 and x > max(right.get(yy, 0) for yy in (y - 1, y, y + 1)) - 1 and any(right.get(yy, 0) >= 49 for yy in (y - 1, y, y + 1))
    if not open_side: G[y][x] = 'O'

# -------------------------------------------------------------------------------------------------- the mist half
# One soft shape made of streaks: his own mask turned round (brow, corner, a dim second eye), the bundle, and an arm
# that reaches forward and down with its fingers spread. Streaks are typed below as rows of dashes, counted outward
# from the solid half: long and close beside it, short and far apart further out. They drift right and a little up.
DASH = ['nnnnnnn..nnnnn...nnnn....nnn.....nm.....',
        '..nnn.....nn........n...................',
        'nnnnn.nnnnnn...nnnn.....nnn......n......',
        '.........nnn......nn....................',
        'nnnnnnnn...nnnnnn....nnn.....nnm........',
        '.nn......nnnn.........n.................',
        'nnnnnn..nnnnnnn....nnnn......nn.....n...',
        '....nnn.......nnn.......................']
CORNER = [(40, 18), (39, 17), (38, 17), (38, 16), (37, 16), (37, 15), (36, 15), (36, 14), (35, 13), (36, 13), (38, 18), (37, 17), (37, 18), (38, 19), (36, 16)]
ghost = {(x, y) for y in MASK_L for x in range(MASK_R[y] + 1, 109 - MASK_L[y] + 1)} | {(109 - x, y) for x, y in CORNER}      # the same slanted plank, turned round
BODY_R = {44: 64, 46: 67, 48: 68, 50: 68, 52: 68, 54: 67, 56: 67, 58: 66, 60: 66, 62: 66, 64: 65, 66: 65, 68: 64, 70: 63, 72: 62, 74: 61, 76: 60, 78: 59, 80: 58}
ghost |= {(x, y + j) for y, b in BODY_R.items() for j in (0, 1) for x in range(right.get(y + j, 50) + 1 if right.get(y + j, 0) >= 46 else 52, b + 1)}
def sweep(pts, widths):
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1) * 2
        for i in range(int(n) + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= max(r * r, 0.3): cells.add((x, y))
    return cells
reach = sweep([(64, 49), (73, 54), (79, 63)], [6, 5, 4]) | sweep([(79, 63), (80, 66)], [6, 6])                      # the arm that reaches forward and down
for y in range(S):
    row = sorted(x for x, yy in ghost | reach if yy == y); start = None
    for x in row:
        if start is None or x - 1 not in row: start = x
        near = start <= right.get(y, 0) + 2
        i = (x - start) + (0 if near else 3) + (8 if y >= 70 else 0) + (10 if y >= 76 else 0)
        c = DASH[(y + (0 if near else 3)) % 8][i] if i < 40 else '.'
        yy = y - (x - start) // 8                                               # the drift: a little up as it goes right
        if c != '.' and ok(x, yy) and G[yy][x] == '.': G[yy][x] = c
for pts in ([(77, 67), (75, 71), (73, 75)], [(79, 68), (79, 73), (78, 77)], [(81, 67), (83, 72), (84, 76)], [(82, 64), (85, 66), (88, 67)]):     # four spread fingers
    cells = dots(pts)
    for k, (x, y) in enumerate(cells):
        if G[y][x] == '.' and k % 4 != 2: G[y][x] = 'm' if k == len(cells) - 1 else 'n'
for x, y in dots([(72, 24), (67, 22), (61, 21)]):                               # its raised brow: a streak, and a gap under it
    G[y][x] = 'n'
    if G[y + 1][x] in 'nm': G[y + 1][x] = '.'
for y, a, b in ((26, 64, 68), (27, 63, 69), (28, 63, 68), (29, 64, 66)):          # the second eye hole, barely glowing
    for x in range(a, b + 1): G[y][x] = '.'
for x, y, c in ((65, 27, 'U'), (66, 27, 'V'), (64, 27, 'V'), (67, 27, 'v'), (65, 28, 'V'), (66, 28, 'v'), (64, 28, 'v'), (63, 25, 'm'), (64, 25, 'm'), (66, 25, 'm'), (67, 25, 'm'), (62, 27, 'm'), (70, 27, 'm'), (69, 29, 'm'), (63, 29, 'm'),
                (65, 30, 'm'), (66, 30, 'm'), (68, 30, 'm')): put(x, y, c)
STREAKS = [(58, 11, 4), (61, 9, 3), (60, 6, 3), (66, 12, 5), (70, 9, 3), (74, 12, 3), (76, 19, 4), (78, 30, 5), (77, 37, 3), (72, 44, 6), (71, 58, 4), (70, 70, 5), (66, 77, 3), (62, 83, 3), (84, 58, 4), (88, 72, 3)]   # loose streaks drifting off
for x, y, n in STREAKS:
    for i in range(n):
        if G[y - i // 4][x + i] == '.': G[y - i // 4][x + i] = 'n'
FRAY = [(16, 55, 'dn'), (25, 55, 'dn'), (45, 54, 'ln'), (58, 54, 'ln'), (52, 56, 'bn'), (66, 52, 'bn'), (48, 57, 'bln'), (63, 51, 'bln'), (7, 54, '.n.'), (6, 55, 'nnn'), (5, 55, '.nn'), (4, 55, 'nn.'), (3, 56, 'n')]   # splinters and reed tips turning to mist
for y, x, row in FRAY:
    for i, c in enumerate(row): put(x + i, y, {'d': 'n', 'e': 'm'}.get(c, c))

used = sorted({c for r in G for c in r if c != '.'})
open(os.path.join(HERE, 'nasnas_reed_idle_1.txt'), 'w', newline='\n').write('\n'.join(['# Nasnas, half a reed spirit, standing 1 (96x96, feet on row 94)', 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
ys = [y for x, y in solid]; xs = [x for x, y in solid]; print('solid half: rows', min(ys), max(ys), 'x', min(xs), max(xs), '|', len(used), 'letters,', len({LEG[c] for c in used}), 'colours')
