"""The Mumbler's ears, fourth design: a pair of tall pointed ears, a bat's or a desert fox's, standing up and a little
back, side by side. ONE typed shape, written as two pictures:
  mumbler_ear_near_2.txt  the near ear. The game draws it IN FRONT of the body, its root on (53,68).
  mumbler_ear_far_2.txt   the far ear: the same shape in shadow (recoloured, not redrawn). Drawn BEHIND the body, root on (41,66).
Each is frame 2 of 3 ("up"): 64x64, root (26,60), 47 px long, 22 wide. The lean (12 px back over its length) is drawn
in, so the game leans both by 0 at rest and only turns them toward a sound.
One clear tip. The front edge is a smooth strong curve with a rim of fur, pale where the light catches it; the back
edge is torn, three deep notches. Inside: dark violet skin, rose where light comes through, darker by the ribs; the
ribs run from the root to the tip and to each point of the back edge, and none sticks out past it. A tuft at the foot.

Typed by hand, for the ear standing straight (row 0 the tip, row 46 the root; columns counted from its middle line):
  LF, RT   for every row, how far it reaches forward (left) and back (right)
  RIBS     for every rib, the column it is on, as runs of rows
  ROSE     runs of skin the light comes through
  LEAN     from which row up it has moved one more pixel back
An outline pass closes the edge."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
ROOT = (26, 60)
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'v': '#6b3e75', 'u': '#966c6c', '4': '#45293f', 'f': '#3e3546'}
LF = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2]
RT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 3, 2, 3, 5, 7, 8, 9, 9, 10, 10, 6, 5, 6, 8, 10, 11, 11, 11, 11, 10, 6, 5, 6, 7, 8, 8, 8, 7, 6, 5, 4, 4, 3, 3, 2]
RIBS = [[(45, 40, 0), (39, 30, -1), (29, 14, -2), (13, 6, -1), (5, 1, 0)],
        [(45, 38, 0), (37, 28, 1), (27, 13, 2), (12, 12, 3), (11, 11, 4), (10, 10, 5)],
        [(45, 42, 0), (41, 38, 1), (37, 33, 2), (32, 28, 3), (27, 24, 4), (23, 23, 5), (22, 22, 6), (21, 21, 7), (20, 20, 8), (19, 19, 9)],
        [(45, 43, 1), (42, 40, 2), (39, 37, 3), (36, 35, 4), (34, 33, 5), (32, 32, 6), (31, 31, 7), (30, 30, 8), (29, 29, 9), (28, 28, 10), (27, 27, 11)],
        [(44, 42, 2), (41, 40, 3), (39, 39, 4), (38, 38, 5), (37, 37, 6), (36, 36, 7)]]
ROSE = [(12, -4, 2), (13, -5, 3), (14, -5, 2), (15, -6, 3), (16, -6, 3), (17, -6, 3), (18, -7, 3), (19, -7, 3), (20, -7, 3), (21, -8, 4), (22, -8, 4), (23, -8, 4), (24, -8, 4),
        (25, -8, 4), (26, -8, 4), (27, -8, 3), (28, -8, 3), (29, -7, 3), (30, -7, 2), (31, -6, 2), (32, -6, 2),
        (17, 4, 3), (18, 4, 4), (19, 4, 4), (20, 5, 2), (26, 6, 3), (27, 6, 4), (28, 5, 4), (29, 5, 3), (30, 5, 2), (36, 5, 1), (37, 4, 1)]
LEAN = [(46, 0), (43, 1), (39, 2), (35, 3), (31, 4), (27, 5), (23, 6), (19, 7), (15, 8), (11, 9), (7, 10), (3, 11), (0, 12)]
TUFT = ['56 22 p m', '57 21 P m d m', '58 21 p m d d m', '59 22 m d m d k', '60 22 m d d k d k', '61 23 d m d k k', '62 24 d k k']
FAR = {'P': 'p', 'p': 'm', 'm': 'd', 'd': 'k', 'k': 'f', 'v': '4', 'u': 'v', '4': 'f', 'f': 'f', 'O': 'O'}      # the far ear is the same ear in shadow
def ear(name, head, recolour=None):
    L = [['.'] * W for _ in range(H)]
    rib = {}
    for r in RIBS:
        for hi, lo, x in r:
            for i in range(lo, hi + 1): rib.setdefault(i, set()).add(x)
    rose = {(i, x + k) for i, x, n in ROSE for k in range(n)}
    for i in range(47):
        sh = [v for a, v in LEAN if a >= i][-1]; y = ROOT[1] - 46 + i
        for x in range(-LF[i], RT[i] + 1):
            k = x + LF[i]; rs = rib.get(i, set())
            if i >= 41: c = 'p' if k == 0 else 'k' if x >= RT[i] - 1 else 'd'
            elif k == 0: c = 'P' if i < 18 else 'p'
            elif k == 1 and RT[i] + LF[i] >= 3: c = 'd'
            elif x in rs: c = 'k'
            elif x == RT[i] or x - 1 in rs or x + 1 in rs: c = '4'
            else: c = 'u' if (i, x) in rose else 'v'
            L[y][ROOT[0] + sh + x] = c
    for line in TUFT:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for ch in p[2:]: L[y][x] = ch; x += 1
    filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
    for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        L[y][x] = 'O'
    if recolour: L = [[recolour.get(c, c) for c in r] for r in L]
    used = sorted({c for r in L for c in r if c != '.'})
    out = ['# ' + head, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(name, sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
ear('mumbler_ear_near_2.txt', "The Mumbler's near ear, frame 2 'up' (64x64, root (26,60), 47 px long, its lean drawn in). Drawn in front of the body, root on (53,68).")
ear('mumbler_ear_far_2.txt', "The Mumbler's far ear, frame 2 'up': the near ear in shadow (64x64, root (26,60)). Drawn behind the body, root on (41,66).", FAR)
