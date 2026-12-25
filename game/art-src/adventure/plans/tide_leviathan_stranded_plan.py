"""Tide leviathan, stranded frame 1 (96x96, faces left, ground on row 94): on its back, pale belly up, four short
legs paddling, its own head resting on the sand with the jaw dropped open, gasping. Funny and a little sorry.

Transport only. The head above the mouth is today's head, copied unchanged from tide_leviathan_idle_1.txt
(rows 24-44, columns 0-36, moved down 42 rows). Everything else is typed by hand below: rl() spells a row as runs
("D1 M8" = 1 outline, 8 pale); the seam list turns hand-picked belly pixels one step darker.
Writes tide_leviathan_stranded_1.txt in the same form as the other leviathan plans."""
W = H = 96
L = [['.'] * W for _ in range(H)]
def put(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ': L[y][x + i] = ch
def rl(x, y, runs):
    put(x, y, ''.join(r[0] * int(r[1:]) for r in runs.split()))

src = open('tide_leviathan_idle_1.txt').read().split('\n')
legend = [l for l in src[2:] if len(l) > 1 and l[1] == '=']
idle = [l for l in src if l and not l.startswith('#') and not l.startswith('SIZE') and not (len(l) > 1 and l[1] == '=')]

# fins on its back, squashed out from under it on the sand (behind everything; the body hides their roots)
put(85, 76, 'NNNDD'); put(85, 77, 'NNNQQD'); put(85, 78, 'NNNNQQD'); put(85, 79, 'HHNNNQQD'); put(85, 80, 'HHHHNNNQD')
put(85, 81, 'HHHHHHHD'); put(86, 82, 'DDDDDD')
put(84, 84, 'HNNQD'); put(84, 85, 'HHNQQD'); put(84, 86, 'HHHHD'); put(83, 87, 'DDDDD')
put(79, 89, 'HNQD'); put(76, 90, 'DHHNQD'); put(71, 91, 'DDDDDDDDD')
put(50, 92, 'DNQD'); put(51, 93, 'DD'); put(62, 92, 'DNQD'); put(63, 93, 'DD')

# today's head, unchanged, from the brow to the upper lip
for y in range(24, 45):
    for x in range(0, 37):
        if idle[y][x] != '.': L[y + 42][x] = idle[y][x]

# the body, belly up: a low pale dome of belly, its speckled flank below
rl(46, 61, 'D25')
rl(40, 62, 'D6 M8 W2 M5 E10 D6')
rl(36, 63, 'D4 E2 M12 E18 C3 B2 D4')
rl(33, 64, 'D3 C1 E3 M10 E23 C5 B3 D3')
rl(31, 65, 'D2 B1 C2 E4 M7 E27 C6 B4 D2')
rl(30, 66, 'D1 A1 B2 C3 E5 M4 E28 C7 B5 D1')
rl(29, 67, 'D1 A1 B2 C4 E34 C9 B6 A1 D1')
rl(29, 68, 'D1 A2 B3 C4 E31 C10 B6 A1 D1')
rl(29, 69, 'D1 A2 B3 C5 E27 C11 B8 A1 D1')
rl(29, 70, 'D1 A3 B4 C6 E21 C12 B9 A2 D1')
rl(29, 71, 'D1 A3 B5 C7 E15 C13 B11 A3 D1')
rl(29, 72, 'D1 A4 B6 C8 E8 C14 B13 A4 D1')
rl(29, 73, 'D1 A4 B8 C24 B16 A5 D1')
rl(29, 74, 'D1 A5 B11 C16 B19 A6 D1')
rl(29, 75, 'D1 A6 B43 A8 D1')
rl(29, 76, 'D1 A7 B41 A9 D1')
rl(29, 77, 'D1 A7 B40 A10 D1')
rl(29, 78, 'D1 A8 B38 A11 D1')
rl(29, 79, 'D1 A8 B36 A13 D1')
rl(29, 80, 'D1 A9 B34 A14 D1')
rl(29, 81, 'D1 A10 B31 A16 D1')
rl(30, 82, 'D1 F1 A10 B27 A16 F1 D1')
rl(30, 83, 'D1 F2 A11 B22 A18 F2 D1')
rl(31, 84, 'D1 F3 A12 B16 A19 F3 D1')
rl(32, 85, 'D1 F4 A43 F4 D1')
rl(33, 86, 'D1 F5 A39 F5 D1')
rl(34, 87, 'D1 F7 A33 F7 D1')
rl(36, 88, 'D2 F41 D2')
rl(38, 89, 'D3 F35 D3')
rl(41, 90, 'D5 F25 D5')
rl(46, 91, 'D25')
# belly plates: hand-picked seam columns, one step darker
for x, ys in [(42, range(63, 71)), (49, range(62, 74)), (56, range(62, 75)), (63, range(62, 74)), (70, range(63, 71))]:
    for y in ys:
        L[y][x] = {'E': 'C', 'M': 'E', 'W': 'M'}.get(L[y][x], L[y][x])
# speckles on the flank, like the standing picture
for x, y, c in [(38, 78, 'K'), (50, 81, 'K'), (62, 79, 'K'), (74, 76, 'K'), (80, 72, 'K'), (44, 76, 'E'), (68, 82, 'E'), (56, 84, 'C'),
                (40, 76, 'C'), (46, 78, 'C'), (52, 75, 'C'), (58, 77, 'C'), (64, 76, 'C'), (70, 78, 'C'), (76, 75, 'C'), (43, 80, 'C'),
                (55, 80, 'C'), (67, 81, 'C'), (49, 83, 'C'), (61, 84, 'C'), (73, 82, 'C'), (34, 80, 'B'), (36, 84, 'B'), (80, 79, 'B'),
                (82, 76, 'B'), (78, 84, 'B'), (40, 86, 'B'), (52, 88, 'B'), (66, 87, 'B'), (74, 86, 'B'), (48, 76, 'A'), (60, 79, 'A'),
                (72, 77, 'A'), (54, 82, 'A'), (44, 82, 'A')]:
    L[y][x] = c

# a scale ridge following the curve of its flank
for x0, x1, y in [(36, 40, 80), (41, 46, 81), (47, 64, 82), (65, 70, 81), (71, 76, 80), (77, 82, 79)]:
    for x in range(x0, x1 + 1):
        L[y][x] = 'A'
for x0, x1, y in [(37, 40, 79), (41, 46, 80), (47, 64, 81), (65, 70, 80), (71, 76, 79), (77, 81, 78)]:
    for x in range(x0, x1 + 1):
        if L[y][x] == 'B': L[y][x] = 'C'

# the tail, flopped out to the right and curling up, its tip purple
put(90, 64, 'DDD'); put(89, 65, 'DQND'); put(89, 66, 'DCBD'); put(89, 67, 'DCBD')
put(87, 68, 'DDDCBD')
put(87, 69, 'CEEECBD'); put(87, 70, 'CEECCBD'); put(87, 71, 'CCCCBBD'); put(87, 72, 'BBBBBAD')
put(87, 73, 'BBBBAD'); put(87, 74, 'AAAAD'); put(87, 75, 'AAD')

# four short legs paddling in the air: thick at the hip, a bend at the knee, three stubby toes
LEGS = [
  # front leg, far side (drawn first, behind)
  [(52, 51, 'D D D'), (53, 50, 'DRDRDRD'), (54, 50, 'DLRRRLD'), (55, 50, 'DJJJIID'), (56, 49, 'DJJJIIHD'), (57, 49, 'DJJIIHHD'),
   (58, 48, 'DJJIIIHHD'), (59, 48, 'DIIIIHHHD'), (60, 48, 'DIIIHHHHD')],
  # hind leg, far side
  [(53, 59, 'D D D'), (54, 58, 'DRDRDRD'), (55, 58, 'DLRRRLD'), (56, 59, 'DJJJIID'), (57, 59, 'DJJIIHHD'), (58, 60, 'DJJIIHHD'),
   (59, 60, 'DIIIHHHD'), (60, 61, 'DIIIHHHD')],
  # front leg, near side
  [(50, 32, 'D D D'), (51, 31, 'DRDRDRD'), (52, 31, 'DLRRRLD'), (53, 32, 'DJLJJID'), (54, 33, 'DJJJIID'), (55, 34, 'DLJJIIHD'),
   (56, 35, 'DLJJJIHD'), (57, 36, 'DLJJJIIHD'), (58, 36, 'DJJJJIIHHD'), (59, 36, 'DJJJJIIIHHD'), (60, 37, 'DJJJIIIIHHD'),
   (61, 38, 'DJJIIIIHHHD'), (62, 39, 'DIIIIHHHHD'), (63, 41, 'DIIHHHHD')],
  # hind leg, near side
  [(50, 78, 'D D D'), (51, 77, 'DRDRDRD'), (52, 77, 'DLRRRLD'), (53, 76, 'DJLJJID'), (54, 75, 'DJJJIID'), (55, 73, 'DLJJJIHD'),
   (56, 72, 'DLJJJIHD'), (57, 70, 'DLJJJIIHD'), (58, 69, 'DLJJJIIHHD'), (59, 68, 'DLJJJIIIHHD'), (60, 67, 'DLJJIIIIHHD'),
   (61, 66, 'DJJIIIIHHD'), (62, 66, 'DIIIIHHHD'), (63, 66, 'DIIHHHD')],
]
for leg in LEGS:
    for y, x, s in leg:
        put(x, y, s)

# the dropped jaw: upper lip, open mouth with its tongue, the lower jaw flat on the sand, and the throat into the body
put(3, 87, 'DDDDDDDDDDDDDDDDDDDD')
put(5, 88, 'GGGGGGGGGGGGGGGGD')
put(6, 89, 'GTTTTTGGGGGGGD')
put(4, 90, 'DMMWMMMMEEEEEEEECD')
put(4, 91, 'DEMMMMEEEEEEEECCBD')
put(5, 92, 'DDEEEEECCCCCBBBD')
put(7, 93, 'DDDDDDDDDDDDDDDDDDDDDD')
put(23, 87, 'MEECCBBBAAA')
put(22, 88, 'MEECCBBBAAAAAA')
put(20, 89, 'EMEECCBBBAAAAAAAAA')
put(22, 90, 'EECCBBBAAAAAAAAAAFF')
put(22, 91, 'BBBAAAAAAAFFFFDDDDDD')
put(21, 92, 'AAAAFFFFDDDDDDD')
# water flicked off the gasping mouth
put(0, 86, 'L'); put(1, 84, 'R'); put(0, 89, 'L')

out = ['# Tide leviathan stranded 1 (96x96, faces left, ground on row 94): on its back, legs paddling, jaw open', 'SIZE 96 96'] + legend
out += [''.join(r) for r in L]
open('tide_leviathan_stranded_1.txt', 'w', newline='\n').write('\n'.join(out) + '\n')
