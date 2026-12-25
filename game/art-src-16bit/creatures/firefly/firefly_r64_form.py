"""FORM CHECK, not finished art: the firefly (the lantern beetle) typed new in the 64 colours, in today's frame
(64 x 56, faces right). Run from podcast-studio:
python game/art-src-16bit/creatures/firefly/firefly_r64_form.py OUT_FOLDER      (writes firefly_r64_form_a.txt and _b.txt)
What today's has and this keeps: a heavy dark beetle seen from the side and a little from above; a big domed wing
case whose top catches the light, with a ridge running down to the left; a smaller shield behind the head; one horn
rising to the upper right; a small low head with a red eye, a feeler and two thin antennae; the glowing lamp of its
abdomen at the lower left, cream on top and gold below; three near legs and two far ones; thin lines of cold light
under the body and beside the lamp.
This file reads no picture: every edge below was typed while looking at today's, measured part by part. Big light and
dark only: four beetle tones (pale sage on top, olive, a dark tone, near black) and three lamp tones.
Two colourings, because the 64 have no black olive: A dark green and slate, B dark brown and the outline's own dark.
Typed: the rows of the wing case, the shield, the head, the underside and the lamp; hip, knee and foot of every leg;
the horn, the feeler, the antennae; the eye; the lines of cold light."""
import os, sys
OUT = sys.argv[1]
DARK = {'a': ('#374e4a', '#313638'), 'b': ('#4c3e24', '#2e222f')}
W, H = 64, 56
C = {'O': '#2e222f', 'W': '#ffffff', 'k': '#313638', 'g': '#374e4a', 'v': '#676633', 'p': '#b2ba90', 'Y': '#fbff86', 'y': '#f9c22b', 'h': '#f79617', 'c': '#8ff8e2', 'e': '#e83b3b'}
ok = lambda x, y: 0 <= x < W and 0 <= y < H
G = None
def put(x, y, c):
    if ok(x, y): G[y][x] = c
def runs(d):
    for y, segs in d.items():
        for a, b, c in segs:
            for x in range(a, b + 1): put(x, y, c)
def line(pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): put(int(round(x0 + (x1 - x0) * i / float(n))), int(round(y0 + (y1 - y0) * i / float(n))), c)
def stroke(pts, w0, w1, c, over=False):
    """A leg, the horn or a feeler: through the typed points, w0 thick at the first and w1 at the last. over: it lies
    on what is there and gets a dark line round it."""
    seg = [((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5 for (x0, y0), (x1, y1) in zip(pts, pts[1:])]; total = sum(seg); cells = set(); run = 0.0
    for ((x0, y0), (x1, y1)), L in zip(zip(pts, pts[1:]), seg):
        n = int(L * 3) + 1
        for i in range(n + 1):
            t = i / float(n); f = (run + L * t) / total; cx = x0 + (x1 - x0) * t; cy = y0 + (y1 - y0) * t; r = (w0 + (w1 - w0) * f) / 2.0
            for y in range(int(cy - r - 1), int(cy + r + 2)):
                for x in range(int(cx - r - 1), int(cx + r + 2)):
                    if ok(x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3: cells.add((x, y))
        run += L
    if over:
        for (x, y) in cells:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + a, y + b)
                if ok(*q) and q not in cells and G[q[1]][q[0]] != '.': G[q[1]][q[0]] = 'O'
    for (x, y) in cells: G[y][x] = c
for key in ('a', 'b'):
    C['g'], C['k'] = DARK[key]; G = [['.'] * W for _ in range(H)]
    # ---- the two far legs and the antennae, behind everything ----
    stroke([(40, 36), (42, 43)], 4, 3, 'k'); stroke([(42, 43), (46, 51)], 2.4, 1.4, 'k'); stroke([(56, 36), (57, 43)], 4, 3, 'k'); stroke([(57, 43), (60, 50)], 2.4, 1.4, 'k')
    stroke([(54, 25), (55, 19), (56, 15)], 2, 1, 'k'); stroke([(57, 25), (60, 19), (62, 14)], 2, 1, 'k')
    # ---- the horn ----
    stroke([(48, 13), (52, 8), (58, 1)], 5, 1, 'v')
    # ---- the underside: one dark mass from the lamp to the head ----
    runs({31: [(14, 40, 'k')], 32: [(12, 39, 'k')], 33: [(10, 38, 'k')], 34: [(11, 38, 'k')], 35: [(12, 37, 'k')], 36: [(14, 35, 'k')], 37: [(17, 33, 'k')]})
    # ---- the wing case: the top face pale on the left and olive toward the ridge; the ridge runs down to the left; under it the side, dark green, then near black ----
    runs({10: [(25, 28, 'p')], 11: [(20, 27, 'p'), (28, 32, 'v')], 12: [(17, 27, 'p'), (28, 35, 'v')], 13: [(15, 26, 'p'), (27, 35, 'v')], 14: [(13, 25, 'p'), (26, 35, 'v')], 15: [(12, 23, 'p'), (24, 35, 'v')],
          16: [(11, 21, 'p'), (22, 31, 'v'), (32, 35, 'g')], 17: [(10, 18, 'p'), (19, 28, 'v'), (29, 35, 'g')], 18: [(9, 16, 'p'), (17, 25, 'v'), (26, 35, 'g')], 19: [(9, 14, 'p'), (15, 22, 'v'), (23, 35, 'g')],
          20: [(8, 11, 'p'), (12, 19, 'v'), (20, 35, 'g')], 21: [(8, 9, 'p'), (10, 16, 'v'), (17, 35, 'g')], 22: [(7, 13, 'v'), (14, 30, 'g'), (31, 35, 'k')], 23: [(7, 11, 'v'), (12, 26, 'g'), (27, 35, 'k')],
          24: [(7, 9, 'v'), (10, 22, 'g'), (23, 35, 'k')], 25: [(7, 19, 'g'), (20, 35, 'k')], 26: [(7, 16, 'g'), (17, 35, 'k')], 27: [(8, 13, 'g'), (14, 35, 'k')], 28: [(9, 11, 'g'), (12, 34, 'k')], 29: [(10, 33, 'k')],
          30: [(12, 31, 'k')]})
    # ---- the shield behind the head: lit on top, a dark dome below; a dark seam between it and the wing case ----
    runs({12: [(41, 46, 'p')], 13: [(37, 44, 'p'), (45, 48, 'v')], 14: [(37, 43, 'p'), (44, 48, 'v')], 15: [(37, 41, 'p'), (42, 49, 'v')], 16: [(37, 41, 'v'), (42, 51, 'g')], 17: [(37, 50, 'g')], 18: [(37, 50, 'g')],
          19: [(37, 50, 'g')], 20: [(37, 49, 'g')], 21: [(37, 49, 'g')], 22: [(37, 48, 'g')], 23: [(37, 47, 'k')], 24: [(37, 47, 'k')], 25: [(38, 45, 'k')], 26: [(38, 43, 'k')], 27: [(38, 40, 'k')]})
    for y in range(13, 28): put(36, y, 'O')
    # ---- the head: small and low, lit on its crown; the red eye with one white glint; a feeler ----
    runs({24: [(48, 52, 'p')], 25: [(47, 52, 'p')], 26: [(47, 48, 'p'), (49, 54, 'v')], 27: [(47, 55, 'v')], 28: [(46, 51, 'v'), (52, 54, 'e'), (55, 56, 'g')], 29: [(46, 52, 'g'), (53, 53, 'e'), (54, 54, 'W'), (55, 56, 'g')],
          30: [(46, 56, 'g')], 31: [(46, 56, 'g')], 32: [(47, 55, 'g')], 33: [(47, 54, 'k')], 34: [(47, 53, 'k')]})
    stroke([(56, 31), (60, 31), (63, 30)], 3, 1, 'g')
    # ---- the lamp: cream on its upper left, gold through the middle, amber and olive underneath; a second gleam of it between the legs ----
    runs({31: [(6, 8, 'Y')], 32: [(4, 8, 'Y')], 33: [(3, 9, 'Y')], 34: [(3, 9, 'Y')], 35: [(2, 7, 'Y'), (8, 10, 'y')], 36: [(2, 6, 'Y'), (7, 12, 'y')], 37: [(3, 5, 'Y'), (6, 13, 'y')], 38: [(2, 4, 'Y'), (5, 15, 'y')],
          39: [(2, 3, 'h'), (4, 18, 'y')], 40: [(2, 5, 'h'), (6, 17, 'y')], 41: [(2, 9, 'h'), (10, 16, 'y')], 42: [(3, 14, 'h'), (15, 15, 'y')], 43: [(3, 15, 'h')], 44: [(4, 9, 'h'), (10, 14, 'v')], 45: [(4, 7, 'h'), (8, 14, 'v')],
          46: [(5, 14, 'v')], 47: [(7, 13, 'v')], 48: [(10, 13, 'v')]})
    runs({41: [(24, 26, 'h')], 42: [(23, 26, 'h')], 43: [(22, 25, 'h')], 44: [(21, 24, 'h')], 45: [(20, 23, 'h')], 46: [(19, 21, 'h')]})
    # ---- the three near legs, over the body and the lamp: hip, knee, foot ----
    stroke([(24, 37), (18, 43)], 6, 4, 'g', over=True); stroke([(18, 43), (15, 48), (12, 54)], 3, 1.4, 'g', over=True)      # each: a thick thigh to the knee, then a thin shin
    stroke([(33, 38), (31, 45)], 5, 3.4, 'g', over=True); stroke([(31, 45), (29, 50), (27, 55)], 2.6, 1.4, 'g', over=True)
    stroke([(48, 34), (51, 42)], 5, 3.4, 'g', over=True); stroke([(51, 42), (52, 48), (54, 54)], 2.6, 1.4, 'g', over=True)
    # ---- the cold light: an arc beside the lamp, a line under the body, the horn's edge, two drips ----
    line([(2, 32), (1, 33), (1, 34), (0, 35)], 'c'); line([(46, 29), (43, 30), (40, 32), (38, 34), (36, 36)], 'c'); line([(54, 7), (52, 10), (51, 12)], 'c')
    line([(5, 49), (7, 51)], 'c'); line([(19, 50), (21, 52)], 'c')
    # ---- the outline ----
    for x, y in [(x, y) for y in range(H) for x in range(W) if G[y][x] == '.' and any(ok(x + a, y + b) and G[y + b][x + a] not in '.Oc' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: G[y][x] = 'O'
    used = sorted({c for r in G for c in r if c != '.'})
    open(os.path.join(OUT, 'firefly_r64_form_%s.txt' % key), 'w', newline='\n').write('\n'.join(['# Firefly, form check in the 64 colours, colouring %s (64x56, faces right)' % key.upper(), 'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, C[c]) for c in used] + [''.join(r) for r in G]) + '\n')
    print('firefly_r64_form_%s.txt' % key, sum(c != '.' for r in G for c in r), 'px', len(used), 'colours')
