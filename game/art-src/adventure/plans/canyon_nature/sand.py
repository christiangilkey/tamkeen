# The sand pits: sand_pit (6 frames of 64 x 64), sand_pit_small (6 of 48 x 48), sand_pit_pull (4 of 16 x 16).
# The spiral is typed once, as the north-east quarter of the funnel: one digit a pixel, the digit saying how far round
# its groove that pixel is (0 to 5), E the eye. The other three quarters are the same plan turned by exact quarter
# turns, and the turning is tone cycling: each frame every digit takes the next tone, so four grooves wind round and
# down into the eye and the sixth frame leads back to the first. Nothing is rotated or smoothed by the computer.
from kit import Cell
from rocks import ROCK
# row by row from the centre line up to the lip, each row from the centre outwards
SPIRAL = '''
EEEEE00055554443332222111000
EEEEE11000555444333222111100
EEEEE21100055544433322211100
EEEE322110055544433322211100
EEE4332111005554443332221110
E054332211005554443332221110
0554432211000555443332221110
0554432211100555444333221111
554433222110055544433322211
554433322110005554443332221
544433221110055544433322211
55443332211100555444333222
44433222111005554443332221
4433322211000555444333222
4333222111000555444333222
333322211100055544433322
33322211100055544433322
33322111100055544433322
2222211100055554443332
222211100005554443332
22111110005555444333
2111110000555444433
111100000555444433
1110000055554443
110000055554444
0000055555444
000055555544
00055555'''
# tone for each step round a groove: the dark cut, the bright lip after it, the sand falling back into shade
TONES = [3, 8, 7, 7, 6, 4]
# the pit's outer lip, a low ring of drier sand: row, first and last column (typed, so it wanders)
LIP = '''
1 27 37
2 22 41
3 19 44
4 17 47
5 16 48
6 14 49
7 13 50
8 11 52
9 10 53
10 10 54
11 8 55
12 7 56
13 7 57
14 7 56
15 5 58
16 4 58
17 4 59
18 3 60
19 3 60
20 3 60
21 3 60
22 1 61
23 1 61
24 2 62
25 1 62
26 1 62
27 1 61
28 1 62
29 0 62
30 1 63
31 1 63
32 0 63
33 0 62
34 1 62
35 1 63
36 2 62
37 2 62
38 1 62
39 1 61
40 3 60
41 2 62
42 3 61
43 2 60
44 3 60
45 4 59
46 4 59
47 6 58
48 5 58
49 6 57
50 7 56
51 8 55
52 8 55
53 9 53
54 11 53
55 12 51
56 13 51
57 14 49
58 15 48
59 17 47
60 19 45
61 22 42
62 26 38'''
# the far (north-west) slope falls away from the light: row, last column in shade; the near one catches it: row, first
SHADE = '5 40|7 39|9 36|11 33|13 30|15 28|17 25|19 23|21 21|23 19|25 17|27 15|29 14|31 12|33 11|35 10|37 9|39 8|41 7|43 5'
LIGHT = '22 57|25 54|28 52|31 51|34 50|37 48|40 46|43 43|46 40|49 36|52 32|55 27|58 21'
# deeper in, the sand is in shadow: rows out from the centre, how many columns each side, one and two tones down
DEEP_1 = [11, 11, 11, 11, 10, 10, 9, 8, 7, 5, 3]
DEEP_2 = [7, 7, 7, 6, 6, 4, 2]
# loose grains, each track six steps long, one step a frame, winding in with the grooves (also turned to all four sides)
GRAINS = [([(33, 5), (28, 7), (24, 10), (21, 14), (20, 18), (21, 22)], 0), ([(46, 11), (41, 9), (36, 10), (31, 13), (28, 17), (27, 21)], 3),
          ([(52, 20), (49, 16), (45, 14), (40, 14), (36, 17), (34, 21)], 1)]
FLECKS = [(24, 3, 8), (40, 4, 6), (13, 9, 8), (51, 10, 6), (6, 17, 6), (59, 20, 7), (2, 27, 8), (62, 29, 5), (1, 36, 6), (61, 40, 8), (4, 45, 7),
          (57, 48, 5), (11, 54, 6), (50, 55, 7), (21, 60, 8), (33, 62, 6), (43, 60, 5), (30, 2, 6), (17, 5, 6), (55, 14, 5)]
# the sand's grain, typed as a 16 x 16 patch: + a grain a tone lighter, - a tone darker (clumps of one to three)
GRAIN = '''
..-....+....--..
.--..+.....-....
.....++..-....+.
..+.......--....
....-..+......-.
-...--....+..--.
......-..++.....
.+.......+...-..
..--..+.....--..
...-......-.....
+......-....++..
++..-..--.....-.
.....--....+....
..+....+..-...-.
.....-.....--...
-..++....+.....+'''.strip().splitlines()
# where the lip has slumped and the slope runs out through it: (x, y) and how many pixels to the right
SLUMP = [(20, 2, 3), (36, 1, 2), (45, 4, 3), (10, 11, 2), (54, 14, 3), (2, 23, 2), (3, 24, 2), (60, 26, 2), (0, 33, 2), (1, 34, 3), (59, 38, 3),
         (3, 43, 2), (5, 46, 3), (56, 49, 2), (9, 53, 3), (47, 56, 3), (16, 58, 3), (29, 61, 4), (40, 60, 3)]
# sand blown past the lip: x, y, tone
BLOWN = [(25, 1, 6), (44, 2, 6), (45, 2, 7), (15, 5, 6), (52, 6, 6), (53, 7, 6), (8, 10, 6), (57, 12, 6), (58, 11, 7), (3, 16, 6), (61, 18, 6), (0, 25, 6),
         (63, 24, 6), (63, 27, 7), (0, 38, 6), (63, 40, 6), (1, 43, 7), (62, 44, 6), (3, 49, 6), (60, 50, 6), (6, 53, 7), (57, 54, 6), (12, 58, 6),
         (52, 58, 6), (20, 62, 6), (24, 62, 7), (42, 63, 6), (47, 61, 6), (30, 63, 6)]
def spans(t): return {int(a): int(b) for a, b in (p.split() for p in t.split('|'))}
def near(d, y):          # the last typed row at or above y
    k = [r for r in d if r <= y]; return d[max(k)] if k else None
def pit(frame, cut=None):
    """cut: how far out the slope runs (None: all of it); the small pit is the middle of the same plan."""
    Q = {}
    for j, r in enumerate(SPIRAL.strip().splitlines()):
        for i, ch in enumerate(r):
            a, b = i, j
            for _ in range(4): Q[(32 + a, 31 - b)] = ch; a, b = -1 - b, a
    lip = {int(l.split()[0]): tuple(map(int, l.split()[1:])) for l in LIP.strip().splitlines()}
    sh, li = spans(SHADE), spans(LIGHT); c = Cell(64, 64)
    if cut:                # the small pit: its own lip, typed for 48 x 48 (SMALL_LIP), and the plan cut inside it
        lip = {int(l.split()[0]) + 8: tuple(int(v) + 8 for v in l.split()[1:]) for l in SMALL_LIP.strip().splitlines()}
    for y, (x0, x1) in lip.items():
        for x in range(x0, x1 + 1):
            west, east = x - x0, x1 - x
            up = min((k for k in range(1, 5) if not (y - k in lip and lip[y - k][0] <= x <= lip[y - k][1])), default=9) - 1
            down = min((k for k in range(1, 5) if not (y + k in lip and lip[y + k][0] <= x <= lip[y + k][1])), default=9) - 1
            edge = min(west, east, up, down); lit = min(west, up) <= min(east, down)
            grain = {'+': 1, '-': -1}.get(GRAIN[y % 16][x % 16], 0)
            if edge < 4 or (x, y) not in Q:       # the ring: sunny outside to the north-west, sunny inside to the south-east
                c.p[(x, y)] = ROCK[str(min(8, ([6, 7, 7, 6] if lit else [4, 6, 6, 7])[min(edge, 3)] + grain))]
                continue
            ch = Q[(x, y)]
            if ch == 'E': c.p[(x, y)] = ROCK['0' if abs(x - 31.5) + abs(y - 31.5) < 6 and max(abs(x - 31.5), abs(y - 31.5)) < 4 else '1']; continue
            t = TONES[(int(ch) - frame) % 6]
            s, l = near(sh, y), near(li, y)
            if y < 46 and s is not None and x <= s: t -= 1
            elif l is not None and x >= l: t = min(8, t + 1)
            dy = int(abs(y - 31.5)); dx = int(abs(x - 31.5))
            if dy < len(DEEP_1) and dx < DEEP_1[dy]: t -= 1
            if dy < len(DEEP_2) and dx < DEEP_2[dy]: t -= 1
            c.p[(x, y)] = ROCK[str(max(1, min(8, t + grain)))]
    if not cut:
        for x, y, t in FLECKS + BLOWN: c.p[(x, y)] = ROCK[str(t)]
        for x, y, n in SLUMP:
            for k in range(n): c.p.pop((x + k, y), None)
    for track, off in GRAINS:
        x, y = track[(frame + off) % 6]
        for _ in range(4):
            if (x, y) in c.p and (not cut or lip.get(y, (99, 0))[0] + 4 < x < lip[y][1] - 4): c.p[(x, y)] = ROCK['9']
            x, y = y, 63 - x
    if cut:
        s = Cell(48, 48); s.p = {(x - 8, y - 8): v for (x, y), v in c.p.items()}; return s
    return c
SMALL_LIP = '''
1 19 28
2 16 32
3 13 34
4 12 36
5 10 37
6 9 39
7 8 40
8 7 41
9 6 41
10 5 42
11 4 43
12 4 43
13 3 44
14 3 44
15 2 45
16 2 45
17 1 46
18 1 45
19 1 46
20 0 46
21 1 46
22 1 47
23 0 47
24 0 47
25 1 46
26 1 46
27 0 46
28 1 46
29 1 45
30 2 45
31 2 45
32 3 44
33 2 44
34 3 43
35 4 43
36 5 42
37 5 41
38 6 40
39 8 40
40 9 38
41 10 37
42 12 35
43 14 34
44 16 31
45 20 28'''
# sand sliding toward the eye, which lies to the EAST (right) of the picture; four frames
PULL = ['''
2 10 899
3 9 3332
4 0 889999
5 0 433322
7 6 8889999
8 5 44333222
9 13 899
10 12 3332
11 2 889999
12 1 4333322
13 10 899
14 9 3332''', '''
2 14 89
3 13 333
4 4 8889999
5 3 44333222
7 10 889999
8 9 4333322
9 0 99
10 0 322
11 6 8889999
12 5 44333222
13 14 89
14 13 333''', '''
2 1 899
3 0 3332
4 8 8889999
5 7 44333222
7 14 89
8 13 433
7 0 999
8 0 3222
9 4 899
10 3 3332
11 10 889999
12 9 4333322
13 1 899
14 0 3332''', '''
2 5 899
3 4 3332
4 12 8899
5 11 43333
4 0 99
5 0 322
7 2 8889999
8 1 44333222
9 9 899
10 8 3332
11 14 88
12 13 433
11 0 999
12 0 3222
13 5 899
14 4 3332''']
def pull(t):
    def build(): c = Cell(16, 16); c.rows(t, ROCK); return c
    return build
PIECES = dict(sand_pit=((64, 64), [lambda f=f: pit(f) for f in range(6)]), sand_pit_small=((48, 48), [lambda f=f: pit(f, 20) for f in range(6)]),
              sand_pit_pull=((16, 16), [pull(t) for t in PULL]))
