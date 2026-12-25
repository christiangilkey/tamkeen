# Cibola's trees: canyon_tree (a cottonwood, two looks), canyon_tree_small, twisted_tree (two looks). Typed by hand:
# leaf clumps (digits = tones), where each clump sits, the dark leaves behind them and each trunk, row by row.
from kit import Cell
import canyon_tree as one
from canyon_tree import LEAF, BARK, CLUMPS
def back(c, text, key='0', pal=LEAF):
    for ln in text.strip().splitlines():
        y, a, b = map(int, ln.split())
        for x in range(a, b + 1): c.p[(x, y)] = pal[key]
def shade(c, rows):       # the crown's shade on the wood under it, one bark tone down
    down = {BARK['r']: BARK['q'], BARK['q']: BARK['o'], BARK['o']: BARK['m'], BARK['m']: BARK['j'], BARK['l']: BARK['j']}
    for q in c.p:
        if q[1] in rows: c.p[q] = down.get(c.p[q], c.p[q])
def tree(w, h, trunk, shaded, dark, place, clumps, leaves, shadow, pal=LEAF, bare=None):
    def build():
        c = Cell(w, h); c.rows(trunk, BARK); shade(c, shaded)
        back(c, dark, pal=pal)
        for n, x, y, step in place: c.stamp(clumps[n], pal, x, y, step)
        for x, y, t in leaves: c.p[(x, y)] = pal[t]
        if bare: c.rows(bare, BARK)
        c.outline(); c.shadow(shadow)
        return c
    return build

# ---- the cottonwood's second look: it leans, one low bough reaches out to the west, the crown sits to the east
TREE_2_TRUNK = '''
24 32 oj
25 32 oj
26 31 omj
27 31 omj
28 30 qomj
29 30 qomj
30 29 qoomj
31 28 rqoomj
32 28 rqoqmj
33 8 oom
33 27 rqqooml
34 8 qoom
34 27 rqoqoml
35 9 rqqoom
35 26 rqqoqoml
36 11 mqqqoomm
36 26 rqjqqoml
37 14 mmqqqqoom
37 25 rqqoqqoml
38 18 mmqqqqqqrqqjqooml
39 21 mjmoqqqoqqjoqml
40 24 jmoqoqqoqoml
41 25 mqoqqjqoml
42 24 rqqjqqoqml
43 24 rqqoqqjoml
44 23 rqjqoqqoml
45 23 rqqqojqoml
46 23 qrqoqjqoml
47 22 rqqoqqqoml
48 22 rqjqqoqoml
49 22 rqoqjqqoml
50 21 rrqqojqoml
51 21 rqqoqqqoml
52 21 rjqqoqjoml
53 21 rqoqqojoml
54 21 rqqqoqqooml
55 20 rrqjqqoqoml
56 20 rqqojqqojooml
57 19 rrqqoqqjqooml
58 18 rrqoqqoqqjoooml
59 17 rrqo.oqqjqo..oooml
60 16 qqo...oqqo.....oom'''
TREE_2_BACK = '''
2 24 34
3 19 38
4 17 41
5 15 43
6 14 44
7 12 45
8 12 45
9 13 45
10 11 44
11 10 45
12 10 46
13 11 46
14 11 46
15 13 46
16 13 45
17 12 46
18 12 46
19 13 46
20 14 45
21 15 44
22 16 44
23 17 43
24 19 42
25 21 28
25 33 41
26 35 39
22 3 9
23 2 12
24 1 14
25 1 15
26 1 16
27 1 16
28 2 16
29 1 15
30 2 14
31 3 13
32 5 10'''
TREE_2_PLACE = [('round', 31, 3, -1), ('small', 36, 11, -2), ('small', 16, 4, 0), ('big', 20, 1, 0), ('low', 11, 9, 0),
                ('wide', 27, 13, -1), ('low', 29, 19, -2), ('low', 13, 16, -1), ('big', 19, 9, 0), ('small', 33, 9, -1),
                ('small', 24, 18, -1), ('low', 2, 25, -1), ('small', 4, 22, 0)]
TREE_2_LEAVES = [(25, 3, '7'), (18, 6, '6'), (23, 11, '7'), (14, 11, '6'), (7, 23, '6'), (36, 5, '6'), (38, 15, '6'),
                 (11, 9, '4'), (46, 9, '2'), (43, 25, '1')]

# ---- the young one: a slim trunk that splits high, three loose tiers of small bright leaves
SMALL_CLUMPS = dict(
 a='''
...5565..
.45665543
455655443
555554433
.44554332
..3443321
...322...''', b='''
..4565...
.4565544.
456555443
55554433.
.4443332.
..3322...''', c='''
...45544...
.4556554433
45555544333
.4445443322
..33433221.
....2221...''')
SMALL_BACK = '''
2 13 19
3 11 21
4 10 23
5 10 24
6 9 24
7 8 23
8 7 24
9 7 25
10 6 26
11 6 26
12 7 25
13 6 24
14 5 25
15 4 27
16 4 28
17 4 28
18 5 28
19 5 27
20 6 27
21 8 26
22 9 14
22 18 25
23 19 23'''
SMALL_PLACE = [('b', 17, 4, -1), ('a', 11, 2, 0), ('c', 16, 9, -1), ('b', 7, 7, 0), ('c', 18, 15, -2), ('c', 4, 14, 0),
               ('a', 12, 10, 0), ('b', 12, 17, -1)]
SMALL_LEAVES = [(15, 3, '7'), (9, 8, '6'), (16, 11, '7'), (7, 15, '6'), (22, 10, '6'), (3, 16, '3'), (29, 17, '1'), (25, 7, '2')]
SMALL_TRUNK = '''
21 12 om
22 13 om
23 13 qom
23 19 om
24 14 qom
24 18 qom
25 14 qomqom
26 15 rqqom
27 15 rqoml
28 15 rqjol
29 15 qqoml
30 15 rqoml
31 15 rjqol
32 14 rqqoml
33 14 rqoqml
34 14 rqqjml
35 14 qrjoml
36 14 rqqoml
37 14 rqoqml
38 14 rjqoml
39 14 rqqoml
40 14 rqqjml
41 13 rrqqoml
42 13 rqjqooml
43 12 rrqoqjoml
44 11 rqo.oqo.oml
45 10 qo..oqo..om'''

# ---- the twisted evergreen: a corkscrew grey trunk, dark tufts, half its limbs bare
PINE = dict(zip('01234567', ['#313638', '#165a4c', '#374e4a', '#547e64', '#547e64', '#92a984', '#b2ba90', '#c7dcd0']))
GREY = dict(h='#c7dcd0', r='#b2ba90', q='#ab947a', o='#966c6c', m='#694f62', l='#625565', j='#3e3546')
TUFTS = dict(
 a='''
..56.665...
.5665566553
56554554332
45543443321
.443.322211
..32221.1..''', b='''
..566.5..
456655542
.55543431
34433221.
..221.1..''', c='''
.55.6655.54..
4566555455433.
55544454332321
.4433332221.1.
...322.111....''')
TW_1_WOOD = '''
12 22 oj
13 21 omj
14 14 mj
14 20 qoj
15 14 omj
15 19 qomj
16 15 qomjrqomj
17 16 qqoqqomj
18 17 rqqoomj
19 17 rqoqmj
20 16 rqoqmj
21 15 rqqomj
22 14 rqoqmj
23 13 rqqoomj
24 13 rqoqomj
24 24 om
25 13 qrqqoomj
25 23 qom
26 14 qrqoqomjom
27 15 qqrqqomj
28 16 qoqrqomj
29 18 oqqqomj
30 19 rqqoml
31 19 rqoqml
32 18 rqqooml
33 17 rqqoqml
34 16 rqjqooml
35 15 rqqoqoml
36 14 rrqqjoml
37 13 rqqoqooml
38 13 rqoqqjoml
39 12 rqqjqqooml
40 12 rqoqqoqoml
41 12 qrqqojqooml
42 11 rrqoqqoqjoml
43 10 rrqo.oqqoo.ooml
44 9 rqo...oqo....oom
45 8 qo....oqo.....om'''
# the bare side: dead limbs reaching west, drawn over the crown
TW_1_BARE = '''
10 4 r
11 5 r
11 2 q
12 3 q
12 5 q
13 4 qq
13 9 r
14 5 qo
14 9 q
15 6 qo
15 8 qo
16 7 qqom
17 8 rqoom
18 10 rqqoom
19 12 rqqoomm
20 14 rqqo
26 8 r
27 9 qo
28 10 qqom
27 13 q
28 14 q
29 12 rqqoo
30 14 qqqoo
31 16 qqo'''
TW_1_BACK = '''
2 16 24
3 14 27
4 13 28
5 13 30
6 12 30
7 13 30
8 14 30
9 15 30
10 16 30
11 18 30
12 19 29
13 21 27
19 25 29
20 23 30
21 23 30
22 23 30
23 24 28'''
TW_1_PLACE = [('b', 21, 8, -1), ('a', 13, 1, 0), ('b', 13, 6, 0), ('a', 19, 4, 0), ('b', 22, 18, 0)]
TW_1_LEAVES = [(20, 1, '4'), (12, 5, '4'), (28, 3, '3')]
TW_2_WOOD = '''
17 7 mj
18 7 oomj
19 8 omj
20 9 qomj
21 10 rqomj
22 11 rqoomj
23 12 rqqoomj
24 14 rqqoomj
25 15 rqoqomj
26 16 rqoqomj
27 16 rqqjomj
28 16 rqoqomj
29 15 rqqoomj
30 14 rqqoomj
31 13 rqqoomj
32 12 rqqoomj
33 12 rqoqomj
34 12 rqqjoml
35 12 qrqqooml
36 13 qrqoqoml
37 13 rqqoqjoml
38 13 rqjqoqoml
39 12 rrqqoqoml
40 12 rqoqqjooml
41 11 rqqjqqooml
42 10 rrqqoqqooml
43 9 rrqo.oqjo.ooml
44 8 rqo..oqqo...oom
45 7 qo...oqo.....om'''
TW_2_BARE = '''
9 25 r
10 25 q
11 24 qo
11 28 r
12 24 o
12 27 q
13 23 qo
13 26 qo
14 23 qomqo
15 22 qqqom
16 22 qqom
17 21 rqom
18 20 rqom
19 20 qqom
20 19 rqom
21 18 rqom
22 17 rqom
23 17 rqm
26 27 r
27 26 qo
28 24 qqo
29 21 rqqom
30 19 rqom'''
TW_2_BACK = '''
5 6 14
6 4 16
7 3 18
8 2 19
9 1 19
10 1 20
11 1 20
12 1 20
13 2 20
14 2 19
15 3 18
16 4 17
17 6 14'''
TW_2_PLACE = [('b', 11, 11, -1), ('a', 5, 4, 0), ('b', 12, 7, 0), ('c', 1, 9, 0)]
TW_2_LEAVES = [(9, 4, '4'), (20, 8, '3'), (6, 16, '2')]
def look(d):
    return d
BIG_SHADOW = [(58, 14, 40), (59, 10, 43), (60, 8, 45), (61, 8, 45), (62, 11, 42), (63, 17, 36)]
LOW_SHADOW = [(43, 8, 27), (44, 6, 29), (45, 5, 30), (46, 6, 30), (47, 10, 26)]
PIECES = dict(
    canyon_tree=((48, 64), [one.build, tree(48, 64, TREE_2_TRUNK, range(20, 38), TREE_2_BACK, TREE_2_PLACE, CLUMPS, TREE_2_LEAVES, BIG_SHADOW)]),
    canyon_tree_small=((32, 48), [tree(32, 48, SMALL_TRUNK, range(20, 27), SMALL_BACK, SMALL_PLACE, SMALL_CLUMPS, SMALL_LEAVES, LOW_SHADOW)]),
    twisted_tree=((32, 48), [
        tree(32, 48, TW_1_WOOD, range(11, 17), TW_1_BACK, TW_1_PLACE, TUFTS, TW_1_LEAVES, LOW_SHADOW, PINE, TW_1_BARE),
        tree(32, 48, TW_2_WOOD, range(16, 21), TW_2_BACK, TW_2_PLACE, TUFTS, TW_2_LEAVES, LOW_SHADOW, PINE, TW_2_BARE)]))
