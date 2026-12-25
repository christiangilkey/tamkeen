"""Static, the giant of junk with a frightened spark inside: standing pictures, NEW design (the hub's yes to the second
outline, 2026-12-25). Never mirrored: the door is on the left of the screen, the barrel on the right.
Six pictures, each its own grid, because the game hangs the pieces on the frame and takes them off one by one:
  static_frame_1.txt   128x128, feet on row 123 at x 50 and 88: the bare frame. It leans on its left leg (a lashed
                       bundle of fence posts); the right leg is a bent iron bar on a small cannon wheel. Hips: a cart
                       axle. Chest: a cartwheel rim, dark inside, where the game sets the spark. Shoulders: one split
                       beam, the door side higher. A forked post for a neck, a broken pike with a rag, a chain.
                       Left arm: a bent iron bar, an elbow of hub and rope, a wooden pole, a hook. Right arm: a
                       timber wound with rope, a hub, a slat. Every bar its own material and width, ends sticking
                       out past the joints; small arcs of static at three joints.
  static_horn_1.txt    64x64, its own middle (32,32): the brass alarm horn, tilted up and blaring: its face.
  static_door_1.txt    64x64: a castle door: five straight planks, a crooked square top with one corner broken off, two long
                       hinge straps from the left, a big iron ring on its plate; held up as a guard.
  static_barrel_1.txt  64x64: a barrel worn like a heavy fist, a mallet head out of its bottom.
  static_shield_1.txt  64x64: a round shield seen turned, so an oval: thick iron rim, a dent, a piece missing.
  static_spark_1.txt   32x32, its middle (16,16): the spark as lightning: crooked, forked, white-hot inside, yellow,
                       a blue edge, two wide eyes. No dark outline: it is light.
WHERE THE PIECES HANG on the 128x128 frame (each piece's (32,32), the spark's (16,16)): PLACES below.
Materials apart by colour: warm wood (1 2 3 4) for the wheels, the neck and the pole; grey weathered wood (R A a n) for
the beam, posts and axle; cold iron (I i j k); green-brown brass (B b g G c); rope (R A c); a dull red rag (F 4); the
door in old flaking blue-green paint (q T t u) over grey wood; the barrel in darker brown (2 3 c). Light from the top left.

Typed by hand. Straight bars are typed as steps ('from here on, the edge is at ...') with their colours across;
round things as half-widths row by row; the rest as runs 'y x tokens'. An outline pass closes every edge."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LEG = {'O': '#2e222f', 'A': '#ab947a', 'a': '#966c6c', 'n': '#694f62', '1': '#e6904e', '2': '#cd683d', '3': '#9e4539', '4': '#6e2727',
       'I': '#9babb2', 'i': '#7f708a', 'j': '#625565', 'k': '#3e3546', 'R': '#b2ba90', 'c': '#4c3e24', 'B': '#fbff86', 'b': '#f9c22b', 'g': '#a2a947',
       'G': '#676633', 'F': '#b33831', 't': '#374e4a', 'T': '#547e64', 'u': '#313638', 'q': '#0b5e65', 'z': '#8fd3ff', 'W': '#ffffff', 'e': '#4d9be6', 'y': '#fbff86', 'Y': '#f9c22b'}
PLACES = {'spark': (57, 62), 'horn': (58, 20), 'door': (36, 68), 'barrel': (108, 99), 'shield': (76, 91)}
class Grid:
    def __init__(s, w, h): s.w, s.h = w, h; s.L = [['.'] * w for _ in range(h)]
    def rows(s, lines):
        for line in lines:
            p = line.split(); y, x = int(p[0]), int(p[1])
            for tok in p[2:]:
                ch, n = (tok.split('*') + ['1'])[:2]
                for _ in range(int(n)):
                    if ch == '_': s.L[y][x] = '.'
                    elif ch != '.': s.L[y][x] = ch
                    x += 1
    def xbar(s, x0, x1, table, pat):
        """a bar that runs sideways: for each column its top row from the steps, then `pat` downwards"""
        for x in range(x0, x1 + 1):
            t = [v for a, v in table if a <= x][-1]
            for k, ch in enumerate(pat): s.L[t + k][x] = ch
    def ybar(s, y0, y1, table, pat):
        """a bar that runs up and down: for each row its left column from the steps, then `pat` to the right"""
        for y in range(y0, y1 + 1):
            l = [v for a, v in table if a <= y][-1]
            for k, ch in enumerate(pat): s.L[y][l + k] = ch
    def outline(s):
        f = lambda x, y: 0 <= x < s.w and 0 <= y < s.h and s.L[y][x] != '.'
        for x, y in [(x, y) for y in range(s.h) for x in range(s.w) if s.L[y][x] == '.' and any(f(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
            s.L[y][x] = 'O'
    def write(s, name, head):
        used = sorted({c for r in s.L for c in r if c != '.'})
        out = ['# ' + head, 'SIZE %d %d' % (s.w, s.h)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in s.L]
        open(os.path.join(HERE, name), 'w', newline='\n').write('\n'.join(out) + '\n')
        print(name, sum(c != '.' for r in s.L for c in r), 'px', len(used), 'colours')

# ======================================================= the bare frame =======================================================
F = Grid(128, 128)
# the broken pike behind the shoulder, and its rag
F.ybar(13, 45, [(13, 114), (16, 113), (19, 112), (22, 111), (25, 110), (28, 109), (31, 108), (34, 107), (37, 106), (40, 105), (43, 104)], 'An')
F.rows(['11 115 I', '12 114 I i', '14 116 F*4', '15 116 F*6', '16 116 F F 4 F*4', '17 116 F 4 F*6', '18 116 4 F*6', '19 116 F*3 4 F F', '20 116 F F 4 F F',
        '21 117 F 4 F*3', '22 117 4 F F . F', '23 118 F F . . F', '24 118 F 4', '25 119 F'])
# the right leg: a bent iron bar, on a small cannon wheel
F.ybar(90, 112, [(90, 76), (92, 77), (94, 78), (96, 79), (98, 80), (100, 82), (103, 83), (106, 84), (109, 85), (112, 86)], 'Iij')
WHEEL_O = [2, 4, 6, 7, 7, 8, 8, 9, 9, 9, 9, 9, 8, 8, 7, 7, 6, 4, 2]             # half-widths, rows 104..122, middle (88,113)
WHEEL_I = [1, 3, 4, 5, 6, 6, 6, 5, 4, 3, 1]                                       # the open inside, rows 108..118
for i, h in enumerate(WHEEL_O):
    y = 104 + i
    for x in range(88 - h, 88 + h + 1):
        hi = WHEEL_I[y - 108] if 108 <= y <= 118 else -1
        if abs(x - 88) <= hi: continue
        F.L[y][x] = 'j' if abs(x - 88) == h or i in (0, 18) else '2' if (x < 88 and y < 113) else '4' if (x > 88 and y > 113) else '3'
F.rows(['108 88 a', '109 88 a', '110 88 a', '111 88 a', '112 87 I i j', '113 82 a*5 i j k a*5', '114 87 j k k', '115 88 n', '116 88 n', '117 88 n', '118 88 n'])
# the left leg: three fence posts, each its own wood and width, lashed with rope; a block for a foot with an iron cap
F.ybar(82, 117, [(82, 46), (100, 45)], 'Aaan')
F.ybar(79, 118, [(79, 50), (98, 49)], 'RAAaan')
F.ybar(85, 117, [(85, 56), (104, 55)], 'aaann')
F.rows(['78 51 R A a', '77 52 A a', '81 47 A a', '84 57 a a n',
        '91 44 R*17', '92 44 A*4 c A*5 c A*6', '93 45 c*15', '103 44 R*17', '104 43 A*5 c A*6 c A*5', '105 44 c*16', '112 44 R*16', '113 44 A*3 c A*7 c A*4', '114 45 c*14',
        '94 61 R', '95 61 A', '96 62 A', '106 42 R', '107 42 A', '108 41 A',
        '117 40 I*4 A*19', '118 40 I i i j A*19', '119 40 i j j k a*19', '120 40 i j k k a*19', '121 40 j k k k a*19', '122 40 k*4 n*19'])
# the hips: a cart axle, iron bands on it, its ends sticking out past the legs
F.xbar(40, 86, [(40, 79), (44, 80), (48, 81), (52, 82), (56, 83), (60, 84), (64, 85), (68, 86), (72, 87), (76, 88), (80, 89), (84, 90)], 'Aaann')
F.xbar(46, 47, [(46, 80)], 'IIijkk'); F.xbar(78, 79, [(78, 88)], 'IIijkk')
F.rows(['80 37 i j j', '81 37 j k k', '91 87 i i j', '92 87 j k k'])
# the spine: a short iron bar from the wheel to the hips
F.ybar(79, 86, [(79, 62)], 'Iijk')
# the chest: a cartwheel rim, dark inside; four broken stubs of spoke
RIM_O = [3, 6, 8, 10, 11, 12, 13, 14, 15, 16, 16, 17, 17, 17, 18, 18, 18, 18, 18]   # half-widths for rows 44..62 (middle (64,62)), mirrored below
RIM_I = [5, 7, 9, 10, 11, 12, 13, 13, 14, 14, 14, 15, 15, 15, 15]                   # the inside, rows 48..62, mirrored below
for dy in range(-18, 19):
    y = 62 + dy; ho = RIM_O[18 - abs(dy)]; hi = RIM_I[14 - abs(dy)] if abs(dy) <= 14 else -1
    for x in range(64 - ho, 64 + ho + 1):
        d = abs(x - 64)
        if d <= hi: F.L[y][x] = 'O' if (dy < -8 or (x - 64) < -9) and d >= hi - 1 else 'k'
        else: F.L[y][x] = ('I' if (dy < 0 and x <= 64) else 'j') if d == ho or abs(dy) == 18 else '2' if (dy <= 0 and x <= 66) else '4' if (dy > 6 and x > 62) else '3'
F.rows(['50 52 3 a', '51 53 3 a', '52 54 3 a', '53 55 a', '50 75 a 3', '51 74 a 3', '52 73 a n', '74 52 3 a', '73 53 3 a', '72 54 a', '74 75 a n', '73 74 a n', '72 73 n'])
# the shoulders: one long split beam, weathered, the door side higher; the split opens at its right end
F.xbar(18, 110, [(18, 31), (24, 32), (30, 33), (36, 34), (42, 35), (48, 36), (54, 37), (60, 38), (66, 39), (72, 40), (78, 41), (84, 42), (90, 43), (96, 44), (102, 45), (108, 46)], 'AAaaann')
F.rows(['34 19 n', '35 19 n', '36 20 n', '33 18 a', '34 18 a', '35 18 n', '36 18 n',
        '45 84 O*3', '46 87 O*6', '47 93 O*6', '48 99 O*8', '49 105 O*6', '45 111 A A', '46 111 A a a', '51 109 n n n _', '52 109 _ _', '53 110 _',
        '35 30 n n', '37 44 n n n', '38 52 n', '41 70 n n', '36 38 A', '39 58 A A', '42 76 A', '33 26 a'])
# the neck: a forked post that holds the horn
F.ybar(28, 37, [(28, 59)], '12334')
F.ybar(18, 27, [(18, 53), (20, 54), (22, 55), (24, 56), (26, 57)], '123')
F.ybar(20, 27, [(20, 67), (22, 66), (24, 65), (26, 63)], '1234')
# a chain dangling from the beam's left end
F.rows(['38 20 I', '39 20 j', '40 21 I', '41 21 j', '42 20 I', '43 20 j', '44 21 I', '45 21 j', '46 21 I', '47 22 j', '48 22 I', '49 22 j', '50 21 I', '51 21 j',
        '52 22 I', '53 22 j', '54 22 I i', '55 22 j k'])
# the left arm: a bent iron bar from the shoulder, an elbow of hub and rope, a wooden pole up across the body, an iron hook
F.ybar(39, 60, [(39, 26), (42, 25), (45, 24), (48, 23), (50, 21), (53, 19), (56, 17), (59, 15)], 'Iijk')
F.xbar(19, 46, [(19, 58), (21, 57), (24, 56), (27, 55), (29, 54), (32, 53), (35, 52), (38, 51), (41, 50), (44, 49)], '12334')
F.rows(['57 13 i I I i', '58 12 i I R R i j', '59 11 i I R A c i j', '60 11 i R A c i j k', '61 11 i i R A c j k', '62 11 j i i R c j k', '63 12 j j i j k k', '64 13 j k k k',
        '44 47 I i', '45 47 I i j', '46 47 . I i j', '47 48 . I i j', '48 46 I . . i j', '49 46 I i i j k', '50 47 i j k', '43 46 I'])
# the right arm: a timber wound with rope, a hub, a split slat hanging
F.ybar(47, 69, [(47, 98), (50, 99), (53, 100), (56, 101), (59, 102), (62, 104), (65, 105), (68, 106)], 'AAaann')
F.rows(['51 99 R*5 c', '52 99 A*4 c c', '57 101 R*5 c', '58 101 A*4 c c', '63 104 R*5 c', '64 104 A*4 c c',
        '68 106 i I I I i', '69 105 i I R R I i j', '70 105 i R A c i j k', '71 105 i i R A c j k', '72 105 j i i R c j k', '73 106 j j i j k k', '74 107 j k k k'])
F.ybar(75, 92, [(75, 108), (80, 107), (86, 106)], 'Aaan')
F.rows(['93 106 a n . n', '94 106 n . . n', '95 109 n', '84 107 O', '85 107 O', '86 107 O', '87 107 O', '88 108 O'])
# lashings where the arms and the neck meet the beam
F.rows(['32 24 R R R', '33 23 R A A A R', '34 23 c A R A c', '36 24 R A c', '38 25 c c', '44 97 R R R', '45 96 R A A A R', '46 96 c A R A c', '50 98 c c',
        '37 57 R*7', '38 57 A c A A c A A', '39 58 c*6'])
F.outline()
# small arcs of static between joints, over everything: what holds him together
F.rows(['55 8 z', '56 9 W z', '57 8 z', '58 9 z', '53 10 z', '54 9 z',
        '76 67 z', '77 68 W', '78 67 z z', '79 69 z', '77 70 z', '78 71 W z',
        '64 113 z', '65 114 W z', '66 113 z', '67 115 z', '63 112 z',
        '39 15 z', '40 16 W', '41 15 z', '42 17 z'])
F.write('static_frame_1.txt', 'Static, the bare frame, standing 1 (128x128, never mirrored, feet row 123 at x 50 and 88; the spark goes at (57,62))')

# ======================================================= the horn =======================================================
Hn = Grid(64, 64)
# the cone and the tube behind the bell, sloping down to the mouthpiece (the horn is tilted up): top and bottom edges as steps
CT = [(20, 17), (21, 18), (23, 19), (24, 20), (26, 21), (27, 22), (29, 23), (30, 24), (32, 25), (33, 26), (35, 27), (36, 28), (38, 29), (39, 30), (41, 31), (42, 32),
      (44, 33), (47, 34), (52, 35), (57, 36), (58, 35), (59, 34), (60, 33)]
CB = [(20, 45), (23, 44), (29, 43), (35, 42), (41, 41), (46, 40), (58, 41), (59, 42), (60, 43)]
for x in range(20, 63):
    t = [v for a, v in CT if a <= x][-1]; bb = [v for a, v in CB if a <= x][-1]; n = bb - t + 1
    for k in range(n):
        f = k / float(n); band = x in (34, 35, 46, 47) or x >= 58
        Hn.L[t + k][x] = ('B' if k == 0 else 'b' if f < 0.4 else 'g' if f < 0.75 else 'G') if band else ('b' if k == 0 else 'g' if f < 0.4 else 'G' if f < 0.75 else 'c')
# the bell: a wide oval mouth turned partly towards us: a thick bright rim, a dark throat
BELL_H = [2, 4, 5, 6, 7, 8, 8, 9, 9, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 2]      # half-widths, rows 13..47
BELL_C = [(13, 18), (19, 17), (27, 16), (35, 15), (42, 14)]                                                                             # its middle column: it leans
for i, h in enumerate(BELL_H):
    y = 13 + i; cx = [v for a, v in BELL_C if a <= y][-1]
    for x in range(cx - h, cx + h + 1):
        d = h - abs(x - cx); r = (x - cx) / float(h)
        if d <= 2 or i < 2 or i > 32: c = ('B' if d == 0 else 'b' if d == 1 else 'g') if (x <= cx or i < 14) else ('b' if d == 0 else 'g' if d == 1 else 'G')
        else: c = 'G' if r > 0.5 else 'c' if r > 0.15 else 'k'
        Hn.L[y][x] = c
Hn.rows([# the deepest dark of the throat
         '24 11 O*4', '25 10 O*6', '26 10 O*7', '27 9 O*8', '28 9 O*8', '29 9 O*8', '30 9 O*8', '31 9 O*7', '32 9 O*7', '33 9 O*6', '34 10 O*5', '35 10 O*4', '36 11 O*2',
         # a big dent in the rim, top left, that makes the mouth crooked: the rim is pushed in, with a hard crease
         '16 12 _ _', '17 10 _ _ _', '18 9 _ _ _ _', '19 8 _ _ _ _', '20 7 _ _ _ _ _', '21 7 _ _ _ _', '22 6 _ _ _ _', '23 6 _ _ _', '24 6 _ _',
         '16 14 B b', '17 13 B b g', '18 13 B b c', '19 12 B b c c', '20 12 B b c k', '21 11 B b c k', '22 10 B b c k', '23 9 B b c', '24 8 B b g', '25 7 B b',
         # two raised bands, a dent in the tube, scratches of light
         '37 38 c c', '38 39 c', '33 50 B B', '30 40 b b', '27 30 B', '28 31 B'])
Hn.outline()
Hn.write('static_horn_1.txt', 'Static, the brass horn, whole (64x64; its middle (32,32) hangs at (58,20) on the frame)')

# ======================================================= the door =======================================================
D = Grid(64, 64)
DLEAN = lambda y: 15 + (y * 10) // 59                       # the door leans: its left edge, row by row. Everything on it is typed from that edge ('rel')
# five straight planks, 4 px each, with a thin dark gap between; the top is square but crooked, and its right corner is broken off
TOPO = {0: 0, 1: 0, 2: 0, 3: 0, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 1, 17: 2, 18: 3, 19: 5, 20: 6, 21: 7, 22: 9, 23: 10}
BOTO = {0: 0, 1: 0, 2: 0, 3: 0, 4: -1, 5: -1, 6: -1, 7: -1, 8: -1, 9: -1, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2}
for y in range(64):
    for rel in range(24):
        top = 5 - rel // 6 + TOPO[rel]; bot = 61 - rel // 6 + BOTO[rel]
        if top <= y <= bot:
            D.L[y][DLEAN(y) + rel] = 'u' if rel in (4, 9, 14, 19) else ('A' if y == top else 'a') if rel >= 16 and y - top < 2 else 'T' if y == top else 'q'
def drel(lines):
    D.rows(['%s %d %s' % (l.split()[0], DLEAN(int(l.split()[0])) + int(l.split()[1]), ' '.join(l.split()[2:])) for l in lines])
# two long hinge straps from the left side only, ending in a point; the hinge's knuckle sticks out past the edge; a shadow under each
for sy in (14, 46):
    for rel in range(-2, 17):
        ys = sy - max(rel, 0) // 6; x = DLEAN(ys) + rel
        if rel < 0: D.L[ys - 1][x], D.L[ys][x], D.L[ys + 1][x] = ('I', 'i', 'j') if rel == -2 else ('i', 'j', 'k')
        elif rel <= 12: D.L[ys - 1][x], D.L[ys][x], D.L[ys + 1][x], D.L[ys + 2][x] = 'I', 'i', 'j', 't'
        else: D.L[ys][x], D.L[ys + 1][x] = 'i', 't'
drel(['13 2 W', '12 8 W', '45 2 W', '44 8 W',
      # a big iron ring hanging from its plate
      '25 16 I I i', '26 16 I i j', '27 16 i j j', '28 16 j j k', '29 17 j',
      '30 16 I i i j', '31 15 I . . . . j', '32 15 i . . . . j', '33 15 i . . . . k', '34 15 j . . . . k', '35 16 j k k k', '36 17 t t t',
      # the paint has come off in large flakes: bare grey wood, each flake on one plank
      '22 1 a a', '23 0 a A a', '24 0 A A a a', '25 0 a A A n', '26 1 a A n', '27 1 a n', '28 2 n',
      '33 11 a a', '34 10 a A a', '35 10 A A a n', '36 10 a A A n', '37 10 a A a n', '38 11 a a n', '39 11 a n',
      '7 5 a a a', '8 5 A A a a', '9 5 a A a n', '10 6 a a n', '11 7 n',
      '50 16 a a', '51 15 a A a', '52 15 A A a n', '53 15 a A a n', '54 15 a a n n', '55 16 n n',
      '18 21 a a', '19 20 a A a', '20 20 a A a n', '21 21 a n',
      '57 1 a a', '58 0 a A a', '59 0 A a a n', '60 0 a a n n', '61 0 a n n n',
      # paler worn paint beside the flakes, and a little grain
      '21 1 T T', '32 11 T T', '49 16 T T', '17 21 T T', '29 6 t', '30 6 t', '31 6 t', '32 6 t', '20 12 t', '21 12 t', '22 12 t', '23 12 t', '42 7 t', '43 7 t', '44 7 t',
      '40 21 t', '41 21 t', '42 21 t', '43 21 t', '52 2 t', '53 2 t', '54 2 t', '37 1 T', '38 1 T', '39 1 T', '24 22 T', '25 22 T', '55 11 T', '56 11 T'])
D.outline()
D.write('static_door_1.txt', 'Static, the castle door, whole (64x64; its middle (32,32) hangs at (36,68) on the frame)')

# ======================================================= the barrel =======================================================
Bq = Grid(64, 64)
BL = [(13, 20), (15, 19), (18, 18), (21, 17), (28, 16), (39, 17), (44, 18), (46, 19), (48, 20), (50, 21)]
BR = [(13, 42), (15, 43), (17, 44), (19, 45), (22, 46), (28, 47), (39, 46), (43, 45), (45, 44), (47, 43), (49, 42), (51, 41)]
for y in range(13, 52):
    l = [v for a, v in BL if a <= y][-1]; r = [v for a, v in BR if a <= y][-1]
    for x in range(l, r + 1):
        f = (x - l) / float(r - l)
        if y in (16, 26, 37, 47): c = 'I' if f < 0.3 else 'i' if f < 0.7 else 'j'
        elif y in (17, 27, 38, 48): c = 'j' if f < 0.7 else 'k'
        elif y <= 14: c = 'k' if 0.12 < f < 0.88 else '3'
        elif (x - 16) % 6 == 0: c = 'c' if f < 0.65 else 'k'
        else: c = '3' if f < 0.1 else '2' if f < 0.32 else '3' if f < 0.65 else 'c'
        Bq.L[y][x] = c
Bq.rows([# the mallet head out of its bottom: a block of weathered wood with an iron band at each end
         '52 27 a a a n', '53 27 a a a n', '54 20 I A*15 i j', '55 20 I A*15 j k', '56 20 i a*15 j k', '57 20 i a*15 k k', '58 20 j n*15 k k',
         '55 26 n', '56 30 n n', '57 34 n', '20 25 1', '21 25 1', '30 21 1', '31 21 1', '41 24 2', '33 34 c', '34 34 c', '23 30 c', '43 28 c c'])
Bq.outline()
Bq.write('static_barrel_1.txt', 'Static, the barrel, whole (64x64; its middle (32,32) hangs at (108,99) on the frame)')

# ======================================================= the shield =======================================================
S = Grid(64, 64)
SH = [1, 3, 4, 5, 6, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3, 1]                                   # half-widths, rows 17..47
SC = [(17, 34), (21, 33), (28, 32), (36, 31), (43, 30)]                                                                         # its middle column, row by row: it tilts
for i, h in enumerate(SH):
    y = 17 + i; cx = [v for a, v in SC if a <= y][-1]
    for x in range(cx - h, cx + h + 1):
        d = h - abs(x - cx); top = i < 3 or i > 27
        S.L[y][x] = ('I' if x < cx and i < 20 else 'j' if x > cx and i > 11 else 'i') if d <= 2 or top else ('A' if (x - cx) < -2 and i < 18 else 'n' if (x - cx) > 3 else 'a')
S.rows([# the boards of its face, an iron boss seen from the side, a dent, a piece missing from the rim, glints
        '22 33 n', '24 33 n', '26 32 n', '37 31 n', '39 31 n', '41 30 n',
        '29 31 I I i', '30 30 I I i j', '31 30 I i i j', '32 30 I i j j', '33 30 i i j k', '34 31 j j k',
        '37 26 n n', '38 26 k k', '39 27 n',
        '38 38 _ _', '39 37 _ _ _', '40 37 _ _ _', '41 38 _ _',
        '21 28 W', '22 27 W', '28 24 W'])
S.outline()
S.write('static_shield_1.txt', 'Static, the shield seen turned, whole (64x64; its middle (32,32) hangs at (76,91) on the frame)')

# ======================================================= the spark =======================================================
P = Grid(32, 32)
# a crooked bolt: a short prong up, a longer arm out to the right, a long tail down to the left; the eyes in its thickest part
P.rows(['9 20 e', '10 19 e y e', '11 17 e e y y e', '12 14 e e e y W y e . e e', '13 13 e y y y W W y e e y e', '14 13 e y W O W W O y y y e',
        '15 14 e W O W W O W y e e', '16 14 e y W W W y e', '17 13 e y W W y e', '18 12 e y W y e', '19 11 e y y e', '20 11 e y e', '21 10 e y e', '22 10 e e'])
P.write('static_spark_1.txt', 'Static, the spark, 1 (32x32; its middle (16,16) goes at (57,62) on the frame): lightning with two wide eyes, no dark outline')
