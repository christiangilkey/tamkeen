"""The steam that puts the Ifrit out, typed by hand in the 64 colours (96x96, 6 pictures, once; his feet stand on row 93, middle x 48).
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
# One low bank with a scalloped top, not separate balls. It is built from three typed lobes put side by side and
# overlapping at typed places (the back row first, the front row over it, so each lobe's grey underside shows as a
# fold), on a typed base band whose bottom edge is uneven by 2 to 3 px, with gaps where the ground shows (pictures 2 and 3). Lit from the top left: white tops, pale grey (9babb2) underneath.
#   1  it bursts from under him        2, 3  one bank over his feet and shins, wider in 3
#   4  it opens in the middle          5     the two halves roll outward and thin        6  streaks only
def run(spec): return ''.join(q[0] * int(q[1:]) for q in spec.split())
L = ['.....wWWWWw.....', '...wWWWWWWWWw...', '..wWWWWWWWWWWw..', '.wWWWWWWWWWWwwv.', 'wWWWWWWWWWWwwwv.', 'wWWWWWWWWwwwwwvv', 'wWWWWWwwwwwwwwvv', 'wwWWwwwwwwwwwvvv',
     'wwwwwwwwwwwwvvvv', '.wwwwwwwwwvvvvv.', '.vwwwwwvvvvvvv..', '..vvvvvvvvvv....']
M = ['...wWWWw...', '..wWWWWWw..', '.wWWWWWWwv.', 'wWWWWWWwwv.', 'wWWWWwwwwvv', 'wwWwwwwwwvv', 'wwwwwwwvvvv', '.wwwwvvvvv.', '..vvvvvv...']
S = ['..wWw..', '.wWWWw.', 'wWWWwwv', 'wWwwwvv', '.wwvvv.', '..vvv..']
STEAM = {
    1: ([(37, 80, M), (49, 79, M), (45, 73, S), (33, 86, S), (58, 85, S)],
        [(88, 36, 'w24'), (89, 34, 'w26 v2'), (90, 33, 'w20 v10'), (91, 33, 'v30'), (92, 35, 'v26'), (93, 38, 'v8'), (93, 50, 'v9')]),
    2: ([(24, 74, M), (33, 70, L), (47, 69, L), (61, 73, M), (19, 80, M), (27, 78, L), (41, 77, L), (55, 78, L), (68, 80, M), (14, 85, S), (76, 85, S)],
        [(88, 16, 'w62'), (89, 14, 'w58 v8'), (90, 13, 'w44 v24'), (91, 13, 'v22'), (91, 37, 'v25'), (91, 65, 'v16'), (92, 15, 'v20'), (92, 38, 'v24'), (92, 66, 'v12'),
         (93, 18, 'v14'), (93, 41, 'v8'), (93, 52, 'v9'), (93, 68, 'v7')]),
    3: ([(14, 75, M), (24, 71, L), (38, 69, L), (52, 70, L), (66, 73, M), (76, 76, M), (8, 81, M), (16, 79, L), (30, 78, L), (44, 77, L), (58, 78, L), (72, 80, M),
         (82, 84, S), (3, 86, S)],
        [(88, 6, 'w82'), (89, 4, 'w78 v8'), (90, 3, 'w56 v34'), (91, 2, 'v26'), (91, 31, 'v30'), (91, 64, 'v28'), (92, 4, 'v22'), (92, 32, 'v27'), (92, 66, 'v24'),
         (93, 8, 'v14'), (93, 34, 'v10'), (93, 48, 'v9'), (93, 68, 'v8'), (93, 80, 'v7')]),
    4: ([(4, 76, L), (16, 74, L), (0, 82, M), (28, 80, M), (36, 86, S), (66, 75, L), (78, 77, L), (58, 81, M), (85, 83, M), (53, 87, S)],
        [(86, 6, 'w26'), (87, 3, 'w34'), (88, 1, 'w38'), (86, 62, 'w28'), (87, 58, 'w36'), (88, 57, 'w38'),
         (89, 1, 'w38'), (90, 0, 'w30 v10'), (91, 0, 'v42'), (92, 2, 'v34'), (93, 5, 'v22'),
         (89, 57, 'w38'), (90, 56, 'w28 v12'), (91, 55, 'v41'), (92, 58, 'v36'), (93, 66, 'v24'), (88, 44, 'vwwv'), (91, 49, 'vwv')]),
    5: ([(0, 80, M), (9, 82, M), (19, 86, S), (86, 79, M), (77, 82, M), (70, 86, S)],
        [(89, 0, 'w24'), (90, 0, 'w18 v8'), (91, 0, 'v28'), (92, 3, 'v16'), (89, 72, 'w24'), (90, 70, 'w16 v10'), (91, 68, 'v28'), (92, 76, 'v17'),
         (88, 28, 'w1 W3 w2 v1'), (91, 31, 'v1 w3 v1'), (86, 24, 'w2 v1'), (88, 61, 'w1 W3 w2 v1'), (91, 60, 'v1 w3 v1'), (86, 69, 'v1 w2')]),
    6: ([],
        [(86, 0, 'w1 W2 w1 v1'), (89, 2, 'v1 w4 v1'), (91, 0, 'v1 w1 v1'), (84, 8, 'w2'), (88, 12, 'v1 w1'),
         (85, 90, 'w1 W2 w1 v1'), (89, 86, 'v1 w4 v1'), (91, 92, 'v1 w1 v1'), (83, 84, 'w1 v1'), (88, 80, 'w1 v1')])}
for n, (lobes, base) in STEAM.items():
    G = grid(96, 96)
    strs(G, [(y, x, run(r) if ' ' in r or r[1:].isdigit() else r) for y, x, r in base])
    for x, y, shape in lobes: stamp(G, x, y, shape, False)
    write(G, 'ifrit_steam_%d.txt' % n, 'Ifrit steam %d of 6 (96x96, his feet on row 93, middle x 48): one low bank that bursts, opens and rolls outward' % n)
