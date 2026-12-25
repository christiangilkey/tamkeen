"""The Mumbler's ears, third design: ragged fans. TWO pictures, because the two ears are not alike:
  mumbler_ear_a_2.txt  turned toward us: a wide fan, five long ribs. It goes on the hind root (51,44), leaning right.
  mumbler_ear_b_2.txt  seen half from the side: a narrow fan, four ribs, its front edge folded over so the dark
                       furry outside shows as a strip. It goes on the front root (38,42), leaning left.
Each is frame 2 of 3 ("up"): 64x64, root the middle of the bottom (32,60), pointing straight up, 40 px long.
A narrow stalk at the head opens into a fan. Long clean ribs run from the root to the edge; thin skin between them,
dusty tan (no pink), darker next to the ribs and toward the root; the edge is torn, with a deep notch between each
pair of rib tips, so the tips stand bare. No dots. A tuft of hair at the foot, to overlap the skull.

Typed by hand: RIBS for every rib the column it is on, row by row from row 49 up to its tip; SKIN for every row the
runs of skin (left, right); the stalk, the fold and the tuft as typed runs. An outline pass closes the edge."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 't': '#ab947a', 'u': '#966c6c', 'c': '#694f62', 'f': '#3e3546'}
def ear(name, head, ribs, skin, extra, lit):
    L = [['.'] * W for _ in range(H)]
    ribx = {}                                                   # row -> the columns that hold a rib
    for r in ribs:
        for i, x in enumerate(r): ribx.setdefault(49 - i, []).append(x)
    for y, runs in skin.items():
        for l, r in runs:
            for x in range(l, r + 1):
                near = min(abs(x - rx) for rx in ribx.get(y, [99]))
                L[y][x] = 'c' if y >= 45 else 'u' if near <= 1 or y >= 41 else 't'
    for y in range(20, 50):                                     # the torn edge: skin with nothing above it is a shade darker
        for x in range(W):
            if L[y][x] == 't' and L[y - 1][x] == '.': L[y][x] = 'u'
    for n, r in enumerate(ribs):
        for i, x in enumerate(r):
            y = 49 - i
            L[y][x] = ('P' if i == len(r) - 1 else 'p' if i >= len(r) - 4 else 'm') if n in lit else ('m' if i >= len(r) - 2 else 'd')
    for line in extra:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for tok in p[2:]:
            ch, k = (tok.split('*') + ['1'])[:2]
            for _ in range(int(k)):
                if ch == '_': L[y][x] = '.'
                elif ch != '.': L[y][x] = ch
                x += 1
    filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
    for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        L[y][x] = 'O'
    used = sorted({c for r in L for c in r if c != '.'})
    out = ['# ' + head, 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(name, sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')

# the stalk and the tuft at the foot, the same on both ears
FOOT = ['50 30 m d d d k', '51 30 m d d d k', '52 30 m d d k k', '53 30 m d d k', '54 30 m d d k', '55 31 m d k', '56 31 m d k', '57 31 m d k', '58 31 m d k',
        '59 31 m d k', '60 31 m d k',
        '53 28 p', '54 28 m m', '55 27 p m d d', '56 26 P m d m', '57 26 p m d d d', '58 27 m d m d', '59 27 m d d k', '60 28 d d k',
        '53 36 m', '54 35 m d', '55 34 d m k', '56 34 d d k k', '57 34 m d k k', '58 34 d k d k', '59 34 d k k', '60 34 k k']

# ---------------------------------------------------------------- A: turned toward us
A_RIBS = [[31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 17, 16, 15, 14],
          [31, 31, 30, 30, 29, 29, 28, 28, 27, 27, 26, 26, 25, 25, 24, 24, 23, 23, 23, 22, 22, 22, 21, 21, 21, 20, 20],
          [32] * 15 + [31] * 15,
          [33, 33, 34, 34, 34, 35, 35, 36, 36, 36, 37, 37, 38, 38, 38, 39, 39, 40, 40, 40, 41, 41, 41, 42, 42, 42],
          [33, 34, 35, 36, 37, 38, 39, 41, 42, 43, 44, 45, 46, 48, 49, 50]]
A_SKIN = {y: [(A_RIBS[0][49 - y], A_RIBS[4][49 - y])] for y in range(34, 50)}             # the whole fan, from the first rib to the last
A_SKIN.update({33: [(14, 45)], 32: [(17, 44)], 31: [(19, 43)], 30: [(21, 42)], 29: [(22, 34), (38, 42)], 28: [(22, 24), (27, 33), (39, 41)],
               27: [(21, 22), (28, 32), (40, 41)], 26: [(29, 31), (41, 42)], 25: [(30, 31)]})
ear('mumbler_ear_a_2.txt', "The Mumbler's ear A, turned toward us, frame 2 'up' (64x64, root (32,60), 40 px long)", A_RIBS, A_SKIN,
    FOOT + ['36 15 _', '35 14 _', '40 46 _ _', '41 45 _'], lit=(0, 1, 2))

# ---------------------------------------------------------------- B: half from the side, the front edge folded over
B_RIBS = [[31, 31, 31, 30, 30, 30, 29, 29, 29, 28, 28, 28, 27, 27, 27, 26, 26, 26, 25, 25, 25],
          [32] * 10 + [31] * 10 + [30] * 5 + [29] * 4,
          [33] * 8 + [34] * 8 + [35] * 7 + [36] * 7,
          [33, 34, 34, 35, 35, 36, 36, 37, 37, 37, 38, 38, 39, 39, 39, 40, 40, 41, 41, 41, 42, 42]]
B_SKIN = {y: [(B_RIBS[0][49 - y], B_RIBS[3][49 - y])] for y in range(31, 50)}
B_SKIN.update({30: [(25, 38), (41, 41)], 29: [(25, 25), (27, 37), (42, 42)], 28: [(28, 36)], 27: [(29, 35)], 26: [(30, 31), (34, 36)], 25: [(30, 30), (35, 36)]})
ear('mumbler_ear_b_2.txt', "The Mumbler's ear B, half from the side, its front edge folded over, frame 2 'up' (64x64, root (32,60), 40 px long)", B_RIBS, B_SKIN,
    FOOT + [# the fold: the front edge turned over, showing the dark furry outside
            '30 24 p', '31 24 p', '32 23 p m d', '33 23 p m d', '34 22 p m d d', '35 22 p m d d', '36 22 p m d d k', '37 22 P m d d k', '38 22 p m d d d k',
            '39 23 p m d d k', '40 24 p m d k', '41 24 p m d k k', '42 25 m d d k', '43 25 m d k k', '44 26 m d k k', '45 27 m d k', '46 27 m k k', '47 28 m k', '48 29 k k'], lit=(1, 2))
