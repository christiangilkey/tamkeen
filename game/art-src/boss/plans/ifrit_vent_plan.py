"""The Ifrit's cracked vent (48x48, 4 pictures: ready, ready, boiling, dry; ground line row 44, middle x 24).
It is what the player has to find and use on a phone in the middle of a fight, so the three states differ in OUTLINE:
  ready    a ring of broken stone round a dark hole with a rim of teal light, and a clear column of steam 30 px
           above the rim, typed twice so it wavers
  boiling  a tall lumpy surge of glowing water standing out of the hole, spilling over the front lip in two
           streams to a puddle, drops flying
  dry      no ring: the stones have fallen inward into a low broken heap, and cracks run out over the ground
The rock is the springs' own dark stone (3e3546, 625565, lit edges 7f708a), not the dusty mauve of the first pass.
Typed by hand in the 64 colours; this is the SHAPE pass: big tones only, no detail yet."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'k': '#3e3546', 'a': '#625565', 'l': '#7f708a',
       'W': '#ffffff', 'w': '#c7dcd0', 'v': '#9babb2',
       'D': '#0b5e65', 'd': '#0b8a8f', 't': '#0eaf9b', 'T': '#30e1b9', 'c': '#8ff8e2'}
W = H = 48
def strs(G, lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.':
                assert 0 <= y < H and 0 <= x + i < W, (y, x, row)
                G[y][x + i] = ch
def rows(G, y0, block):
    for j, row in enumerate(block): strs(G, [(y0 + j, 0, row)])
def outline(G):
    f = lambda x, y: 0 <= x < W and 0 <= y < H and G[y][x] != '.'
    for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'

def run(spec):
    """'c1 W5 T2' -> 'cWWWWWTT': a row typed as tone and length."""
    return ''.join(p[0] * int(p[1:]) for p in spec.split())

RING = [  # rows 21 to 43: two tall broken slabs and two short ones behind the hole, a slab each side, four stones as the front lip
    '.............l',
    '............lla',
    '............llaa..............l',
    '...........llaaak............lll',
    '...........llaaak...l.......llaa',
    '..........lllaaakk.lll......llaak',
    '..........llaaaakk.llaa....lllaakk',
    '........l.llaaaakkllaaak...llaaakk...ll',
    '.......lllllaaakkkllaaak..lllaaakkk.llaa',
    '......llaallaaakkklaaakkk.llaaaakkkllaaak',
    '.....llaaaklaaakkklaaakkkkllaaakkkklaaaakk',
    '....llaaaakkkkOOOOOOOOOOOOOOOOOOOOkklaaaakkk',
    '...llaaaakkkOOOOOOOOOOOOOOOOOOOOOOOOklaaaakkk',
    '...laaaakkkOOOOOOOOOOOOOOOOOOOOOOOOOOkaaaakkkk',
    '...laaakkkkOOOOOOOOOOOOOOOOOOOOOOOOOOkaaakkkkk',
    '...laaakkkllllOOOOOOOOOllllllllOOOOOOOaakkkkkk',
    '...laaaaaaaaaaOlllllllOlaaaaaaaOllllllllllakk',
    '...aaaaaaaaakkOlaaaaaaOaaaaaakkOlaaaaaaaaakkk',
    '....aaaaaakkkkOaaaaaakOaaaakkkkOaaaaaaaakkkk',
    '....aaaakkkkkkOaaaakkkOaakkkkkkOaaaaaakkkkk',
    '.....aakkkkkkk.aakkkkk.kkkkkkkk.aaaakkkkkk',
    '......kkkkkkk...kkkkk..kkkkkkk...kkkkkkk',
    '........kkkk.....kkk....kkkkk.....kkkkk']
GLOW = [(34, 14, 'DDddddddddddddddddDD'), (35, 12, 'DdttTTTTTTccTTTTTTTttdD')]
# the steam, from the hole up: a thin jet, then two soft puffs one above the other, then broken bits. Typed twice: in the
# second picture the puffs are 2 px higher and lean the other way, so the column wavers.
STEAM = {1: [(34, 22, 'wwv'), (33, 22, 'wWv'), (32, 22, 'wWwv'), (31, 23, 'wWv'), (30, 23, 'wwv'), (29, 23, 'wWv'), (28, 22, 'wWwv'), (27, 22, 'wWwv'), (26, 22, 'wWWwv'),
             (25, 20, 'wwWWwwv'), (24, 19, 'wWWWWwwvv'), (23, 18, 'wWWWWWwwwv'), (22, 18, 'wWWWWwwwwvv'), (21, 18, 'wwWWwwwwwv'), (20, 19, 'wwwwwwvvv'), (19, 20, 'vwwwvv'),
             (18, 22, 'wwWwv'), (17, 21, 'wWWWWwwv'), (16, 21, 'wWWWWWwwvv'), (15, 21, 'wWWWWwwwwv'), (14, 22, 'wwWwwwwvv'), (13, 23, 'vwwwvv'),
             (11, 21, 'www'), (10, 20, 'wWWwv'), (9, 20, 'wWwwv'), (8, 21, 'wwv'), (6, 23, 'ww'), (5, 23, 'wv'), (3, 21, 'w'), (7, 26, 'v')],
         2: [(34, 22, 'wwv'), (33, 23, 'wWv'), (32, 23, 'wWv'), (31, 22, 'wWwv'), (30, 22, 'wwv'), (29, 22, 'wWv'), (28, 23, 'wWwv'), (27, 23, 'wWwv'), (26, 23, 'wWWv'),
             (25, 22, 'wWWwv'), (24, 22, 'wWwv'),
             (23, 21, 'wwWWwwv'), (22, 20, 'wWWWWwwvv'), (21, 20, 'wWWWWWwwwv'), (20, 20, 'wWWWWwwwwvv'), (19, 21, 'wwWWwwwwv'), (18, 22, 'wwwwwvvv'), (17, 23, 'vwwvv'),
             (16, 19, 'wwWwv'), (15, 18, 'wWWWWwwv'), (14, 17, 'wWWWWWwwvv'), (13, 17, 'wWWWWwwwwv'), (12, 18, 'wwWwwwwvv'), (11, 19, 'vwwwvv'),
             (9, 23, 'www'), (8, 23, 'wWWwv'), (7, 24, 'wWwv'), (6, 25, 'wv'), (4, 22, 'ww'), (3, 22, 'wv'), (1, 24, 'w'), (5, 19, 'v')]}
# boiling: a lumpy mound of glowing water standing out of the hole (a tall middle surge, a lower swell each side, foam
# on top of each), typed as tone and length a row; it spills in one sheet over the front lip into a puddle.
BOIL = [(12, 21, 'W3 c1'), (13, 19, 'c1 W5 c1 T1'), (14, 18, 'c1 W6 c2 T1'), (15, 17, 'c1 W6 c3 T1 D1'), (16, 17, 'c1 W5 c4 T1 t1 D1'), (17, 16, 'c1 W4 c6 T1 t1 D1'),
        (18, 16, 'c1 W3 c6 T2 t1 D1'), (19, 16, 'T1 c1 W1 c7 T3 t1'), (19, 31, 'W2 c1'), (20, 15, 'T1 c10 T3 t1 c1 W4 c1 T1'), (21, 11, 'W3 c1'),
        (21, 15, 'T1 c9 T4 c1 W4 c2 T1 D1'), (22, 10, 'c1 W4 c1 T1 c8 T4 c1 W3 c3 T1 t1 D1'), (23, 9, 'c1 W5 c2 T1 c6 T5 c6 T2 t1 D1'),
        (24, 9, 'c1 W4 c4 T2 c2 T7 c5 T2 t2 D1'), (25, 8, 'T1 c1 W2 c5 T13 c3 T3 t2 D1'), (26, 8, 'T1 c8 T19 t2 D1'), (27, 8, 'T1 c7 T19 t3 D1'),
        (28, 8, 't1 T1 c4 T20 t4 D1'), (29, 9, 't1 T23 t5 D1'), (30, 9, 't1 T21 t7 D1'), (31, 10, 't2 T19 t7 D1'), (32, 10, 't3 T17 t8 D1'),
        (33, 10, 't4 T16 t8'), (34, 11, 't5 T14 t8'), (35, 11, 't6 T12 t8'),
        (36, 10, 't2 T22 t3'), (37, 13, 't1 T5 c2 T6 c2 T3 t2'), (38, 14, 't1 T4 c2 T6 c2 T3 t1'), (39, 14, 't2 T3 c2 T5 c2 T3 t2'), (40, 13, 't2 T4 c1 T6 c1 T4 t2'),
        (41, 12, 'D1 t2 T5 c1 T5 c1 T4 t2 D1'), (42, 10, 'D1 t3 T16 t4 D1'), (43, 8, 'D1 t3 T6 c4 T8 t5 D1'), (44, 7, 'D1 t4 T18 t6 D1'), (45, 9, 'D2 t8 T6 t8 D2'),
        (46, 13, 'D4 t10 D4'), (45, 5, 'D1 t1 D1'), (44, 38, 't1 D1')]
DROPS = [(9, 16, 'c'), (7, 27, 'c'), (9, 30, 'cW'), (10, 30, 'Tc'), (5, 21, 'W'), (8, 12, 'T'), (12, 34, 'c'), (15, 9, 'cW'), (16, 9, 'Tc'), (16, 38, 'c'), (3, 25, 'c'),
         (19, 41, 'T'), (18, 6, 'c'), (10, 23, 'W')]
HEAP = [  # rows 33 to 43: the ring fallen inward: tilted stones with lit tops, dark gaps where the hole was
    '..................ll',
    '..........ll.....llla.......ll',
    '.........llla...lllaak.....llla.....l',
    '........lllaak..llaaakk...lllaak...lll',
    '.......lllaaakk.llaaakkOOlllaaakk.lllak',
    '......lllaaakkOOlaaakkOOOllaaakkOOllaakk',
    '.....lllaakkllOOOkkkOlllOOkkkOOllllaaakkk',
    '.....llaaaklllakOOOOlllakOOOlllaaakaakkkk',
    '.....laaakkllaakkllOllaakkllOllaakkkkakkk',
    '......akkkkaakkkllaklaakkllaklakkkkkkkkk',
    '.......kkk.kkkkkakkkkkkk.akkkkkkkk..kkk']
# cracks running out over the ground from the heap: (row, x) one pixel each; each gets a pale lip under it so it shows on the dark ground
CRACKS = [(40, 3), (41, 2), (41, 1), (42, 0), (38, 4), (37, 3), (37, 2), (36, 1), (35, 0), (36, 4), (35, 5), (34, 5), (33, 4),
          (39, 42), (38, 43), (38, 44), (37, 45), (36, 46), (36, 47), (37, 42), (36, 42), (35, 41), (34, 41),
          (42, 41), (43, 42), (43, 43), (44, 44), (45, 45), (45, 46), (46, 47), (42, 43), (41, 44), (41, 45),
          (44, 20), (45, 20), (45, 19), (46, 18), (47, 17), (44, 28), (45, 28), (45, 29), (46, 30), (47, 31), (46, 27),
          (31, 24), (30, 25), (29, 25), (28, 26), (27, 26), (29, 23), (28, 22), (27, 21), (26, 27)]
for n in (1, 2, 3, 4):
    G = [['.'] * W for _ in range(H)]
    if n == 4:
        rows(G, 33, HEAP); outline(G)
        strs(G, [(y, x, 'O') for y, x in CRACKS])
        strs(G, [(y + 1, x, 'l' if (x + y) % 3 else 'a') for y, x in CRACKS if y + 1 < H and G[y + 1][x] == '.'])
    else:
        rows(G, 21, RING)
        if n == 3: strs(G, [(y, x, run(r)) for y, x, r in BOIL])
        else: strs(G, GLOW)
        outline(G)
        if n == 3: strs(G, DROPS)
        else: strs(G, STEAM[n])
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Ifrit vent %d of 4 (48x48, ground line row 44, middle x 24): %s' % (n, {1: 'ready', 2: 'ready, the steam wavers', 3: 'boiling', 4: 'dry'}[n]),
           'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, 'ifrit_vent_%d.txt' % n), 'w', newline='\n').write('\n'.join(out) + '\n')
    print('ifrit_vent_%d.txt' % n, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
