"""FORM CHECK, not finished art: the chick (the small firebird) typed new in the 64 colours, in today's frame
(60 x 73, faces right, claws on row 70). Run from podcast-studio:
python game/art-src-16bit/creatures/chick/chick_r64_form.py OUT_FOLDER      (writes chick_r64_form.txt)
What today's has and this keeps: a small upright firebird with a proud chest; a raised near wing whose seven long
feathers fan out to the upper left; the dark far wing behind the neck; a crest of three feathers and two tufts at the
back of the head; a fierce small eye under a brow; a pale hooked beak; three long tail plumes that curl; thin legs
with three clawed toes.
This file reads no picture: every edge below was typed while looking at today's, measured part by part. Big light and
dark only: six flame tones from deep red to gold, no feather detail yet.
Typed: the rows of the body, the neck, the head and the far wing; root, tip, thickness and tones of every feather and
plume; the beak, the eye, both legs."""
import os, sys
OUT = sys.argv[1]
W, H = 60, 73
C = {'O': '#2e222f', 'W': '#ffffff', 'D': '#6e2727', 'R': '#b33831', 'r': '#ea4f36', 'o': '#fb6b1d', 'a': '#f79617', 'y': '#f9c22b', 'p': '#fdcbb0', 't': '#ab947a', 'u': '#966c6c'}
G = [['.'] * W for _ in range(H)]
ok = lambda x, y: 0 <= x < W and 0 <= y < H
def put(x, y, c):
    if ok(x, y): G[y][x] = c
def runs(d):
    for y, segs in d.items():
        for a, b, c in segs:
            for x in range(a, b + 1): put(x, y, c)
def stroke(pts, w0, w1, stops, over=False, edge=None):
    """One feather or plume: through the typed points; w0 thick at the root, w1 four fifths of the way along, then to a
    point; stops = how far along each tone reaches, root first. over: it lies on what is there and gets a deep red line
    round it. edge = (from how far along, tone): a lit line along its upper side."""
    seg = [((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5 for (x0, y0), (x1, y1) in zip(pts, pts[1:])]; total = sum(seg); cells = {}; run = 0.0
    for ((x0, y0), (x1, y1)), L in zip(zip(pts, pts[1:]), seg):
        n = int(L * 3) + 1
        for i in range(n + 1):
            t = i / float(n); f = (run + L * t) / total; cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t
            r = (w0 + (w1 - w0) * f / 0.8 if f < 0.8 else w1 + (1 - w1) * (f - 0.8) / 0.2) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3: cells[(x, y)] = max(cells.get((x, y), 0), f)
        run += L
    if over:
        for (x, y) in cells:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + a, y + b)
                if ok(*q) and q not in cells and G[q[1]][q[0]] not in '.O': G[q[1]][q[0]] = 'D'
    for (x, y), f in cells.items():
        for lim, c in stops:
            if f <= lim: G[y][x] = c; break
        if edge and f >= edge[0] and (x, y - 1) not in cells: G[y][x] = edge[1]
# ---- the far wing, behind the neck: dark, its feather tips stepping in and out on the left ----
FAR = {18: 31, 19: 30, 20: 29, 21: 30, 22: 29, 23: 31, 24: 30, 25: 30, 26: 31, 27: 31, 28: 32, 29: 32, 30: 33, 31: 34, 32: 35, 33: 36, 34: 37}
runs({y: [(x0, min(x0 + 2, 40), 'R'), (x0 + 3, 40, 'D')] for y, x0 in FAR.items()})
# ---- the far leg ----
runs({59: [(40, 42, 'u')], 60: [(41, 42, 'u')], 61: [(41, 42, 'u')], 62: [(41, 42, 'u')], 63: [(41, 42, 'u')], 64: [(41, 42, 'u')], 65: [(40, 43, 'u')], 66: [(39, 41, 'u'), (43, 45, 'u')]})
# ---- three tail plumes, each curling at its end ----
PLUME = [(0.35, 'r'), (0.7, 'o'), (1.0, 'a')]
stroke([(27, 60), (21, 63), (18, 67), (16, 70)], 4, 2, [(0.5, 'R'), (0.8, 'r'), (1.0, 'o')])
stroke([(28, 57), (19, 58), (12, 62), (7, 65), (4, 63), (3, 60)], 4, 2, PLUME, edge=(0.3, 'y'))
stroke([(27, 53), (16, 54), (9, 57), (6, 55), (5, 50)], 4, 2, PLUME, edge=(0.3, 'y'))
stroke([(19, 58), (14, 58), (11, 59)], 2, 1, [(1.0, 'o')]); stroke([(15, 55), (11, 54), (9, 53)], 2, 1, [(1.0, 'a')])      # two wisps, one off each long plume
# ---- the body: an upright egg; from the breast back: an orange front edge, a gold stripe down the breast, amber, orange, red, deep red under the wing and belly ----
BODY = {24: (38, 50), 25: (38, 49), 26: (39, 49), 27: (40, 49), 28: (40, 50), 29: (41, 50), 30: (41, 49), 31: (42, 49), 32: (42, 49), 33: (41, 49), 34: (40, 48), 35: (39, 48), 36: (38, 48), 37: (34, 48), 38: (30, 47),
        39: (28, 47), 40: (26, 46), 41: (26, 46), 42: (26, 46), 43: (26, 46), 44: (26, 46), 45: (26, 46), 46: (26, 46), 47: (26, 46), 48: (26, 46), 49: (26, 46), 50: (25, 45), 51: (25, 45), 52: (25, 44), 53: (25, 43),
        54: (26, 42), 55: (26, 41), 56: (27, 41), 57: (28, 41), 58: (29, 41), 59: (30, 40)}
BANDS = [(31, (1, 1, 2, 3, 4, 9)), (40, (2, 2, 2, 4, 5, 6)), (47, (2, 1, 2, 5, 5, 6)), (52, (2, 0, 2, 5, 5, 6)), (56, (1, 0, 0, 4, 5, 6)), (59, (0, 0, 0, 2, 4, 5))]
# down to each row: how wide, from the breast back, the orange front edge, the gold stripe, amber, orange, bright red and red are; deep red behind. The light sits high on the breast and leaves the belly
for y, (x0, x1) in BODY.items():
    w = [b for last, b in BANDS if y <= last][0]; x = x1
    for c, n in zip('oyaorR', w):
        for k in range(n):
            if x >= x0: put(x, y, c); x -= 1
    while x >= x0: put(x, y, 'D'); x -= 1
# ---- the head: gold crown, amber cheek, orange under the jaw ----
runs({16: [(40, 45, 'a')], 17: [(37, 39, 'o'), (40, 43, 'y'), (44, 46, 'a')], 18: [(37, 39, 'o'), (40, 49, 'a')], 19: [(38, 41, 'o'), (42, 51, 'a')], 20: [(37, 44, 'o'), (45, 52, 'a')], 21: [(36, 38, 'r'), (39, 53, 'o')],
      22: [(36, 39, 'r'), (40, 52, 'o')], 23: [(37, 42, 'r'), (43, 52, 'o')]})
# ---- the crest: three feathers; and two tufts at the back of the head ----
CREST = [(0.5, 'a'), (1.0, 'y')]
stroke([(40, 18), (39, 14), (39, 10)], 3, 1, CREST); stroke([(38, 19), (35, 15), (33, 12)], 3, 1, CREST); stroke([(43, 17), (42, 15), (41, 13)], 2, 1, CREST)
stroke([(38, 22), (35, 21), (32, 21)], 3, 1, CREST); stroke([(38, 25), (34, 25), (31, 26)], 3, 1, [(0.5, 'o'), (1.0, 'a')])
# ---- the beak: pale above, tan at the hook, a darker lower jaw ----
runs({22: [(53, 55, 'p')], 23: [(52, 56, 'p')], 24: [(52, 53, 'p'), (54, 57, 't')], 25: [(52, 52, 'p'), (53, 58, 't')], 26: [(52, 53, 'u'), (56, 58, 't')], 27: [(58, 58, 't')]})
# ---- the eye: a brow, a gold iris, the pupil, one white glint ----
runs({21: [(46, 47, 'O'), (48, 48, 'W'), (49, 49, 'O')], 22: [(45, 45, 'O'), (46, 47, 'y'), (48, 49, 'O'), (50, 51, 'O')]})
# ---- the near leg: a feathered thigh, a thin shank, three toes with claws ----
runs({58: [(30, 35, 'r')], 59: [(30, 35, 'R')], 60: [(31, 34, 'D')], 61: [(31, 33, 't')], 62: [(31, 33, 't')], 63: [(31, 32, 't')], 64: [(31, 32, 't')], 65: [(31, 32, 't')], 66: [(31, 32, 't')], 67: [(30, 34, 't')],
      68: [(29, 31, 't'), (32, 34, 't'), (35, 36, 't')], 69: [(28, 29, 't'), (32, 33, 't'), (36, 37, 't')], 70: [(28, 28, 'W'), (33, 33, 'W'), (37, 37, 'W')]})
# ---- the near wing, over the body: seven long feathers from the shoulder, the upper ones lighter; red near the body, orange further out, amber and gold at the tips ----
ROOT = (37, 36)
for tip, via, stops, lit in (((15, 46), (26, 43), [(0.5, 'D'), (1.0, 'R')], 'o'),
                             ((12, 41), (25, 40), [(0.45, 'D'), (0.9, 'R'), (1.0, 'r')], 'o'),
                             ((10, 36), (24, 36), [(0.4, 'D'), (0.75, 'R'), (0.9, 'r'), (1.0, 'o')], 'a'),
                             ((9, 30), (24, 32), [(0.55, 'R'), (0.8, 'r'), (1.0, 'o')], 'a'),
                             ((8, 24), (23, 28), [(0.5, 'R'), (0.75, 'r'), (1.0, 'o')], 'a'),
                             ((10, 18), (24, 25), [(0.4, 'R'), (0.65, 'r'), (1.0, 'o')], 'y'),
                             ((14, 13), (26, 23), [(0.3, 'R'), (0.55, 'r'), (0.8, 'o'), (1.0, 'a')], 'y')):
    stroke([ROOT, via, tip], 7, 3, stops, over=True, edge=(0.42, lit))
runs({33: [(35, 38, 'o')], 34: [(34, 39, 'o')], 35: [(34, 40, 'r')], 36: [(35, 40, 'r')], 37: [(35, 39, 'R')], 38: [(35, 38, 'R')]})      # the shoulder, where the feathers meet
# ---- the outline ----
for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.O' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: G[y][x] = 'O'
used = sorted({c for r in G for c in r if c != '.'})
open(os.path.join(OUT, 'chick_r64_form.txt'), 'w', newline='\n').write('\n'.join(['# Chick, form check in the 64 colours (60x73, faces right)', 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, C[c]) for c in used] + [''.join(r) for r in G]) + '\n')
print('chick_r64_form.txt', sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
