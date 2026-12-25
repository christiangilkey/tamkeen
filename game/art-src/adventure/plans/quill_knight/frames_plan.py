"""Quill knight, all six strips (64x64 frames, facing left, feet on row 62 as the foe brief asks: the standing
sample had them on row 60, so every frame sits 2 px lower). Writes idle.txt, move.txt, warn.txt, attack.txt, hurt.txt
and leave.txt: each a strip, frames side by side.

Nothing here is drawn by rule. The body's five parts (back leg, body, front leg, feather, nib) are the hand-typed rows
of idle_plan.py, read from that file under its own headings. A frame is those parts set down again with offsets typed
below (the hub's yes, 2026-12-25: that counts as typed by hand), plus parts typed new where a pose needs them:
  the body's lean   for each of its 21 rows, how far over it sits (LEAN_BACK, UPRIGHT, ARC, DIVE, SNAP);
  the feather       FLAT typed new (folded back, streaming behind); "over" and "wide" are the typed feather set
                    down mirrored about its collar, alone or with itself;
  the legs          half bent (MID) and knees together (KNEEL), typed new; on its toes, each shin row is set down n
                    more times (tall());
  splashes, the eye at its brightest, ink down the nib, the loose letters: typed rows.
The nib always points down: never held level or up (checked at game size for a rude reading)."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PAL = dict(p.split('=') for p in open(os.path.join(HERE, 'palette.txt')).read().split())
GY = 2
PARTS, name = {}, None
HEAD = {'# back leg': 'backleg', '# body': 'body', '# plate seams': 'body', '# front leg': 'frontleg', '# feather': 'feather', '# the gold nib': 'nib'}
def rec(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ': PARTS.setdefault('drop' if name == 'nib' and y >= 55 else name, []).append((x + i, y, ch))
for line in open(os.path.join(HERE, 'idle_plan.py')).read().split('\n'):
    for h, n in HEAD.items():
        if line.startswith(h): name = n
    if name and ('put(' in line) and not line.startswith('def') and not line.startswith('    '): exec(line, {'put': rec})
typed = lambda rows: [(x + i, y, ch) for x, y, s in rows for i, ch in enumerate(s) if ch != ' ']
FOOT_F = [(20, 58, 'OOvVppkO'), (17, 59, 'OOvvpppkkO'), (16, 60, 'OOOOOOOOOOO')]
FOOT_B = [(28, 56, 'OkkpKO'), (27, 57, 'OkkpkKO'), (25, 58, 'OOkkkpkKO'), (23, 59, 'OOKkkkkpkKO'), (22, 60, 'OOOOOOOOOOOO')]
MID_F = typed([(25, 43, 'OOO'), (23, 44, 'OvppkO'), (23, 45, 'OvppkO'), (22, 46, 'OvppkO'), (22, 47, 'OvppkO'), (21, 48, 'OvVpkkO'), (21, 49, 'OvppkkKO'),
               (22, 50, 'OvpkKO'), (22, 51, 'OvpkO'), (23, 52, 'OvpkO'), (23, 53, 'OvpkO'), (24, 54, 'OvpkO'), (24, 55, 'OvpkO'), (24, 56, 'OvpkO'), (23, 57, 'OvppkO')] + FOOT_F)
MID_B = typed([(28, 39, 'OOO'), (27, 40, 'OkpkKO'), (27, 41, 'OkpkKO'), (27, 42, 'OkpkKO'), (26, 43, 'OkpkKO'), (26, 44, 'OkpkKO'), (26, 45, 'OkpVpkKO'),
               (26, 46, 'OkpkkKKO'), (27, 47, 'OKkkKO'), (28, 48, 'OkpKO'), (28, 49, 'OkpKO'), (29, 50, 'OkpKO'), (29, 51, 'OkpKO'), (29, 52, 'OkpKO'), (29, 53, 'OkpKO'),
               (28, 54, 'OkpKO'), (28, 55, 'OkpKO')] + FOOT_B)
KNEEL_F = typed([(25, 46, 'OOO'), (23, 47, 'OvppkO'), (22, 48, 'OvppkO'), (21, 49, 'OvppkO'), (20, 50, 'OvVpkkO'), (19, 51, 'OvppkkKO'), (20, 52, 'OvpkKO'),
                 (21, 53, 'OvpkO'), (22, 54, 'OvpkO'), (23, 55, 'OvpkO'), (23, 56, 'OvpkO'), (23, 57, 'OvppkO')] + FOOT_F)
KNEEL_B = typed([(29, 44, 'OkpkKO'), (28, 45, 'OkpkKO'), (27, 46, 'OkpkKO'), (26, 47, 'OkpkKO'), (25, 48, 'OkpVpkKO'), (25, 49, 'OkpkkKKO'), (26, 50, 'OKkkKO'),
                 (27, 51, 'OkpKO'), (28, 52, 'OkpKO'), (28, 53, 'OkpKO'), (29, 54, 'OkpKO'), (29, 55, 'OkpKO')] + FOOT_B)
# the feather swept back low: a shallow diagonal from the collar to a tip behind, lit vane above the spine, shadow below, bites in both edges
FLAT = typed([(54, 9, 'f'), (51, 10, 'Wff'), (48, 11, 'Wffssg'), (45, 12, 'Wffgssgg'), (42, 13, 'Wfgffssggg'), (41, 14, 'fgffssgggg'), (37, 15, 'Wfgffgssgggg'),
              (35, 16, 'Wffgffssggg'), (35, 17, 'fgffssgggg'), (32, 18, 'Wffgdssggd'), (31, 19, 'Wfddssgd'), (30, 20, 'fddssdd'), (29, 21, 'Odssd')])
OVER = [(62 - x, y, ch) for x, y, ch in PARTS['feather']]                      # the typed feather, mirrored about its collar: whipped over forward
# the body's lean: for each of its rows 22..42, how far over (px) that row sits
LEAN_BACK = [4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
UPRIGHT = [0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6]
ARC = [-5, -5, -4, -4, -3, -3, -2, -2, -2, -1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0]
DIVE = [-3, -3, -2, -2, -2, -1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
SNAP = [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 6]
STRAIGHT = [0] * 21
# what its plates fall into: glyph-like strokes, typed by hand, no letter of any real alphabet (as the Archive's mites do)
GLYPH = {'s1': ['vvvv', '....', '.vp.', 'v..p', '.pp.'], 's2': ['v..v', 'vv.p', '.vp.', '..p.', '.pp.'], 's3': ['vv.v', '..v.', '.vpp', 'v..p', 'v...'],
         's4': ['.v..', 'vvp.', '...p', '.vp.', 'v..p'], 's5': ['v.v.p', '.v.p.', 'v.p..', '...pp', 'ppp..']}
def letters(spots): return [(x + i, y + j, ch) for g, x, y in spots for j, row in enumerate(GLYPH[g]) for i, ch in enumerate(row) if ch != '.']
S1, S2 = [(0, 8, 1)], [(0, 5, 2), (6, 12, 1)]                                   # the vane stirs: its top rows lean over
F_FWD, F_BACK = [(45, 49, -1), (50, 54, -2), (55, 57, -3), (58, 60, -4)], [(45, 49, 1), (50, 54, 2), (55, 57, 3), (58, 60, 4)]
B_FWD, B_BACK = [(42, 47, -1), (48, 53, -2), (54, 57, -3), (58, 60, -4)], [(42, 47, 1), (48, 53, 2), (54, 57, 3), (58, 60, 4)]
OPEN = [(22, 28, -1), (29, 35, 1)]                                              # its plates slide apart

def frame(ops):
    L = [['.'] * 64 for _ in range(64)]
    for op in ops:
        pts = PARTS[op[0]] if isinstance(op[0], str) else op[0]
        dx, dy, bands = (tuple(op[1:]) + (0, 0, ())[len(op) - 1:])[:3]
        for x, y, ch in pts:
            X, Y = x + dx + sum(d for a, b, d in bands if a <= y <= b), y + dy + GY
            if 0 <= X < 64 and 0 <= Y < 64: L[Y][X] = ch
    for x, y in [(x, y) for y in range(64) for x in range(64) if L[y][x] == '.' and any(0 <= x + a < 64 and 0 <= y + b < 64 and L[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        L[y][x] = 'O'
    return L
def tall(part, n, split):
    """The leg n px longer: rows down to `split` go up n, and the straight shin row under it is set down n more times."""
    pts = PARTS[part]
    return [(x, y - n, ch) for x, y, ch in pts if y <= split] + [(x, y - i, ch) for x, y, ch in pts if y == split + 1 for i in range(1, n + 1)] + [p for p in pts if y_(p) > split]
y_ = lambda p: p[1]
def pose(lean=STRAIGHT, udx=0, udy=0, feather='base', vane=(), legs='straight', up=0, fl=(), bl=(), extra=()):
    body = [(x + lean[y - 22], y, ch) for x, y, ch in PARTS['body']]
    back, front = {'straight': ((tall('backleg', up, 50) if up else PARTS['backleg']), (tall('frontleg', up, 52) if up else PARTS['frontleg'])),
                   'mid': (MID_B, MID_F), 'kneel': (KNEEL_B, KNEEL_F)}[legs]
    top, foot = udx + lean[0], udx + lean[-1]
    ops = [(back, 0, 0, bl), (body, udx, udy - up), (front, 0, 0, fl)]
    for f in ([feather] if isinstance(feather, str) else feather):
        ops.append(({'base': PARTS['feather'], 'over': OVER, 'flat': FLAT}[f], top, udy - up, vane if f == 'base' else ()))
    ops.append(('nib', foot, udy - up))
    return frame(ops + list(extra))
stand = pose
sp = lambda rows: (typed(rows),)
LAG = [(0, 8, 2), (9, 14, 1)]                                                   # the feather lags behind a step
BENT = [(0, 5, 4), (6, 10, 2), (11, 15, 1)]
BRIGHT = sp([(16, 44, 'VVLV'), (16, 45, 'VLWWLV'), (15, 46, 'VLWWWLV'), (15, 47, 'VLWLV'), (16, 48, 'VVV')])      # the eye at its brightest (warn 3)
STRIPS = {
 'idle': [stand(extra=[('drop',)]), stand(vane=S1, extra=[('drop', 0, 2)]), stand(udy=1, vane=S2, extra=[sp([(8, 59, 'v'), (9, 60, 'pvp'), (12, 59, 'p')])]),
          stand(vane=S1, extra=[sp([(11, 54, 'v')])])],
 'move': [stand(vane=LAG, fl=F_FWD, bl=B_BACK, extra=[('drop',)]), stand(udy=-1, vane=S1, extra=[('drop', 1, 2)]),
          stand(vane=LAG, fl=F_BACK, bl=B_FWD), stand(udy=-1, vane=S1, extra=[sp([(11, 53, 'v')])])],
 # warn: 1 the feather folds back flat and it leans away; 2 it drops, knees bent, the feather thrown wide open; 3 held, the eye at its brightest, ink down the nib
 'warn': [pose(lean=LEAN_BACK, feather='flat'),
          pose(udy=3, legs='mid', feather=('base', 'over')),
          pose(udy=3, legs='mid', feather=('base', 'over'), extra=[BRIGHT, sp([(13, 50, 'v'), (13, 52, 'v'), (12, 54, 'v'), (11, 56, 'V'), (11, 58, 'v'), (10, 60, 'pvp')])])],
 # attack: 1 it springs up straight, the feather whipping over; 2 the whole body arcs forward, the feather streaming behind;
 #         3 the nib driven into the ground, both knees bent and close together, a splash; 4 pulling free, the feather bouncing
 'attack': [pose(lean=UPRIGHT, up=2, feather='over'),
            pose(lean=ARC, udy=2, feather='flat'),
            pose(lean=DIVE, udy=6, legs='kneel', feather='flat', extra=[sp([(2, 61, 'pvVvp'), (13, 61, 'pvVvvp'), (1, 58, 'v'), (3, 55, 'V'), (6, 52, 'v'), (0, 53, 'p'),
                                                                        (17, 57, 'v'), (20, 54, 'V'), (22, 51, 'p'), (19, 59, 'p'), (5, 58, 'p'), (9, 49, 'v')])]),
            pose(udy=3, legs='mid', vane=BENT, extra=[sp([(4, 61, 'pvp'), (14, 61, 'vp'), (11, 57, 'v')])])],
 # hurt: the feather bends and the head end snaps back
 'hurt': [pose(lean=SNAP, vane=BENT, extra=[sp([(10, 40, 'v'), (8, 44, 'pV'), (11, 49, 'V'), (7, 51, 'v'), (13, 37, 'p'), (5, 47, 'p'), (6, 42, 'v')])]),
          pose(lean=[v // 2 for v in SNAP], vane=S2)],
 'leave': [frame([('backleg',), ('body', 0, 0, OPEN), ('frontleg',), ('feather', 1, -1, S1), ('nib', 0, 1)]),
           frame([('backleg',), ('frontleg',), (letters([('s1', 20, 27), ('s2', 27, 31), ('s3', 18, 35), ('s4', 26, 38), ('s5', 21, 43)]),), ('feather', 3, 2, S2), ('nib', -1, 6)]),
           frame([(letters([('s1', 17, 40), ('s2', 28, 44), ('s3', 14, 49), ('s4', 24, 50), ('s5', 31, 53), ('s1', 20, 55)]),), ('feather', 5, 9, S1), ('nib', -2, 8)]),
           frame([(letters([('s1', 12, 55), ('s2', 30, 55), ('s3', 19, 55), ('s4', 36, 55), ('s5', 24, 49)]),), ('feather', 3, 19, S2)]),
           frame([(letters([('s1', 10, 55), ('s3', 20, 55), ('s4', 38, 55)]),), ('feather', 0, 37, S1)])],
}
for nm, frames in STRIPS.items():
    used = sorted({c for L in frames for r in L for c in r if c != '.'})
    out = ['# Quill knight, %s: %d frames of 64x64 side by side, facing left, feet row 62.' % (nm, len(frames)), 'SIZE %d 64' % (64 * len(frames))]
    out += ['%s=%s' % (c, PAL[c]) for c in used] + [''.join(''.join(L[y]) for L in frames) for y in range(64)]
    open(os.path.join(HERE, nm + '.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(nm, len(frames), 'frames', len(used), 'colours')
