"""Ifrit put out (96x96, the four looping frames): crouched, shoulders burnt black and smoking,
both hands cupped round one last spark, cross. Starts from picture 5 of his fall (faint.png),
recoloured, with the arms, hands, spark and smoke typed here by hand. Writes ifrit_out_1.txt to _4.txt
(run with a frame number, or with none for all four).
Since 2026-12-25: fuller smoke; one hand carries, the other shelters: a flat open palm held out at the lower chest
with the spark standing on it, and the other hand upright beside the flame; a dark gap at each wrist; his head tilts
a pixel toward the flame and he looks down at it. Frames 2 to 4 are the same picture with the spark, the smoke and the embers typed anew for each.
THE CHANGE, three pictures shown once before the loop (run with c1, c2, c3; writes ifrit_change_1.txt to _3.txt):
  c1  picture 3 of his fall: the steam has hit, every flame one step cooler, the first wisps of smoke
  c2  picture 4 of his fall: lower; flames down to dark red and ash, smoke rolling off the shoulders
  c3  the crouch of the loop: shoulders ash with more embers still red; the palm already out flat with a small spark
      on it, the other hand still on its way up; eyes still up"""
import os, sys
import sys
if '--old' not in sys.argv: sys.exit('Superseded 2026-12-25 by ifrit_kneel_plan.py (one knee for all his strips): all of it. Not run.')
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

# His own legs (the owner, 2026-12-25: in these pictures they had shrunk to stubs with yellow-green blocks for feet).
sys.path.insert(0, HERE)
import ifrit_limbs
_tube, _leg = ifrit_limbs.make(W, H)
FEET = ifrit_limbs.own_feet()
LEGS = set()
if CH in (1, 2): LEGS = ifrit_limbs.crouch(G, _leg, FEET, BASE)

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
    # the flames cool: every flame colour steps down (yellow, gold, orange, red, dark red): in c1 the shoulders burn in two reds, in c2 in dark reds
    COOL = {1: {'7': '5', '6': '4', '5': '3', '4': 'q', '3': 'q'}, 2: {'7': '4', '6': '3', '5': 'q', '4': '1', '3': '1'}}[CH]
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

# 4. Arms: the hanging forearms and claws go; new forearms come in from the elbows.
erase(12, 74, 30, 90)
erase(62, 75, 79, 93)
erase(80, 88, 90, 93)                       # the dropped spark: he holds it now
LEGS = ifrit_limbs.crouch(G, _leg, FEET, BASE)   # his legs, folded under him: knees up beside the belly, the forearms come to rest on them
SNAP = [r[:] for r in G]
# One hand carries, the other shelters (the hub, 2026-12-25): uneven on purpose. The two forearms come in at different heights:
# his right one (left in the picture, lit) low across the belly, the other up toward the chest.
# Typed as columns: x: (top row, bottom row).
# The carrying forearm bends down a little at the elbow and rises to the wrist, so the palm is at the lower chest.
LEFT_FOREARM = {18: (74, 77), 19: (73, 79), 20: (74, 81), 21: (74, 81), 22: (74, 81), 23: (74, 81), 24: (74, 81), 25: (74, 81), 26: (74, 80), 27: (74, 80),
                28: (73, 80), 29: (73, 79), 30: (73, 79), 31: (72, 79), 32: (72, 78), 33: (72, 78), 34: (72, 78), 35: (73, 78), 36: (73, 78)}
RIGHT_FOREARM = {73: (74, 77), 72: (73, 78), 71: (73, 79), 70: (73, 80), 69: (73, 80), 68: (71, 79), 67: (71, 78), 66: (70, 77), 65: (70, 76), 64: (69, 75)}
RISE, SHEL = 5, 2                                                                # the palm and spark were typed 5 rows lower, the sheltering hand 2
UP = (3, 5) if CH == 3 else (0, 0)                                               # c3: the sheltering hand is still on its way up: 3 px out, 5 px down
if CH == 3:
    LOW = lambda x: 0 if x >= 70 else 2 if x >= 67 else 4
    RIGHT_FOREARM = {x: (t + LOW(x), b + LOW(x)) for x, (t, b) in RIGHT_FOREARM.items() if x >= 66}
for cols, lit in ((LEFT_FOREARM, True), (RIGHT_FOREARM, False)):
    arm = {(x, y) for x, (t, b) in cols.items() for y in range(t, b + 1)}
    for x, (t, b) in cols.items():
        for y in range(t, b + 1):
            G[y][x] = (('L' if y - t <= 1 else 'h' if b - y == 0 else 'g' if b - y <= 2 else 'G') if lit
                       else ('G' if y - t == 0 else 'k' if b - y == 0 else 'h' if b - y <= 2 else 'g'))
    for x, y in arm:                                                            # its dark edge, also over the body behind it
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in arm and not (dy == -1 and y == 73 and (x <= 22 or x >= 69)):
                G[y + dy][x + dx] = 'O'

# 5. The hands. The body behind them falls into shadow, so they stand off it.
for y in range(60, 84):
    for x in range(31, 64):
        if (x, y) in LEGS and G[y][x] == SNAP[y][x]: continue                    # his knees are in front of that shadow
        if G[y][x] in 'LG': G[y][x] = 'g'
        elif G[y][x] == 'g': G[y][x] = 'k'
# He looks down at the spark: the lids drop, the glow of each eye sits low. His head tilts a pixel toward the flame.
if not CH:
    put(43, 55, 'OO'); put(43, 56, '45'); put(49, 55, 'OO'); put(49, 56, '54')
    for y in range(52, 64):
        for x in range(57, 40, -1): G[y][x] = G[y][x - 1]
for y in range(73, 79): put(37, y, 'OO')                                         # the dark gap at each wrist
for y in range(69 + UP[1], 77 + UP[1]): put(62 + UP[0], y, 'OO')
# The carrying hand: a flat open palm held out in front of the belly, seen from the side, fingers pointing across his body,
# their ends curling up a little; a thumb's mound. The spark stands on it; the palm under the spark is lit.
PALM = [(76, '               OO '),
        (77, '   OOO        OLLO'),
        (78, 'OOOLLLOLLL56665LGO'),
        (79, 'OLLGGGGGGGGGGGGGgO'),
        (80, 'OGGGGGGGGGGggggggO'),
        (81, ' OgggggggggggggkO '),
        (82, '  OOOOOOOOOOOOOO  ')]
for y, row in PALM:
    assert len(row) == 18, (y, len(row))
    put(38, y - RISE, row)
put(41, 76 - RISE, 'OOO'); put(41, 77 - RISE, 'OLLLO'); put(39, 78 - RISE, 'LL')
# The sheltering hand: upright beside the flame, like a hand round a candle in the wind: a curved palm, four finger ends at the top
# (no two the same height), leaning over the flame; its inner edge is lit orange.
SHELTER = [(63, '   O      '),
           (64, '  OGO O   '),
           (65, ' OOGOGO O '),
           (66, 'O5OGOGOgO '),
           (67, 'O5GGGGGgO '),
           (68, ' O5GGGGggO'),
           (69, ' O5GGGGggO'),
           (70, ' O5GGGGggO'),
           (71, ' O5GGGgggO'),
           (72, ' O5GGGgggO'),
           (73, ' O5GGGgggO'),
           (74, ' O5GGgggkO'),
           (75, '  O5GggkO '),
           (76, '  OGGgkkO '),
           (77, '   OOOOO  ')]
for y, row in SHELTER:
    assert len(row) == 10, (y, len(row))
    put(53 + UP[0], y - SHEL + UP[1], row)
SPARK = {  # the last spark, typed for each frame: tall, small, leaning, low
    1: [(70, 46, '4'), (71, 45, '454'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    2: [(72, 46, '4'), (73, 45, '464'), (74, 44, '46764'), (75, 44, '56765'), (76, 45, '565'), (77, 46, '5')],
    3: [(70, 47, '4'), (71, 46, '45'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    4: [(73, 45, '454'), (74, 44, '46764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
}[FR]
if CH: SPARK = [(72, 46, '4'), (73, 45, '464'), (74, 44, '46764'), (75, 44, '56765'), (76, 45, '565'), (77, 46, '5')]
for y, x, row in SPARK:                                                       # it stands on the palm, 4 px off his middle line toward the fingers
    put(x + 4, y - RISE, row)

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
