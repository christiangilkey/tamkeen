# Wing-beat poses from the hand-typed B half: each wing column x is carried up (or down) by a hand-typed amount, the
# tips most, the root at the body not at all. Prints the new half as text (to be checked and touched up by hand).
import sys
rows = {}
for line in open('b2_half.txt'):
    if line.startswith('#') or not line.strip(): continue
    n, r = line.split(); rows[int(n)] = r
UP = [4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0]
DOWN = [4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0, 0]
amt = UP if sys.argv[1] == 'up' else DOWN
sign = -1 if sys.argv[1] == 'up' else 1
grid = {}
for y, r in rows.items():
    for x, ch in enumerate(r):
        if ch == '.': continue
        dy = sign * amt[x] if x < 12 else 0
        grid[(x, y + dy)] = ch
ys = [y for _, y in grid]
for y in range(min(ys), max(ys) + 1):
    print('%02d %s' % (y, ''.join(grid.get((x, y), '.') for x in range(16))))
