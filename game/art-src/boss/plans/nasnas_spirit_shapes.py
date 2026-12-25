"""SKETCH IN THREE FLAT TONES, not finished art: two ideas for a new Nasnas body, 96 x 96, feet on row 94 like today's.
Run from podcast-studio: python game/art-src/boss/plans/nasnas_spirit_shapes.py OUT_FOLDER
Not a human: half a marsh spirit. One arm, one leg, half a face; the missing half is there as faint mist that completes
the outline (second ear, second eye as a glimmer), because in the fight the fog half steps out of it.
  C  THE HALF BEAST: lean and furry, a cross of hare and goat. One very long ear, one curved horn, one large round
     eye, half a grin with one crooked tooth, a woolly tail, one long strong hind leg coiled to jump, one long arm
     with three fingers. No clothes.
  D  THE HALF REED SPIRIT: grown out of the marsh: a body of bundled reeds and roots, half a face like a carved wooden
     mask (made up; no real people's mask) with one glowing eye hole and half a smile, one long arm of twisted root,
     one leg thin like a heron's with a broad foot, a few reed plumes for hair.
Typed: every part as joints with a thickness at each, every tuft and rootlet, the mask's edge row by row, every pixel
of the eyes, grins, tooth and carved lines, the wisps. The script lays each part's three tones by the light (top
left), draws the dark line round the whole, and mirrors that line into dots of mist on the open side."""
import os, sys
OUT = sys.argv[1]
S = 96; CUT = 52
def sweep(pts, widths):
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1) * 2
        for i in range(int(n) + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if 0 <= x <= CUT and 0 <= y <= 94 and (x - cx) ** 2 + (y - cy) ** 2 <= max(r * r, 0.3): cells.add((x, y))
    return cells
def figure(name, title, LEG, parts, pixels, wisps, glimmer):
    """parts, back to front: (tones 'shade base light', [sweeps or sets of cells]). pixels: typed (x, y, letter)."""
    G = [['.'] * S for _ in range(S)]; order = [[0] * S for _ in range(S)]
    for k, (tones, shapes) in enumerate(parts, 1):
        cells = set()
        for sh in shapes: cells |= sh if isinstance(sh, set) else sweep(*sh)
        for x, y in cells:
            lit = (x - 1, y - 1) not in cells and x < CUT; dark = (x + 1, y + 1) not in cells or (x + 2, y + 2) not in cells
            G[y][x] = tones[2] if lit else tones[0] if dark else tones[1]; order[y][x] = k
    body = {(x, y) for y in range(S) for x in range(S) if G[y][x] != '.'}
    for x, y in body:                                                            # a coloured line where a part lies in front of another
        if any((x + a, y + b) in body and order[y + b][x + a] > order[y][x] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): G[y][x] = 'i'
    ring = {(x + a, y + b) for x, y in body for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))} - body
    ring = {(x, y) for x, y in ring if 0 <= x <= CUT and 0 <= y < S}
    for x, y in ring: G[y][x] = 'O'
    for x, y, c in pixels: G[y][x] = c
    for x, y in ring:                                                            # the missing half: the same outline in dots of mist, thinning as it goes
        mx = 2 * CUT + 1 - x; far = mx - CUT
        if mx < S and G[y][mx] == '.' and ((x + y) % 3 != 0 if far < 16 else (x + y) % 2 == 0): G[y][mx] = 'm' if far < 16 else 'n'
    for y in range(S):                                                           # the open side: no dark line, a clean edge with mist on it
        if (CUT, y) in body and y % 3 != 1: G[y][CUT + 1] = 'm'
    for pts, widths in wisps:
        for x, y in sweep_any(pts, widths):
            if G[y][x] == '.': G[y][x] = 'm' if (x + y) % 3 else 'n'
    for x, y, c in glimmer: G[y][x] = c
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# Nasnas, sketch in three tones: ' + title, 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    ys = [y for x, y in body]; xs = [x for x, y in body]; print(name, 'rows', min(ys), max(ys), 'x', min(xs), max(xs), len(used), 'colours')
def sweep_any(pts, widths):
    global CUT
    keep, CUT = CUT, S - 1; c = sweep(pts, widths); CUT = keep; return c
def line(pts, c):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        out += [(int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n))), c) for i in range(n + 1)]
    return out
MIST = {'m': '#c7dcd0', 'n': '#9babb2'}

# ------------------------------------------------------------------------------------------------ C: the half beast
LEG_C = dict(MIST, O='#2e222f', i='#694f62', s='#966c6c', b='#ab947a', l='#fdcbb0', h='#625565', H='#7f708a', Y='#fbff86', W='#ffffff', P='#f68181')
FUR, HORN = 'sbl', 'hHm'
figure('nasnas_idea_c', 'C the half beast', LEG_C,
       parts=[(FUR, [([(44, 81), (34, 83), (27, 80)], [3, 4, 5])]), ('bll', [([(26, 78), (24, 73)], [7, 7]), ([(21, 76), (21, 76)], [4, 4]), ([(27, 71), (27, 71)], [4, 4]), ([(22, 71), (22, 71)], [4, 4])]),   # the tail from behind the leg, its woolly end
              (FUR, [([(42, 25), (35, 16), (30, 7), (28, 2)], [5, 8, 5, 1])]),                                                                              # the very long ear
              (HORN, [([(48, 24), (50, 14), (47, 6), (42, 2)], [7, 6, 4, 1])]),                                                                             # the curved horn
              (FUR, [([(47, 63), (37, 71)], [16, 11]), ([(37, 71), (47, 86)], [8, 5]),                                                                      # the hind leg, folded like a spring
                     ([(49, 91), (39, 91), (29, 92)], [6, 6, 4]), ([(29, 92), (26, 91)], [3, 1]), ([(31, 90), (28, 88)], [3, 1])]),                         # the long foot and two toes
              (FUR, [([(46, 44), (46, 54), (47, 64)], [14, 13, 16]), ([(41, 47), (36, 53)], [5, 1]), ([(42, 53), (38, 58)], [4, 1])]),                      # the lean chest and its tufts
              (FUR, [([(45, 32), (50, 32)], [17, 17]), ([(44, 38), (50, 39)], [11, 11]), ([(39, 40), (35, 45)], [5, 1]), ([(38, 36), (34, 39)], [4, 1])]),   # the head, the muzzle, the fur of the jaw
              (FUR, [([(40, 46), (27, 51), (19, 42)], [8, 6, 4]), ([(18, 40), (18, 39)], [6, 6]),                                                            # the long arm, the palm
                     ([(17, 38), (12, 31)], [3, 1]), ([(18, 37), (17, 28)], [3, 1]), ([(20, 38), (23, 30)], [3, 1])])],                                      # three fingers
       pixels=[(x, y, 'Y') for y, a, b in ((27, 42, 45), (28, 41, 46), (29, 41, 46), (30, 41, 46), (31, 41, 46), (32, 42, 45)) for x in range(a, b + 1)]     # the large round eye
              + [(x, 26, 'O') for x in range(42, 46)] + [(x, 33, 'O') for x in range(42, 46)] + [(40, y, 'O') for y in range(28, 32)] + [(47, y, 'O') for y in range(28, 32)] + [(41, 27, 'O'), (46, 27, 'O'), (41, 32, 'O'), (46, 32, 'O')]
              + [(x, y, 'O') for x in range(42, 46) for y in (29, 30)] + [(42, 28, 'W')]                                                                     # its pupil, a goat's level bar, and a glint
              + line([(38, 23), (42, 24), (46, 23)], 'i')                                                                                                   # a raised brow
              + line([(52, 36), (52, 38), (47, 40), (42, 39), (38, 36), (36, 32)], 'O') + line([(41, 39), (38, 37)], 'O') + [(35, 31, 'O'), (36, 31, 'O')]   # half a grin, turned far up at the corner
              + [(44, 40, 'W'), (45, 40, 'W'), (44, 41, 'W'), (45, 41, 'W'), (45, 42, 'W'), (46, 42, 'W'), (43, 41, 'O'), (46, 41, 'O'), (44, 42, 'O'), (47, 42, 'O'), (45, 43, 'O'), (46, 43, 'O')]   # the one crooked tooth
              + [(49, 33, 'P'), (50, 33, 'P'), (51, 33, 'P'), (52, 33, 'P'), (50, 34, 'P'), (51, 34, 'P'), (52, 34, 'P'), (52, 35, 'P')]                                                   # half a nose
              + line([(40, 22), (35, 15), (31, 8)], 'P')                                                                                                    # the inside of the ear
              + line([(46, 19), (51, 20)], 'h') + line([(47, 14), (52, 15)], 'h') + line([(45, 9), (50, 10)], 'h') + line([(43, 5), (46, 6)], 'h'),                                         # rings on the horn
       wisps=[([(78, 20), (85, 18), (92, 21)], [2, 2, 1]), ([(70, 52), (78, 50), (87, 53), (94, 51)], [2, 3, 2, 1]), ([(66, 80), (74, 82), (83, 79)], [2, 2, 1])],
       glimmer=[(x, y, 'm') for x, y in ((60, 27), (62, 27), (59, 29), (63, 29), (59, 31), (63, 31), (60, 33), (62, 33))] + [(61, 30, 'W'), (60, 30, 'm'), (62, 30, 'm')])   # the second eye, a ring of dots and a glimmer

# ------------------------------------------------------------------------------------------- D: the half reed spirit
LEG_D = dict(MIST, O='#2e222f', i='#313638', s='#374e4a', b='#547e64', l='#92a984', w='#4c3e24', x='#ab947a', X='#fdcbb0', k='#676633', T='#8ff8e2', W='#ffffff')
REED, MASK, PLUME = 'sbl', 'wxX', 'wkx'
MASK_EDGE = [44, 41, 39, 38, 37, 36, 36, 35, 35, 35, 35, 36, 36, 37, 37, 36, 35, 35, 36, 37, 38, 39, 41, 43, 45, 47, 49]                 # the mask's left edge for rows 16 to 42; its right edge is the cut
mask = {(x, 16 + k) for k, a in enumerate(MASK_EDGE) for x in range(a, CUT + 1)}
twist = lambda pts, c: [q for k, (a, b) in enumerate(zip(pts, pts[1:])) if k % 2 == 0 for q in line([a, b], c)]
figure('nasnas_idea_d', 'D the half reed spirit', LEG_D,
       parts=[(REED, [([(44, 18), (40, 8)], [2, 2]), ([(48, 17), (46, 5)], [2, 2]), ([(41, 20), (34, 12)], [2, 2])]),                                        # three reed stalks for hair
              (PLUME, [([(41, 10), (39, 5), (38, 1)], [3, 5, 1]), ([(46, 7), (46, 3), (47, 0)], [3, 5, 1]), ([(35, 13), (31, 9), (28, 7)], [3, 5, 1])]),      # their plumes
              (REED, [([(46, 68), (41, 79), (46, 90)], [3, 3, 3]), ([(41, 79), (41, 79)], [5, 5]),                                                           # the heron's leg and its knee
                      ([(47, 90), (37, 91), (27, 91)], [3, 2, 2]), ([(47, 91), (38, 93), (30, 94)], [3, 2, 1]), ([(45, 91), (36, 92)], [4, 3])]),            # the broad foot
              (REED, [([(46, 42), (47, 52), (47, 60), (45, 70)], [13, 11, 9, 13]), ([(42, 70), (37, 77)], [3, 1]), ([(49, 70), (50, 77)], [3, 1]),            # the bundle of reeds, its rootlets
                      ([(40, 43), (36, 36)], [3, 1]), ([(42, 42), (40, 34)], [3, 1])]),                                                                      # reed tips at the shoulder
              (REED, [([(40, 45), (29, 56), (25, 70), (23, 78)], [6, 5, 4, 3]), ([(29, 56), (29, 56)], [8, 8]),                                              # the arm of twisted root, its knot
                      ([(23, 78), (18, 87)], [3, 1]), ([(23, 78), (23, 89)], [3, 1]), ([(24, 78), (29, 86)], [3, 1])]),                                      # three root fingers
              (MASK, [mask, ([(40, 20), (35, 13)], [4, 1])])],                                                                                               # the carved mask and its one corner
       pixels=[(x, y, 'T') for y, a, b in ((26, 41, 45), (27, 40, 46), (28, 41, 46), (29, 43, 45)) for x in range(a, b + 1)] + [(43, 27, 'W'), (44, 27, 'W')]     # the glowing eye hole
              + line([(40, 25), (45, 25)], 'O') + line([(39, 26), (40, 28), (42, 29), (46, 29), (47, 27), (46, 25)], 'O')                                    # its carved rim
              + line([(37, 24), (42, 22), (48, 21)], 'w')                                                                                                   # the brow ridge, raised
              + line([(36, 30), (37, 33), (40, 36), (45, 38), (52, 36)], 'O') + line([(40, 38), (44, 40), (49, 39)], 'w')                                    # half a smile, turned up at the corner, and its shadow
              + line([(50, 24), (50, 33)], 'x') + line([(38, 29), (38, 31)], 'w') + line([(41, 31), (41, 33)], 'w')                                          # the nose ridge, two carved cheek marks
              + line([(43, 44), (44, 66)], 's') + line([(48, 43), (48, 68)], 's') + line([(41, 52), (52, 47)], 'l') + line([(42, 62), (52, 57)], 'l')         # reeds, and the roots that wind round them
              + twist([(38, 46), (37, 50), (33, 51), (32, 55), (28, 59), (30, 62), (26, 65), (27, 69), (24, 72), (25, 76)], 's'),                            # the root's twist
       wisps=[([(76, 22), (83, 20), (90, 23)], [2, 2, 1]), ([(72, 50), (80, 48), (88, 51), (94, 49)], [2, 3, 2, 1]), ([(68, 82), (76, 84), (85, 81)], [2, 2, 1])],
       glimmer=[(60, 27, 'T'), (61, 27, 'W'), (62, 27, 'T'), (63, 27, 'T'), (61, 26, 'm'), (63, 28, 'm'), (61, 28, 'T')])   # the second eye hole, a glimmer
