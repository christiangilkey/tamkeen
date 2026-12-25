"""Selkie, standing 1, fourth version (64x64, faces right): the sealskin in a deeper shade of his own teal, worn two
ways for the owner to choose between, and a clean face and chest. Run from podcast-studio:
python game/art-src-16bit/creatures/seal/selkie_v4_plan.py   (writes selkie_v4a_1.txt and selkie_v4b_1.txt)
The owner on v3 (2026-12-25): the hood 'shouldn't be so gray. It should be like another shade of his base color', it
sat on his head like a wig, and there were 'garbled details' on his mouth and chest.
  A  hood down: his smooth round head is free; the hood lies on his back as one soft pouch behind the neck, open toward
     the head, its edge running forward to a small white shell
  B  hood up, fitting: a thin skin that follows his skull, its edge above the brow and down in front of the cheek;
     two closed eyes and a small nose on top, as if the sealskin's own head rests on his; it narrows with his neck
Both: no grey, mauve, peach or green anywhere. Sealskin: 0b5e65, lit 0b8a8f along the back, 323353 in the folds, single
seal spots in 0eaf9b, and ONE narrow light edge (8fd3ff) where the skin ends. His own body one step lighter than the
first try (the hub): 0eaf9b as the main tone, 30e1b9 on every top side, 8ff8e2 for the forehead, 0b8a8f only for shade.
HIS HEAD IS TODAY'S (the hub: the first try's muzzle stuck out as a box): one long soft egg, the muzzle a paler patch
inside it, one mouth line in 0b5e65, the narrow pink eye under a dark lid. Chest: one pale belly patch with a clean
edge from the throat down between the flippers, in two tones. The cloak lies close to the back, tapers to the tail,
its lower edge in waves.
His flippers and tail fluke are his third version's, kept as typed there (read from selkie_v3_1.txt); everything
from the head to the body is typed here as rows: (first column, cells)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'W': '#ffffff', 'h': '#8ff8e2', '1': '#30e1b9', '2': '#0eaf9b', '3': '#0b8a8f', 'd': '#0b5e65', 'r': '#323353', 'S': '#c7dcd0', 'g': '#8fd3ff', 'e': '#f04f78'}
V3 = [l.rstrip('\n') for l in open(os.path.join(HERE, 'selkie_v3_1.txt')) if len(l.rstrip('\n')) == 64 and l[1:2] != '=']
HEAD = {   # his head, measured on today's: one long soft egg, 24 wide, tilted up a little. The forehead is the broad light area; the muzzle is a paler round
           # patch inside the shape with a small nose at its tip; one thin mouth line along its lower edge, turning up at the cheek; three whisker dots
           # above it; the eye narrow and pink under a dark lid, the far eye beside it; an ear hole. Rows from column 38 on.
    15: '........1hhhWWhh11.......', 16: '.....11hhhhhhh11112......', 17: '....11hhOOOO11112222.....', 18: '...11111OeeOO1112eO22....', 19: '..2111111OeeO1122OO222...',
    20: '.22111111222222222SSSS2..', 21: '.2221111222222222SSSSSOO.', 22: '.22dd22222222222SSSSSSSO.', 23: '.3222222222222d2h2h2h2h..', 24: '.33222222222222d2hhhhhh..',
    25: '.333222222222222ddddd22..', 26: '..33333333332222222222...', 27: '..3333333333332222222....', 28: '...3333333333333333......'}
NECK_A = {   # hood down: his neck is bare. The hood lies on his back as one soft pouch behind the neck, open toward the head (the dark fold where the head
             # would go in); its light edge runs forward round the neck to one small white shell
    26: [(35, '3333')], 27: [(33, '33dddd3')], 28: [(32, '3ddrrrrd3')], 29: [(31, '3ddrrrrrrdg'), (43, '22222SSSSh')], 30: [(31, '3dddrrrrddg'), (43, '22222SSSSh')],
    31: [(31, '3ddddddddddg'), (43, 'WW22SSSSSh')], 32: [(31, '3dd2ddddddddg'), (44, 'W22SSSSSh')], 33: [(32, '3dddddddddddg'), (45, '22SSSSh')], 34: [(33, '33ddddd2dddg22SSSSh')]}
HOOD_B = {   # hood up: a thin skin over his skull, its light edge above the brow and down in front of the cheek; on top the sealskin's own closed eyes (two
             # short curved lines) and its nose; it narrows with his neck and runs into the cloak
    12: [(46, '3333333333')], 13: [(44, '33dOdOddOdOddd')], 14: [(42, '33ddddOddddOddddd')], 15: [(41, '3dddddddddddddddrr')], 16: [(40, '3dddd'), (45, 'ggggggggggggg')],
    17: [(40, '3dddg')], 18: [(39, '3ddddg')], 19: [(38, '3ddddg')], 20: [(38, '3ddrdg')], 21: [(38, '3drddg')], 22: [(38, '3rdddg')], 23: [(38, '3dddddg')],
    24: [(39, '3ddddg')], 25: [(39, '3ddddg')], 26: [(39, '3ddddg')], 27: [(40, '3dddg')], 28: [(40, '3dddg')], 29: [(39, '3ddddg'), (45, '222SSSSh')],
    30: [(38, '3dddddg'), (45, '222SSSSh')], 31: [(37, '3dddddd'), (44, 'WW2SSSSSh')], 32: [(36, '3ddddrrdg'), (45, 'W2SSSSSh')], 33: [(35, '3ddddddddg22SSSSh')]}
BODY = {   # the cloak along his back (lit edge, folds, spots, the light edge where it ends: one unbroken line, widened where the rows step), the chest with its
           # belly patch, the body under the cloak: 0eaf9b, in shade only along the belly
    34: [(35, '33ddd2dddg22SSSSh')], 35: [(35, '33ddddddg222SSSSh')], 36: [(34, '33ddrrrddg122SSSSh')], 37: [(34, '33ddddrddg122SSSSh')],
    38: [(32, '33ddddddggg122SSSSSh')], 39: [(31, '33ddd2ddg11122SSSSSh')], 40: [(30, '33ddddddg11222SSSSSSh')], 41: [(29, '33drrrddg111222SSSSSSh')],
    42: [(27, '33dddddrddg11222SSSSSSh')], 43: [(26, '33ddd2dddddg1122SSSSSSSh')],
    44: [(24, '33ddddddddggg'), (42, '2SSSSSh')], 45: [(22, '33ddrrrdddddg1'), (43, 'SSSSh')], 46: [(20, '33ddddd2dddggg11'), (44, 'SSh')],
    47: [(18, '33ddddddrdddg11222'), (45, 'S')], 48: [(16, '33dddddddddggg122222')], 49: [(14, '33dd2dddddddg112222222')], 50: [(12, '33drrrddddgggg2222222222')],
    51: [(11, '33ddddddddg22222222222222')], 52: [(10, '33d2dddgggg222222222222333')], 53: [(9, '33dddggg2222222222222333333')], 54: [(9, 'dgggg'), (15, '222222222333333333333')],
    55: [(16, '333333333333333333')], 56: [(19, 'hhhhhhhhhhhh')]}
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
    for y in range(44, 64):                                                      # his flippers and fluke, kept as typed in the third version, one step lighter (the hub: his body was too dark)
        for x in range(64):
            if x >= 36 or x <= 9: G[y][x] = {'3': '2', '2': '1'}.get(G[y][x], G[y][x])
    for y, segs in BODY.items():
        for x, s in segs: put(y, x, s)
    for y, s in HEAD.items(): put(y, 38, s)
    for y, segs in head.items():
        for x, s in segs: put(y, x, s)
    for x, y in [(x, y) for y in range(64) for x in range(64) if G[y][x] == '.' and any(0 <= x + a < 64 and 0 <= y + b < 64 and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        G[y][x] = 'O'
    used = sorted({c for r in G for c in r if c != '.'}); bad = [c for c in used if c not in LEG]
    assert not bad, bad
    open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(['# Selkie, standing 1, fourth version, ' + note + ' (64x64, faces right)', 'SIZE 64 64'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, len(used), 'colours')
build('selkie_v4a_1.txt', NECK_A, 'A: hood down')
build('selkie_v4b_1.txt', HOOD_B, 'B: hood up, fitting')
