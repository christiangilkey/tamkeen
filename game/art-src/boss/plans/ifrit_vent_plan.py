"""The Ifrit's cracked vent (48x48, 4 pictures: ready, ready, boiling, dry; ground line row 44, middle x 24).
It is what the player has to find and use on a phone in the middle of a fight, so the three states differ in OUTLINE:
  ready    a ring of broken stone round a dark hole with a rim of teal light, and a clear column of steam 30 px
           above the rim (a thin jet, two soft puffs, broken bits), typed twice so it wavers
  boiling  water's outline: a thick spout standing out of the hole that breaks at the top and falls over to both
           sides in broken arcs, with gaps between spout and falling water where the stone and the ground show;
           foam at the crown and where it lands, darker water down the shaded side; it spills in one sheet over
           the front lip into a puddle
  dry      no ring: the stones have fallen inward into a low broken heap with a few lit top edges (so it is not
           taken for a hole), and cracks run out over the ground. Quiet on purpose: the game never asks the
           player to find a dry vent (the hub, 2026-12-25)
The rock is the springs' own dark stone (3e3546, 625565, lit edges 7f708a), the colours of the cooled crust tiles.
Typed by hand in the 64 colours."""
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

RING = [  # rows 21 to 45: two tall broken slabs and two short ones behind the hole, a slab each side, a broken front lip of four uneven stones, a chip fallen in front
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
    '...laaakklllOOOOOOOOOOOOOllllllOOOOOOOOaakkkkk',
    '...laaaallaaallOOOOlllOOlaaaaaalllOOOllllakkkk',
    '...aaaaalaaaaaaOlllaaaaOlaaaaaakkkOlllaaaaakkk',
    '....aaaaOaaaakkOlaaaaakkOaaaakkkkOlaaaaaaakkk',
    '....aaakkOaakkkkOaaaakkkOaakkkkkOaaaaaakkkkk',
    '.....akkkOkkkkk.Oaakkkkk.Okkkkk.Oaaaakkkkk',
    '......kkk.kkkk...kkkkkk...kkkk...kkkkkkk',
    '..................kkkk.............kkkk',
    '..........................la',
    '..........................akk']
# cracks, chips and pale grains on the stone (ready and boiling)
STONE = [(25, 13, 'O'), (26, 14, 'O'), (27, 14, 'O'), (28, 15, 'O'), (29, 15, 'O'), (27, 30, 'O'), (28, 30, 'O'), (29, 31, 'O'), (30, 31, 'O'),
         (33, 6, 'O'), (34, 7, 'O'), (35, 7, 'O'), (34, 41, 'O'), (35, 42, 'O'), (36, 42, 'O'), (39, 11, 'O'), (40, 12, 'O'), (38, 28, 'O'), (39, 29, 'O'),
         (40, 29, 'O'), (39, 38, 'O'), (40, 39, 'O'), (30, 8, 'l'), (38, 6, 'l'), (39, 19, 'l'), (39, 37, 'l'), (29, 22, 'k'), (30, 37, 'k'), (33, 40, 'l'),
         (24, 31, 'a'), (23, 13, 'a'), (38, 12, 'k'), (38, 20, 'k')]
UNDERLIGHT = [(31, 15, 'DD'), (31, 18, 'D'), (31, 22, 'DDD'), (31, 29, 'DD'), (31, 32, 'D'), (30, 23, 'D')]   # teal light from the hole on the slabs behind it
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
# boiling: a thick spout standing out of the hole; it breaks at the top and falls over to both sides in broken arcs.
# Typed as pieces a row: the left arc, the spout, the right arc. The two arcs are unequal: the left one leaves the crown higher
# and falls wider; the right one is lower and is already breaking into drops. The lit (left) side is pale, the right dark teal.
BOIL = [(7, 22, 'W..c'), (8, 19, 'c.WW'), (9, 18, 'WW.cWWc..W'), (10, 15, 'c.cWWWcWWWccWW'),
        (11, 12, 'cccWWWWWWWWWWWWWWcc'), (12, 9, 'ccTTccTcWWWWWWWWWWWcTt'), (13, 16, 'TcccWWWWWWcccTTt'),
        (13, 6, 'ccTTTT'),
        (14, 4, 'ccTTT'), (14, 16, 'TcccccWccccTTtt'), (14, 31, 'tt'),
        (15, 3, 'cTTT'), (15, 16, 'TTccccccccTTtd'), (15, 31, 'ttdd'),
        (16, 2, 'cTTT'), (16, 16, 'TTcccccccTTTtd'), (16, 33, 'tdd'),
        (17, 2, 'cTT'), (17, 17, 'TTccccccTTTttd'), (17, 34, 'tdd'),
        (18, 1, 'cTTt'), (18, 17, 'TTccccccTTTttd'), (18, 35, 'td'),
        (19, 1, 'cTT'), (19, 17, 'TTcccccTTTTttd'), (19, 36, 'd'),
        (20, 1, 'cTT'), (20, 17, 'TTcccccTTTtttd'),
        (21, 1, 'cT'), (21, 16, 'TTTccccTTTTtttd'), (21, 36, 'td'),
        (22, 2, 'c'), (22, 16, 'TTTccccTTTTttdd'), (22, 37, 'd'),
        (23, 16, 'TTTcccTTTTTttdd'),
        (24, 1, 'cTt'), (24, 16, 'TTcccTTTTTtttdd'), (24, 37, 't'),
        (25, 1, 'cTT'), (25, 17, 'TTccTTTTTtttdd'), (25, 38, 'd'),
        (26, 2, 'Tt'), (26, 17, 'TTccTTTTTtttdD'),
        (27, 2, 'c'), (27, 17, 'TTccTTTTTttddD'), (27, 38, 't'),
        (28, 16, 'TTTccTTTTtttddD'),
        (29, 2, 'cT'), (29, 16, 'TTTccTTTTtttddD'), (29, 38, 'd'),
        (30, 1, 'WcTW'), (30, 16, 'TTcccTTTTtttddD'), (30, 37, 'WdW'),
        (31, 1, 'WWWWcW'), (31, 15, 'TTTcccTTTTTtttddD'), (31, 36, 'WtWW'),
        (32, 2, 'cWc'), (32, 14, 'tTTWWccWTTTTTtWWtdtd'), (32, 37, 'cW'),
        (33, 12, 'ttTWWWWcccWTTTTWWWtttddd'), (34, 11, 'tttTTcWWWccTTTTTcWWtttttdd'), (35, 11, 'ttttTTTTccTTTTTTTTTtttttdd')]
# the sheet over the front lip and the puddle, as tone and length a row
SHEET = [(36, 10, 't2 T22 t3'), (37, 13, 't1 T5 c2 T6 c2 T2 t1 d2'), (38, 14, 't1 T4 c2 T6 c2 T2 t1 d1'), (39, 14, 't2 T3 c2 T5 c2 T2 t1 d2'),
         (40, 13, 't2 T4 c1 T6 c1 T3 t1 d2'), (41, 12, 'D1 t2 T5 c1 T5 c1 T3 t1 d2 D1'), (42, 10, 'D1 t3 T4 W3 c2 T4 W2 c1 t2 d2 D1'),
         (43, 8, 'D1 t3 T4 c2 W4 c2 T6 t3 d2 D1'), (44, 7, 'D1 t4 T18 t3 d3 D1'), (45, 9, 'D2 t8 T6 t5 d3 D2'), (46, 13, 'D4 t10 D4'), (45, 5, 'D1 t1 D1'), (44, 38, 't1 D1')]
DROPS = [(5, 19, 'c'), (4, 26, 'W'), (6, 30, 'c'), (8, 33, 'cW'), (9, 33, 'Tc'), (10, 10, 'c'), (9, 13, 'W'), (12, 6, 'T'), (11, 39, 't'), (14, 42, 't'), (16, 2, 'c'),
         (20, 2, 'T'), (22, 43, 't'), (23, 9, 'c'), (28, 43, 'd'), (2, 23, 'c'), (26, 2, 'c'), (33, 1, 'W'), (34, 46, 'W'), (23, 36, 't')]
HEAP = [  # rows 33 to 43: the ring fallen inward: tilted stones with lit tops, dark gaps where the hole was
    '..................lll',
    '..........lll....lllla......lll',
    '.........lllla..lllllak....lllla....l',
    '........llllak..lllaakk...llllak...lll',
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
        rows(G, 21, RING); strs(G, STONE)
        if n == 3: strs(G, BOIL); strs(G, [(y, x, run(r)) for y, x, r in SHEET])
        else: strs(G, GLOW); strs(G, UNDERLIGHT)
        outline(G)
        if n == 3: strs(G, DROPS)
        else: strs(G, STEAM[n])
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# Ifrit vent %d of 4 (48x48, ground line row 44, middle x 24): %s' % (n, {1: 'ready', 2: 'ready, the steam wavers', 3: 'boiling', 4: 'dry'}[n]),
           'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, 'ifrit_vent_%d.txt' % n), 'w', newline='\n').write('\n'.join(out) + '\n')
    print('ifrit_vent_%d.txt' % n, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
