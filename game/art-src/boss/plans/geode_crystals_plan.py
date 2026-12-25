"""The Geode warden's own crystals (80x64: five shapes, each in a 16x32 cell, its foot the middle of the bottom,
(8,31) of the cell; the top row of cells is blue, the bottom row the same five in pink). Cut crystals: straight edges, a pointed tip off centre, flat faces. Rough at the foot, with bits of the shell's stone on them; the game sets the foot 2 px into a
socket, upright. Typed by hand in blue; the pink ones are the same shapes recoloured step for step
(j,c,b,B -> violet #6b3e75, #905ea9, #a884f3, #eaaded; n -> #45293f). Writes geode_crystals_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'n': '#323353', 'j': '#484a77', 'c': '#4d65b4', 'b': '#4d9be6', 'B': '#8fd3ff', 'W': '#ffffff',
       '1': '#3e3546', '2': '#625565', '3': '#7f708a',
       'N': '#45293f', 'J': '#6b3e75', 'K': '#905ea9', 'P': '#a884f3', 'Q': '#eaaded'}
PINK = {'n': 'N', 'j': 'J', 'c': 'K', 'b': 'P', 'B': 'Q'}                      # W stays white
# Every crystal is CUT: straight edges, a pointed tip off centre, three flat faces with hard borders between them
# (lit face B, middle face b, shadow face c), and each face of the tip one step lighter than the face under it.
SHAPES = [['....W........', '....Bb.......', '....Bbb......', '...WBBb......', '...WBBbb.....', '...WBBBbb....', '..WWBBBbbb...', '..WWBBBBbb...',
           '..WWBBBBbbb..', '.WWWBBBBBbbb.', '.WBBbbbbbccj.', '.WBBbbbbbccj.', '.WBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.',
           '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.', '.BBBbbbbbccj.',
           '.BBBbbbbbccj.', '.bBBbbbbbccj.', '.2bBbbbbccj2.', '..32bbbccj3..', '...21bcj12...', '....21n12....'],       # 0: the great one
          ['.W.........', '.WB........', 'WWBb.......', 'WWBBb....W.', 'BBbbc...WB.', 'BBbbc..WBBb', 'BBbbc.WWBBb', 'BBbbc.BBbbc',
           'BBbbc.BBbbc', 'BBbbcjBBbbc', 'BBbbcjBBbbc', 'BBbbcjBBbbj', 'BBbbcjBBbcj', 'bBbbcjbBbcj', '.bbbcnbbbcj', '.2bbcnnbcj2',
           '..32jnn2j3.', '...21n1.2..'],                                                                          # 1: twins
          ['....W.......', '...WBb....W.', '...WBBb..WBb', '.W.BbbcjWBBb', 'WBbBbbcjBbbc', 'BbcBbbcjBbbc', 'BbcBbbcjBbbc',
           'bbcbbccjbbcj', '2bcjbjnbccj3', '.32jnn23cj2.', '..21..1.21..'],                                        # 2: a low cluster
          ['..........W.', '.........WB.', '........WBBb', '.......WWBBb', '......BBbbcj', '......BBbbcj', '.....BBbbcj.', '.....BBbbcj.',
           '....BBbbcj..', '....BBbbcj..', '...BBbbcj...', '...BBbbcj...', '..BBbbcj....', '..BBbbcj....', '.BBbbcjn....', '.2Bbbcjn....',
           '.3bbbcjn2...', '..23cjn3....', '...21n1.....'],                                                         # 3: leaning right
          ['.W..........', 'WWB.........', 'WWBB........', 'WWBBb.......', 'BBbbcj......', 'BBbbcj......', '.BBbbcj.....', '.BBbbcj.....',
           '..BBbbcj....', '..BBbbcj....', '...BBbbcj...', '...BBbbcj...', '....BBbbcj..', '....BBbbcj..', '.....BBbbcjn', '......Bbbcjn',
           '.....2bbbcj3', '......32cjn.', '.......21n1.']]                                                         # 4: leaning left
for sh in SHAPES: assert len({len(r) for r in sh}) == 1, sh[0]
W, H = 80, 64
L = [['.'] * W for _ in range(H)]
for i, sh in enumerate(SHAPES):
    w = len(sh[0]); x0 = i * 16 + 8 - w // 2 + (2 if i == 3 else -2 if i == 4 else 0); y0 = 32 - len(sh)   # a leaning one's FOOT is under the cell's middle
    for r, row in enumerate(sh):
        for c, ch in enumerate(row):
            if ch != '.': L[y0 + r][x0 + c] = ch; L[32 + y0 + r][x0 + c] = PINK.get(ch, ch)
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    if (x % 16) not in (0, 15) and y != 32: L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Geode warden\'s crystals, (80x64: five 16x32 cells a row, foot at (8,31) of each; blue above, pink below).', 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'geode_crystals_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('geode_crystals_1.txt', sum(c != '.' for r in L for c in r), 'px')
