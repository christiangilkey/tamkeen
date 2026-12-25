"""Blank Page lying on the floor (156x112, frame 1: eyes open), seen from above as the floor is.
The paper itself is 144x100 at (6,6), the size that counts in the fight; the rest is its shadow.
Folded corner top left, eight ruled lines from 31 px under the paper's top, about 9.3 px apart,
margin 10 px in, its face at the head. The lines stay empty: the game writes the player's words there.

v2 (hub, 2026-12-25): the standing picture's OWN colours (blank_page_idle.png), not Resurrect 64, because in the
fight one picture turns into the other and players already know this boss. A deliberate exception for this boss:
if Blank Page moves to the 64 colours later, both pictures move together. Only the floor shadow is a palette colour.
Same eye shape and flat mouth as the standing picture (no expression, even on its back). The edge wavers by a pixel,
the bottom right corner curls up a little, two tiny dents near the edges. The lines are half a step darker than
the standing picture's (#d9b8ff) so the words sit on something (hub, 2026-12-25); the lines stay clean.
Writes blank_page_flat_1.txt."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 156, 112
PX, PY, PW, PH = 6, 6, 144, 100          # the paper
LEG = {'S': '#3e3546',                   # its shadow on the floor (Resurrect 64)
       'o': '#33366a', 'b': '#7d82b5', 'a': '#c4c8ea', 'W': '#ffffff',   # the standing picture's own colours
       'l': '#bba4ee', 'M': '#ff9ad5', 'e': '#1f2a66', 'D': '#0a0d28'}
G = [['.'] * W for _ in range(H)]

def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            G[y][x] = c

# 1. Shadow on the floor, down and right (light from the top left), then the paper's dark edge,
#    its shaded right and bottom edge, and the paper.
rect(PX + 3, PY + 3, PX + PW + 2, PY + PH + 2, 'S')
rect(PX, PY, PX + PW - 1, PY + PH - 1, 'o')
rect(PX + 1, PY + 1, PX + PW - 2, PY + PH - 2, 'b')
rect(PX + 1, PY + 1, 145, 102, 'a')
for y in range(PY + 1, 103):                 # the shade softens into the paper
    if y % 2 == 0: G[y][145] = 'b'
    if y % 4 == 1: G[y][144] = 'b'

# 2. Ruled lines: 31 px under the paper's top, then every 9.3 px or so; they fade out at the shaded edge.
LINES = [37, 46, 56, 65, 74, 83, 93, 102]
for y in LINES:
    for x in range(PX + 1, PX + PW - 1):
        if G[y][x] == 'a': G[y][x] = 'l'
# The margin, 10 px in, down to where the bottom edge is shaded.
for y in range(PY + 1, 103):
    G[y][PX + 10] = 'M'

# 3. The edge wavers: here and there it sits a pixel further in.
for x0, x1 in [(58, 76), (120, 131)]:              # top
    for x in range(x0, x1 + 1): G[PY][x] = '.'; G[PY + 1][x] = 'o'
for x0, x1 in [(30, 47), (95, 110)]:               # bottom
    for x in range(x0, x1 + 1): G[PY + PH - 1][x] = 'S'; G[PY + PH - 2][x] = 'o'
for y0, y1 in [(26, 34), (66, 72)]:                # left
    for y in range(y0, y1 + 1): G[y][PX] = '.'; G[y][PX + 1] = 'o'
for y0, y1 in [(25, 36), (86, 97)]:                # right
    for y in range(y0, y1 + 1): G[y][PX + PW - 1] = 'S'; G[y][PX + PW - 2] = 'o'
# Little nicks where the edge has worn in.
NICKS = [(40, 'top'), (41, 'top'), (97, 'top'), (60, 'left'), (61, 'left'), (88, 'left'),
         (70, 'bottom'), (71, 'bottom'), (72, 'bottom'), (120, 'bottom'), (50, 'right'), (79, 'right')]
for p, side in NICKS:
    if side == 'top':    G[PY][p] = '.';            G[PY + 1][p] = 'o'
    if side == 'bottom': G[PY + PH - 1][p] = 'S';   G[PY + PH - 2][p] = 'o'
    if side == 'left':   G[p][PX] = '.';            G[p][PX + 1] = 'o'
    if side == 'right':  G[p][PX + PW - 1] = 'S';   G[p][PX + PW - 2] = 'o'

# 4. Folded corner: the corner is turned over onto the page (the floor shows where it was).
F = 13                                       # how far the fold reaches along each edge
for y in range(PY, PY + F + 1):
    for x in range(PX, PX + F + 1):
        s = (x - PX) + (y - PY)
        if s < F:
            G[y][x] = '.'
        elif s == F or x == PX + F or y == PY + F:
            G[y][x] = 'o'                    # the crease and the flap's edges
        elif s == F + 1:
            G[y][x] = 'W'                    # the crease catches the light
        else:
            G[y][x] = 'b'                    # the back of the paper
for y in range(PY + 3, PY + 3 + F):         # the shadow follows the cut corner
    for x in range(PX + 3, PX + 3 + F):
        if (x - PX - 3) + (y - PY - 3) < F and G[y][x] == 'S':
            G[y][x] = '.'
for i in range(1, F + 1):                    # the flap's little shadow on the page
    if G[PY + i][PX + F + 1] in 'aM': G[PY + i][PX + F + 1] = 'b'
    if G[PY + F + 1][PX + i] in 'aM': G[PY + F + 1][PX + i] = 'b'

# 5. The bottom right corner curls up a little: the floor's shadow under it, a lit lip, its underside.
CX, CY = PX + PW - 1, PY + PH - 1
for y in range(CY - 8, CY + 1):
    for x in range(CX - 8, CX + 1):
        s = (CX - x) + (CY - y)
        if s < 4: G[y][x] = 'S'
        elif s == 4: G[y][x] = 'o'
        elif s == 5: G[y][x] = 'W'
        elif s in (6, 7): G[y][x] = 'b'

# 6. A few paper fibres.
for x, y, c in [(52, 12, 'W'), (53, 12, 'W'), (118, 30, 'W'), (35, 70, 'W'), (100, 88, 'W'),
                (130, 52, 'b'), (27, 33, 'b'), (88, 61, 'b'), (60, 97, 'W'), (140, 15, 'W')]:
    if G[y][x] == 'a': G[y][x] = c

# 7. Two tiny dents near the edges: a little pressed mark each, clear of the lines (the hub took the crease out:
#    it read as a line crossing out the player's words).
for x, y, c in [(8, 88, 'W'), (9, 89, 'W'), (10, 90, 'W'), (8, 89, 'b'), (9, 90, 'b'),
                (108, 8, 'W'), (109, 9, 'W'), (110, 10, 'W'), (108, 9, 'b'), (109, 10, 'b')]:
    if G[y][x] == 'a': G[y][x] = c

# 8. The face: the standing picture's own eyes and flat mouth, at the head of the page.
EYE = ['...DDD...',
       '..DeeeD..',
       '.DeeeeeD.',
       'DeWWeeeeD',
       'DeWWeeeeD',
       'DeeeeeeeD',
       'DeeeeeeeD',
       'DeeeeeeeD',
       '.DeeeeeD.',
       '..DeeeD..',
       '...DDD...']
for ex, ey in ((65, 12), (83, 11)):          # as standing: the right eye a pixel higher
    for i, row in enumerate(EYE):
        for j, c in enumerate(row):
            if c != '.': G[ey + i][ex + j] = c
rect(72, 31, 85, 32, 'D')                    # the flat mouth, 14 x 2

used = sorted({c for r in G for c in r if c != '.'})
out = ['# Blank Page flat 1 v2 (156x112, seen from above; paper 144x100 at 6,6): eyes open, lines left empty for the words.',
       "# The standing picture's own colours (deliberate exception to Resurrect 64); the floor shadow S is a palette colour.",
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
open(os.path.join(HERE, 'blank_page_flat_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('blank_page_flat_1.txt', sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
