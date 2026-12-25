"""The Ifrit's change (3 pictures), put out (4, looping) and flare up (pictures 1 to 4 of 6), all on the one knee of his
fall (ifrit_fall_plan.py). Run from podcast-studio: python game/art-src/boss/plans/ifrit_kneel_plan.py [OUT_FOLDER]
Writes ifrit_change_1..3.txt and ifrit_out_1..4.txt (96 x 96) and ifrit_flare_up_1..4.txt (112 x 112: his body 8 px in
and 16 px down, feet line row 106, as before). ifrit_flare_up_5.txt and _6.txt (the white-hot crown, then his standing
picture) stay as they are. This file replaces ifrit_out_plan.py and pictures 1 to 4 of ifrit_flare_up_plan.py.

The hub, 2026-12-25 (the forms passed, ifrit_kneel_forms.py): one leg position for four strips. His body, legs, feet,
horns and lengths come from his sheet through the fall's builders. Typed here, picture by picture: every joint, the
hand that carries the spark, the hand that shelters it, the spark and its light, the smoke's wave, the embers.
  change 1  the fall's picture 3: the far knee gives way, the fire a step cooler, the first smoke
  change 2  the fall's picture 4: the knee on the ground, the far hand catches him, dark red fire, more smoke
  change 3  kneeling: the palm already out with a spark of 3 px, the far hand still low
  put out   kneeling over the spark, charred and dark: the near forearm lies on the raised knee and carries the spark
            on the open palm, the far hand stands beside it, four fingers leaning over it, 3 px of dark between that
            hand and his body. The spark (5 x 9 or more, one fbff86 pixel at its heart) lights the palm's edge, the
            inside of the sheltering hand, the chin and the belly. Four pictures: the spark breathes, one thread of
            smoke rises from each shoulder (its wave climbs 3 px a picture, so the loop closes), two or three embers.
  flare 1   the same, and the spark stands up into a tall flame that lights him
  flare 2   the sheltering hand closes under the flame and takes it; the near hand goes back to the knee; the head
            comes up; flames catch on the shoulders
  flare 3   he pushes up with the near hand on the raised knee, the hips 3 px higher; the far fist holds the flame
  flare 4   knees bent, the body 4 px lower than standing, a dark gap between the thighs, his feet where they stand
            in 5 and 6; the far fist out to the side with the flame, where his standing picture holds it
THE SPARK for the code (his 96 px frame): put out x 48 to 52, y 61 or 62 to 70; change 3 x 49 to 51, y 68 to 70."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'ifrit_fall_plan.py'), encoding='utf-8').read()
exec(src[src.index('import os, sys'):src.index('# ---------------------------------------------------------------- 1: stands')])      # the fall's builders, his bowed head, the typed cloth
OUT = sys.argv[1] if len(sys.argv) > 1 else HERE
# ---- the hand that carries the spark: the palm up, the heel at the left, the fingertips curling up at the right with their claws ----
CARRY = ['...........OO.', '..........OwvO', '.OOOOOOOOOGGO.', 'OGLLLGGGGGGgO.', 'OGGLGGggggkO..', '.OgggkkkkkO...', '..OOOOOOOO....']
CARRY_LIT = CARRY[:3] + ['OGL4455544GgO.'] + CARRY[4:]                           # the spark's light: one orange edge along the palm under it
# ---- the hand that shelters it: four fingers, two px each, leaning over toward the spark, their claws at the tips; the side toward the spark is lit ----
SHELTER = ['.w..w..w..w...', '.4L.GG.GG.Gg..', '.4L.LG.GG.Gg..', '..4L.LG.GG.Gg.', '..4L.LG.GG.Gg.', '...4L.LG.GG.Gg', '...4LGLGGGGgGg', '....4LGGGGgggk', '....4LGGGgggkk', '.....4LGGggkk.', '.....4GGggkk..',
           '......Gggkk...']
assert all(len(r) == 14 for r in CARRY + SHELTER)
SPARKS = {0: ['.4.', '464', '454'],                                               # change 3: three px
          1: ['..4..', '.454.', '.464.', '.464.', '45654', '46764', '46664', '45654', '.454.'],
          2: ['.4...', '.44..', '.454.', '.464.', '.464.', '45654', '46764', '46664', '45654', '.454.'],
          3: ['...4.', '..45.', '.464.', '.464.', '45654', '46764', '46664', '45654', '.454.'],
          4: ['..4..', '..4..', '.454.', '.464.', '.464.', '45654', '46764', '46664', '45654', '.454.']}
HALO = ['....+++++....', '..+++++++++..', '.+++++++++++.', '.+++++++++++.', '+++++++++++++', '+++++++++++++', '+++++++++++++', '+++++++++++++', '.+++++++++++.', '.+++++++++++.']      # the belly behind the spark, lit
HALO_BIG = ['.....+++++++.....', '...+++++++++++...', '..+++++++++++++..', '.+++++++++++++++.'] + ['+++++++++++++++++'] * 16 + ['.+++++++++++++++.', '..+++++++++++++..']               # behind the tall flame
WAVE = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1, 0, 0]                                   # a thread of smoke: how far each row stands to the side; the wave climbs 3 rows a picture
def thread(G, x, y, f, tall=16):
    for r in range(tall):
        X, Y = x + WAVE[(r - 3 * f) % 12], y - r
        for cx, c in ([(X, 'w'), (X + 1, 'v')] if r < 6 else [(X, 'v'), (X + 1, 'v')] if r < tall - 6 else [(X, 'v')] if r < tall - 2 else [(X, 'H')]):
            if ok(cx, Y) and G[Y][cx] == '.': G[Y][cx] = c
def put(G, x, y, rows, only=None):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.' and ok(x + i, y + j) and (only is None or G[y + j][x + i] in only): G[y + j][x + i] = c
def charred(G):                                                                  # put out: no highlights left on him; the spark's light is the picture
    for y in range(S):
        for x in range(S):
            if G[y][x] == 'L': G[y][x] = 'G'
            elif G[y][x] in DIM[6]: G[y][x] = DIM[6][G[y][x]]                    # and the cracks in his arms go as dark as those in his chest
def band(G, x, y, shape, px=3):                                                  # dark between the sheltering hand and his body: every lit body cell within 3 px of the hand goes to his darkest tone
    cells = [(x + i, y + j) for j, r in enumerate(shape) for i, c in enumerate(r) if c != '.']
    for cx, cy in cells:
        for b in range(-px, px + 1):
            for a in range(-px, px + 1):
                if ok(cx + a, cy + b) and G[cy + b][cx + a] in 'GLg+': G[cy + b][cx + a] = 'k'
def dashes(G, cells):                                                            # the cloth's typed dashes, in the grid; they only lie on cloth
    for x, y, m, c in cells:
        for i in range(m):
            if G[y][x + i] in '1fq': G[y][x + i] = c
F4 = [(44, 71, 3, 'q'), (41, 73, 2, 'q'), (47, 73, 2, 'f'), (44, 75, 2, 'q'), (40, 76, 2, 'f'), (47, 76, 3, 'q'), (42, 78, 3, 'q'), (39, 79, 2, 'q'), (46, 79, 2, 'f'), (43, 81, 2, 'q'), (38, 82, 2, 'f'), (46, 82, 2, 'q'),
      (40, 84, 3, 'q'), (45, 85, 2, 'f'), (39, 86, 2, 'q'), (43, 87, 2, 'q'), (41, 88, 2, '1'), (38, 89, 2, '1'), (53, 76, 1, '1'), (51, 80, 1, '1'), (48, 84, 1, '1'), (46, 70, 1, 'f'), (47, 71, 1, 'f'), (48, 72, 1, 'f'),      # flare up 4, the near thigh
      (60, 80, 2, 'q'), (65, 81, 3, 'q'), (61, 82, 2, 'f'), (68, 83, 2, 'q'), (63, 84, 2, 'q'), (66, 85, 2, 'f'), (62, 86, 3, 'q'), (67, 87, 2, 'q'), (64, 88, 2, 'q'), (72, 81, 1, '1'), (73, 84, 1, '1'), (72, 87, 1, '1')]      # the far thigh
F4_HEM = [(39, 92, 'f'), (41, 93, 'f'), (43, 93, 'f'), (64, 92, 'f'), (66, 93, 'f'), (67, 93, 'f'), (69, 93, 'f')]                                                                                        # the hem's tatters over each knee
def flame(G, foot, tip, w):
    F = set(); tongue(F, foot, tip, w); fire(G, F, False)
def keep(G, name, note, big=False, smoke=()):
    for y in range(S):
        for x in range(S):
            if G[y][x] == '+': G[y][x] = 'L'
    outline(G)
    for x, y, f, tall in smoke:                                                   # y None: the thread starts on top of whatever stands in its two columns
        if y is None: y = min(j for j in range(S) for i in (x, x + 1) if G[j][i] != '.') - 1
        thread(G, x, y, f, tall)
    if not big: assert all(G[y][x] == '.' for y in range(S) for x in range(S) if not (8 <= x < 104 and 16 <= y < 112)), name + ' leaves his 96 px frame'
    rows = [''.join(r) for r in G] if big else [''.join(G[y][8:104]) for y in range(16, 112)]; used = sorted({c for r in rows for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# Ifrit, %s: %s' % (name[6:].replace('_', ' '), note), 'SIZE %d %d' % (len(rows[0]), len(rows))] + ['%s=%s' % (c, LEG[c]) for c in used] + rows) + '\n')
    print(name, LENGTHS[:], len(used), 'colours'); del LENGTHS[:]
def kneel(G, state, lean, eye, top, mouth='1'):
    """The kneeling body of the fall's last pictures: far leg, body, bowed head, near leg, the fall's cloth."""
    leg(G, (69, 93), (81, 101), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 39, lean); fire_dies(G, state); bowed(G, 58, top, eye, mouth); outline(G)
    leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 5)
BENT = [(12, -5), (30, -3), (46, -1)]
# ---------------------------------------------------------------- change 1 and 2: the fall's pictures 3 and 4, cooler, the first smoke
G = new(); leg(G, (66, 84), (78, 95), (93, 98), POINT, (91, 98), far=True); body2(G, 12, 28, [(20, 3), (40, 2), (52, 1)], [(28, -2), (46, -1), (62, 0), (78, 2), (95, 3)], head=(2, -3)); fire_dies(G, 4)
arm(G, (81, 62), (90, 75), (85, 92)); hand(G, (85, 92), far=True); outline(G)
leg(G, (52, 82), (36, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 3)
arm(G, (37, 57), (23, 66), (17, 83), over=True); hand(G, (17, 83)); keep(G, 'ifrit_change_1', 'the far knee gives way, the fire a step cooler, the first smoke', smoke=[(34, None, 0, 8), (86, None, 2, 8)])
G = new(); leg(G, (69, 91), (81, 100), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 36, [(12, 2), (30, 1)], [(28, -1), (62, 0), (95, 2)], head=(4, -2)); fire_dies(G, 5); outline(G)
leg(G, (55, 90), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 4)
arm(G, (82, 69), (88, 84), (74, 96), over=True); hand(G, (74, 96), far=True); outline(G)
arm(G, (39, 66), (26, 75), (24, 93), over=True); hand(G, (24, 93)); keep(G, 'ifrit_change_2', 'the knee on the ground, the far hand catches him, dark red fire, more smoke', smoke=[(34, None, 1, 12), (88, None, 3, 12)])
# ---------------------------------------------------------------- change 3: kneeling, the palm out with a spark of 3 px, the far hand still low
G = new(); kneel(G, 6, [(12, -4), (30, -2), (46, -1)], '4', 52)
arm(G, (78, 70), (88, 82), (74, 91), over=True); hand(G, (74, 91), far=True); outline(G)
arm(G, (35, 70), (36, 84), (54, 87), over=True); charred(G); stamp(G, 52, 84, CARRY); put(G, 57, 84, SPARKS[0])
keep(G, 'ifrit_change_3', 'kneeling, the palm out with a spark of 3 px, the far hand still low', smoke=[(31, 62, 0, 12), (84, 61, 2, 12)])
# ---------------------------------------------------------------- put out 1 to 4
EMB = {1: [(42, 62), (72, 62)], 2: [(46, 61), (76, 63), (38, 63)], 3: [(42, 62), (68, 61)], 4: [(38, 63), (72, 62), (76, 63)]}      # two or three embers on the charred shoulders: each a gold cell with a red one beside it
for n in (1, 2, 3, 4):
    EMBERS[6] = []
    G = new(); kneel(G, 6, BENT, 'q', 53, 'f')
    put(G, 52, 73, HALO, 'Gg'); band(G, 61, 72, SHELTER)
    arm(G, (77, 71), (87, 83), (71, 85), over=True); outline(G)
    arm(G, (34, 71), (36, 84), (54, 87), over=True); charred(G)
    stamp(G, 52, 84, CARRY_LIT); stamp(G, 61, 72, SHELTER); sp = SPARKS[n]; put(G, 56, 87 - len(sp), sp)
    for x in (55, 56, 57, 58, 59): G[66][x] = '4'                                 # an orange rim under the chin, and the snout's underside, lit from below
    for x in (55, 56, 57, 58): G[63][x] = 'L'
    for x, y in EMB[n]:
        if G[y][x] not in '.O' and G[y][x + 1] not in '.O': G[y][x] = '5'; G[y][x + 1] = '3'
    keep(G, 'ifrit_out_%d' % n, 'put out %d of 4: kneeling over the spark, charred and dark' % n, smoke=[(31, 62, n, 16), (84, 61, n + 2, 16)])
# ---------------------------------------------------------------- flare up 1: the spark stands up into a tall flame
EMBERS[6] = [(24, 49), (30, 48), (36, 48), (63, 48), (70, 48), (77, 49)]
G = new(); kneel(G, 6, BENT, '6', 53, '3')
put(G, 50, 62, HALO_BIG, 'Gg'); band(G, 61, 72, SHELTER, 2)
arm(G, (77, 71), (87, 83), (71, 85), over=True); outline(G)
arm(G, (34, 71), (36, 84), (54, 87), over=True)
stamp(G, 52, 84, CARRY_LIT); stamp(G, 61, 72, SHELTER); flame(G, (58, 86), (57, 70), 7)
for x in (55, 56, 57, 58, 59): G[66][x] = '4'
for x in (54, 55, 56, 57, 58, 59): G[63][x] = 'L'
keep(G, 'ifrit_flare_up_1', 'flare up 1 of 6: the spark stands up into a tall flame', big=True, smoke=[(31, 62, 1, 10), (84, 61, 3, 10)])
# ---------------------------------------------------------------- flare up 2: the sheltering hand takes the flame, the head comes up, flames catch
G = new(); kneel(G, 4, [(12, -3), (30, -2), (46, -1)], '6', 49, '3')
arm(G, (36, 70), (28, 82), (45, 85), over=True); hand(G, (46, 86)); outline(G)
arm(G, (79, 70), (86, 82), (68, 84), over=True); stamp(G, 64, 76, FIST); flame(G, (67, 76), (66, 60), 8)
keep(G, 'ifrit_flare_up_2', 'flare up 2 of 6: the far hand closes under the flame and takes it, the head comes up, flames catch on the shoulders', big=True)
# ---------------------------------------------------------------- flare up 3: he pushes up from the knee, the hips 3 px higher
G = new(); leg(G, (69, 88), (81, 100), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 33, [(12, 2), (30, 1)], [(28, -1), (62, 0), (95, 2)], head=(3, -1)); fire_dies(G, 3); outline(G)
leg(G, (55, 87), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 4)
arm(G, (39, 63), (25, 71), (38, 84), over=True); hand(G, (38, 84)); outline(G)
arm(G, (82, 66), (90, 80), (72, 80), over=True); stamp(G, 68, 72, FIST); flame(G, (72, 72), (71, 60), 8)
keep(G, 'ifrit_flare_up_3', 'flare up 3 of 6: he pushes up with the near hand on the raised knee, the far fist holds the flame', big=True)
# ---------------------------------------------------------------- flare up 4: knees bent, 4 px lower than standing, the fist out to the side
G = new(); leg(G, (62, 74), (68, 89), (62, 103), FOOT_R, (56, 102), far=True); body2(G, 8, 20, head=(1, 0)); fire_dies(G, 2); outline(G)
leg(G, (48, 74), (41, 89), (46, 103), FOOT_L, (39, 102)); outline(G); dashes(G, F4)
for x, y, c in F4_HEM: G[y][x] = c
arm(G, (31, 51), (25, 66), (28, 84), over=True); hand(G, (28, 84)); outline(G)
arm(G, (74, 51), (86, 62), (84, 44), over=True); stamp(G, 80, 36, FIST); flame(G, (84, 36), (84, 23), 9)
keep(G, 'ifrit_flare_up_4', 'flare up 4 of 6: knees bent, 4 px lower than standing, the far fist out to the side with the flame', big=True)
