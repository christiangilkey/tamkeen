"""Yutu, the jade moon hare: standing frame, THIRD VERSION, typed from an empty grid (64x64, faces right, ground on
row 62). The look the owner approved on 2026-12-25 (same pose and size, the face, the spiral of light on the haunch,
the moon orb under the collar, the mortar and pestle), with no old pixel underneath: this file reads no other picture.
The second version was plainer than the approved look, so this one brings the richness back (the hub, 2026-12-25):
two thin front legs with the dark gap between them; pale chest fur under the orb; a clear haunch whose dark edge
curves over the belly; a waist in the line of the back; a shoulder blade; the bands of the back bending round the
rump; more dark green and a little teal underneath; the ears' groove of light in a broken rhythm.
Light from the top left.

Typed by hand, part by part, far parts first: ROWS as 'y x tokens' (a letter, or letter*count). An outline pass then
closes the outer edge. STRS places typed strings ('.' leaves what is there). Writes yutu_v3_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'W': '#ffffff', 'H': '#cddf6c', '1': '#91db69', '2': '#1ebc73', '3': '#239063', 'D': '#165a4c', 'R': '#0b8a8f', 'r': '#0eaf9b',
       'a': '#8ff8e2', 'c': '#c7dcd0', 'y': '#b2ba90', 'o': '#92a984', 'M': '#323353', 'P': '#c7dcd0', 'Q': '#9babb2', 'V': '#7f708a', 'u': '#694f62',
       'g': '#ab947a', 'G': '#966c6c', 'N': '#3e3546'}
L = [['.'] * W for _ in range(H)]
def rows(lines):
    for line in lines:
        p = line.split(); y, x = int(p[0]), int(p[1])
        for tok in p[2:]:
            ch, n = (tok.split('*') + ['1'])[:2]
            for _ in range(int(n)):
                if ch != '.': L[y][x] = ch
                x += 1

def strs(lines):
    for y, x, row in lines:
        for i, ch in enumerate(row):
            if ch != '.': L[y][x + i] = ch

rows([# the far ear: upright, its teal inside towards us, the light in it broken twice
      '1 44 3 r 3', '2 44 3 r r 3', '3 44 3 r R 3', '4 45 3 r R 3', '5 45 3 R R D', '6 45 3 r R D', '7 45 3 3 r R D', '8 46 3 r R D', '9 46 3 R R D',
      '10 46 3 R R D', '11 46 3 R D D', '12 46 3 R D D', '13 45 3 3 D D D',
      # the near ear: leaning back; the carved groove of light runs down it in a broken rhythm: long, gap, short, gap, long
      '1 33 H 1 2', '2 33 H 1 1 2', '3 34 H 1 a 2', '4 34 1 1 W a 2', '5 35 1 1 a a 2', '6 35 1 1 2 D 2 3', '7 36 1 1 D a 2 3', '8 37 1 1 2 D 2 3',
      '9 37 1 1 2 a 2 3', '10 38 1 1 a a 2 3', '11 39 1 2 D 2 3', '12 39 1 2 2 2 3 3', '13 40 2 2 2 3 3',
      # the tail: a pale puff
      '37 12 c', '38 11 c c', '39 10 W c c y', '40 10 c c y y', '41 10 c y y o', '42 11 y o o', '43 12 o o'])

strs([# neck and trunk. The line of the back dips a little behind the shoulder (the waist) and rounds over the rump.
      # Along it the bands lie one under the other: the lit edge, light jade, jade, shade. On the shoulder: the blade,
      # a crease behind it and one in front. Under the trunk: dark green, with teal light off the ground at the very bottom.
      # The dark line from the tail over the top of the thigh and down to the belly is the haunch's edge.
      (24, 38, 'H1122'),
      (25, 38, 'H1122233DD'),
      (26, 37, 'H11122233DD'),
      (27, 36, 'H1112222333'),
      (28, 34, 'HHH1122222333'),
      (29, 32, 'HHH111222223333'),
      (30, 30, 'HHH11113112'),
      (31, 29, 'HHH11123H111333333'),
      (32, 27, 'HHH111223HH112333333'),
      (33, 25, 'HHH11112223H1112333333'),
      (34, 22, 'HHH1111122223311122333333'),
      (35, 20, 'HHH111112222333311222333333'),
      (36, 18, 'HHH1111122223333333122233DDDD'),
      (37, 17, 'HH111122223333333333DD112DDDDD'),
      (38, 16, 'HH111DDDDDDD3333DDDDDDD...DDDDD'),
      (39, 15, 'H11DDD.......DDD333DDDDD...DDDDD'),
      (40, 14, '11DD.............DD3DDDDD...DDDDD'),
      (41, 14, 'DD.................DDDDDR...DDDD'),
      (42, 13, 'D....................DDDRR...DDDD'),
      (43, 35, 'DR.....DDDD'),
      (44, 35, 'D'),
      # the far front leg: thin, in shade
      (44, 44, '3D'), (45, 44, '3D'), (46, 44, '3D'), (47, 44, '3D'), (48, 44, '3D'), (49, 44, '3D'), (50, 44, '3D'), (51, 44, '3D'),
      (52, 44, '3D'), (53, 44, '3D'), (54, 44, '3D'), (55, 44, '3D'), (56, 44, '3D'), (57, 44, '3D'),
      (58, 44, '33D'), (59, 44, '333D'), (60, 44, 'DDDD'),
      # the dark gap between the two legs
      (44, 42, 'OO'), (45, 42, 'OO'), (46, 42, 'OO'), (47, 42, 'OO'), (48, 42, 'OO'), (49, 42, 'OO'), (50, 42, 'OO'), (51, 42, 'OO'),
      (52, 42, 'OO'), (53, 42, 'OO'), (54, 42, 'OO'), (55, 42, 'OO'), (56, 42, 'OO'), (57, 42, 'OO'),
      # the near front leg: thin; a seam of jade light down it, broken at the knee and the wrist
      (37, 39, '112'), (38, 39, '112'), (39, 39, '112'), (40, 39, '1a2'), (41, 39, '1a2'), (42, 39, '1a2'), (43, 39, '1a2'), (44, 39, '1a2'),
      (45, 39, '1a2'), (46, 39, '1a2'), (47, 39, '112'), (48, 39, '1a2'), (49, 39, '1a2'), (50, 39, '1a2'), (51, 39, '1a2'), (52, 39, '1W2'),
      (53, 39, '112'), (54, 39, '122'), (55, 39, '122'), (56, 39, '122'), (57, 39, '122'),
      (58, 38, '11222'), (59, 38, '11O22'), (60, 38, 'DDDDD'),
      # the haunch: one round mass under its dark edge, one curve from the tail round to the foot (its left edge steps in
      # toward the heel); lit at the top left, dark and a little teal at the bottom right
      (39, 21, 'HHH1111'),
      (40, 18, 'HHHHH11111222'),
      (41, 16, 'HHHHHH11111222233'),
      (42, 14, '1HHHHHH1111112222333'),
      (43, 13, '11HHHHH111111122222333'),
      (44, 13, '111111111111222222333D'),
      (45, 13, '111111111122222223333D'),
      (46, 13, '111111112222222233333D'),
      (47, 13, '111111222222222333333D'),
      (48, 14, '11112222222223333333D'),
      (49, 14, '1112222222223333333DD'),
      (50, 14, '2222222222233333333DD'),
      (51, 15, '22222222333333333DDD'),
      (52, 15, '322222233333333DDDD'),
      (53, 16, '322233333333DDDDDD'),
      (54, 16, '3333333333DDDDDDR'),
      (55, 17, '33333DDDDDDDDRR'),
      (56, 18, 'DDDDDDDDDRRRR'),
      (57, 19, 'DDDDDDDDDD'),
      (52, 30, 'W')])                                                              # one glint of polish low on it

rows([# the spiral of light carved on it
      '46 21 a*4', '47 20 a', '48 19 a . . a a . . a', '49 18 a . . a . . a W . a', '50 18 a . . a . a . . . a', '51 19 a . . a . . . a',
      '52 20 a . . . . a', '53 21 a*4',
      # the long hind foot on the ground, a seam of light along it
      '58 12 H 1*10 2*8 3*5', '59 12 1*2 2*11 3*9 2 1', '60 12 3*4 a*17 W 2 2 3', '61 13 D*24',
      # the collar, and the moon orb hanging from it
      '27 36 r*4', '28 36 M*4 r*4', '29 38 M*5 r*4', '30 41 M*6',
      '31 42 r a r', '32 41 r a W a r', '33 41 a W W P a', '34 41 r a P a r', '35 42 r a r'])

strs([# the pale chest fur: a bib down the front under the collar, its tufts breaking the outline; the orb hangs over it
      (31, 45, 'cy'), (32, 46, 'cy'), (33, 46, 'cy'), (34, 46, 'yo'), (35, 45, 'cyo'),
      (36, 43, 'ccyyo'), (37, 44, 'ccyo'), (38, 43, 'ccyy'), (39, 44, 'cyyo'), (40, 44, 'cyo'), (41, 43, 'cyyo'), (42, 44, 'yyo'), (43, 44, 'yo')])

rows([# the head: lit on top, the eye of jade light under a dark brow, the pale muzzle, the nose
      '13 41 H H H 1 1 1 2 2', '14 41 H H H H 1 1 1 1 2 2', '15 40 H H H 1 1 1 1 1 1 2 2 2 2', '16 40 H H 1 1 1 1 2 O O O O 1 1 1',
      '17 40 1 1 1 1 2 2 2 O r a O 2 1 1 c', '18 40 1 1 1 2 2 2 2 O a W O 2 c c c c', '19 40 1 2 2 2 2 2 2 2 O O 2 c c c c y O',
      '20 41 2 2 2 2 3 3 2 2 2 2 c c y y o O', '21 41 2 3 3 3 3 3 3 3 2 2 y y o o o', '22 41 3*9 D o o o', '23 42 3*5 D*5', '24 43 3 D*5',
      # the mortar of pale moon stone, standing clear of the paw, and its wooden pestle
      '51 53 P P N N N N N Q Q', '52 52 W P P N N N N N Q Q V', '53 52 W W P P P P P Q Q Q V', '54 53 W P P P P Q Q Q V', '55 53 P P P P P Q Q V V',
      '56 53 P P P P Q Q Q V u', '57 54 P P Q Q Q V u', '58 54 P Q Q Q V V u', '59 55 Q Q V V u', '60 54 P Q Q Q V V u', '61 53 Q Q Q V V V u u u',
      '42 59 g g G', '43 60 g G', '44 60 g G', '45 59 g G', '46 59 g G', '47 59 g G', '48 58 g G', '49 58 g G', '50 58 g G', '51 57 g G', '52 57 g G'])

# ---- tidy pass (the hub, 2026-12-25: no scattered single pixels, every pixel belongs to a shape you can name). Typed by hand: (x, y, tone) ----
TIDY = [(37, 6, 'a'), (38, 7, 'a'), (39, 7, 'D'), (39, 8, 'a'), (39, 9, 'a'), (40, 9, 'D'), (41, 10, 'D'),   # the near ear: its fold was a dotted line; now one dark groove with a lit edge beside it
        (41, 31, '2'),                                                                                  # the shade under the collar joins into one line
        (35, 59, '2')]                                                                                  # a loose light pixel at the end of the foot
for x, y, c in TIDY:
    assert L[y][x] != '.', (x, y)
    L[y][x] = c

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Yutu, the jade moon hare, standing 1, third version, typed from an empty grid (64x64, faces right, ground row 62).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'yutu_v3_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('yutu_v3_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
