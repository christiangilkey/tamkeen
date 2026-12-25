"""Ifrit flaring up (112x112, 6 pictures, shown once, 150 ms each): the spark in his palm leaps up, fire runs back over
his shoulders and he stands. His body sits 8 px in and 16 px down in the bigger frame (feet line row 106, middle x 56),
so the flames have room to overshoot. Faces the player, as his other strips.

Made the way his put-out pictures were: each picture starts from one of his own finished pictures (the put-out loop,
the change, his fall run backwards, his idle), with the flames typed here by hand.
  1  the put-out crouch (ifrit_out_1): the spark stands up into a tall flame on his palm; the smoke is still there
  2  the crouch with the hands apart (ifrit_change_3): the ash on his shoulders glows red and small flames catch
  3  picture 4 of his fall: he pushes up; shoulder flames low, orange and red
  4  picture 2 of his fall: nearly upright, flames back to full colour
  5  picture 1 of his fall: upright; the flames overshoot: tall tongues above the shoulders, white-hot at the roots,
     sparks flying. Tongues are painted only on empty pixels, so they stand behind his horns.
  6  his idle picture 1, so the loop that follows joins without a jump
Writes ifrit_flare_up_1.txt to _6.txt."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
W = H = 112
OX, OY = 8, 16
LEG = {}
for l in open(os.path.join(HERE, 'ifrit_v7.txt')):
    l = l.strip()
    if len(l) > 2 and l[1] == '=' and l[2] == '#': LEG.setdefault(l[0], l[2:].lower())
LEG['?'] = '#d5e04b'
REV = {}
for k, v in LEG.items(): REV.setdefault(v, k)

def from_game(name, i):
    src = Image.open(os.path.join(ROOT, 'web/game-art/boss/ifrit/%s.png' % name)).convert('RGBA').crop((i * 96, 0, (i + 1) * 96, 96))
    return [['.' if src.getpixel((x, y))[3] == 0 else REV['#%02x%02x%02x' % src.getpixel((x, y))[:3]] for x in range(96)] for y in range(96)]
def from_plan(name):
    return [list(l.rstrip('\n')) for l in open(os.path.join(HERE, name)) if len(l.rstrip('\n')) == 96 and l[1:2] != '=']

def put(G, x, y, s, only_empty=False):
    """Paint a typed row at (x, y) of his 96 px picture; ' ' and '.' keep what is there."""
    for i, c in enumerate(s):
        if c not in ' .' and 0 <= x + i + OX < W and 0 <= y + OY < H and (not only_empty or G[y + OY][x + i + OX] == '.'):
            G[y + OY][x + i + OX] = c
def stamp(G, x, y, shape, only_empty=False):
    for j, row in enumerate(shape): put(G, x, y + j, row, only_empty)

# typed flames: a tall tongue, a middle one, a small one that has just caught
TONGUE = ['..4..', '..4..', '.454.', '.454.', '45654', '45654', '46764', '46764', '.676.']
MID = ['.4.', '.5.', '454', '464', '565', '.6.']
CATCH = ['.4.', '454', '464', '353']

for n in range(1, 7):
    B = {1: lambda: from_plan('ifrit_out_1.txt'), 2: lambda: from_plan('ifrit_change_3.txt'), 3: lambda: from_game('faint', 3),
         4: lambda: from_game('faint', 1), 5: lambda: from_game('faint', 0), 6: lambda: from_game('idle', 0)}[n]()
    if n in (3, 4):                                                             # the spark he dropped when he fell: he is holding it
        for y in range(88, 96):
            for x in range(68, 96): B[y][x] = '.'
    if n == 2:                                                                  # the ash on the shoulders glows; the embers brighten
        for y in range(50, 59):
            for x in list(range(17, 41)) + list(range(56, 80)):
                B[y][x] = {'H': 'q', '1': '4', '3': '5', '4': '5'}.get(B[y][x], B[y][x])
    if n == 3:                                                                  # flames low: one step down, no ash
        for y in range(96):
            for x in range(96): B[y][x] = {'7': '5', '6': '4', '5': '4', '4': '3', '3': 'q'}.get(B[y][x], B[y][x])
    if n == 5:                                                                  # white-hot at the roots
        for y in range(12, 29):
            for x in range(96): B[y][x] = {'3': '4', '4': '5', '5': '6', '6': '7'}.get(B[y][x], B[y][x])
    G = [['.'] * W for _ in range(H)]
    for y in range(96):
        for x in range(96): G[y + OY][x + OX] = B[y][x]
    if n in (1, 2):                                                             # the spark stands up into a tall flame on his palm
        for y, x, row in [(62, 50, '4'), (63, 49, '454'), (64, 49, '464'), (65, 48, '45654'), (66, 48, '46764'), (67, 47, '4567654'), (68, 47, '4677764'),
                          (69, 47, '5677765'), (70, 47, '5677765'), (71, 48, '56765'), (72, 48, '56665')]:
            put(G, x, y, row)
    if n == 2:                                                                  # small flames catch along the tops of the shoulders
        for x, y in [(21, 48), (26, 47), (31, 48), (36, 49), (58, 49), (63, 48), (68, 47), (73, 49)]: stamp(G, x, y, CATCH)
        for y, x, row in [(60, 50, '4'), (61, 49, '454')]: put(G, x, y, row)     # and the palm's flame is taller still
    if n == 5:                                                                  # the overshoot: tongues above the shoulder flames, sparks above them
        for x, y in [(16, 14), (20, 10), (24, 10), (28, 7), (32, 6), (56, 6), (60, 7), (64, 10), (68, 10), (72, 14)]: stamp(G, x, y, TONGUE, True)
        for x, y in [(36, 10), (53, 10), (12, 18), (76, 18)]: stamp(G, x, y, MID, True)
        for x, y in [(27, 0), (40, -4), (62, -3), (74, 4), (13, 8), (78, 9), (20, 3), (33, -6), (52, -8), (67, -1)]:
            put(G, x, y, '5' if (x + y) % 2 else '6', True)
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Ifrit flaring up, %d of 6 (112x112, feet line row 106, middle x 56)' % n, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, 'ifrit_flare_up_%d.txt' % n), 'w', newline='\n').write('\n'.join(out) + '\n')
    print('ifrit_flare_up_%d.txt' % n, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
