"""Ifrit put out (96x96, the four looping frames): crouched, shoulders burnt black and smoking,
both hands cupped round one last spark, cross. Starts from picture 5 of his fall (faint.png),
recoloured, with the arms, hands, spark and smoke typed here by hand. Writes ifrit_out_1.txt to _4.txt
(run with a frame number, or with none for all four).
Since the owner's yes of 2026-12-25: bigger cupped hands with a dark edge, held lower and further forward, and
fuller smoke. Frames 2 to 4 are the same picture with the spark, the smoke and the embers typed anew for each."""
import os, sys
if len(sys.argv) < 2:
    import subprocess
    for n in '1234': subprocess.check_call([sys.executable, __file__, n])
    sys.exit()
FR = int(sys.argv[1])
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

src = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/faint.png')).convert('RGBA').crop((4 * 96, 0, 5 * 96, 96))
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

# 1. The fire is out. Shoulder flames go to ash and charcoal, with a few embers left.
for y in range(40, 60):
    for x in range(W):
        if G[y][x] == '3': G[y][x] = 'H'
        elif G[y][x] == 'q': G[y][x] = 'k'
EMBERS = [(24, 54), (30, 53), (19, 56), (64, 53), (70, 55), (58, 52)]
for x, y in EMBERS:
    G[y][x] = '1'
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
LEFT_FOREARM = [  # (y, x, row) elbow out to the left, wrist in at the hands
    (73, 18, 'OGLGGGGLO'),
    (74, 18, 'OGLGGGGGLLO'),
    (75, 18, 'OGGgGGGGGGLLO'),
    (76, 18, 'OGgggGGGGGGGLLO'),
    (77, 18, '.OOhggGGGGGGGGLLO'),
    (78, 18, '...OOhgggGGGGGGGLO'),
    (79, 18, '......OOhgggGGGGGLO'),
    (80, 18, '.........OOhggGGGGO'),
    (81, 18, '............OOhggGGO'),
    (82, 18, '...............OOhhO'),
]
RIGHT_FOREARM = [
    (75, 63, 'OOGGGgghhO'),
    (76, 61, 'OGLGGgggghO'),
    (77, 58, 'OOGLGGGgghhO'),
    (78, 56, 'OGLGGGggghhO'),
    (79, 55, 'OGGGggghhO'),
    (80, 55, 'OGggghhOO'),
    (81, 54, 'OgghhOO'),
    (82, 53, 'OOOO'),
]
for y, x, s in LEFT_FOREARM + RIGHT_FOREARM:
    put(x, y, s)

# 5. The two hands make a bowl, claws up, round the last spark.
HANDS_X = 33
HANDS = [
    (73, '   vO                  Ov   '),
    (74, '  OwO   vO       Ov   OwO   '),
    (75, '  OLGO OwO       OwO OGLO   '),
    (76, ' OLLGGOOLGO     OGLOOGGgO   '),
    (77, ' OLLGGGOLGGO   OGGLOGGGghO  '),
    (78, 'OLLGGGGGGGGOOOOOGGGGGGGgghO '),
    (79, 'OLGGGGGGGGGGGGGGGGGGGGGgghO '),
    (80, 'OLGGGGGGGGGGGGGGGGGGGGgghhO '),
    (81, ' OGGGGGGGGGGGGGGGGGGGgghhO  '),
    (82, '  OGgggggggggggggggghhhhO   '),
    (83, '   OOhhhhhhhhhhhhhhhhOO     '),
    (84, '     OOOOOOOOOOOOOOOO       '),
]
for y, s in HANDS:
    put(HANDS_X, y, s)
SPARK = {  # the last spark, typed for each frame: tall, small, leaning, low
    1: [(70, 46, '4'), (71, 45, '454'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    2: [(72, 46, '4'), (73, 45, '464'), (74, 44, '46764'), (75, 44, '56765'), (76, 45, '565'), (77, 46, '5')],
    3: [(70, 47, '4'), (71, 46, '45'), (72, 45, '464'), (73, 44, '46764'), (74, 43, '4677764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
    4: [(73, 45, '454'), (74, 44, '46764'), (75, 43, '5677765'), (76, 44, '56765'), (77, 45, '565')],
}[FR]
for y, x, s in SPARK:
    put(x, y, s)

# 6. Smoke rolling up off the burnt shoulders: soft puffs, light on top, darker underneath.
PUFF = ['..vvv...',
        '.vwwwv..',
        'vwwwwvH.',
        'vwwvvH..',
        '.vvHH...',
        '...vvv..',
        '..vwwvH.',
        '..vwvH..',
        '...vH...',
        '...vv...',
        '..vH....',
        '..H.....']
SMALL = ['.vv.', 'vwwv', 'vwvH', '.vH.', '.vv.', '..H.']
BIG = ['...vvvv....', '..vwwwwv...', '.vwwwwwwv..', 'vwwwwwwwvH.', 'vwwwwwwvvH.', '.vwwwwvvHH.', '..vvvvHHH..', '....vvv....', '...vwwvH...',
       '...vwvH....', '....vH.....']
SMOKE = {  # where each puff is, frame by frame: it rises 3 px a frame and new wisps start at the shoulders
    1: ((14, 27, BIG), (63, 23, BIG), (17, 39, PUFF), (62, 36, PUFF), (28, 40, SMALL), (71, 40, SMALL), (25, 22, SMALL)),
    2: ((13, 24, BIG), (64, 20, BIG), (17, 36, PUFF), (62, 33, PUFF), (29, 37, SMALL), (72, 37, SMALL), (26, 18, SMALL), (20, 42, SMALL)),
    3: ((14, 21, BIG), (63, 17, BIG), (18, 33, PUFF), (61, 30, PUFF), (28, 34, SMALL), (71, 34, SMALL), (19, 40, SMALL), (67, 41, SMALL)),
    4: ((15, 18, BIG), (62, 14, BIG), (17, 30, PUFF), (62, 27, PUFF), (29, 31, SMALL), (70, 31, SMALL), (20, 37, SMALL), (66, 38, SMALL), (27, 42, SMALL)),
}[FR]
for x, y, shape in SMOKE:
    for i, row in enumerate(shape):
        for j, c in enumerate(row):
            if c != '.' and G[y + i][x + j] == '.':
                G[y + i][x + j] = c

used = sorted({c for r in G for c in r if c != '.'})
out = ['# Ifrit put out %d (96x96, faces the player, feet on row 93): crouched, burnt black, hands cupped round one spark, cross' % FR,
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
open(os.path.join(HERE, 'ifrit_out_%d.txt' % FR), 'w', newline='\n').write('\n'.join(out) + '\n')
print('ifrit_out_%d.txt' % FR, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
