"""Tide leviathan in the water: SHAPE CHECK 2 for swimming, diving and the first leap picture (flat tones, no detail;
not game pictures). Faces left. All 128x96; the waterline is row 90 and nothing is drawn below it.
He is big through LENGTH (the hub, 2026-12-25): a chain of neck, first loop, second loop, tail tip.
  swim   head leaning out over the player on a tapering neck (24 px) that rises in an S; the first loop of his round
         body high enough that water shows under it; a second loop lower and nearly closed; the tail's tip
  dive   the warning for his leap; the outline changes every picture:
         1 he looks down (a new nose-down head) and the neck bends into a hook; 2 the head goes in, the neck a hoop
         behind it; 3 the hoop rolls forward, frill running over the top, the gold crest just at the surface;
         4 the loop sinks and the tail stands straight up, fin spread; 5 the tail slips under, a ring of foam
  leap1  he bursts out chest first, the body still bent in the water behind him; legs tucked back
In the water his back is dark (0b8a8f, 0b5e65 underneath) with a pale 8ff8e2 rim, so he stands off the shallows.
The level head is his finished head, carried over from tide_leviathan_idle_1.txt (rows 23-51) and flattened; the
nose-down head and everything else are typed here: body pieces lying along the water as steps (x, top row, bottom
row) that hold until the next step; upright pieces as rows (y, first column, last column); fins as small shapes.
Writes lev_shape_<name>.txt into the folder given as the first argument (a scratch folder)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'tide_leviathan_idle_1.txt')).read().split('\n')
LEG = dict(l.split('=') for l in src if len(l) == 9 and l[1] == '=')
idle = [l for l in src if len(l) == 96 and l[1:2] != '=']
FLAT = dict(A='B', B='B', C='B', M='E', E='E', W='E', N='N', Q='N', T='N', H='N', I='N', F='N', V='U', U='U', S='U', P='U', D='D', G='D', K='E', R='E', O='E')
W, WATER = 128, 90

def grid(): return [['.'] * W for _ in range(96)]
def head(G, dx, dy, x1=40, y1=48):
    """His level head (idle rows 23 to y1, columns 0 to x1), flattened, moved by dx, dy; cut at the waterline."""
    for y in range(23, y1):
        for x in range(0, x1):
            c = FLAT.get(idle[y][x])
            if c and y + dy < WATER and 0 <= x + dx < W: G[y + dy][x + dx] = c
# The new head, nose down to the left at about 55 degrees: skull top to the left, the pale jaw to the right, the
# gold crest standing off the back of the skull, the eye.
HEAD_DOWN = ['..............U', '.............UU...U', '..........U..UUB.UU', '.........UU.BBBBBUBBBB', '.........UBBBBBBBBBBBBBB', '........MBBBBBBBBBBBBBBBB',
             '.......MBBBBBBBBBBBBBBBBBB', '......MBBBBBBBBBBBBBBBBBBBB', '.....MBBBDDBBBBBBBBBBBBBBBB', '.....MBBBDDBBBBBBBBBBBBBBBBB', '....MBBBBBBBBBBBBBBBBBBBBBEE',
             '....MBBBBBBBBBBBBBBBBBBBEEEE', '...MBBBBBBBBBBBBBBBBBBEEEEEE', '...MBBBBBBBBBBBBBBBBEEEEEEE', '..MBBBBBBBBBBBBBBBEEEEEEEE', '..MBBBBBBBBBBBBBEEEEEEEEE',
             '..MBBBBBBBBBBBEEEEEEEEE', '.MBBBBBBBBBBBEEEEEEEE', '.MBBBBBBBBBEEEEEEEE', '.MBBBBBBBBEEEEEEE', '.MBBBBBBBEEEEEE', '..BBBBBBEEEEE', '..BBBBBEEEE', '...BBBEEE', '....BEE']
def put(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < WATER and 0 <= x + i < W: G[y + j][x + i] = c
def body(G, steps, end):
    """A piece lying along the water. Steps (x, top, bottom), each holding until the next step's x. A pale rim on
    top, the dark underside below the middle. A bottom above the waterline leaves water showing under a loop."""
    tops = {}
    for i, (x0, t, b) in enumerate(steps):
        x1 = steps[i + 1][0] if i + 1 < len(steps) else end
        for x in range(x0, x1):
            tops[x] = t
            for y in range(t, min(b, WATER - 1) + 1):
                if G[y][x] == '.': G[y][x] = 'M' if y - t < 2 else 'B' if (y - t) * 2 < (b - t) + 2 else 'A'
    return tops
def upright(G, spans, y_end, throat=8):
    """A piece standing up. Spans (y, first column, last column), each holding until the next span's y. The pale
    throat down its front (left), the dark back down its right."""
    for i, (y0, x0, x1) in enumerate(spans):
        y1 = spans[i + 1][0] if i + 1 < len(spans) else y_end
        for y in range(y0, min(y1, WATER)):
            for x in range(x0, x1 + 1):
                if G[y][x] == '.': G[y][x] = 'E' if x - x0 < throat else 'A' if x1 - x < 5 else 'B'
FIN = ['...N.', '..NN.', '.NNNN', 'NNNNN', 'NNNNN', 'NNNNN']
FIN_S = ['..N', '.NN', 'NNN', 'NNN']
SIDE_FIN = ['N....', 'NNN..', 'NNNNN', 'NNNN.', 'NN...']                          # on the back of an upright neck, pointing back
FAN = ['......N...........N', '.....NN....N.....NN', '....NNN...NNN...NNN', '....NNNN..NNN..NNNN', '.....NNNN.NNN.NNNN', '.....NNNNNNNNNNNNN', '......NNNNNNNNNNN',
       '.......NNNNNNNNN', '........NNNNNNN', '.........NNNNN']                 # the tail's fin, spread
def fins(G, tops, places):
    for x, big in places:
        shape = FIN if big else FIN_S
        y0 = tops[x + 1] - len(shape) + 2
        for j, row in enumerate(shape):
            for i, c in enumerate(row):
                if c != '.' and 0 <= y0 + j < WATER and G[y0 + j][x + i] == '.': G[y0 + j][x + i] = c
def finish(G, name):
    f = lambda x, y: 0 <= x < W and 0 <= y < WATER and G[y][x] != '.'
    for x, y in [(x, y) for y in range(WATER) for x in range(W) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'D'
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Tide leviathan, shape check 2: ' + name, 'SIZE %d 96' % W] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(OUT, 'lev_shape_%s.txt' % name), 'w', newline='\n').write('\n'.join(out) + '\n')

# ---- swim
G = grid(); head(G, 0, -4)
upright(G, [(40, 22, 46), (44, 22, 48), (48, 24, 50), (52, 27, 52), (56, 30, 54), (60, 33, 56), (64, 35, 58), (68, 36, 59), (72, 36, 59), (76, 35, 58), (80, 33, 56), (84, 31, 54), (87, 30, 53)], 90)
for y, x in [(42, 47), (50, 51), (58, 55), (66, 59), (75, 59), (83, 55)]: put(G, x, y, SIDE_FIN)
t = body(G, [(58, 84, 89), (60, 76, 89), (62, 69, 89), (64, 63, 89), (66, 59, 89), (68, 56, 89), (70, 54, 74), (72, 53, 70), (74, 52, 68), (78, 52, 67), (82, 53, 68), (84, 54, 70),
             (86, 56, 74), (88, 59, 89), (90, 63, 89), (92, 69, 89), (94, 76, 89), (96, 84, 89)], 98)
t.update(body(G, [(100, 86, 89), (101, 81, 89), (102, 77, 89), (104, 74, 89), (106, 72, 84), (108, 72, 83), (110, 72, 84), (112, 74, 89), (114, 77, 89), (115, 81, 89), (116, 86, 89)], 117))
t.update(body(G, [(120, 88, 89), (121, 84, 89), (122, 80, 89), (123, 77, 89), (124, 76, 86), (125, 76, 82), (126, 77, 80)], 127))
fins(G, t, [(64, True), (70, True), (76, True), (82, True), (88, False), (103, False), (107, False), (111, False)])
put(G, 120, 70, ['...N...', '..NNN.N', 'N.NNNNN', 'NNNNNN.', '.NNNN..', '..NN...'])
finish(G, 'swim')

# ---- dive 1: he looks down, the neck a hook; the two loops behind, lower
G = grid(); put(G, 6, 44, HEAD_DOWN)
t = body(G, [(24, 38, 46), (26, 34, 46), (28, 31, 46), (30, 29, 47), (32, 27, 47), (34, 26, 47), (38, 25, 46), (42, 25, 47), (44, 26, 48), (46, 27, 89), (50, 28, 89), (54, 30, 89),
             (58, 33, 89), (60, 37, 89), (62, 42, 89), (64, 50, 89), (65, 60, 89), (66, 72, 89)], 67)
fins(G, t, [(30, True), (37, True), (44, True), (51, True), (57, False)])
for y, x in [(46, 65), (58, 66), (70, 67)]: put(G, x, y, SIDE_FIN)
t = body(G, [(72, 86, 89), (74, 78, 89), (76, 72, 89), (78, 67, 89), (80, 64, 89), (82, 62, 78), (84, 61, 76), (88, 60, 75), (92, 61, 76), (94, 62, 78), (96, 64, 89), (98, 67, 89),
             (100, 72, 89), (102, 78, 89), (104, 86, 89)], 106)
t.update(body(G, [(110, 86, 89), (111, 82, 89), (112, 79, 89), (114, 77, 89), (118, 79, 89), (120, 82, 89), (121, 86, 89)], 122))
fins(G, t, [(78, True), (85, True), (92, True), (98, False), (113, False), (117, False)])
finish(G, 'dive1')

# ---- dive 2: the head goes in, the neck a hoop behind it
G = grid(); put(G, 4, 70, HEAD_DOWN)
t = body(G, [(22, 62, 72), (24, 56, 72), (26, 52, 71), (28, 49, 70), (30, 47, 69), (34, 45, 67), (38, 44, 66), (42, 44, 66), (46, 45, 67), (48, 46, 89), (52, 48, 89), (56, 52, 89),
             (60, 58, 89), (62, 64, 89), (64, 72, 89), (66, 82, 89)], 68)
fins(G, t, [(26, True), (33, True), (40, True), (47, True), (54, True), (60, False)])
t = body(G, [(76, 86, 89), (78, 80, 89), (80, 76, 89), (82, 73, 89), (84, 71, 84), (88, 70, 83), (92, 71, 84), (94, 73, 89), (96, 76, 89), (98, 80, 89), (100, 86, 89)], 102)
t.update(body(G, [(112, 86, 89), (113, 82, 89), (114, 80, 89), (116, 82, 89), (117, 86, 89)], 118))
fins(G, t, [(81, False), (86, True), (92, False), (97, False)])
finish(G, 'dive2')

# ---- dive 3: the hoop rolls forward, frill over the top; the gold crest just at the surface in front of it
G = grid()
put(G, 2, 84, ['....U', '...UU.....U', '...UUU...UU', '..UUUU...UUU', '..UUUUU.UUUU', '.UUUUUU.UUUUU'])
t = body(G, [(14, 84, 89), (16, 76, 89), (18, 70, 89), (20, 65, 89), (22, 61, 89), (24, 58, 89), (26, 56, 89), (28, 54, 72), (30, 53, 70), (32, 52, 68), (36, 51, 67), (40, 51, 67),
             (44, 52, 68), (46, 53, 70), (48, 55, 73), (50, 57, 89), (52, 60, 89), (54, 64, 89), (56, 70, 89), (58, 78, 89), (59, 85, 89)], 60)
fins(G, t, [(18, False), (23, True), (30, True), (37, True), (44, True), (51, False), (55, False)])
t = body(G, [(72, 86, 89), (74, 82, 89), (76, 79, 89), (80, 78, 89), (86, 79, 89), (90, 82, 89), (92, 86, 89)], 94)
t.update(body(G, [(104, 84, 89), (105, 76, 89), (106, 70, 89), (108, 66, 89), (110, 70, 89), (111, 78, 89)], 112))
fins(G, t, [(77, False), (82, False), (87, False)])
finish(G, 'dive3')

# ---- dive 4: the loop sinks; the tail stands straight up, its fin spread
G = grid()
t = body(G, [(20, 86, 89), (22, 81, 89), (24, 78, 89), (28, 76, 89), (36, 76, 89), (44, 78, 89), (48, 81, 89), (50, 86, 89)], 52)
fins(G, t, [(26, False), (32, False), (38, False), (44, False)])
upright(G, [(34, 80, 85), (40, 80, 86), (48, 80, 87), (56, 80, 89), (64, 79, 90), (72, 78, 91), (80, 77, 92), (86, 76, 93)], 90, 3)
put(G, 73, 25, FAN)
finish(G, 'dive4')

# ---- dive 5: the tail slips under; a ring of foam
G = grid()
put(G, 73, 83, FAN[:7])
finish(G, 'dive5')
G2 = [list(l) for l in open(os.path.join(OUT, 'lev_shape_dive5.txt')).read().split('\n') if len(l) == W and l[1:2] != '=']
for y, x, s in [(80, 70, 'RRR'), (80, 94, 'RRR'), (82, 62, 'RRRR'), (82, 102, 'RRRR'), (85, 56, 'RRR'), (85, 109, 'RRR'), (88, 54, 'RR'), (88, 112, 'RR'), (79, 80, 'RRRRRR'),
                (86, 66, 'WW'), (86, 100, 'WW'), (88, 60, 'WWW'), (88, 104, 'WWW')]:
    for i, c in enumerate(s): G2[y][x + i] = c
used = sorted({c for r in G2 for c in r if c != '.'})
open(os.path.join(OUT, 'lev_shape_dive5.txt'), 'w', newline='\n').write('\n'.join(['# Tide leviathan, shape check 2: dive5', 'SIZE %d 96' % W] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G2]) + '\n')

# ---- leap 1: he bursts out chest first, the body still bent in the water behind him; legs tucked back
LEG_BACK = ['JJJJ......', 'JJJJJJ....', '.JJJJJJJ..', '..JJJJJJJJ', '....JJJJJJ', '......J.JJ']
G = grid(); head(G, 20, -12)
put(G, 40, 60, LEG_BACK); put(G, 52, 68, LEG_BACK)
upright(G, [(32, 40, 62), (36, 30, 62), (42, 27, 63), (48, 26, 64), (54, 28, 68), (60, 32, 72), (66, 38, 76), (72, 44, 80), (78, 50, 84), (84, 56, 88), (88, 58, 90)], 90, 12)
for y, x in [(30, 61), (40, 63), (50, 65), (60, 73), (70, 80), (80, 86)]: put(G, x, y, SIDE_FIN)
t = body(G, [(98, 86, 89), (100, 80, 89), (102, 76, 89), (106, 74, 89), (112, 76, 89), (116, 80, 89), (118, 86, 89)], 120)
fins(G, t, [(101, False), (106, False), (111, False)])
finish(G, 'leap1')
print('shapes written')
