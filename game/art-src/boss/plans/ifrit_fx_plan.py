"""The steam that puts the Ifrit out, typed by hand in the 64 colours (96x96, 6 pictures, once; feet line row 90, middle x 48).
It may not hide a warning or the player, so it stays low, light and short-lived.
(His vent is in ifrit_vent_plan.py. The separate smoke strip was dropped on 2026-12-25: the put-out loop already has his smoke.)
Writes ifrit_steam_1.txt to _6.txt."""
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
