"""Ifrit flaring up (112x112, 6 pictures, shown once, 150 ms each): the flame he guarded leaps up, fire runs back over
his shoulders and he stands. His body sits 8 px in and 16 px down in the bigger frame (feet line row 106, middle x 56),
so the flames have room to overshoot. Faces the player, as his other strips.

Made the way his put-out pictures were: each picture starts from one of his own finished pictures (the put-out loop,
the change, his fall run backwards, his idle); the flames, the arm that carries the flame and the crown are typed here.
The little flame is seen the whole way, in the hand that ends raised in his idle picture:
  1  the put-out crouch (ifrit_out_1): the spark stands up into a tall flame on his palm; the smoke is still there
  2  the crouch with the hands apart (ifrit_change_3): the ash on his shoulders glows red and small flames catch
  3  picture 4 of his fall: he pushes up; shoulder flames low, orange and red. NEW ARM: the hanging arm is gone,
     the arm is bent double and the closed fist holds the flame at belly height
  4  picture 2 of his fall: nearly upright, flames back to full colour. NEW ARM: the same bent arm 19 px higher,
     fist at chest height, the flame half as big again
  5  his idle picture 1 (hand raised), white-hot, with the punch: ONE connected crown of fire from shoulder to
     shoulder, tongues 14 to 20 px above the shoulders, white-hot at the roots; it is painted only on empty pixels,
     so his horns and head stand dark inside it. The crown's top edge is typed as one height a column (CROWN).
  6  his idle picture 1, so the loop that follows joins without a jump
Writes ifrit_flare_up_1.txt to _6.txt."""
import os
import sys
if '--old' not in sys.argv: sys.exit('Superseded 2026-12-25 by ifrit_kneel_plan.py (one knee for all his strips): pictures 1 to 4; ifrit_flare_up_5.txt and _6.txt stay as this file wrote them. Not run.')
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

def p112(G, x, y, s):
    """Paint a typed row at (x, y) of the 112 px picture."""
    for i, c in enumerate(s):
        if c not in ' .': G[y][x + i] = c
def outline(G):
    f = lambda x, y: 0 <= x < W and 0 <= y < H and G[y][x] != '.'
    for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'

import sys
sys.path.insert(0, HERE)
import ifrit_limbs                                                              # his own legs in the pictures that start from his fall
_tube, _leg = ifrit_limbs.make(96, 96)
FEET = ifrit_limbs.own_feet()
CATCH = ['.4.', '454', '464', '353']                                             # a small flame that has just caught
# The arm that carries the flame (his left, on the right of the picture), bent double: the upper arm of the fall
# picture stays, the forearm comes back up beside it, the closed fist on top (knuckles up, thumb across).
# Typed for picture 3 in 112 px coordinates; picture 4 uses it 19 px higher and 1 px to the left.
ARM = [(72, 85, 'OOOOO'), (73, 84, 'OGLGLGO'), (74, 83, 'OGLGOGOgO'), (75, 83, 'OGGGOgOgkO'), (76, 83, 'OGLLLGggkO'), (77, 83, 'OGGGGgggkO'), (78, 83, 'OOGgggkkO'),
       (79, 82, 'OOGLggkkO'), (80, 82, 'OGLLggkkO'), (81, 82, 'OGLgggkkO'), (82, 82, 'OGLgggkkO'), (83, 82, 'OGLgggkkO'), (84, 82, 'OGGgggkkO'), (85, 82, 'OGGgggkkO'),
       (86, 82, 'gGGgggkkO'), (87, 73, 'OGGgggkkkgGgggkkkO'), (88, 73, 'OGGgggkkkkkkkkkkO'), (89, 74, 'OGgggkkkkkkkkkO'), (90, 75, 'OOgkkkkkkkkOO'), (91, 77, 'OOOOOOOOO')]
FIST_FLAME = [(62, 87, '4'), (63, 86, '454'), (64, 86, '464'), (65, 85, '45654'), (66, 85, '46764'), (67, 84, '4567654'), (68, 84, '4677764'), (69, 84, '5677765'),
              (70, 85, '56765'), (71, 85, '56665')]
CHEST_FLAME = [(38, 85, '4'), (39, 85, '454'), (40, 85, '454'), (41, 84, '45654'), (42, 84, '45654'), (43, 83, '4566654'), (44, 83, '4567654'), (45, 82, '456777654'),
               (46, 82, '456777654'), (47, 81, '45677777654'), (48, 81, '45677777654'), (49, 81, '45677777654'), (50, 82, '567777765'), (51, 82, '566777665'),
               (52, 83, '5666665')]
# The crown of picture 5: the row where the fire's top edge is, for every column x 13 to 77 of his own 96 px picture
# (negative = above his picture, in the bigger frame's headroom). Nine tongues, no two the same.
CROWN = [14, 11, 8, 5, 3, 4, 7, 9, 6, 2, -1, -3, -2, 1, 5, 8, 6, 3, 0, -2, -4, -3, 0, 4, 7, 5, 2, 0, -1, 1, 4, 6, 4, 1, -2, -5, -4, -1, 3, 6, 4, 1, -2, -3, -1,
         3, 7, 5, 2, 0, -2, -1, 2, 6, 8, 5, 3, 4, 6, 5, 7, 10, 12, 14, 16]
SPARKS = [(27, -6), (40, -9), (62, -8), (74, -2), (13, 4), (20, -4), (33, -10), (52, -11), (67, -7), (45, -12), (57, -9), (9, 10)]

for n in range(1, 7):
    B = {1: lambda: from_plan('ifrit_out_1.txt'), 2: lambda: from_plan('ifrit_change_3.txt'), 3: lambda: from_game('faint', 3),
         4: lambda: from_game('faint', 1), 5: lambda: from_game('idle', 0), 6: lambda: from_game('idle', 0)}[n]()
    if n in (3, 4):                                                             # the spark he dropped when he fell: he is holding it
        for y in range(86, 96):
            for x in range(67, 93): B[y][x] = '.'
        ifrit_limbs.crouch(B, _leg, FEET, 3 if n == 3 else 1)
    if n == 2:                                                                  # the ash on the shoulders glows; the embers brighten
        for y in range(50, 59):
            for x in list(range(17, 41)) + list(range(56, 80)):
                B[y][x] = {'H': 'q', '1': '4', '3': '5', '4': '5'}.get(B[y][x], B[y][x])
    if n == 3:                                                                  # flames low: one step down, no ash
        for y in range(96):
            for x in range(96): B[y][x] = {'7': '5', '6': '4', '5': '4', '4': '3', '3': 'q'}.get(B[y][x], B[y][x])
    if n == 5:                                                                  # white-hot at the roots
        for y in range(12, 29):
            for x in range(77): B[y][x] = {'3': '4', '4': '5', '5': '6', '6': '7'}.get(B[y][x], B[y][x])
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
    if n in (3, 4):                                                             # the new arm: fist with the flame, belly height, then chest height
        dx, dy = (0, 0) if n == 3 else (-1, -19)
        for y in range(87 + dy, 111 + (dy if n == 3 else -11)):
            for x in range((73 if n == 3 else 71), 93): G[y][x] = '.'
        for y, x, row in ARM: p112(G, x + dx, y + dy, row)
        for y, x, row in (FIST_FLAME if n == 3 else CHEST_FLAME): p112(G, x, y, row)
        outline(G)
    if n == 5:                                                                  # the punch: one connected crown of fire
        FIRE, BODY = set('34567'), set('OkgGabBewvhHLfrq1?')
        for i, top in enumerate(CROWN):
            x = 13 + i
            for y in range(top, 23 if 17 <= x <= 73 else 19):
                if G[y + OY][x + OX] == '.':
                    d = y - top
                    G[y + OY][x + OX] = '3' if d < 1 else '4' if d < 4 else '5' if d < 8 else '6' if d < 12 else '7'
        for y in range(OY - 6, OY + 28):                                         # the dark lines that ran round his old shoulder flames melt into the crown
            for x in range(OX + 12, OX + 78):
                if G[y][x] == 'O':
                    nb = [G[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                    if any(c in FIRE for c in nb) and not any(c in BODY - {'O'} for c in nb) and '.' not in nb: G[y][x] = '6'
        outline(G)
        for x, y in SPARKS: put(G, x, y, '5' if (x + y) % 2 else '6', True)
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Ifrit flaring up, %d of 6 (112x112, feet line row 106, middle x 56)' % n, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, 'ifrit_flare_up_%d.txt' % n), 'w', newline='\n').write('\n'.join(out) + '\n')
    print('ifrit_flare_up_%d.txt' % n, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
