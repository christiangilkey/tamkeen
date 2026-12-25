"""The Mumbler, standing frame 1, NEW design from scratch (96x96, faces left, feet on row 90, middle x=48).
BODY ONLY: its two ears are their own picture (ear.png) and the game sets them on at (31,24) and (67,28).
A gaunt, blind crawler from the sunken dungeon: a heavy skull on a thin body, crouched, long arms feeling the floor.
IT CANNOT SEE: where eyes would be, a ridge of grown-over skin runs right across its face, and nothing on it has a
glint. It hears every name at once and mumbles them back: one slack mouth on its face and smaller ones on its
arm, ribs, back, thigh and forearm, each with dull teeth. Cold pale skin, rose mouths. No purple blob.

Typed by hand below, far parts first:
  each PART is rows of y: (left, right); inside a row the lit edge is h on the left, the shade s then k on the right
  (far parts are a step darker and have no lit edge).
  OVER   typed runs drawn on top, 'y x tokens' as in handplan.py (a letter and a count): the grown-over ridge,
         the mouths, ribs, knobs and shadows.
An outline pass then closes every edge. Writes mumbler_idle_1.txt."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 96, 96
LEG = {'O': '#2e222f', 'h': '#c7dcd0', 'm': '#9babb2', 's': '#7f708a', 'k': '#625565', 'd': '#3e3546',
       'r': '#a24b6f', 'R': '#753c54', 'D': '#45293f', 'T': '#ab947a', 'e': '#cf657f'}
L = [['.'] * W for _ in range(H)]
def part(rows, far=False):
    for y, spans in rows.items():
        for l, r in (spans if isinstance(spans, list) else [spans]):
            for x in range(l, r + 1):
                if far: c = 'd' if x == r else 'k' if x >= r - 2 else 's'
                else: c = 'h' if x == l else 'k' if x == r else 's' if x >= r - 2 else 'm'
                L[y][x] = c
def over(lines):
    for line in lines:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for ch, n in re.findall(r'([A-Za-z._])(\d*)', ''.join(p[2:])):
            for _ in range(int(n or 1)):
                if ch != '.': L[y][x] = ch
                x += 1

FAR_LEG = {62: (60, 70), 63: (58, 72), 64: (57, 73), 65: (57, 74), 66: (58, 74), 67: (60, 74), 68: (62, 74), 69: (64, 73),
           70: (65, 73), 71: (66, 73), 72: (66, 73), 73: (66, 73), 74: (67, 73), 75: (67, 74), 76: (67, 74), 77: (67, 74),
           78: (68, 74), 79: (68, 75), 80: (68, 75), 81: (68, 75), 82: (68, 75), 83: (68, 76), 84: (67, 77), 85: (66, 79),
           86: (65, 80), 87: (64, 81), 88: (64, 81), 89: (63, 81), 90: (63, 80)}
FAR_ARM = {50: (45, 51), 51: (45, 51), 52: (44, 50), 53: (44, 50), 54: (43, 49), 55: (43, 49), 56: (42, 48), 57: (42, 48),
           58: (41, 47), 59: (41, 47), 60: (40, 46), 61: (39, 46), 62: (38, 46), 63: (38, 45), 64: (38, 44), 65: (37, 43),
           66: (37, 43), 67: (37, 42), 68: (36, 42), 69: (36, 42), 70: (36, 41), 71: (36, 41), 72: (35, 41), 73: (35, 40),
           74: (35, 40), 75: (35, 40), 76: (34, 40), 77: (34, 39), 78: (34, 39), 79: (34, 39), 80: (33, 39), 81: (33, 39),
           82: (32, 40), 83: (30, 41), 84: (28, 42), 85: (27, 42), 86: (27, 42),
           87: [(26, 29), (31, 34), (36, 39), (41, 42)], 88: [(26, 28), (31, 33), (36, 38)], 89: [(25, 27), (30, 32), (36, 37)],
           90: [(25, 26), (30, 31), (35, 36)]}
TORSO = {30: (70, 75), 31: (70, 77), 32: (70, 79), 33: (70, 80), 34: (70, 82), 35: (70, 83), 36: (69, 84), 37: (68, 85),
         38: (66, 86), 39: (64, 86), 40: (62, 87), 41: (60, 87), 42: (58, 88), 43: (56, 88), 44: (52, 88), 45: (46, 89),
         46: (42, 89), 47: (40, 89), 48: (39, 89), 49: (38, 89), 50: (38, 89), 51: (38, 89), 52: (39, 89), 53: (39, 88),
         54: (40, 88), 55: (40, 88), 56: (41, 87), 57: (42, 87), 58: (43, 87), 59: (44, 86), 60: (45, 86), 61: (46, 86),
         62: (47, 85), 63: (48, 85), 64: (50, 85), 65: (52, 85), 66: (54, 85), 67: (56, 85), 68: (58, 86), 69: (60, 86),
         70: (62, 86), 71: (64, 86), 72: (66, 85), 73: (68, 84), 74: (70, 83), 75: (72, 81)}
LEG_NEAR = {60: (54, 60), 61: (52, 64), 62: (51, 68), 63: (50, 72), 64: (50, 76), 65: (50, 79), 66: (50, 81), 67: (50, 82),
            68: (51, 82), 69: (51, 82), 70: (51, 82), 71: (52, 82), 72: [(52, 59), (64, 81)], 73: [(52, 59), (68, 80)],
            74: (52, 59), 75: (53, 59), 76: (53, 60), 77: (53, 60), 78: (54, 60), 79: (54, 60), 80: (54, 61), 81: (54, 61),
            82: (54, 61), 83: (53, 61), 84: (50, 62), 85: (47, 63), 86: (45, 64), 87: (44, 64), 88: (43, 64), 89: (43, 64), 90: (43, 63)}
HEAD = {16: [(41, 49), (53, 60)], 17: (37, 62), 18: (34, 65), 19: (32, 67), 20: (30, 68), 21: (29, 69), 22: (28, 70),
        23: (28, 70), 24: (27, 71), 25: (27, 71), 26: (26, 71), 27: (25, 71), 28: (25, 71), 29: (25, 71), 30: (26, 71),
        31: (27, 70), 32: (28, 70), 33: (28, 69), 34: (27, 69), 35: (26, 69), 36: (25, 68), 37: (25, 68), 38: (25, 67),
        39: (25, 66), 40: (26, 65), 41: (27, 63), 42: (29, 61), 43: (32, 58), 44: (36, 55)}
ARM = {44: (33, 41), 45: (32, 40), 46: (31, 40), 47: (30, 39), 48: (30, 38), 49: (29, 37), 50: (28, 37), 51: (27, 36),
       52: (26, 35), 53: (26, 34), 54: (25, 33), 55: (24, 33), 56: (23, 32), 57: (22, 31), 58: (22, 30), 59: (21, 29),
       60: (20, 29), 61: (19, 28), 62: (17, 28), 63: (17, 27), 64: (16, 25), 65: (16, 24), 66: (15, 24), 67: (15, 23),
       68: (14, 23), 69: (14, 22), 70: (13, 22), 71: (13, 21), 72: (12, 21), 73: (12, 20), 74: (12, 20), 75: (11, 19),
       76: (11, 19), 77: (10, 18), 78: (10, 18), 79: (9, 17), 80: (9, 17), 81: (8, 17), 82: (6, 18), 83: (4, 19),
       84: (3, 20), 85: (2, 20), 86: (2, 21), 87: [(1, 4), (6, 9), (11, 14), (16, 20)], 88: [(1, 3), (6, 8), (11, 13), (17, 20)],
       89: [(1, 2), (5, 7), (10, 12), (17, 19)], 90: [(1, 2), (5, 6), (10, 11), (18, 19)]}
part(FAR_LEG, far=True); part(FAR_ARM, far=True); part(TORSO)
over(['29 73 h', '31 78 h', '33 81 h', '36 85 h', '41 88 h',                       # the knobs of its spine
      '30 70 h6', '31 76 h2', '32 78 h2', '33 80 h1', '34 81 h2', '35 83 h1',       # the back, lit along the top
      '48 46 s12', '52 46 s13', '56 47 s12', '60 49 s11', '49 46 h10', '53 47 h10', '57 48 h9',   # ribs
      '64 52 k30', '65 54 k28', '66 56 k27', '44 70 s2', '45 72 s', '47 79 s2', '48 80 s', '55 76 s2', '56 77 s', '58 70 s2', '46 62 s', '44 64 s2',  # mottled skin
                                               # the belly, tucked up in shade
      '50 58 r14', '51 57 r T D T D T D T D T D T D T D r', '52 58 r D12 r', '53 59 r12',    # the mouth in its ribs
      '40 79 r7', '41 76 r T D T D T D T r', '42 76 r7'])                                 # the mouth on its back
part(LEG_NEAR)
over(['60 54 h6', '61 52 h8', '68 74 s2', '69 75 s', '70 68 s2', '76 55 s', '79 56 s', '82 56 s', '64 62 r11', '65 62 r T D T D T D T D T r', '66 63 r9',   # knee; the mouth on its thigh
      '72 60 k4', '73 60 k8', '84 51 h8', '90 43 k21', '89 44 s4'])
part(HEAD)
over(['17 38 h11', '18 35 h13', '19 33 h11', '20 31 h9', '21 30 h7', '22 29 h5', '23 29 h4',     # the skull, lit from the top left
      '17 50 s3', '18 51 s2', '19 45 s3', '20 48 s2', '21 50 s', '22 40 s2', '23 42 s',           # its dents and veins
      '20 60 s8', '21 60 s9', '22 61 s9', '23 61 s9', '24 62 s9', '25 62 s9', '26 62 s9', '27 62 s9', '28 62 s9', '29 63 s8',
      '30 63 s8', '31 62 s8', '32 62 s8',
      # THE EYES ARE GROWN OVER: two swollen lumps of skin where they were, creased, sagging; no slit, no glint
      '26 27 h11', '26 43 h13', '27 26 h m12 s m2 h m14 s', '28 26 m14 s m2 m15 s', '29 26 m13 s2 m2 m14 s2',
      '30 27 s12 k2 s2 s13 k2', '31 28 k10', '31 44 k12',
      '27 31 s', '28 32 s', '29 33 s', '27 36 s', '28 36 s', '27 48 s', '28 49 s', '29 50 s', '28 54 s', '29 54 s',
      '33 62 s7', '34 62 s7', '35 61 s8', '36 60 s8', '37 60 s8', '38 59 s8', '39 58 s8', '40 57 s8', '41 55 s8', '42 53 s8', '43 50 s8',
      '32 30 k', '33 30 k', '32 34 k', '33 34 k',                                                 # nostril slits
      # its slack mouth, the lower jaw pushed out; dull teeth, no glint
      '35 28 r24', '36 27 r D T D2 T2 D2 T D3 T2 D2 T D2 T D r2', '37 27 r D23 r', '38 27 r R5 D12 R5 r r',
      '39 27 r T D2 T2 D3 T D3 T2 D3 T D2 T r', '40 28 r22', '41 30 k20', '42 33 k20', '43 36 k18', '44 38 k16'])
part(ARM)
over(['45 41 k', '46 40 k', '45 33 s7', '62 17 h3', '63 17 m3', '63 24 k4', '64 22 k4',          # shoulder under the jaw; the elbow
      '52 26 r6', '53 25 r T D T D T r', '54 25 r6',                                # the mouth on its arm
      '70 14 r6', '71 14 r T D T D r', '72 14 r5', '80 9 s8', '85 4 h', '85 9 h', '85 14 h',                                 # the mouth on its forearm
      '82 7 h8', '83 5 h6', '86 3 s18', '90 1 k2', '90 5 k2', '90 10 k2', '90 18 k2'])
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
assert L[24][31] != '.' and L[28][67] != '.'                   # the skull reaches both ear roots
used = sorted({c for r in L for c in r if c != '.'})
out = ['# The Mumbler, standing 1, new design, body only (96x96, faces left, feet row 90). Ear roots (31,24) and (67,28).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'mumbler_idle_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('mumbler_idle_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
