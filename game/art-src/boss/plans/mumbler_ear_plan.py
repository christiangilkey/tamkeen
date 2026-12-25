"""The Mumbler's ear, frame 2 of 3 ("up"), NEW design (48x56; the root is the middle of the bottom, (24,53); it
points straight up, 28 px long). Its own layer: the game sets it on twice, at (31,24) and (67,28) of the body,
leans it and swaps the frame. One ear for both sides, so it is even about x=24. A big leaf of an ear: the body's
cold pale skin outside, a rose hollow inside with two ribs and the dark of the ear at its foot.
Typed by hand: EAR is every row as y: (left, right); HOLLOW the rose inside, 'y x tokens'. An outline pass closes
the edge. Writes mumbler_ear_2.txt (frames 1 "folded" and 3 "wide" come after the sample)."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 48, 56
LEG = {'O': '#2e222f', 'h': '#c7dcd0', 'm': '#9babb2', 's': '#7f708a', 'k': '#625565', 'e': '#cf657f', 'r': '#a24b6f',
       'R': '#753c54', 'D': '#45293f'}
L = [['.'] * W for _ in range(H)]
EAR = {25: (24, 24), 26: (23, 25), 27: (23, 25), 28: (22, 26), 29: (22, 26), 30: (21, 27), 31: (21, 27), 32: (20, 28),
       33: (20, 28), 34: (19, 29), 35: (19, 29), 36: (18, 30), 37: (18, 30), 38: (17, 31), 39: (17, 31), 40: (17, 31),
       41: (17, 31), 42: (17, 31), 43: (18, 30), 44: (18, 30), 45: (19, 29), 46: (19, 29), 47: (20, 28), 48: (20, 28),
       49: (21, 27), 50: (21, 27), 51: (22, 26), 52: (22, 26), 53: (22, 26)}
for y, (l, r) in EAR.items():
    for x in range(l, r + 1): L[y][x] = 'h' if x == l else 'k' if x == r else 's' if x == r - 1 else 'm'
HOLLOW = ['29 24 e', '30 23 e r', '31 23 e r R', '32 23 e r R', '33 22 e2 r R', '34 22 e2 r R2', '35 21 e2 r2 R2', '36 21 e2 r2 R2 R',
          '37 20 e3 r2 R3', '38 20 e3 r3 R3', '39 20 e2 R r3 R3', '40 20 e2 r R r2 R D R', '41 20 e2 r2 R r R D2', '42 20 e2 r3 R D3',
          '43 21 e r3 D4', '44 21 e r2 D4', '45 22 r2 D3', '46 22 r D3', '47 23 r D2', '48 23 R D']
for line in HOLLOW:
    p = line.split(); y, x = int(p[0]), int(p[1])
    for ch, n in re.findall(r'([A-Za-z])(\d*)', ''.join(p[2:])):
        for _ in range(int(n or 1)): L[y][x] = ch; x += 1
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler ear, frame 2 "up", new design (48x56, root (24,53), points up).', 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_ear_2.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_ear_2.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
