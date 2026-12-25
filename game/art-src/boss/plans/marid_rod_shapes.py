"""SHAPE CHECK, not finished art: the Marid's storm rods (Stormwatch tarn). Run: python marid_rod_shapes.py OUT_FOLDER LEVEL_ROD_PLAN
  storm_rod       48 x 64, 4 pictures: ready 1, ready 2 (loops), called 1, called 2. The level's own iron rod stands in the
                  middle (its 16 columns at x 16-31, its ground row on row 63), read unchanged from the level artist's plan
                  thing_iron_rod.txt (branch art-storm-tarn). Typed here: the three sparks out of its ball. READY shows by
                  shape: a crown of three short jagged prongs. CALLED: the three shoot out long and gold, to the frame's edges.
  storm_rod_bent  64 x 32, 4 pictures: falls, lies, lies, comes up. Typed here from scratch: the rod's base at the left
                  (its middle x 12, ground row 31), the pole kinked just above the collar and bent right over to the right,
                  the glass ball dull on the ground. Dead: nothing round it.
Writes marid_shape_<name>.txt into OUT_FOLDER."""
import os, sys
OUT, ROD = sys.argv[1], sys.argv[2]
LEG = {'0': '#2e222f', '1': '#323353', '2': '#484a77', '3': '#625565', '4': '#7f708a', '5': '#9babb2', '6': '#c7dcd0', '7': '#ffffff', '8': '#3e3546', 'm': '#966c6c',
       'b': '#4d65b4', 'B': '#4d9be6', 'C': '#8fd3ff', 'F': '#fbff86', 'Y': '#f9c22b', 'U': '#f79617'}
def write(G, name, head):
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'marid_shape_%s.txt' % name), 'w', newline='\n').write('\n'.join(['# ' + head, 'SIZE %d %d' % (len(G[0]), len(G))] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
def put(G, x, y, shape):
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.' and 0 <= y + j < len(G) and 0 <= x + i < len(G[0]): G[y + j][x + i] = c
# the level's rod, plain (its first picture), without its soft ground shadow
rod = [l.replace(',', '.') for l in open(ROD).read().split('\n')[2:50]]
assert len(rod) == 48 and all(len(r) == 16 for r in rod)

# ---------------------------------------------------------------- the crown: three sparks out of the ball
UP = {1: ['..FF..', '..FF..', '..FFF.', '...FF.', '..FFF.', '.FFF..', '.FF...', '.FFF..', '..FFF.', '..FFF.', '..FF..', '..FF..', '..FF..'],
      2: ['...FF.', '...FF.', '..FFF.', '..FF..', '..FFF.', '...FFF', '....FF', '...FFF', '..FFF.', '..FFF.', '..FF..', '..FF..', '..FF..']}
LEFT = {1: ['FF...........', 'FFF..........', '.FFF.........', '..FFF........', '..FFFF.......', '.FF.FFF......', 'FF...FFFF....', '.......FFF...', '........FFFF.', '.........FFFF'],
        2: ['.FF..........', '.FFF.........', '..FF.........', '..FFFF.......', '....FFF......', '....FFFF.....', '...FF.FFF....', '..FF...FFFF..', '.........FFF.', '..........FFF']}
RIGHT = {1: ['...........FF', '..........FFF', '.........FFF.', '........FFF..', '.......FFF...', '.....FFFF....', '...FFFF......', '.FFFF........', 'FFF..........'],
         2: ['............F', '..........FFF', '.........FFF.', '........FFF..', '......FFFF.FF', '.....FFF..FF.', '...FFFF......', '.FFFF........', 'FFF..........']}
# called: long and gold, forked, reaching the frame's edges
UP_LONG = {1: ['...Y....', '...Y....', '...YY...', '....Y...', '....YY..', '.....Y..', '....YY..', '...YY...', '..YYY...', '..YY..Y.', '..YYY.Y.', '...YYYY.', '...YFY..', '...YFY..',
               '..YFFY..', '..YFY...', '..YFFY..', '...YFY..'],
           2: ['....Y...', '....Y...', '...YY...', '...Y....', '..YY....', '..YY....', '...YY...', '....YY..', '....YYY.', '.Y..YYY.', '.Y.YYY..', '.YYYY...', '..YFY...', '..YFY...',
               '..YFFY..', '...YFY..', '..YFFY..', '...YFY..']}
LEFT_LONG = {1: ['YY.................', '.YYY...............', '...YY..............', '...YYY.....Y.......', '.....YY...YY.......', '......YYYYY........', '......YYY..........',
                 '........YYY........', '.........YYYY......', '...........YFYY....', '.............YFYY..', '...............YFFY', '.................YY'],
             2: ['Y..................', 'YYY................', '..YY...............', '...YYY.............', '.....YYY...........', '....Y..YY..........', '...YY...YYY........',
                 '..........YYY......', '...........YYYY....', '.............YFYY..', '..............YFFY.', '................YFY', '.................YY']}
RIGHT_LONG = {1: ['.................YY', '...............YYY.', '.............YYY...', '............YY.....', '..........YYY......', '.........YY..YY....', '.......YYY....YY...',
                  '......YYY..........', '....YYFY...........', '..YYFY.............', 'YFFY...............', 'YY.................'],
              2: ['..................Y', '................YYY', '..............YYY..', '......Y.....YYY....', '......YY..YYY......', '.......YYYY........', '.......YYY.........',
                  '.....YYY...........', '....YFY............', '..YFFY.............', 'YFFY...............', 'YY.................']}
def thick(shape, dx, dy):
    """A typed prong made one pixel thicker: every typed pixel also fills its neighbour to the right (dx) or below (dy)."""
    h, w = len(shape) + dy, max(len(r) for r in shape) + dx
    S = [['.'] * w for _ in range(h)]
    for j, row in enumerate(shape):
        for i, c in enumerate(row):
            if c != '.':
                if S[j + dy][i + dx] == '.': S[j + dy][i + dx] = c
                S[j][i] = c
    return [''.join(r) for r in S]
for n in (1, 2):
    G = [['.'] * 48 for _ in range(64)]
    put(G, 16, 16, rod); put(G, 21, 5, UP[n]); put(G, 7, 19, LEFT[n]); put(G, 28, 20, RIGHT[n])
    for y, x in [(26, 22), (27, 23), (26, 24)]: G[y][x] = '7'                   # the ball's glint
    write(G, 'ready_%d' % n, 'Marid storm rod, shape check: ready %d of 2 (48x64)' % n)
    G = [['.'] * 48 for _ in range(64)]
    put(G, 16, 16, rod); put(G, 20, 0, thick(UP_LONG[n], 1, 0)); put(G, 1, 14, thick(LEFT_LONG[n], 0, 1)); put(G, 28, 15, thick(RIGHT_LONG[n], 0, 1))
    for y, x in [(26, 22), (27, 22), (27, 23), (28, 23), (26, 24), (27, 25)]: G[y][x] = '7' if (x + y) % 2 else 'F'      # the ball white-hot
    write(G, 'called_%d' % n, 'Marid storm rod, shape check: called %d of 2 (48x64)' % n)

# ---------------------------------------------------------------- the used rod, bent right over
BASE = ['.....00...00....', '....0664800.....', '...066554430....', '..06655444330...', '..05544433320...', '..00333222100...', '.0665540265430..', '.05544302544320.',
        '.04433202333210.', '..0000000000000.']                                      # typed after the level rod's foot, 16 x 10
STUB = ['.0480', '.0480', '.0m80', '.0480', '.0480', '.0480']                      # the pole's lower end, still standing
def pole(G, steps, end):
    """The bent part of the pole: (x, top row, bottom row), each holding until the next x. Light on top, dark under it."""
    T = {}
    for i, (x0, t, b) in enumerate(steps):
        for x in range(x0, steps[i + 1][0] if i + 1 < len(steps) else end): T[x] = (t, b)
    for x, (t, b) in T.items():
        for y in range(t, b + 1): G[y][x] = '4' if y == t else '8'
    for x, (t, b) in T.items():
        for xx, yy in [(x, t - 1), (x, b + 1), (x - 1, t), (x + 1, t), (x - 1, b), (x + 1, b)]:
            if 0 <= yy < 32 and 0 <= xx < 64 and G[yy][xx] == '.': G[yy][xx] = '0'
BALL_DULL = ['..0000..', '.032210.', '0322110.', '0221110.', '.011100.', '..0000..']
BALL_LIT = ['..0000..', '.0CBb20.', '0BCBbb20', '0BBbb210', '.0bb2210', '..00000.']
TIP_FLAT = ['0000...', '044480.', '0888800', '0000...']                             # the rod's point, lying
BENT = {'falls': ([(14, 14, 16), (16, 12, 15), (18, 11, 13), (21, 10, 12), (24, 9, 11), (27, 8, 10), (30, 7, 9), (33, 6, 8)], 36, (35, 2, BALL_DULL), None),
        'lies_1': ([(14, 14, 17), (16, 14, 16), (18, 15, 17), (21, 16, 18), (24, 17, 19), (27, 19, 21), (30, 20, 22), (33, 21, 23), (36, 23, 25), (39, 24, 26)], 42, (41, 23, BALL_DULL), (48, 26)),
        'lies_2': ([(14, 14, 17), (16, 14, 16), (18, 15, 17), (21, 16, 18), (24, 18, 20), (27, 19, 21), (30, 21, 23), (33, 22, 24), (36, 24, 26), (39, 25, 27)], 42, (41, 24, BALL_DULL), (48, 27)),
        'comes_up': ([(14, 13, 16), (16, 11, 14), (18, 9, 12), (20, 8, 10), (23, 6, 8), (26, 5, 7), (29, 3, 5)], 32, (31, 0, BALL_LIT), None)}
for name, (steps, end, (bx, by, ball), tip) in BENT.items():
    G = [['.'] * 64 for _ in range(32)]
    put(G, 4, 22, BASE); put(G, 9, 16, STUB)
    pole(G, steps, end); put(G, bx, by, ball)
    if tip: put(G, tip[0], tip[1], TIP_FLAT)
    write(G, name, 'Marid storm rod, shape check: used rod, %s (64x32)' % name)
print('written')
