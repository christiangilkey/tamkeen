"""Blank Page lying on the floor (156x112, frame 1: eyes open), seen from above as the floor is.
The paper itself is 144x100 at (6,6), the size that counts in the fight; the rest is its shadow.
Folded corner top left, eight ruled lines from 31 px under the paper's top, about 9.3 px apart,
margin 10 px in, a small face at the head. The lines stay empty: the game writes the player's words there.
Resurrect 64 colours nearest the standing picture's (which predates the palette rule). Writes blank_page_flat_1.txt."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 156, 112
PX, PY, PW, PH = 6, 6, 144, 100          # the paper
LEG = {'D': '#2e222f', 'S': '#3e3546', 'O': '#484a77', 'B': '#9babb2', 'A': '#c7dcd0', 'W': '#ffffff',
       'L': '#8fd3ff', 'l': '#4d9be6', 'M': '#ed8099', 'm': '#cf657f', 'E': '#323353'}
G = [['.'] * W for _ in range(H)]

def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            G[y][x] = c

# 1. Shadow on the floor, down and right (light from the top left), then the paper's dark edge,
#    its shaded right and bottom edge, and the paper.
rect(PX + 3, PY + 3, PX + PW + 2, PY + PH + 2, 'S')
rect(PX, PY, PX + PW - 1, PY + PH - 1, 'O')
rect(PX + 1, PY + 1, PX + PW - 2, PY + PH - 2, 'B')
rect(PX + 1, PY + 1, 145, 102, 'A')
for y in range(PY + 1, 103):                 # the shade softens into the paper
    if y % 2 == 0: G[y][145] = 'B'
    if y % 4 == 1: G[y][144] = 'B'

# 2. Ruled lines: 31 px under the paper's top, then every 9.3 px or so; darker where the edge is shaded.
LINES = [37, 46, 56, 65, 74, 83, 93, 102]
for y in LINES:
    for x in range(PX + 1, PX + PW - 1):
        G[y][x] = 'l' if G[y][x] == 'B' else 'L'
# The margin, 10 px in.
for y in range(PY + 1, PY + PH - 1):
    G[y][PX + 10] = 'm' if G[y][PX + 10] == 'B' else 'M'

# 3. Worn edge: little nicks where the edge has worn in.
NICKS = [(40, 'top'), (41, 'top'), (97, 'top'), (60, 'left'), (61, 'left'), (88, 'left'),
         (70, 'bottom'), (71, 'bottom'), (72, 'bottom'), (120, 'bottom'), (50, 'right'), (79, 'right')]
for p, side in NICKS:
    if side == 'top':    G[PY][p] = '.';            G[PY + 1][p] = 'O'
    if side == 'bottom': G[PY + PH - 1][p] = 'S';   G[PY + PH - 2][p] = 'O'
    if side == 'left':   G[p][PX] = '.';            G[p][PX + 1] = 'O'
    if side == 'right':  G[p][PX + PW - 1] = 'S';   G[p][PX + PW - 2] = 'O'

# 4. Folded corner: the corner is turned over onto the page (the floor shows where it was).
F = 13                                       # how far the fold reaches along each edge
for y in range(PY, PY + F + 1):
    for x in range(PX, PX + F + 1):
        s = (x - PX) + (y - PY)
        if s < F:
            G[y][x] = '.'
        elif s == F or x == PX + F or y == PY + F:
            G[y][x] = 'O'                    # the crease and the flap's edges
        elif s == F + 1:
            G[y][x] = 'W'                    # the crease catches the light
        else:
            G[y][x] = 'B'                    # the back of the paper
for y in range(PY + 3, PY + 3 + F):         # the shadow follows the cut corner
    for x in range(PX + 3, PX + 3 + F):
        if (x - PX - 3) + (y - PY - 3) < F and G[y][x] == 'S':
            G[y][x] = '.'
for i in range(1, F + 1):                    # the flap's little shadow on the page
    if G[PY + i][PX + F + 1] in 'AM': G[PY + i][PX + F + 1] = 'B'
    if G[PY + F + 1][PX + i] in 'AM': G[PY + F + 1][PX + i] = 'B'

# 5. A few paper fibres.
for x, y, c in [(52, 12, 'W'), (53, 12, 'W'), (118, 30, 'W'), (35, 70, 'W'), (100, 88, 'W'),
                (130, 52, 'B'), (27, 33, 'B'), (88, 61, 'B'), (60, 97, 'W'), (140, 15, 'W')]:
    if G[y][x] == 'A': G[y][x] = c

# 6. The face, small, at the head of the page (above the first line).
EYE = ['.DDDD.',
       'DWWEED',
       'DWEEED',
       'DEEEED',
       'DEEEED',
       '.DDDD.']
for ex in (68, 84):
    for i, row in enumerate(EYE):
        for j, c in enumerate(row):
            if c != '.': G[17 + i][ex + j] = c
for x in range(74, 84):
    G[28][x] = 'D'
G[27][73] = 'D'; G[27][84] = 'D'             # a little lift at the ends: calm, not hurt

used = sorted({c for r in G for c in r if c != '.'})
out = ['# Blank Page flat 1 (156x112, seen from above; paper 144x100 at 6,6): eyes open, lines left empty for the words',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
open(os.path.join(HERE, 'blank_page_flat_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('blank_page_flat_1.txt', sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
