"""Quill knight, all six strips (64x64 frames, facing left, feet on row 62 as the foe brief asks: the standing
sample had them on row 60, so every frame sits 2 px lower). Writes idle.txt, move.txt, warn.txt, attack.txt, hurt.txt
and leave.txt: each a strip, frames side by side.

Nothing here is drawn by rule. The body's five parts (back leg, body, front leg, feather, nib) are the hand-typed rows
of idle_plan.py, read from that file under its own headings. A frame is those parts set down again with offsets typed
below, part by part and band of rows by band of rows (a leg swings because its lower rows are typed further over),
plus rows typed new where a pose needs them: the crouched legs, splashes, the loose letters.
When it rises on its toes, each leg's straight shin row is set down n more times (tall()), nothing else.
The nib always points down: it is never held level or up (checked at game size for a rude reading)."""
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
CROUCH_F = typed([(25, 46, 'OOO'), (24, 47, 'OvppkO'), (25, 48, 'OvppkO'), (27, 49, 'OvppkO'), (28, 50, 'OvVpkkO'), (29, 51, 'OvppkkKO'), (29, 52, 'OvpkKO'),
                  (28, 53, 'OvpkO'), (27, 54, 'OvpkO'), (26, 55, 'OvpkO'), (25, 56, 'OvpkO'), (23, 57, 'OvppkO')] + FOOT_F)
CROUCH_B = typed([(30, 44, 'OkpkKO'), (31, 45, 'OkpkKO'), (32, 46, 'OkpkKO'), (33, 47, 'OkpkKO'), (34, 48, 'OkpVpkKO'), (35, 49, 'OkpkkKKO'), (35, 50, 'OKkkKO'),
                  (34, 51, 'OkpKO'), (33, 52, 'OkpKO'), (32, 53, 'OkpKO'), (31, 54, 'OkpKO'), (30, 55, 'OkpKO')] + FOOT_B)
GLYPH = {'A': ['.vv.', 'v..p', 'vvvp', 'v..p', 'v..p'], 'b': ['v...', 'v...', 'vpp.', 'v..p', 'vpp.'], 'c': ['.vpp', 'v...', 'v...', 'v...', '.vpp'],
         'k': ['v..p', 'v.p.', 'vp..', 'v.p.', 'v..p'], 'm': ['v...p', 'vv.pp', 'v.v.p', 'v...p', 'v...p']}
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
def stand(udx=0, udy=0, vane=(), fl=(), bl=(), extra=(), up=0):
    ops = [((tall('backleg', up, 50) if up else PARTS['backleg']), 0, 0, bl), ('body', udx, udy - up),
           ((tall('frontleg', up, 52) if up else PARTS['frontleg']), 0, 0, fl), ('feather', udx, udy - up, vane), ('nib', udx, udy - up)]
    return frame(ops + list(extra))
sp = lambda rows: (typed(rows),)
STRIPS = {
 'idle': [stand(extra=[('drop',)]), stand(vane=S1, extra=[('drop', 0, 2)]), stand(udy=1, vane=S2, extra=[sp([(8, 59, 'v'), (9, 60, 'pvp'), (12, 59, 'p')])]),
          stand(vane=S1, extra=[sp([(11, 54, 'v')])])],
 'move': [stand(vane=S1, fl=F_FWD, bl=B_BACK, extra=[('drop',)]), stand(udy=-1, extra=[('drop', 1, 2)]),
          stand(vane=S1, fl=F_BACK, bl=B_FWD), stand(udy=-1, vane=S2, extra=[sp([(11, 53, 'v')])])],
 'warn': [stand(up=1, vane=S1), stand(up=2, vane=S2, extra=[sp([(11, 54, 'v')])]),
          stand(up=2, udx=1, vane=S2, extra=[sp([(12, 54, 'v'), (11, 57, 'p'), (12, 60, 'v')])])],
 'attack': [stand(up=2, udx=1, vane=S2), stand(udx=-1, udy=2, vane=S1),
            frame([(CROUCH_B,), ('body', -1, 6), (CROUCH_F,), ('feather', -1, 6, [(0, 8, -1)]), ('nib', -1, 6),
                   sp([(4, 59, 'v'), (6, 57, 'V'), (16, 58, 'v'), (3, 60, 'pvp'), (14, 60, 'vpv'), (8, 55, 'p'), (19, 56, 'p')])]),
            stand(udx=-1, udy=2, extra=[sp([(5, 60, 'pvp'), (14, 60, 'vp')])])],
 'hurt': [stand(udx=2, vane=S2, extra=[sp([(10, 40, 'v'), (8, 44, 'pV'), (11, 49, 'V'), (7, 51, 'v'), (13, 37, 'p'), (5, 47, 'p')])]), stand(udx=1, vane=S1)],
 'leave': [frame([('backleg',), ('body', 0, 0, OPEN), ('frontleg',), ('feather', 1, -1, S1), ('nib', 0, 1)]),
           frame([('backleg',), ('frontleg',), (letters([('A', 20, 27), ('b', 27, 31), ('k', 18, 35), ('c', 26, 38), ('m', 21, 43)]),), ('feather', 3, 2, S2), ('nib', -1, 6)]),
           frame([(letters([('A', 17, 40), ('b', 28, 44), ('k', 14, 49), ('c', 24, 50), ('m', 31, 53), ('A', 20, 55)]),), ('feather', 5, 9, S1), ('nib', -2, 8)]),
           frame([(letters([('A', 12, 55), ('b', 30, 55), ('k', 19, 55), ('c', 36, 55), ('m', 24, 49)]),), ('feather', 3, 19, S2)]),
           frame([(letters([('A', 10, 55), ('k', 20, 55), ('c', 38, 55)]),), ('feather', 0, 37, S1)])],
}
for nm, frames in STRIPS.items():
    used = sorted({c for L in frames for r in L for c in r if c != '.'})
    out = ['# Quill knight, %s: %d frames of 64x64 side by side, facing left, feet row 62.' % (nm, len(frames)), 'SIZE %d 64' % (64 * len(frames))]
    out += ['%s=%s' % (c, PAL[c]) for c in used] + [''.join(''.join(L[y]) for L in frames) for y in range(64)]
    open(os.path.join(HERE, nm + '.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
    print(nm, len(frames), 'frames', len(used), 'colours')
