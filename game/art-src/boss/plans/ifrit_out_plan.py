"""Ifrit put out (96x96, the four looping frames): crouched, shoulders burnt black and smoking,
both hands cupped round one last spark, cross. Starts from picture 5 of his fall (faint.png),
recoloured, with the arms, hands, spark and smoke typed here by hand. Writes ifrit_out_1.txt to _4.txt
(run with a frame number, or with none for all four).
Since 2026-12-25: fuller smoke; the hands held up at the chest: two round cups, a dark gap at each wrist, only the
finger ends showing over the edge, a dark hollow behind the spark; he looks down at it. Frames 2 to 4 are the same picture with the spark, the smoke and the embers typed anew for each.
THE CHANGE, three pictures shown once before the loop (run with c1, c2, c3; writes ifrit_change_1.txt to _3.txt):
  c1  picture 3 of his fall: the steam has hit, every flame one step cooler, the first wisps of smoke
  c2  picture 4 of his fall: lower; flames down to dark red and ash, smoke rolling off the shoulders
  c3  the crouch of the loop: shoulders ash with more embers still red, the forearms in but the hands lower and
      apart, catching a small spark between them; eyes still up"""
import os, sys
if len(sys.argv) < 2:
    import subprocess
    for n in ('1', '2', '3', '4', 'c1', 'c2', 'c3'): subprocess.check_call([sys.executable, __file__, n])
    sys.exit()
CH = int(sys.argv[1][1]) if sys.argv[1][0] == 'c' else 0          # which picture of the change, or 0 for the loop
FR = 2 if CH else int(sys.argv[1])
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
W, H = 96, 96

LEG = {}
for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
    l = l.strip()
    if len(l) > 2 and l[1] == '=' and l[2] == '#':
        LEG.setdefault(l[0], l[2:].lower())
LEG['?'] = '#d5e04b'
REV = {}
for k, v in LEG.items():
    REV.setdefault(v, k)

BASE = {0: 4, 1: 2, 2: 3, 3: 4}[CH]                                # which picture of his fall it starts from
src = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/faint.png')).convert('RGBA').crop((BASE * 96, 0, (BASE + 1) * 96, 96))
G = [['.' if src.getpixel((x, y))[3] == 0 else REV['#%02x%02x%02x' % src.getpixel((x, y))[:3]]
      for x in range(W)] for y in range(H)]

def put(x, y, s):
    """Paint a row: '.' erases, ' ' keeps what is there."""
    for i, c in enumerate(s):
        if c != ' ' and 0 <= x + i < W:
            G[y][x + i] = c

def erase(x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            G[y][x] = '.'

SMALL = ['.vv.', 'vwwv', 'vwvH', '.vH.', '.vv.', '..H.']
PUFF = ['..vvv...', '.vwwwv..', 'vwwwwvH.', 'vwwvvH..', '.vvHH...', '...vvv..', '..vwwvH.', '..vwvH..', '...vH...', '...vv...', '..vH....', '..H.....']
def smoke(puffs):
    for x, y, shape in puffs:
        for i, row in enumerate(shape):
            for j, c in enumerate(row):
                if c != '.' and G[y + i][x + j] == '.': G[y + i][x + j] = c
def write(name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# ' + head, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(name, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
if CH in (1, 2):
    # the flames cool: every flame colour steps down (yellow, gold, orange, red, dark red, ash), once in c1, twice in c2
    COOL = {1: {'7': '6', '6': '5', '5': '4', '4': '3', '3': 'q'}, 2: {'7': '5', '6': '4', '5': '3', '4': 'q', '3': '1'}}[CH]
    for y in range(H):
        for x in range(W):
            G[y][x] = COOL.get(G[y][x], G[y][x])
    if CH == 2:                                                                  # the tips of the shoulder flames are ash already
        for y in range(41, 46):
            for x in range(17, 78):
                if G[y][x] in '1q': G[y][x] = 'H'
    smoke({1: ((18, 24, SMALL), (71, 25, SMALL), (27, 28, SMALL)),
           2: ((16, 27, PUFF), (64, 25, PUFF), (27, 33, SMALL), (72, 34, SMALL), (22, 20, SMALL))}[CH])
    write('ifrit_change_%d.txt' % CH, 'Ifrit, the change to put out, %d of 3 (96x96): the steam has hit, his flames cool and he sinks' % CH)
    sys.exit()

# 1. The fire is out. Shoulder flames go to ash and charcoal, with a few embers left.
for y in range(40, 60):
    for x in range(W):
        if G[y][x] == '3': G[y][x] = 'H'
        elif G[y][x] == 'q': G[y][x] = 'k'
EMBERS = [(24, 54), (30, 53), (19, 56), (64, 53), (70, 55), (58, 52)]
for x, y in EMBERS:
    G[y][x] = '1'
if CH == 3:                                                                      # not all out yet: embers still red
    for x, y, c in [(23, 54, '3'), (27, 53, '4'), (31, 54, '3'), (35, 52, '3'), (60, 53, '3'), (65, 54, '4'), (69, 55, '3'), (72, 56, '3'), (26, 55, '1'), (67, 56, '1')]:
        if G[y][x] != '.': G[y][x] = c
# The glowing cracks in his skin go cold (the mouth keeps its red).
for y in range(58, 90):
    for x in range(W):
        if 42 <= x <= 52 and 59 <= y <= 62:
            continue
        if G[y][x] == '3': G[y][x] = '1'
        elif G[y][x] == 'q' and y < 77: G[y][x] = 'f'

# 2. Cross: brows pulled down to the middle, eyes narrowed to a dull glow.
put(42, 53, 'OO')
put(45, 54, 'O')
put(43, 54, 'OO')
put(43, 55, '54')
put(49, 54, 'OO')
put(48, 54, 'O')
put(50, 53, 'OO')
put(49, 55, '45')

# 3. The tail's flame is gone: a curl of smoke rises where it burned.
erase(8, 64, 16, 84)
for i, row in enumerate(['..vv..', '.vwwv.', 'vwwwvH', '.vwvH.', '..vH..',
                         '..vv..', '.vwH..', '.vH...', '..H...', '..H...']):
    put(9, 73 + i, row)

# 4. Arms: the hanging forearms and claws go; new forearms bend in to meet in front.
erase(12, 74, 30, 90)
erase(62, 75, 79, 93)
erase(80, 88, 90, 93)                       # the dropped spark: he holds it now
# Since the hub's answer of 2026-12-25 the hands are held up at the chest, so the forearms rise from the elbows.
# Typed as columns: x: (top row, bottom row). The left one catches the light; the right one is in shade.
LEFT_FOREARM = {18: (74, 77), 19: (73, 79), 20: (73, 80), 21: (73, 80), 22: (73, 80), 23: (72, 80), 24: (72, 80), 25: (71, 79), 26: (71, 79), 27: (70, 78),
                28: (69, 77), 29: (69, 76), 30: (68, 76), 31: (67, 75), 32: (67, 74)}
RIGHT_FOREARM = {73: (74, 77), 72: (73, 78), 71: (73, 79), 70: (73, 80), 69: (73, 80), 68: (72, 80), 67: (72, 79), 66: (71, 79), 65: (71, 78), 64: (70, 78),
                 63: (70, 77), 62: (69, 76), 61: (69, 76), 60: (68, 75)}
DY = 4 if CH == 3 else 0                                                         # c3: the hands are still low and apart
APART = 2 if CH == 3 else 0
if CH == 3:                                                                      # the inner ends of the forearms hang lower, and stop short of the hands
    LOW = lambda x: 0 if x <= 21 or x >= 70 else 2 if x <= 25 or x >= 66 else 4
    LEFT_FOREARM = {x: (t + LOW(x), b + LOW(x)) for x, (t, b) in LEFT_FOREARM.items() if x <= 30}
    RIGHT_FOREARM = {x: (t + LOW(x), b + LOW(x)) for x, (t, b) in RIGHT_FOREARM.items() if x >= 62}
for cols, lit in ((LEFT_FOREARM, True), (RIGHT_FOREARM, False)):
    arm = {(x, y) for x, (t, b) in cols.items() for y in range(t, b + 1)}
    for x, (t, b) in cols.items():
        for y in range(t, b + 1):
            G[y][x] = (('L' if y - t <= 1 else 'h' if b - y == 0 else 'g' if b - y <= 2 else 'G') if lit
                       else ('G' if y - t == 0 else 'k' if b - y == 0 else 'h' if b - y <= 2 else 'g'))
    for x, y in arm:                                                            # its dark edge, also over the chest behind it
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in arm and not (dy == -1 and y == 73 and (x <= 22 or x >= 69)):
                G[y + dy][x + dx] = 'O'

# 5. The two hands at the chest: two round cups side by side, about 20 px together, one shade darker than the forearms
# so the flame is the brightest thing. Only the finger ends show, over the top edge. A clear dark gap at each wrist,
# between hand and forearm. Behind the spark is a dark hollow; the two inner rims facing it are lit warm.
# The chest behind them falls into shadow, so the hands stand off the body.
for y in range(64 + DY, 81 + DY):
    for x in range(31, 63):
        if G[y][x] in 'LG': G[y][x] = 'g'
        elif G[y][x] == 'g': G[y][x] = 'k'
for y in range(67 + DY, 76 + DY):                                                # the dark gap at each wrist
    put(33 - APART, y, 'OO'); put(58 + APART, y, 'OO')
HANDS_X = 35
HANDS = [
    (65, ' OO OO OO     OO OO OO '),
    (66, 'OLLOLLOLLO   OGGOGGOGGO'),   # three finger ends on each hand, over the edge
    (67, 'OLLOLLOLLO   OGGOGGOGGO'),
    (68, 'OLLLLLLL5fffff5GGGGGGGO'),
    (69, 'OLLGGGGG5OfffO5GGGggggO'),
    (70, 'OLGGGGGGG6OfO6GGGgggggO'),
    (71, 'OLGGGGGGGGGOGGGgggggggO'),   # the two hands meet under the spark
    (72, 'OLGGGGGGGGgOGGggggggggO'),
    (73, 'OGGGGGGGGggOGggggggggkO'),
    (74, 'OGGGGGGGgggOgggggggggkO'),
    (75, ' OGGGGGgggOOOggggggkkO '),
    (76, '  OOgggggO   OggggkOO  '),
    (77, '    OOOOO     OOOOO    '),
]
for y, s_ in HANDS:
    assert len(s_) == 23, (y, len(s_))
    if not CH: put(HANDS_X, y, s_)
    else: put(HANDS_X - APART, y + DY, s_[:11]); put(HANDS_X + 12 + APART, y + DY, s_[12:]); put(HANDS_X + 9, y + DY, 'fffff' if 68 <= y <= 74 else '     ')
# He looks down at it: the lids drop, the glow of each eye sits low and turned in.
if not CH: put(43, 55, 'OO'); put(43, 56, '45'); put(49, 55, 'OO'); put(49, 56, '54')
SPARK = {  # the last spark, typed for each frame: tall, small, leaning, low
    1: [(70, 46, '4'), (71, 45, '454'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    2: [(72, 46, '4'), (73, 45, '464'), (74, 44, '46764'), (75, 44, '56765'), (76, 45, '565'), (77, 46, '5')],
    3: [(70, 47, '4'), (71, 46, '45'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    4: [(73, 45, '454'), (74, 44, '46764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
}[FR]
for y, x, s in SPARK:                                                         # typed when the hands were 6 rows lower
    if CH: put(x, y - 2, s)
    elif y - 6 >= 65: put(x, y - 6, s)

# 6. Smoke rolling up off the burnt shoulders: soft puffs, light on top, darker underneath.
BIG = ['...vvvv....', '..vwwwwv...', '.vwwwwwwv..', 'vwwwwwwwvH.', 'vwwwwwwvvH.', '.vwwwwvvHH.', '..vvvvHHH..', '....vvv....', '...vwwvH...',
       '...vwvH....', '....vH.....']
SMOKE = {  # where each puff is, frame by frame: it rises 3 px a frame and new wisps start at the shoulders
    1: ((14, 27, BIG), (63, 23, BIG), (17, 39, PUFF), (62, 36, PUFF), (28, 40, SMALL), (71, 40, SMALL), (25, 22, SMALL)),
    2: ((13, 24, BIG), (64, 20, BIG), (17, 36, PUFF), (62, 33, PUFF), (29, 37, SMALL), (72, 37, SMALL), (26, 18, SMALL), (20, 42, SMALL)),
    3: ((14, 21, BIG), (63, 17, BIG), (18, 33, PUFF), (61, 30, PUFF), (28, 34, SMALL), (71, 34, SMALL), (19, 40, SMALL), (67, 41, SMALL)),
    4: ((15, 18, BIG), (62, 14, BIG), (17, 30, PUFF), (62, 27, PUFF), (29, 31, SMALL), (70, 31, SMALL), (20, 37, SMALL), (66, 38, SMALL), (27, 42, SMALL)),
}[FR]
if CH: SMOKE = ((16, 36, PUFF), (63, 33, PUFF), (28, 42, SMALL), (70, 42, SMALL), (22, 30, SMALL), (66, 27, SMALL))
smoke(SMOKE)

if CH: write('ifrit_change_3.txt', 'Ifrit, the change to put out, 3 of 3 (96x96): crouched, shoulders ash with red embers, hands low and apart round a small spark')
else: write('ifrit_out_%d.txt' % FR, 'Ifrit put out %d (96x96, faces the player, feet on row 93): crouched, burnt black, hands cupped round one spark, cross' % FR)
