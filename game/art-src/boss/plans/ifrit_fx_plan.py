"""The Ifrit's vent, steam and smoke, typed by hand in the 64 colours. Shape first: each piece must read at game size.
Nothing here may hide a warning or the player, so the steam and smoke are light, broken and short-lived: small puffs
with gaps between them, no dark outline, gone in six pictures.

  vent    48x32, 4 pictures: ready (2, loops), boiling, dry. Broken rock round a hole. The three differ in SHAPE:
          ready = the ring and one thin breath of steam; boiling = a dome of glowing water over the rim, drops flying;
          dry = the back stones fallen in, rubble in the hole, a crack through the front, nothing above the ring.
  steam   96x96, 6 pictures, once: a burst at his feet (feet line row 90, middle x 48) that hides them for two
          pictures and rolls outward to both sides, thinning from the middle.
  smoke   48x64, 6 pictures, loops: grey puffs curling up off him in an S, 4 px a picture; the puffs are 24 px
          apart, so picture 6 runs into picture 1.
Puffs are typed shapes put at typed places. Writes ifrit_vent_1..4.txt, ifrit_steam_1..6.txt, ifrit_smoke_1..6.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'k': '#3e3546', 'a': '#625565', 'b': '#966c6c', 'B': '#ab947a',
       'W': '#ffffff', 'w': '#c7dcd0', 'v': '#9babb2', 'H': '#625565',
       'D': '#0b5e65', 't': '#0eaf9b', 'T': '#30e1b9', 'c': '#8ff8e2'}

def grid(w, h): return [['.'] * w for _ in range(h)]
def strs(G, lines, swap=None, only_empty=False):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.' and 0 <= y < len(G) and 0 <= x + i < len(G[0]) and (not only_empty or G[y][x + i] == '.'):
                G[y][x + i] = (swap or {}).get(ch, ch)
def stamp(G, x, y, shape, only_empty=True): strs(G, [(y + j, x, row) for j, row in enumerate(shape)], None, only_empty)
def outline(G):
    w, h = len(G[0]), len(G)
    f = lambda x, y: 0 <= x < w and 0 <= y < h and G[y][x] != '.'
    for x, y in [(x, y) for y in range(h) for x in range(w) if G[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    out = ['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(name, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')

# ---------------------------------------------------------------- the vent
# the ring of broken rock: two slabs at the sides, a lip of four stones in front, the hole between
RING = [(22, 5, 'BBbbbaaBbba'), (22, 32, 'BBbbbaaa'),
        (23, 4, 'BBbbbbaaaOOOOOOOOOOOOOOOOOOOBbbbbaaa'),
        (24, 3, 'BBbbbbaaakOOOOOOOOOOOOOOOOOOOkBbbbaaa'),
        (25, 3, 'BbbbbaaakkkOOOOOOOOOOOOOOOOOkkbbbaaak'),
        (26, 4, 'bbbaaakkBBbkkkkkkkkkkkkkBBbbbaaakkk'),
        (27, 5, 'baaakkBBBbbOBBBBbbbOBBbbaOBBbbbaaakk'),
        (28, 6, 'aakkBbbbaOBBbbbaaOBbbaaOBbbbabaaakk'),
        (29, 9, 'bbaakObbbaaakObaaakObbaakaak'),
        (30, 11, 'aakkkaaakkkkaakkkaakkk')]
# the stones standing behind the hole (they fall in when it runs dry)
BACK = [(19, 9, 'BB'), (19, 20, 'BBb'), (19, 36, 'BB'), (20, 7, 'BBBb'), (20, 19, 'BBbba'), (20, 29, 'BB'), (20, 34, 'BBBb'),
        (21, 6, 'BBBbba'), (21, 14, 'Bb'), (21, 18, 'Bbbaa'), (21, 24, 'Bb'), (21, 28, 'BBbb'), (21, 33, 'BBbbba'),
        (22, 16, 'aaaaaaaaaaaaaaaa')]
# ready: a thin breath of steam, typed twice so it wavers
BREATH = {1: [(22, 22, 'vw'), (21, 22, 'ww'), (20, 23, 'w'), (19, 23, 'wv'), (18, 24, 'w'), (17, 24, 'w'), (16, 23, 'ww'), (15, 23, 'w'), (14, 22, 'w'),
              (13, 22, 'wv'), (12, 21, 'w'), (11, 21, 'w'), (10, 22, 'w'), (9, 22, 'v'), (7, 23, 'v'), (5, 22, 'v')],
          2: [(22, 21, 'wv'), (21, 22, 'w'), (20, 22, 'ww'), (19, 22, 'w'), (18, 23, 'w'), (17, 23, 'wv'), (16, 24, 'w'), (15, 24, 'w'), (14, 23, 'ww'),
              (13, 23, 'w'), (12, 22, 'w'), (11, 22, 'wv'), (10, 21, 'w'), (9, 21, 'v'), (8, 22, 'v'), (6, 22, 'v'), (4, 23, 'v')]}
# boiling: a dome of glowing water bulging over the rim, two bubbles, drops flying, teal light on the stones beside it
DOME = [(13, 21, 'DcD'), (14, 19, 'DTcWcTD'), (15, 17, 'DTccWWWccTD'), (16, 15, 'DTcccWWWWcccTD'), (17, 14, 'DTTcccWWWWWccccTD'),
        (18, 13, 'DtTTccccWWWcccccTtD'), (19, 12, 'DtTTTcccccccccccTTTtD'), (20, 12, 'DtTTTTccccWccccTTTTtD'), (21, 12, 'DttTTTTTcccccTTTTTttD'),
        (22, 12, 'DtttTTTTTTTTTTTTTtttD'), (23, 13, 'ttttTTTTTTTTTTTtttt'), (24, 13, 'tttttttTTTTTttttttt'), (25, 14, 'DttttttttttttttttD'),
        (11, 24, 'cW'), (12, 24, 'Tc'), (9, 17, 'cW'), (10, 17, 'Tc'), (8, 13, 'c'), (6, 28, 'c'), (10, 31, 'T'), (12, 10, 'T'), (4, 21, 'W'), (7, 22, 'c'),
        (23, 11, 'T'), (24, 11, 'T'), (23, 33, 'T'), (26, 12, 'TT'), (26, 28, 'TT')]
# dry: rubble in the hole, a crack through the front lip, low stumps where the back stones stood
RUBBLE = [(21, 7, 'bbbaa'), (21, 29, 'bba'), (21, 34, 'bbbba'), (22, 14, 'ba'), (22, 20, 'bb'),
          (23, 16, 'bba'), (23, 27, 'ba'), (24, 15, 'Bbaak'), (24, 24, 'bba'), (25, 21, 'Bbaak'), (25, 28, 'bak'),
          (26, 19, 'O'), (27, 20, 'O'), (28, 21, 'O'), (28, 22, 'O'), (29, 21, 'O'), (30, 22, 'O')]
DARKER = {'B': 'b', 'b': 'a', 'a': 'k'}
SMALL = ['.vv.', 'vwwv', 'vwvH', '.vH.', '.vv.', '..H.']
for n in (1, 2, 3, 4):
    G = grid(48, 32)
    if n == 4:
        strs(G, RING, DARKER); strs(G, RUBBLE)
    else:
        strs(G, BACK); strs(G, RING)
    outline(G)
    if n in (1, 2): strs(G, BREATH[n])
    if n == 3:
        strs(G, DOME); stamp(G, 31, 1, SMALL); stamp(G, 8, 3, SMALL)
    write(G, 'ifrit_vent_%d.txt' % n, 'Ifrit vent %d of 4 (48x32): %s' % (n, {1: 'ready', 2: 'ready, the breath wavers', 3: 'boiling', 4: 'dry'}[n]))

# ---------------------------------------------------------------- the steam that puts him out
ROLL = ['....wwwww.......', '..wwWWWWWww.....', '.wWWWWWWWWWww...', 'wWWWWWWWWWWWwv..', 'wWWWWWWWWWWwwvv.', '.wwWWWWWwwwvvv..', '..vwwwwwvvvv....', '....vvvv........']
BIGW = ['...wwww....', '..wWWWWw...', '.wWWWWWWw..', 'wWWWWWWWwv.', 'wWWWWWWwwv.', '.wWWWWwwvv.', '..wwwwvvv..', '....vvv....']
PUFFW = ['..www...', '.wWWWw..', 'wWWWWwv.', 'wWWwwv..', '.wwvv...', '...www..', '..wWWwv.', '..wWwv..', '...wv...']
SMALLW = ['.ww.', 'wWWw', 'wWwv', '.wv.']
STEAM = {1: [(40, 82, ROLL), (44, 74, PUFFW), (50, 78, SMALLW)],
         2: [(24, 81, ROLL), (40, 77, ROLL), (56, 81, ROLL), (30, 71, BIGW), (55, 69, BIGW), (44, 66, SMALLW)],
         3: [(11, 82, ROLL), (67, 82, ROLL), (21, 73, BIGW), (64, 71, BIGW), (44, 81, SMALLW), (50, 75, SMALLW), (36, 68, SMALLW)],
         4: [(3, 84, ROLL), (77, 84, ROLL), (14, 72, PUFFW), (72, 70, PUFFW), (30, 79, SMALLW), (61, 81, SMALLW), (46, 70, SMALLW)],
         5: [(6, 74, PUFFW), (80, 72, PUFFW), (1, 86, SMALLW), (89, 86, SMALLW), (20, 67, SMALLW), (70, 63, SMALLW)],
         6: [(4, 69, SMALLW), (85, 67, SMALLW), (18, 61, SMALLW), (74, 59, SMALLW)]}
for n, puffs in STEAM.items():
    G = grid(96, 96)
    for x, y, shape in puffs: stamp(G, x, y, shape)
    write(G, 'ifrit_steam_%d.txt' % n, 'Ifrit steam %d of 6 (96x96, feet line row 90, middle x 48): a burst that rolls outward' % n)

# ---------------------------------------------------------------- the smoke while he is out
PUFF = ['..vvv...', '.vwwwv..', 'vwwwwvH.', 'vwwvvH..', '.vvHH...', '...vvv..', '..vwwvH.', '..vwvH..', '...vH...']
THIN = ['..vv....', '.vwwv...', 'vww.vH..', '.v..H...', '...vv...', '..vw.H..', '...vH...']
WISP = ['.v.', 'vwv', '.v.', '...', '..v', '.vH']
# where the column is at each height (an S), and which shape a puff has there: small and dense low down, then a
# full puff, then thinning, then wisps
XAT = {80: 22, 76: 22, 72: 22, 68: 22, 64: 22, 60: 22, 56: 22, 52: 23, 48: 24, 44: 25, 40: 25, 36: 24, 32: 22, 28: 20, 24: 19, 20: 18,
       16: 18, 12: 19, 8: 21, 4: 23, 0: 24, -4: 25, -8: 25, -12: 25}
def shape_at(y): return SMALL if y >= 52 else PUFF if y >= 28 else THIN if y >= 12 else WISP
for n in range(1, 7):
    G = grid(48, 64)
    for start in (80, 56, 32, 8):                                               # four puffs, 24 px apart, each 4 px higher a picture
        y = start - 4 * (n - 1)
        stamp(G, XAT[y], y, shape_at(y))
    write(G, 'ifrit_smoke_%d.txt' % n, 'Ifrit smoke %d of 6 (48x64, loops): grey puffs curling up' % n)
