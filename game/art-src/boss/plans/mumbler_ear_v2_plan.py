"""The Mumbler's ear, second design, frame 2 of 3 ("up"; 48x56, root the middle of the bottom (24,53), pointing
straight up, 34 px long). A ragged bat's ear: wide, notched at the edge, ribbed, dark blue-violet outside and dusty
tan inside (no pink). One ear for both sides, so it is even about x=24 but for its notches. The game sets it on the
body at (26,36) and (38,36), leans it and swaps the frame.
Typed by hand: EAR every row as y: (left, right); NOTCH the bites out of its edge; the tan inside and its ribs as
typed runs. An outline pass closes the edge. Writes mumbler_ear_v2_2.txt (folded and wide come after the yes)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 48, 56
LEG = {'O': '#2e222f', 'k': '#323353', 'd': '#484a77', 'm': '#7f708a', 'p': '#9babb2', 't': '#ab947a', 'u': '#966c6c', 'c': '#4c3e24', 'n': '#625565'}
L = [['.'] * W for _ in range(H)]
EAR = {19: (24, 24), 20: (23, 25), 21: (23, 25), 22: (22, 26), 23: (21, 27), 24: (20, 28), 25: (19, 29), 26: (18, 30), 27: (17, 31), 28: (16, 32),
       29: (15, 33), 30: (14, 34), 31: (14, 34), 32: (13, 35), 33: (13, 35), 34: (12, 36), 35: (12, 36), 36: (12, 36), 37: (13, 35), 38: (13, 35),
       39: (14, 34), 40: (14, 34), 41: (15, 33), 42: (15, 33), 43: (16, 32), 44: (17, 31), 45: (17, 31), 46: (18, 30), 47: (19, 29), 48: (20, 28),
       49: (20, 28), 50: (21, 27), 51: (22, 26), 52: (22, 26), 53: (22, 26)}
for y, (l, r) in EAR.items():
    for x in range(l, r + 1):
        e = min(x - l, r - x)                                                   # the rim is fur; the inside is skin
        L[y][x] = ('p' if x - l == 0 else 'k' if r - x <= 1 else 'm' if x - l == 1 else 'd') if e <= 2 or y <= 24 or y >= 50 else ('t' if x < 24 else 'u')
def rows(lines):
    for line in lines:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for tok in p[2:]:
            ch, n = (tok.split('*') + ['1'])[:2]
            for _ in range(int(n)):
                if ch == '_': L[y][x] = '.'
                elif ch != '.': L[y][x] = ch
                x += 1
rows(['27 17 _ _', '28 16 _ _ _', '29 15 _ _', '31 33 _ _', '32 32 _ _ _ _', '33 34 _ _', '36 12 _ _', '37 13 _ _ _', '38 13 _', '41 32 _ _', '42 31 _ _ _',   # NOTCH
      '43 32 _',
      # three ribs fanning from the root, and the folds between them
      '24 24 n', '26 24 n', '28 24 n', '30 24 n', '32 24 n', '34 24 n', '36 24 n', '38 24 n', '40 24 n', '42 24 n',
      '28 19 n', '30 19 n', '32 18 n', '34 18 n', '36 18 n', '38 19 n', '40 20 n', '42 21 n', '44 22 n',
      '28 29 n', '30 29 n', '32 30 n', '34 30 n', '36 30 n', '38 29 n', '40 28 n', '42 27 n', '44 26 n',
      '31 21 u', '33 21 u', '35 21 u', '37 21 u', '31 27 c', '33 27 c', '35 27 c', '37 27 c',
      # the deep of the ear at its foot: a broad dark wedge
      '43 21 c*7', '44 20 c*8', '45 20 c*8', '46 21 c*7', '47 21 c*6', '48 22 c*5', '49 22 c*4',
      '23 22 p*2', '24 20 p*2', '27 19 p', '29 17 p', '33 15 p'])
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler ear, second design, frame 2 "up" (48x56, root (24,53), points up, 34 px).', 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_ear_v2_2.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_ear_v2_2.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
