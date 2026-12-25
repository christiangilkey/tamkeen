"""Selkie, the seal who wears her own skin as a hooded cloak: standing frame, THIRD VERSION, typed from an empty grid
(64x64, faces right, ground on row 61). The look the owner approved on 2026-12-25 (same pose and size, the red eye,
the pale muzzle, the shell clasp on its kelp cord, the pelt worn as a hood and cloak down to the tail), but no old
pixel underneath: this file reads no other picture. The cloak is the brighter one of the second version (pale silver, a
white sheen, few dark spots). The second version was plainer than the approved look, so this one brings the richness
back (the hub, 2026-12-25): the cloak's lower hem is ragged, with four hanging tips of different lengths; the body
tapers toward the tail and curves in behind the flipper; four wet streaks of different lengths follow that curve;
the flipper's finger bones show as soft ridges with a knuckle each. Light from the top left: the cloak's outer edge
and the shoulder catch it; pale blue water light runs along the belly and under the jaw.

Typed by hand, part by part, far parts first: ROWS as 'y x tokens' (a letter, or letter*count; '.' skips). An outline
pass then closes the outer edge. STRS places typed strings ('.' leaves what is there). Writes selkie_v3_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 64, 64
LEG = {'O': '#2e222f', 'h': '#8ff8e2', '1': '#30e1b9', '2': '#0eaf9b', '3': '#0b8a8f', 'd': '#0b5e65', 'W': '#ffffff', 'S': '#c7dcd0', 'T': '#9babb2',
       'U': '#7f708a', 'V': '#694f62', 'g': '#8fd3ff', 'a': '#484a77', 'r': '#323353', 'e': '#f04f78', 'k': '#fdcbb0', 'l': '#fca790', 'j': '#cf657f',
       'v': '#1ebc73', 'w': '#239063'}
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

rows([# the tail: an upper fluke, the stalk, a broader lower fluke
      '42 2 2', '43 2 2 3', '44 3 2 3', '45 3 2 3 3', '46 4 2 3 3', '47 5 2 3', '48 5 2 3 3', '49 6 2 3 d', '50 7 2 3 d',
      '51 7 3 3 d', '52 7 3 3 d', '53 6 3 3', '54 6 2 3', '55 5 2 3 3 d', '56 4 2 3 3 3 d', '57 3 2 3 3 d', '58 3 3 3 d', '59 2 3 d',
      ])
strs([# the body under the cloak: the cloak's shadow along the top, the lit swell of the flank, then shade. It tapers toward
      # the tail and its underside curves up and in behind the flipper, with water light along that curve. Four wet
      # streaks of different lengths (2+2, 5+3, 6+2, 3) step down the flank, following it; indigo shadow under two of them.
      (44, 33, 'rdd'),
      (45, 31, 'rdd33'),
      (46, 29, 'rdd3322'),
      (47, 26, 'rrdd3322gg'),
      (48, 23, 'rrdd332222gg3'),
      (49, 19, 'rrdd3332222ggg333'),
      (50, 16, 'rrdd33222gggggaa333d'),
      (51, 14, 'rdd332222gg3aa333333dd'),
      (52, 13, 'dd33gggggg333333333dddd'),
      (53, 13, 'dddggg3aaa3333333dddddd'),
      (54, 14, 'ggddd333333333ddddddgg'),
      (55, 16, 'gggaaaaadddddddggg'),
      (56, 19, 'gggggggggggg')])
rows([
      # the far flipper, behind the chest
      '44 50 d 3', '45 49 d 3 3 d', '46 50 3 d 3 d', '47 50 3 d 3 d d', '48 50 3 3 d 3 d', '49 51 3 d 3 d d', '50 51 3 d 3 3 d', '51 51 3 d 3 d d',
      '52 52 d 3 d d', '53 52 d d d',
      # neck and chest: a pale stripe down the front, water light on its front edge
      '29 45 3*5 d d g', '30 45 3*3 2 2 3 d g', '31 45 3 3 2 2 2 3 d g', '32 44 3*3 2*3 3 d g', '33 44 3 3 S S 2 2 3 g', '34 44 3 3 S S S 2 3 g',
      '35 43 3*3 S S T 2 3 g', '36 43 3*3 S S T T 3 g', '37 43 3*3 S S T T 3 g', '38 41 d 3*4 S S T T 3 g', '39 40 d 3*5 S S T T g',
      '40 39 d 3*5 S S T T 3 g', '41 38 d 3*6 S T T 3 g g', '42 36 d d 3*7 S T T 3 g', '43 35 d d 3*8 S T T 3 g', '44 36 d 3*8 S T T 3',
      '45 36 d 3*8 T T 3 d', '46 36 d 3*8 T T d', '47 36 d 3*7 T T d',
      # the cloak down the back: pale silver, a white sheen on its outer edge, a darker inner edge, a few spots; then its dark inner line
      '29 38 S T T U U V O', '30 38 S T T T U V O', '31 38 S T V T U V O', '32 37 S T T T U V O', '33 36 S S T T T U V O', '34 36 S T T V T U V O',
      '35 35 S T T T T U V O', '36 34 S S T T T T U V O', '37 34 S T T V V T U V O', '38 32 S S T T T T U V O', '39 31 S T T T T T U V O',
      '40 30 S S T V T T U V O', '41 29 S T T T T T U V O', '42 27 S S T T T V T V O', '43 26 S T T T T T U V O', '44 24 S S T T T T U V O',
      '45 22 W S T T V T U V O', '46 20 S S T T T T U V O', '47 18 S T T V T U V O', '48 16 S S T T U V O', '49 14 S T U V O', '50 12 T U V O',
      '51 11 T V O', '52 10 T V O', '53 9 T U V O', '54 9 U . V O',
      ])
strs([# the cloak's ragged lower hem: four tips hang from it, none the same length
      (42, 35, 'UVO'), (43, 34, 'VUVO'), (44, 35, 'OVO'), (45, 36, 'O'),
      (45, 30, 'VUVO'), (46, 30, 'OUVO'), (47, 31, 'OVO'), (48, 32, 'O'),
      (48, 22, 'VUVO'), (49, 22, 'OUVO'), (50, 24, 'O'),
      (51, 13, 'VUVO'), (52, 12, 'VUVO'), (53, 13, 'OVO'), (54, 14, 'O')])
rows([# the near flipper: a lit shoulder, then the fan
      '44 38 d 1 1 d', '45 37 d 1 1 2 2 d', '46 37 d 1 h 1 2 2 d', '47 37 d 1 h 1 2 2 2 d', '48 36 O d 1 1 2 2 2 3 d', '49 36 O d 1 2 2 2 2 3 3 d'])
strs([# the fan: three finger bones as soft lit ridges, a knuckle on each (twice: the ridge a pixel wider there, no brighter), shade only in the webs near the toes
      (50, 36, 'Od2222333d'),
      (51, 36, 'Od2223333d'),
      (52, 36, 'Od22323323d'),
      (53, 36, 'Od23323323d'),
      (54, 36, 'O223223223d'),
      (55, 36, 'O223323323d'),
      (56, 36, '223d323d323d'),
      (57, 36, '223d223d223d'),
      (58, 36, '233d323d323d'),
      (59, 36, '33dO32dO32dd'),
      (60, 37, '3d..3d..3d')])
rows([
      # the hood over the head, and the face under it: the red eye under a dark brow, the pale muzzle, the nose, light under the jaw
      '13 46 S S W W S S T', '14 44 T S S S W W S S S T T U', '15 42 T T S S S S S S S T T T T U U V', '16 41 T S S T S d O O O O 3 3 d d d',
      '17 40 S S T T U S O e e O O 2 2 2 2 e O 2', '18 39 S T T V T U S 1 O e e O 1 2 2 2 O O 3 3',
      '19 38 S S T T U U V S h 1 O O 1 1 2 2 2 2 2 S S', '20 38 S T V T U U V S 1 1 2 2 2 2 2 2 W S S S S S O O',
      '21 38 S T T U U V S 1 2*8 S*6 T O', '22 38 S T V T U V S 2*7 3 S*7 T g', '23 38 T T U T U V S 2*4 3*4 S S S 3 S S T T g',
      '24 38 T U V T U S 2 2 3*7 S S S T T T T 3 g', '25 39 T U U V S 3*9 S T T 3 T 3 g g', '26 39 U V U V S 3*6 d*3 3 T T T 3 3 g g',
      '27 38 T U U U V S g g d*8 3*3 g*3', '28 38 T T U V V V S d g*12',
      # the shell clasp at her throat on its kelp cord, a strand of kelp twisting down the chest
      '29 44 v w O O O O O', '30 44 w v O k k l O', '31 46 O l k j O', '32 47 O j O',
      '33 47 v', '34 48 w', '35 48 v', '36 47 w', '37 47 v', '38 48 w', '39 48 v'])

filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'O'
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Selkie, standing 1, third version, typed from an empty grid (64x64, faces right, ground row 61).',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'selkie_v3_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('selkie_v3_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
