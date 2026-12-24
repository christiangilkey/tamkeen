# Checks a half plan: edge gaps (a coloured pixel touching empty space, 4-neighbours) and 2x2 clumps of one colour.
import sys
rows = {}
for line in open(sys.argv[1]):
    if line.startswith('#') or not line.strip(): continue
    n, r = line.split(); rows[int(n)] = r
g = {}
for y, r in rows.items():
    for x, ch in enumerate(r):
        if ch != '.': g[(x, y)] = ch; g[(31 - x, y)] = ch
for (x, y), ch in sorted(g.items(), key=lambda k: (k[0][1], k[0][0])):
    if x > 15: continue
    if ch != 'O' and any((x + dx, y + dy) not in g for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): print('gap', y, x, ch)
    if all(g.get(p) == ch for p in ((x + 1, y), (x, y + 1), (x + 1, y + 1))) and ch == 'O': print('clump', y, x, ch)
