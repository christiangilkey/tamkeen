"""FORM CHECK, not finished art: the Ifrit's change, put out and flare up, all on the one knee of his new fall
(ifrit_fall_plan.py). Run from podcast-studio: python game/art-src/boss/plans/ifrit_kneel_forms.py OUT_FOLDER
Writes ifrit_form_change_1..3.txt, ifrit_form_out_1.txt and ifrit_form_flare_1..6.txt, each 96 x 96.
The hub, 2026-12-25: one leg position for four strips. Everything comes from his sheet through the fall's own
builders; typed here are the body's place, lean and tip, every joint, the hands and the flame, picture by picture.
  change 1  the fall's picture 3: the steam has hit, the far knee gives way, the fire a step cooler
  change 2  the fall's picture 4: the knee on the ground, the far hand catching him, dark red fire
  change 3  kneeling: the near forearm on the raised knee with the palm already out and a small spark on it, the
            other hand on its way up; the head bowed toward it
  put out   kneeling, bent over the spark: the near forearm rests on the raised knee and carries the spark on the
            open palm, the far hand stands beside it and shelters it; charred shoulders. The loop's four pictures
            differ only in spark, smoke and embers.
  flare 1   the same, and the spark stands up into a tall flame
  flare 2   the sheltering (far) hand closes under the flame and takes it; the near hand goes back to the knee;
            the head comes up, small flames catch on the shoulders
  flare 3   he pushes up from the knee with the near hand; the far fist holds the flame at the belly
  flare 4   nearly upright, the knees still soft, the far fist with the flame at shoulder height, the fire back
            (the far hand is the one his standing picture holds raised with the flame, so the flame never changes hands again)
  flare 5, 6  he stands: his standing picture (5 gets the white-hot crown when it is drawn)
THE SPARK (his 96 px frame): put out x 48 to 52, y 63 to 70, standing on the palm whose top is row 69; today's put out
has its bright cells at x 48 to 52, y 67 to 73, so it sits 3 to 4 px higher in the same columns. Change 3: x 49 to 51,
y 64 to 69. Flare 1: x 47 to 53, y 52 to 71. Flare 2 (in the far fist): x 55 to 63, y 44 to 64. The detail (cloth, knees, hands, smoke) follows the fall's once the forms are agreed."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'ifrit_fall_plan.py')).read()
exec(src[src.index('import os, sys'):src.index('# ---------------------------------------------------------------- 1: stands')])      # the fall's own builders and typed cloth
PALM = ['.OOOOOOOOOO.', 'OGLLGGGGGggO', 'OwGGGggggkwO', '.OOOOOOOOOO.']             # his open palm held out flat, a claw at each end
def keep(G, name, note):
    outline(G)
    assert all(G[y][x] == '.' for y in range(S) for x in range(S) if not (8 <= x < 104 and 16 <= y < 112)), name + ' leaves his 96 px frame'
    rows = [''.join(G[y][8:104]) for y in range(16, 112)]; used = sorted({c for r in rows for c in r if c != '.'})
    open(os.path.join(OUT, 'ifrit_form_%s.txt' % name), 'w', newline='\n').write('\n'.join(['# Ifrit, form check, %s: %s' % (name, note), 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + rows) + '\n')
    print(name, note, LENGTHS[:]); del LENGTHS[:]
def flame(G, foot, tip, w):
    F = set(); tongue(F, foot, tip, w); fire(G, F, False)
def kneel(G, state, lean, eye, top):
    """The kneeling body of the fall's last pictures: far leg, body, bowed head, near leg."""
    leg(G, (69, 93), (81, 101), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 39, lean); fire_dies(G, state); bowed(G, 58, top, eye); outline(G)
    leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 5)
# ---- change 1 and 2: the fall's pictures 3 and 4, the fire cooler ----
G = new(); leg(G, (66, 84), (78, 95), (93, 98), POINT, (91, 98), far=True); body2(G, 12, 28, [(20, 3), (40, 2), (52, 1)], [(28, -2), (46, -1), (62, 0), (78, 2), (95, 3)], head=(2, -3)); fire_dies(G, 4)
arm(G, (81, 62), (90, 75), (85, 92)); hand(G, (85, 92), far=True); outline(G)
leg(G, (52, 82), (36, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 3)
arm(G, (37, 57), (23, 66), (17, 83), over=True); hand(G, (17, 83)); keep(G, 'change_1', 'the far knee gives way, the fire a step cooler')
G = new(); leg(G, (69, 91), (81, 100), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 36, [(12, 2), (30, 1)], [(28, -1), (62, 0), (95, 2)], head=(4, -2)); fire_dies(G, 5); outline(G)
leg(G, (55, 90), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 4)
arm(G, (82, 69), (88, 84), (74, 96), over=True); hand(G, (74, 96), far=True); outline(G)
arm(G, (39, 66), (26, 75), (24, 93), over=True); hand(G, (24, 93)); keep(G, 'change_2', 'the knee on the ground, the far hand catches him, dark red fire')
# ---- change 3: kneeling, the palm out with a small spark, the other hand on its way ----
G = new(); kneel(G, 6, [(12, -4), (30, -2), (46, -1)], '4', 52)
arm(G, (78, 70), (88, 82), (74, 91), over=True); hand(G, (74, 91), far=True); outline(G)
arm(G, (35, 70), (36, 84), (54, 87), over=True); stamp(G, 53, 85, PALM); flame(G, (58, 84), (58, 80), 3); keep(G, 'change_3', 'kneeling, the palm out with a small spark, the other hand on its way')
# ---- put out: bent over the spark ----
G = new(); kneel(G, 6, [(12, -5), (30, -3), (46, -1)], '5', 53)
arm(G, (77, 71), (86, 82), (70, 84), over=True); stamp(G, 62, 73, [r[::-1] for r in OPEN]); outline(G)
arm(G, (34, 71), (36, 84), (54, 87), over=True); stamp(G, 53, 85, PALM); flame(G, (58, 84), (58, 79), 4); keep(G, 'out_1', 'bent over the spark: one hand carries it, the other shelters it')
# ---- flare 1: the spark stands up into a tall flame ----
G = new(); kneel(G, 6, [(12, -5), (30, -3), (46, -1)], '6', 53)
arm(G, (77, 71), (86, 82), (70, 84), over=True); stamp(G, 62, 73, [r[::-1] for r in OPEN]); outline(G)
arm(G, (34, 71), (36, 84), (54, 87), over=True); stamp(G, 53, 85, PALM); flame(G, (58, 84), (57, 68), 7); keep(G, 'flare_1', 'the spark stands up into a tall flame')
# ---- flare 2: the hands part, the head comes up, small flames catch ----
G = new(); kneel(G, 4, [(12, -3), (30, -2), (46, -1)], '6', 49)
arm(G, (36, 70), (28, 82), (45, 85), over=True); hand(G, (46, 86)); outline(G)                      # the near hand goes back to the knee
arm(G, (79, 70), (86, 82), (68, 84), over=True); stamp(G, 64, 76, FIST); flame(G, (67, 76), (66, 60), 8); keep(G, 'flare_2', 'the sheltering hand closes under the flame and takes it, the head comes up, flames catch on the shoulders')
# ---- flare 3: he pushes up from the knee ----
G = new(); leg(G, (69, 91), (81, 100), (93, 98), POINT, (91, 98), far=True); body2(G, 15, 36, [(12, 2), (30, 1)], [(28, -1), (62, 0), (95, 2)], head=(3, -1)); fire_dies(G, 3); outline(G)
leg(G, (55, 90), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G); cloth(G, 4)
arm(G, (39, 66), (25, 74), (38, 87), over=True); hand(G, (38, 87)); outline(G)                      # the near hand pushes on the raised knee
arm(G, (82, 69), (90, 83), (74, 75), over=True); stamp(G, 70, 67, FIST); flame(G, (74, 67), (73, 49), 9); keep(G, 'flare_3', 'he pushes up from the knee with the near hand, the far fist holds the flame at the belly')
# ---- flare 4: nearly upright ----
G = new(); leg(G, (63, 76), (61, 92), (67, 103), FOOT_R, (61, 102), far=True); body2(G, 9, 21, [(20, 1)], head=(1, 0)); fire_dies(G, 2)
outline(G)
leg(G, (49, 75), (48, 92), (45, 103), FOOT_L, (38, 102)); outline(G); cloth(G, 2)
arm(G, (32, 52), (25, 66), (28, 84), over=True); hand(G, (28, 84)); outline(G)
arm(G, (75, 52), (86, 63), (79, 47), over=True); stamp(G, 75, 39, FIST); flame(G, (79, 39), (79, 19), 10); keep(G, 'flare_4', 'nearly upright, the far fist with the flame at shoulder height, on its way to where his standing picture holds it')
# ---- flare 5 and 6: he stands (his standing picture) ----
for n in (5, 6):
    G = new()
    for y in range(96):
        for x in range(96):
            if IDLE[y][x] != '.': G[y + 16][x + 8] = IDLE[y][x]
    keep(G, 'flare_%d' % n, 'he stands: his standing picture')
