"""SHAPE CHECK, not finished art: the Ifrit's legs in the five pictures of his leap, bare (no cloth), as flat shapes.
Run from podcast-studio: python game/art-src/boss/plans/ifrit_leap_legs_shapes.py OUT_FOLDER
Each leg is built from the hip: thigh, knee, calf, ankle, his own heavy grey foot. The thigh is 20 px and the shin
15 px in every picture, as in his standing picture (hip row 54, knee 72, ankle 87 of his 96 px frame); a little less
only where a leg points at us. Thigh 13 px wide at the hip and 10 at the knee, calf 10 then 7 at the ankle.
The near leg is the lighter green, the far leg the darker; head, chest and arms are his own, from the leap's plan.
Typed: hip, knee and ankle of each leg in each picture; the foot's shape for each angle and where it sits."""
import os, sys
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'ifrit_leap_plan.py')).read()
exec(src[src.index('import os'):src.index('# ---------------------------------------------------------------- 1: the crouch')].replace('__file__', repr(os.path.join(HERE, 'x.py'))))
OWN_L = [''.join('H' if IDLE[y][x] != '.' else '.' for x in range(31, 46)) for y in range(86, 94)]      # his own two feet, flat on the ground
OWN_R = [''.join('H' if IDLE[y][x] != '.' else '.' for x in range(48, 62)) for y in range(86, 94)]
for y in range(51, 73): IDLE[y] = ['.'] * 96                                    # no cloth in this check
HANG = ['.....HHHH..', '....HHHHHH.', '...HHHHHHHH', '..HHHHHHHHH', '.HHHHHHHHH.', 'HHHHHHHHH..', 'HHHHHHHH...', 'HHHHHH.....', '.HHH.......']             # toes hanging down to the left; the ankle joins at the top right
POINT = ['.HHHH....', 'HHHHHH...', 'HHHHHHH..', 'HHHHHHH..', '.HHHHHHH.', '.HHHHHHH.', '..HHHHHHH', '..HHHHHHH', '...HHHHHH', '....HHHHH', '.....HHH.']    # toes pointing down and back; the ankle joins at the top left
flip = lambda shape: [r[::-1] for r in shape]
def sweep(pts, widths):
    cells = set()
    for ((x0, y0), (x1, y1)), (w0, w1) in zip(zip(pts, pts[1:]), zip(widths, widths[1:])):
        n = max(abs(x1 - x0), abs(y1 - y0), 1) * 2
        for i in range(int(n) + 1):
            t = i / float(n); cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * t) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r: cells.add((x, y))
    return cells
def leg(G, hip, knee, ankle, foot, at, tone, over=True):
    calf = (knee[0] + (ankle[0] - knee[0]) * 0.35, knee[1] + (ankle[1] - knee[1]) * 0.35)
    cells = {c: tone for c in sweep([hip, knee], [13, 10]) | sweep([knee, calf, ankle], [9, 10, 7])}
    for j, row in enumerate(foot):
        for i, c in enumerate(row):
            if c != '.' and ok(at[0] + i, at[1] + j): cells[(at[0] + i, at[1] + j)] = 'H'
    if over:
        for x, y in cells:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if ok(x + a, y + b) and (x + a, y + b) not in cells and G[y + b][x + a] != '.': G[y + b][x + a] = 'O'
    for (x, y), c in cells.items():
        if over or G[y][x] == '.': G[y][x] = c
    for (x, y), c in cells.items():                                              # a dark line where the foot meets the shin
        if c == 'H' and any(cells.get((x + a, y + b)) == tone for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) and (over or G[y][x] == 'H'): G[y][x] = 'O'
    L = lambda a, b: ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5
    return round(L(hip, knee), 1), round(L(knee, ankle), 1)
def pelvis(G, a, b):
    for x, y in sweep([a, b], [12, 12]): G[y][x] = 'g'
def save(G, name, note):
    outline(G); used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, name + '.txt'), 'w', newline='\n').write('\n'.join(['# Ifrit leap, bare legs shape check: ' + name, 'SIZE 112 112'] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print(name, note)
NEAR, FAR = 'G', 'g'
LEAN2 = [(3, -17), (7, -16), (11, -15), (15, -14), (19, -13), (23, -12), (27, -11), (31, -10), (35, -9), (39, -8), (43, -7), (47, -6), (51, -5), (55, -4), (59, -3), (63, -2), (67, -1)]   # the leans, as in the leap's plan
LEAN3 = [(5, 11), (11, 10), (17, 9), (23, 8), (29, 7), (35, 6), (41, 5), (47, 4), (53, 3), (59, 2), (65, 1)]
LEAN4 = [(y, -int((72 - y) * 0.47)) for y in range(1, 72, 2)]
# standing, for the measure: his own picture with the cloth off
G = new(); a = leg(G, (62, 68), (61, 88), (62, 103), OWN_R, (56, 102), FAR, False); body(G, 8, 16); pelvis(G, (49, 67), (61, 67)); b = leg(G, (48, 68), (47, 88), (46, 103), OWN_L, (39, 102), NEAR)
save(G, 'ifrit_legs_0', (a, b))
# 1: the crouch, a real squat: thighs outward, shins upright, feet flat
G = new(); body(G, 8, 28, drop=3); pelvis(G, (49, 80), (61, 80))
a = leg(G, (48, 82), (31, 89), (32, 103), OWN_L, (23, 102), NEAR); b = leg(G, (62, 82), (79, 89), (78, 103), OWN_R, (72, 102), NEAR)
limb(G, (28, 62), (15, 57), (25, 78), (10, 8, 7), over=True); stamp(G, 20, 78, FIST); limb(G, (81, 61), (97, 57), (88, 78), (10, 8, 7), over=True, cap=True); stamp(G, 84, 78, FIST)
save(G, 'ifrit_legs_1', (a, b))
# 2: going up: the near knee up in front, shin hanging from it, foot under the knee; the far leg pushed out behind, toes last off the ground
G = new(); a = leg(G, (64, 58), (75, 75), (86, 85), POINT, (83, 85), FAR, False); body(G, 14, 4, LEAN2, tilt=1); pelvis(G, (51, 56), (63, 56))
limb(G, (84, 36), (95, 47), (100, 59), (10, 8, 7), cap='join'); stamp(G, 96, 59, FIST); limb(G, (27, 35), (20, 25), (15, 15), (10, 8, 7)); stamp(G, 9, 8, FIST)
b = leg(G, (50, 58), (33, 68), (36, 83), HANG, (27, 83), NEAR)
save(G, 'ifrit_legs_2', (a, b))
# 3: the high point: both knees bent, shins folded back and down, the near leg a little ahead
G = new(); a = leg(G, (62, 76), (56, 93), (69, 100), flip(HANG), (66, 99), FAR, False); body(G, 6, 22, LEAN3, tilt=-2); pelvis(G, (49, 74), (61, 74))
limb(G, (40, 52), (31, 28), (58, 14), (10, 8, 7)); stamp(G, 54, 9, FIST); limb(G, (92, 56), (102, 68), (105, 80), (10, 8, 7), cap='join'); stamp(G, 100, 80, FIST)
b = leg(G, (48, 76), (33, 88), (45, 97), flip(HANG), (42, 96), NEAR)
save(G, 'ifrit_legs_3', (a, b))
# 4: coming down: the near leg reaching for the ground, the far leg bent behind (thigh down, shin level, foot hanging)
G = new(); a = leg(G, (81, 66), (90, 83), (104, 88), flip(HANG), (100, 88), FAR, False); body(G, 34, 12, LEAN4, drop=5, tilt=3); pelvis(G, (68, 64), (80, 64))
limb(G, (89, 46), (100, 55), (106, 68), (10, 8, 7), cap='join'); stamp(G, 101, 68, FIST)
b = leg(G, (67, 66), (55, 82), (48, 95), HANG, (39, 95), NEAR)
limb(G, (36, 44), (25, 55), (17, 67), (10, 8, 7), over=True); stamp(G, 12, 68, FIST_DOWN)
save(G, 'ifrit_legs_4', (a, b))
# 5: the landing: the same squat, a little deeper, his fist on the ground
G = new(); body(G, 10, 30, [(12, -5), (24, -4), (34, -3), (46, -2), (58, -1)], drop=3, tilt=2); pelvis(G, (50, 82), (62, 82))
a = leg(G, (49, 84), (32, 91), (34, 103), OWN_L, (25, 102), NEAR); b = leg(G, (63, 84), (81, 90), (80, 103), OWN_R, (74, 102), NEAR)
limb(G, (82, 62), (99, 55), (105, 41), (10, 8, 7), cap='join'); stamp(G, 100, 33, FIST); limb(G, (27, 64), (15, 81), (22, 96), (10, 8, 7), over=True); stamp(G, 17, 97, FIST_DOWN)
save(G, 'ifrit_legs_5', (a, b))
