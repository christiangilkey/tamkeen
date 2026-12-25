"""Yutu, the jade moon hare: standing frame, SECOND VERSION, typed from an empty grid (64x64, faces right, ground on
row 62). The look the owner approved on 2026-12-25 (same pose and size, the face, the spiral of light on the haunch,
the moon orb under the collar, the mortar and pestle), but no old pixel underneath: this file reads no other picture.
Fixes asked for: a bigger mortar, standing clear of the paw. Light from the top left, so the back, the top of the
head and the haunch catch it and the chest, belly and far limbs fall into shade.

Typed by hand, part by part, far parts first: ROWS as 'y x tokens' (a letter, or letter*count). An outline pass then
closes the outer edge. Writes yutu_v2_1.txt."""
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

rows([# the far ear: upright, its teal inside towards us
      '1 44 3 r 3', '2 44 3 r r 3', '3 44 3 r R 3', '4 45 3 r R 3', '5 45 3 r R D', '6 45 3 r R D', '7 45 3 3 r R D', '8 46 3 r R D', '9 46 3 r R D',
      '10 46 3 R R D', '11 46 3 R D D', '12 46 3 R D D', '13 45 3 3 D D D',
      # the near ear: leaning back, a carved groove of jade light down it
      '1 33 H 1 2', '2 33 H 1 1 2', '3 34 H 1 a 2', '4 34 1 1 W a 2', '5 35 1 1 a a 2', '6 35 1 1 D a 2 3', '7 36 1 1 D a 2 3', '8 37 1 1 D a 2 3',
      '9 37 1 1 2 a 2 3', '10 38 1 1 2 2 2 3', '11 39 1 2 2 2 3', '12 39 1 2 2 2 3 3', '13 40 2 2 2 3 3',
      # the tail: a pale puff
      '37 12 c', '38 11 c c', '39 10 W c c y', '40 10 c c y y', '41 10 c y y o', '42 11 y o o', '43 12 o o',
      # neck and body: the back lit along its top, the chest and belly in shade
      '24 38 H 1 1 2 2 2 3 3 D D D', '25 38 H 1 1 2 2 2 3 3 D D', '26 37 H 1 1 1 2 2 2 3 3 3 D', '27 36 H 1 1 1 2 2 2 2 3 3 3',
      '28 34 H*2 1*3 2*5 3*3', '29 32 H*2 1*4 2*6 3*3', '30 30 H*2 1*5 2*6 3*4', '31 28 H*2 1*6 2*7 3*4', '32 26 H*2 1*7 2*8 3*4',
      '33 24 H*2 1*8 2*9 3*4', '34 22 H*2 1*9 2*10 3*4', '35 21 H*2 1*9 2*11 3*4', '36 19 H*2 1*10 2*12 3*4', '37 18 H*2 1*10 2*13 3*4',
      '38 17 H*2 1*10 2*13 3*5', '39 16 H 1*10 2*14 3*6', '40 14 1*10 2*15 3*8', '41 14 1*8 2*15 3*10', '42 14 2*16 3*14 D*3',
      '43 30 3*4 D*4', '44 30 D*5',
      # the shoulder: a crease behind it, a little light on it
      '30 37 3', '31 36 3', '32 36 3', '33 35 3', '34 35 3', '35 35 3', '36 36 3', '37 36 3', '38 37 3', '32 38 1', '33 38 1 1', '34 38 1 1', '35 39 1',
      # the far front leg, in shade, and its paw
      '38 45 3 3 D', '39 45 3 3 D', '40 45 3 3 D', '41 45 3 3 D', '42 45 3 3 D', '43 45 3 3 D', '44 45 3 3 D', '45 45 3 3 D', '46 45 3 3 D',
      '47 45 3 3 D', '48 45 3 3 D', '49 45 3 3 D', '50 45 3 3 D', '51 45 3 3 D', '52 45 3 3 D', '53 45 3 3 D', '54 45 3 3 D', '55 45 3 3 D',
      '56 45 3 3 D', '57 45 3 3 D', '58 45 3 3 D', '59 45 3 3 3 D', '60 45 D*4',
      # the near front leg: a seam of jade light down it; the dark between the two legs; the armpit
      '37 39 1 1 2 2 3 O', '38 39 1 1 2 2 3 O', '39 38 D 1 1 2 2 3 O', '40 38 D 1 1 2 2 3 O', '41 38 D 1 1 2 2 3 O', '42 38 D 1 1 2 a 3 O',
      '43 39 1 1 2 a 3 O', '44 39 1 1 2 a 3 O', '45 39 1 1 2 a 3 O', '46 39 1 1 2 a 3 O', '47 39 1 1 2 a 3 O', '48 39 1 1 2 a 3 O',
      '49 39 1 1 2 a 3 O', '50 39 1 1 2 a 3 O', '51 39 1 1 2 a 3 O', '52 39 1 1 2 a 3 O', '53 39 1 1 2 2 3 O', '54 39 1 1 2 2 3 O',
      '55 39 1 1 2 2 3 O', '56 39 1 1 2 2 3 O', '57 39 1 1 2 2 3 O', '58 38 1 1 2 2 2 3 O', '59 38 1 1 2 O 2 2 3 O', '60 38 D*7 O',
      # the haunch: one round mass, lit at the top left, dark and a little teal at the bottom right
      '39 19 H*3 1*4 2*2', '40 17 H*5 1*5 2*3', '41 15 1 H*6 1*5 2*4 3', '42 14 1 H*6 1*6 2*4 3*2', '43 13 1*2 H*4 1*7 2*5 3*2 D',
      '44 13 1*12 2*6 3*2 D', '45 13 1*10 2*7 3*3 D', '46 13 1*8 2*8 3*4 D', '47 13 1*6 2*9 3*5 D', '48 13 1*5 2*9 3*6 D', '49 13 1*4 2*9 3*6 D*2',
      '50 13 2*12 3*7 D*2', '51 13 2*10 3*8 D*3', '52 13 3 2*8 3*8 D*4', '53 13 3*2 2*5 3*9 D*5', '54 14 3*12 D*6 R', '55 14 3*8 D*8 R*2',
      '56 15 D*12 R*4', '57 16 D*13',
      # the top of the thigh shows against the flank
      '38 28 3 3', '39 30 3 3', '40 32 3', '41 33 3', '42 34 3', '43 34 3',
      # the spiral of light carved on it
      '46 21 a*4', '47 20 a', '48 19 a . . a a . . a', '49 18 a . . a . . a W . a', '50 18 a . . a . a . . . a', '51 19 a . . a . . . a',
      '52 20 a . . . . a', '53 21 a*4',
      # the long hind foot on the ground, a seam of light along it
      '58 12 H 1*10 2*8 3*5', '59 12 1*2 2*11 3*9 2 1', '60 12 3*4 a*17 W 2 2 3', '61 13 D*24',
      # the collar, and the moon orb hanging from it
      '27 36 r*4', '28 36 M*4 r*4', '29 38 M*5 r*4', '30 41 M*6',
      '31 42 r a r', '32 41 r a W a r', '33 41 a W W P a', '34 41 r a P a r', '35 42 r a r',
      # the head: lit on top, the eye of jade light under a dark brow, the pale muzzle, the nose
      '13 41 H H H 1 1 1 2 2', '14 41 H H H H 1 1 1 1 2 2', '15 40 H H H 1 1 1 1 1 1 2 2 2 2', '16 40 H H 1 1 1 1 2 O O O O 1 1 1',
      '17 40 1 1 1 1 2 2 2 O r a O 2 1 1 c', '18 40 1 1 1 2 2 2 2 O a W O 2 c c c c', '19 40 1 2 2 2 2 2 2 2 O O 2 c c c c y O',
      '20 41 2 2 2 2 3 3 2 2 2 2 c c y y o O', '21 41 2 3 3 3 3 3 3 3 2 2 y y o o o', '22 41 3*9 D o o o', '23 42 3*5 D*5', '24 43 3 D*5',
      # the mortar of pale moon stone, bigger and standing clear of the paw, and its wooden pestle
      '51 53 P P N N N N N Q Q', '52 52 W P P N N N N N Q Q V', '53 52 W W P P P P P Q Q Q V', '54 53 W P P P P Q Q Q V', '55 53 P P P P P Q Q V V',
      '56 53 P P P P Q Q Q V u', '57 54 P P Q Q Q V u', '58 54 P Q Q Q V V u', '59 55 Q Q V V u', '60 54 P Q Q Q V V u', '61 53 Q Q Q V V V u u u',
      '42 59 g g G', '43 60 g G', '44 60 g G', '45 59 g G', '46 59 g G', '47 59 g G', '48 58 g G', '49 58 g G', '50 58 g G', '51 57 g G', '52 57 g G'])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Yutu, the jade moon hare, standing 1, second version, typed from an empty grid (64x64, faces right, ground row 62).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'yutu_v2_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('yutu_v2_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
