"""Selkie, standing 1, fourth version (64x64, faces right): the sealskin in a deeper shade of his own teal, worn two
ways for the owner to choose between, and a clean face and chest. Run from podcast-studio:
python game/art-src-16bit/creatures/seal/selkie_v4_plan.py   (writes selkie_v4a_1.txt and selkie_v4b_1.txt)
The owner on v3 (2026-12-25): the hood 'shouldn't be so gray. It should be like another shade of his base color', it
sat on his head like a wig, and there were 'garbled details' on his mouth and chest.
  A  hood down: his smooth round head is free; the hood lies pushed back in two soft rolls round the neck, a small
     white shell at its edge in front, and runs into the cloak along his back
  B  hood up, fitting: a thin skin that follows his skull, its edge above the brow and down in front of the cheek;
     two closed eyes and a small nose on top, as if the sealskin's own head rests on his; it narrows with his neck
Both: no grey, mauve, peach or green anywhere. Sealskin: 0b5e65, lit 0b8a8f along the back, 323353 in the folds, six
single seal spots in 0eaf9b, and ONE narrow light edge (8fd3ff) where the skin ends. Muzzle: one pale shape with a
nose, one mouth line and three whisker dots. Chest: one pale belly patch with a clean edge from the throat down
between the flippers, in two tones. The cloak lies close to the back, tapers to the tail, its lower edge in waves.
His flippers and tail fluke are his third version's, kept as typed there (read from selkie_v3_1.txt); everything
from the head to the body is typed here as rows: (first column, cells)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'W': '#ffffff', 'h': '#8ff8e2', '1': '#30e1b9', '2': '#0eaf9b', '3': '#0b8a8f', 'd': '#0b5e65', 'r': '#323353', 'S': '#c7dcd0', 'g': '#8fd3ff', 'e': '#f04f78'}
V3 = [l.rstrip('\n') for l in open(os.path.join(HERE, 'selkie_v3_1.txt')) if len(l.rstrip('\n')) == 64 and l[1:2] != '=']
FACE = {   # his face from the eye forward, the same in both: rows from the given column on
    16: (47, 'OOOO12222OO'), 17: (46, 'OeeOO2222eO2O'), 18: (47, 'OeeO1222OO33O'), 19: (46, '11OO1122222SSSOO'), 20: (46, '11222222WSSSSSOOO'),
    21: (45, '222222222SSSSSSSSO'), 22: (45, '22222223SS3S3S3SSO'), 23: (45, '22223333SOOOSSSSSO'), 24: (46, '3333333SSSSOOOOOO'),
    25: (47, '333333ShhhhhhhO'), 26: (48, '33ddd3hhhhhhO')}
HEAD_A = {12: [(46, 'OOOOOOO')], 13: [(44, 'OOhhWWhh1OOO')], 14: [(42, 'OO1hhhhWh11122OO')], 15: [(41, 'O11hhhhh111112222O')], 16: [(40, 'O211111')], 17: [(39, 'O221111')],
          18: [(39, 'O2221111')], 19: [(38, 'O3222211')], 20: [(38, 'O3322221')], 21: [(38, 'O332222')], 22: [(38, 'O333222')], 23: [(38, 'O333322')], 24: [(38, 'Od333333')],
          25: [(39, 'Od3333333')], 26: [(39, 'Odd333333')],
          # the hood, pushed back: two soft rolls round the neck, a fold between and under them; the white shell at its edge
          27: [(37, '33333g'), (43, 'dddddddddd3OOOOOO')], 28: [(36, '3333333g'), (44, '33222SSSh')], 29: [(35, '3dddddddg'), (44, '3222SSSSh')],
          30: [(35, '3rrrrrrrdg'), (45, '322SSSSh')], 31: [(34, '33333333333WW2SSSSh')], 32: [(33, '3dddddddddddWW2SSSSh')], 33: [(34, '3drrrrrrrddgW2SSSh')]}
HEAD_B = {11: [(46, '3333333')], 12: [(44, '33dOOOddOOOdd')], 13: [(42, '33ddddddddddddddOO')], 14: [(40, '33ddd2ddddddddddddd')], 15: [(39, '3ddddddggggggggggggg')],
          16: [(38, '3ddddddg1')], 17: [(37, '3ddddddg1')], 18: [(37, '3ddd2ddg11')], 19: [(36, '3dddddddg1')], 20: [(36, '3dddrdddg1')], 21: [(36, '3dddrdddg')],
          22: [(36, '3ddddrddg')], 23: [(36, '3dddddrdg')], 24: [(36, '3d2ddddddg')], 25: [(37, '3ddddddddg')], 26: [(37, '3dddddddddg')],
          27: [(38, '3dddddddddgdddd3OOOOOO')], 28: [(38, '3ddddddddg22SSh')], 29: [(37, '3ddddddddg22SSSh')], 30: [(36, '3ddddddddg22SSSSh')],
          31: [(35, '3dddddddddWW2SSSSh')], 32: [(34, '3dddddrrdddWW2SSSSh')], 33: [(34, '3ddddddddddgW2SSSh')]}
BODY = {   # the cloak along his back (lit edge, folds, spots, the light edge where it ends: one unbroken line, widened where the rows step), the chest with its belly patch, the body under the cloak
    34: [(35, '33ddd2dddg22SSSSh')], 35: [(35, '33ddddddg322SSSSh')], 36: [(34, '33ddrrrddg322SSSSh')], 37: [(34, '33ddddrddg322SSSSh')],
    38: [(32, '33ddddddggg322SSSSSh')], 39: [(31, '33ddd2ddg33322SSSSSh')], 40: [(30, '33ddddddg33322SSSSSSh')], 41: [(29, '33drrrddg333322SSSSSSh')],
    42: [(27, '33dddddrddg33322SSSSSSh')], 43: [(26, '33ddd2dddddg3332SSSSSSSh')],
    44: [(24, '33ddddddddggg'), (42, '2SSSSSh')], 45: [(22, '33ddrrrdddddg3'), (43, 'SSSSh')], 46: [(20, '33ddddd2dddggg22'), (44, 'SSh')],
    47: [(18, '33ddddddrdddg32222'), (45, 'S')], 48: [(16, '33dddddddddggg222222')], 49: [(14, '33dd2dddddddg322222223')], 50: [(12, '33drrrddddgggg2222222333')],
    51: [(11, '33ddddddddg32222222233333')], 52: [(10, '33d2dddgggg222233333333ddd')], 53: [(9, '33dddggg22233333333dddddddd')], 54: [(9, 'dgggg'), (15, '3333333333333dddddddd')],
    55: [(16, 'dddddddddddddddddd')], 56: [(19, 'hhhhhhhhhhhh')]}
def build(name, head, note):
    G = [list(r) for r in V3]
    for y in range(34): G[y] = ['.'] * 64                                         # head, neck and shoulders: typed new
    for y in range(34, 44):
        for x in range(64): G[y][x] = '.'
    for y in range(44, 58):                                                      # below: his flippers (from column 36) and fluke (to column 9) stay
        for x in range(10, 36): G[y][x] = '.'
    for y, (x0, cells) in {44: (42, 7), 45: (43, 5), 46: (44, 3), 47: (45, 1)}.items():
        for x in range(x0, x0 + cells): G[y][x] = '.'
    def put(y, x, s):
        for i, c in enumerate(s):
            if c != '.': G[y][x + i] = c
    for rows in (head, BODY):
        for y, segs in rows.items():
            for x, s in segs: put(y, x, s)
    for y, (x, s) in FACE.items(): put(y, x, s)
    for x, y in [(x, y) for y in range(64) for x in range(64) if G[y][x] == '.' and any(0 <= x + a < 64 and 0 <= y + b < 64 and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
    used = sorted({c for r in G for c in r if c != '.'}); bad = [c for c in used if c not in LEG]
    assert not bad, bad
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(['# Selkie, standing 1, fourth version, ' + note + ' (64x64, faces right)', 'SIZE 64 64'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, len(used), 'colours')
build('selkie_v4a_1.txt', HEAD_A, 'A: hood down')
build('selkie_v4b_1.txt', HEAD_B, 'B: hood up, fitting')
