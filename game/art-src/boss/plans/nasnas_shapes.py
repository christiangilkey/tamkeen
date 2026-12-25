"""OUTLINE SKETCH, not finished art: two ideas for a new Nasnas body, 96 x 96, feet on row 94 like today's.
Run from podcast-studio: python game/art-src/boss/plans/nasnas_shapes.py OUT_FOLDER
Half a being from old tales: one arm, one leg, half a face. Lean, not starved: no ribs, no red, no wound. Where the
other half would be there is a clean edge with mist drifting off it. A dark outline round one flat tone (no shading yet); a few lines inside for
the eye, the smile and the edges of the clothes. No hood (hooded figures get sent back): a head-cloth or a cap.
  A  THE HALF TRAVELLER: tall and upright, half a wound head-cloth with its loose end hanging, a long nose and a small
     pointed beard, a knee-length coat with a sash, one wide sleeve, a crooked walking stick, a slipper with a curled toe
  B  THE HALF HOPPER: coiled like a spring on its one bent leg, a tall floppy cap with a bobble, a curled half
     moustache, a short flared vest, wide trousers gathered at the calf, the stick planted in front
Typed: every part as joints with a thickness at each (head, cloth, nose, coat, arm, leg, foot, stick), the line of the
cut, every wisp of mist, the inner lines."""
import os, sys
OUT = sys.argv[1]
LEG = {'O': '#2e222f', 'b': '#ab947a', 'm': '#c7dcd0', 'n': '#9babb2', 'Y': '#fbff86'}
S = 96
ok = lambda x, y: 0 <= x < S and 0 <= y < S
def sweep(cells, pts, widths):
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1) * 2
        for i in range(int(n) + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= max(r * r, 0.3): cells.add((x, y))
def figure(name, parts, uncut, cut, wisps, lines, eye):
    """parts: cut along the line `cut` (the x of the edge at rows 0, 16, 32, 48, 64, 80, 96); uncut: the stick."""
    body = set()
    for pts, widths in parts: sweep(body, pts, widths)
    edge = lambda y: cut[min(5, y // 16)] + (cut[min(6, y // 16 + 1)] - cut[min(5, y // 16)]) * (y % 16) / 16.0
    body = {(x, y) for x, y in body if x <= edge(y)}
    for pts, widths in uncut: sweep(body, pts, widths)
    G = [['.'] * S for _ in range(S)]
    mist = set()
    for pts, widths in wisps: sweep(mist, pts, widths)
    for x, y in mist:
        if (x, y) not in body: G[y][x] = 'm' if (x + y) % 3 else 'n'
    for x, y in body:                                                           # one flat tone with a dark line round it, so it reads on dark mud; the cut edge is left open to the mist
        G[y][x] = 'O' if any((x + a, y + b) not in body and x + a <= edge(y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) else 'b'
    for pts in lines:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(n + 1):
                x, y = int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n)))
                if (x, y) in body: G[y][x] = 'O'
    for x, y in eye: G[y][x] = 'Y'
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# Nasnas, outline sketch ' + name, 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    ys = [y for x, y in body]; print(name, 'rows', min(ys), max(ys))

# A: the half traveller
figure('nasnas_idea_a',
       parts=[([(47, 16), (52, 16)], [13, 13]),                                  # the face
              ([(40, 6), (47, 3), (55, 4)], [8, 10, 9]), ([(38, 9), (46, 8), (55, 9)], [4, 5, 5]),       # the wound head-cloth, wider than the face
              ([(38, 10), (35, 17), (36, 25)], [3, 3, 1]),                       # its loose end
              ([(42, 16), (36, 18)], [4, 1]),                                    # the long nose
              ([(45, 22), (43, 27)], [5, 1]),                                    # the pointed beard
              ([(50, 22), (50, 28)], [5, 6]),                                    # the neck
              ([(47, 31), (48, 45), (46, 62)], [10, 11, 16]), ([(51, 31), (52, 62)], [8, 9]),            # the coat, flaring to the knee
              ([(42, 31), (32, 40), (27, 50)], [6, 7, 5]), ([(26, 51), (25, 53)], [6, 5]),               # the wide sleeve and the hand
              ([(47, 62), (46, 77), (47, 89)], [7, 6, 4]),                       # the leg
              ([(48, 92), (38, 92)], [5, 4]), ([(38, 92), (34, 90), (35, 87)], [3, 2, 1])],              # the slipper and its curled toe
       uncut=[([(23, 34), (22, 60), (20, 94)], [2, 2, 2]), ([(23, 34), (24, 30), (28, 29), (30, 32)], [2, 2, 2, 1])],   # the crooked stick
       cut=[54, 55, 56, 55, 56, 54, 53],
       wisps=[([(55, 9), (62, 7), (69, 9), (74, 7)], [3, 3, 2, 1]), ([(56, 26), (64, 24), (73, 27), (80, 25)], [3, 4, 2, 1]), ([(57, 44), (64, 46), (72, 43), (78, 45)], [3, 3, 2, 1]),
              ([(56, 60), (62, 58), (69, 61)], [3, 3, 1]), ([(54, 78), (60, 76), (66, 79), (71, 77)], [3, 2, 2, 1]), ([(53, 90), (59, 89), (64, 91)], [2, 2, 1])],
       lines=[[(40, 5), (47, 7), (54, 6)], [(43, 2), (50, 4)], [(43, 45), (55, 45)], [(42, 48), (55, 48)], [(49, 32), (50, 44)], [(50, 49), (51, 61)], [(46, 21), (50, 23), (53, 22)]],
       eye=[(47, 16), (48, 16)])
# B: the half hopper
figure('nasnas_idea_b',
       parts=[([(43, 29), (48, 29)], [13, 13]),                                  # the face, hunched forward
              ([(44, 23), (40, 13), (33, 6)], [11, 6, 3]), ([(31, 5), (30, 5)], [5, 5]),                  # the tall floppy cap and its bobble
              ([(38, 30), (32, 31)], [4, 1]),                                    # the nose
              ([(39, 34), (33, 36), (30, 33), (31, 30)], [2, 2, 2, 1]),          # the curled half moustache
              ([(47, 35), (47, 41)], [5, 6]),                                    # the neck
              ([(44, 43), (43, 55)], [10, 15]), ([(49, 43), (50, 55)], [8, 9]),                          # the short flared vest
              ([(40, 42), (30, 49), (24, 42)], [6, 6, 5]), ([(23, 41), (22, 39)], [6, 5]),               # the arm, the hand on the stick
              ([(45, 58), (39, 66), (39, 75)], [12, 16, 8]), ([(49, 58), (50, 70)], [10, 8]),            # the wide trousers, gathered at the calf
              ([(39, 75), (45, 88)], [7, 4]),                                    # the shin
              ([(47, 92), (36, 92)], [5, 4]), ([(36, 92), (32, 90), (33, 87)], [3, 2, 1])],              # the slipper and its curled toe
       uncut=[([(21, 22), (20, 60), (19, 94)], [2, 2, 2]), ([(21, 22), (21, 20)], [4, 4])],             # the stick, a knob on top
       cut=[49, 50, 52, 54, 54, 52, 50],
       wisps=[([(51, 24), (58, 22), (65, 25), (71, 23)], [3, 3, 2, 1]), ([(53, 38), (61, 36), (70, 39), (77, 37)], [3, 4, 2, 1]), ([(55, 52), (63, 54), (71, 51)], [3, 3, 1]),
              ([(55, 66), (62, 64), (69, 67), (75, 65)], [3, 3, 2, 1]), ([(52, 82), (58, 80), (64, 83)], [3, 2, 1]), ([(50, 91), (56, 90), (61, 92)], [2, 2, 1])],
       lines=[[(39, 23), (45, 22), (50, 23)], [(39, 43), (42, 55)], [(37, 56), (54, 56)], [(42, 35), (46, 37), (49, 36)], [(34, 66), (38, 75)], [(45, 60), (46, 72)]],
       eye=[(43, 29), (44, 29), (43, 30), (44, 30)])
