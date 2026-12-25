# canyon_tree: a big cottonwood by the water. A wide crown of leaf clumps with a little yellow in it, on a pale
# furrowed trunk that forks low, so both limbs show under the crown.
# Everything is typed by hand: the leaf clumps (digits = tones), where each one sits, and the trunk row by row.
from kit import Cell
LEAF = dict(zip('01234567', ['#313638', '#165a4c', '#165a4c', '#239063', '#a2a947', '#91db69', '#cddf6c', '#fbff86']))
CLUMPS = dict(
 big='''
.....55666554.....
...455666555544...
..45665566554443..
.4566655655544433.
455566555544544333
4555555445544433322
455455544445433332
.4445544444333322.
.34444334433333221
..3343333322332211
...32233322.2211..
.....22.21........''',
 round='''
.....5566.....
...455666544..
..4566655544..
.45665556554433
.45555554444333
455455544433332
.44445544433322
.34444443333221
..334333332221.
...3322322211..
.....22..1.....''',
 wide='''
......455665544.....
...4556665555444....
..456665566554443...
.45565555555444333..
4455554455444443332.
.445444444433333322.
..3444333443332221..
...333.33322.2211...''',
 small='''
...45665..
.45666544.
4566555443
4555544433
.444444332
.34433322.
..332.21..''',
 low='''
....4455544....
..445565544433.
.4555554444333.
34455444443332.
.3444443333322.
..33343322221..
....22..211....''')
# where the clumps sit, back first: name, x, y, tone step
PLACE = [('round', 29, 3, -1), ('small', 36, 10, -1), ('small', 9, 3, 0), ('big', 15, 1, 0), ('round', 5, 7, 0),
         ('low', 32, 23, -2), ('small', 24, 9, 0), ('wide', 27, 14, -1), ('low', 1, 17, 0), ('low', 3, 24, -1), ('low', 20, 23, -1),
         ('big', 11, 13, 0), ('small', 25, 19, 0)]
# single leaves gone yellow, and sprigs that break the edge: x, y, tone
LEAVES = [(20, 3, '7'), (12, 9, '7'), (9, 12, '6'), (16, 16, '7'), (5, 20, '6'), (34, 6, '6'), (33, 17, '6'), (28, 21, '6')]
SPRIGS = [(1, 16, '4'), (46, 17, '2'), (8, 5, '4'), (42, 5, '3'), (6, 31, '2'), (45, 25, '1'), (17, 32, '1'), (36, 32, '0')]
# the dark leaves behind the clumps: row, first and last column, typed so the edge bumps
BACK = '''
2 18 29
3 14 35
4 11 38
5 10 41
6 9 42
7 8 43
8 6 43
9 5 42
10 5 41
11 4 43
12 5 45
13 5 46
14 6 46
15 8 46
16 6 45
17 4 45
18 2 46
19 1 46
20 1 46
21 1 46
22 2 45
23 4 44
24 3 45
25 2 46
26 2 46
27 2 46
28 3 46
29 4 45
30 5 44
31 6 17
31 21 42
32 7 16
32 23 28
32 32 40
33 10 14
33 34 38'''
BARK = dict(h='#c7dcd0', r='#b2ba90', q='#ab947a', o='#966c6c', m='#694f62', l='#625565', j='#3e3546', k='#45293f')
TRUNK = '''
31 14 omj
32 14 omj
33 15 qomj
34 15 qomj
35 16 qoomj
36 16 rqomj
37 17 rqoomj
38 17 rqqojmj
39 18 rqoqmj
40 18 rqqoqoomj
41 19 rqqoqqooml
42 19 rqjqoqooml
43 19 rqjqqojoml
44 20 rqoqqojoml
45 20 rqqjqqoml
46 20 rrqjqooml
47 20 rqqoqqoml
48 20 rqoqqjoml
49 20 rjqqqjoml
50 20 rjqoqqoml
51 20 rrqqoqoml
52 20 rqqjqqoml
53 20 rqojqojml
54 20 rqqqqojml
55 19 rrqqoqqoml
56 19 rqjqqojooml
57 18 rrqjqoqjoml
58 17 rrqoqqoqooml
59 16 rrqo.oqjqo.ooml
60 15 qqo...oqqo...ooml
31 33 omj
32 32 oomj
33 31 qomj
34 30 qoomj
35 29 qoomj
36 28 qqomj
37 27 qoomj
38 26 qoomj
39 25 qqoomj
40 25 qoomj'''
def build():
    c = Cell(48, 64)
    c.rows(TRUNK, BARK)
    for q in [k for k in c.p if k[1] <= 34]: c.p[q] = {BARK['q']: BARK['o'], BARK['o']: BARK['m'], BARK['m']: BARK['j']}.get(c.p[q], c.p[q])  # the crown's shade
    for ln in BACK.strip().splitlines():
        y, a, b = map(int, ln.split())
        for x in range(a, b + 1): c.p[(x, y)] = LEAF['0']
    for name, px, py, step in PLACE:
        for j, r in enumerate(CLUMPS[name].strip('\n').splitlines()):
            for i, ch in enumerate(r):
                if ch != '.': c.p[(px + i, py + j)] = LEAF[str(max(0, int(ch) + step))]
    for x, y, t in LEAVES + SPRIGS: c.p[(x, y)] = LEAF[t]
    c.outline()
    c.shadow([(58, 14, 40), (59, 10, 43), (60, 8, 45), (61, 8, 45), (62, 11, 42), (63, 17, 36)])
    return c
