"""Ifrit put out (96x96, frame 1 of the loop): crouched, shoulders burnt black and smoking,
both hands cupped round one last spark, cross. Starts from picture 5 of his fall (faint.png),
recoloured, with the arms, hands, spark and smoke typed here by hand. Writes ifrit_out_1.txt."""
import os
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
HANDS_X = 36
HANDS = [
    (73, '  vO            Ov   '),
    (74, ' OwO            OwO  '),
    (75, ' OLGO          OGLO  '),
    (76, 'OLLGGO        OGGgO  '),
    (77, 'OLGGGGO      OGGgghO '),
    (78, 'OLGGGGGOOOOOOGGGgghO '),
    (79, ' OLGGGGGGGGGGGGgghO  '),
    (80, '  OGGGGGGGGGGgghhO   '),
    (81, '   OOggggggghhhOO    '),
    (82, '     OOOOOOOOOO      '),
]
for y, s in HANDS:
    put(HANDS_X, y, s)
SPARK = [  # its light falls on the insides of the fingers
    (72, 46, '4'),
    (73, 45, '454'),
    (74, 44, '46764'),
    (75, 42, '5 46774 5'),
    (76, 42, '6  565  6'),
    (77, 43, '6  5  6'),
]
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
for x, y, shape in ((17, 34, PUFF), (62, 31, PUFF), (28, 40, SMALL), (71, 38, SMALL)):
    for i, row in enumerate(shape):
        for j, c in enumerate(row):
            if c != '.' and G[y + i][x + j] == '.':
                G[y + i][x + j] = c

used = sorted({c for r in G for c in r if c != '.'})
out = ['# Ifrit put out 1 (96x96, faces the player, feet on row 93): crouched, burnt black, hands cupped round one spark, cross',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
open(os.path.join(HERE, 'ifrit_out_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('ifrit_out_1.txt', sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
