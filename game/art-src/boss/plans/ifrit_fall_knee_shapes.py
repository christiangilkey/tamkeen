"""FORM CHECK, not finished art: the Ifrit's fall (six pictures, 96 x 96) ending ON ONE KNEE, with the leg build of
his leap's landing. Run from podcast-studio: python game/art-src/boss/plans/ifrit_fall_knee_shapes.py OUT_FOLDER
(writes ifrit_fall_knee_1..6.txt). The hub, 2026-12-25: no frontal squat; down on one knee; arms at real length.
Everything is built from HIS SHEET, as in his leap (ifrit_leap_plan.py and ifrit_limbs.py do the laying-out): his own
head, horns, burning shoulders, chest and belly, set lower picture by picture and leaned by typed bands; every leg from
the hip (thigh 18 to 20, shin 13 to 15, his own grey feet, cloth over the thigh to just above the knee); every arm
from inside the shoulder (upper arm 16, forearm 18, his fist). The lengths are printed for every picture.
Typed here, per picture: how far the body has sunk and shifted, its lean, the head's drop and tilt; hip, knee and
ankle of each leg and where its foot sits; shoulder, elbow and wrist of each arm.
  1 standing, both arms hanging: the fire has just left him
  2 the knees give: both bend outward, the body 5 px lower, the arms out a little
  3 going down: the near foot takes half a step forward and stays flat, the far leg slides out behind him, both
    hands reach for the ground
  4 the far knee meets the ground: near knee up with the shin upright, the near fist on the ground
  5 settled on the knee, the weight on the near fist, the far hand on his thigh, the head sinking
  6 the same, held: the head hangs and the shoulders lean further (put out, change and flare up start from here)
Still to type by hand once the form is agreed: the cloth's mottling, folds and hems, the knees, the highlights."""
import os, sys
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'ifrit_leap_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1: the crouch')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
def fist(G, wrist): stamp(G, wrist[0] - 5, wrist[1] + 1, FIST_DOWN)
def save(G, n, note):
    outline(G)
    assert all(G[y][x] == '.' for y in range(S) for x in range(S) if not (8 <= x < 104 and 16 <= y < 112)), 'picture %d leaves his 96 px frame' % n
    rows = [''.join(G[y][8:104]) for y in range(16, 112)]; used = sorted({c for r in rows for c in r if c != '.'})
    open(os.path.join(OUT, 'ifrit_fall_knee_%d.txt' % n), 'w', newline='\n').write('\n'.join(['# Ifrit fall on one knee, form check %d of 6: %s' % (n, note), 'SIZE 96 96'] + ['%s=%s' % (c, LEG[c]) for c in used] + rows) + '\n')
    print(n, note, LENGTHS[:]); del LENGTHS[:]
# his standing picture sits at (8, 16) in the 112 px grid these are laid out in; the 96 px frame is cut out again at the end
# 1: standing, arms hanging
G = new(); leg(G, (62, 70), (61, 88), (62, 103), FOOT_R, (56, 102), far=True); body(G, 8, 16)
arm(G, (74, 47), (80, 62), (78, 80)); fist(G, (78, 80)); outline(G)
leg(G, (48, 70), (47, 88), (46, 103), FOOT_L, (39, 102)); outline(G)
arm(G, (31, 47), (26, 62), (27, 80), over=True); fist(G, (27, 80)); save(G, 1, 'standing, arms hanging')
# 2: the knees give
G = new(); leg(G, (62, 75), (70, 91), (62, 103), FOOT_R, (56, 102), far=True); body(G, 8, 21, [(30, -1)], drop=1, tilt=1)
arm(G, (74, 52), (84, 64), (86, 82)); fist(G, (86, 82)); outline(G)
leg(G, (48, 75), (39, 91), (46, 103), FOOT_L, (39, 102)); outline(G)
arm(G, (30, 52), (20, 64), (18, 82), over=True); fist(G, (18, 82)); save(G, 2, 'the knees give')
# 3: going down
G = new(); leg(G, (66, 82), (78, 94), (92, 98), POINT, (90, 98), far=True); body(G, 12, 28, [(12, -3), (30, -2), (46, -1)], drop=2, tilt=2)
arm(G, (77, 59), (90, 68), (95, 85)); fist(G, (95, 85)); outline(G)
leg(G, (52, 82), (36, 88), (39, 103), FOOT_L, (32, 102)); outline(G)
arm(G, (34, 59), (22, 70), (20, 88), over=True); fist(G, (20, 88)); save(G, 3, 'going down: half a step, the far leg slides back')
# 4: the far knee meets the ground
G = new(); leg(G, (69, 90), (82, 100), (95, 97), POINT, (93, 97), far=True); body(G, 15, 36, [(12, -5), (24, -4), (34, -3), (46, -2), (58, -1)], drop=3, tilt=2)
arm(G, (78, 67), (89, 78), (80, 92)); outline(G)
leg(G, (55, 90), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G)
fist(G, (80, 92)); outline(G)
arm(G, (35, 67), (25, 80), (23, 98), over=True); fist(G, (23, 98)); save(G, 4, 'on one knee, the near fist on the ground')
# 5: settled, the head sinking
G = new(); leg(G, (69, 93), (82, 101), (95, 98), POINT, (93, 98), far=True); body(G, 15, 39, [(12, -7), (24, -6), (34, -4), (46, -3), (58, -1)], drop=5, tilt=2)
arm(G, (77, 70), (88, 81), (80, 95)); outline(G)
leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G)
fist(G, (80, 95)); outline(G)
arm(G, (34, 70), (23, 81), (22, 99), over=True); fist(G, (22, 99)); save(G, 5, 'settled on the knee, the head sinking')
# 6: held: the head hangs
G = new(); leg(G, (69, 93), (82, 101), (95, 98), POINT, (93, 98), far=True); body(G, 15, 39, [(12, -8), (24, -7), (34, -5), (46, -3), (58, -1)], drop=8, tilt=2)
arm(G, (76, 70), (88, 80), (80, 95)); outline(G)
leg(G, (55, 93), (38, 88), (39, 103), FOOT_L, (32, 102)); outline(G)
fist(G, (80, 95)); outline(G)
arm(G, (33, 70), (22, 82), (22, 100), over=True); fist(G, (22, 100)); save(G, 6, 'held: the head hangs')
