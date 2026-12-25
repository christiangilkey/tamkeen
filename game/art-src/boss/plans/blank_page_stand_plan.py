"""Blank Page, standing frame 1, NEW design from scratch (96x96, faces left, feet on row 90, middle x=48).
A living sheet of thick old paper. Its top has folded itself, like origami, into a pointed hood that leans forward,
and there is nothing inside the hood: dark, and two violet slits. Below the hood the sheet hangs open and blank,
creased across the middle where it was once folded, its margins browned, its hem torn into ragged strips, two of
which it stands on. Its arms are strips torn from its own margins, folded down their length and creased sharp at
the elbow, the hands ripped into long slivers. No notebook lines, no drawn face. Empty, a little eerie.

The game writes the player's words on it in dark ink, so the paper is one pale flat tone there. NEW PLACES (the old
ones were its forehead and under its mouth; the hood has no forehead): x 25-70 on rows 40-57 and on rows 60-77,
both still centred on x 48. Asserted below. Nothing of the old picture is used; Resurrect 64 only.

Typed by hand below:
  HOOD    every row of the hood as y: (left, dark from, dark to, fold, right). Left of the dark is its far rim,
          right of it the lit lip of the near rim, then the near side, and from `fold` on the shaded back.
  NECK, SHEET  rows as y: (left, right). STRIPS the ragged hem: each strip as rows of (y, left, right).
  EYES, CREASE, ARMS, SPOTS: typed shapes, lines and points.
An outline pass then closes every edge. Writes blank_page_stand_1.txt."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 96, 96
LEG = {'D': '#2e222f', 'W': '#ffffff', 'a': '#c7dcd0', 'b': '#b2ba90', 't': '#ab947a', 's': '#966c6c', 'd': '#694f62',
       'P': '#45293f', 'M': '#6b3e75', 'V': '#a884f3', 'E': '#eaaded'}
L = [['.'] * W for _ in range(H)]
def put(x, y, s):
    for i, ch in enumerate(s):
        if ch != ' ' and 0 <= x + i < W and 0 <= y < H: L[y][x + i] = '.' if ch == '_' else ch
DY = 8                                                         # the arms were typed 8 rows higher

# ---- the back arm (behind the sheet): hangs from the right margin, creased at the elbow, slivers pointing down ----
BACK_ARM = [(76, 30, 'aatt'), (77, 31, 'aatt'), (77, 32, 'Waatt'), (78, 33, 'Waatt'), (79, 34, 'Waatt'), (80, 35, 'Waats'),
            (80, 36, 'Waats'), (81, 37, 'Waats'), (82, 38, 'Waats'), (83, 39, 'Waats'), (83, 40, 'Waats'), (84, 41, 'Waats'),
            (85, 42, 'Wats'), (85, 43, 'atss'), (85, 44, 'tsss'), (85, 45, 'Wats'), (85, 46, 'Wats'), (84, 47, 'Waats'),
            (84, 48, 'Wats'), (84, 49, 'Wats'), (83, 50, 'Waats'), (83, 51, 'Wats'), (83, 52, 'Wats'), (82, 53, 'Waats'),
            (82, 54, 'Wats'), (82, 55, 'Waats'), (81, 56, 'Wa_at_ts'), (81, 57, 'Wa_at__ts'), (80, 58, 'Wa__at__s'),
            (80, 59, 'W___at'), (80, 60, 'a____t'), (85, 61, 't')]
for x, y, s in BACK_ARM: put(x, y + DY, s.replace('a', 'b').replace('W', 'a'))          # (the far arm sits in shade)

# ---- the open sheet ----
SHEET = {36: (27, 69), 37: (22, 74), 38: (19, 77), 39: (18, 78), 40: (20, 77), 49: (19, 77), 52: (20, 77), 53: (20, 76),
         54: (19, 77), 63: (20, 77), 64: (20, 76), 65: (20, 75), 66: (20, 77), 70: (21, 77), 71: (20, 77), 74: (21, 77), 76: (22, 77)}
l = r = None
for y in range(36, 79):
    l, r = SHEET.get(y, (l, r))
    for x in range(l, r + 1): L[y][x] = 'W' if x == l else 't' if x == r else 'b' if x >= r - 2 else 'a'
for x, y, row in [(37, 36, 'ssssssssssssssssssss'), (35, 37, 'ttsssssssssssssssssssttt'), (34, 38, 'bttttttttttttttttttttttbbb'),
                  (36, 39, 'bbbbbbbbbbbbbbbbbbbbb'),                 # the hood's shadow on the sheet
                  (31, 37, 'tt'), (27, 38, 'ttt'), (23, 39, 'ttt'), (61, 37, 'tt'), (64, 38, 'ttt'), (68, 39, 'ttt')]:   # it hangs from the neck: two drape lines
    put(x, y, row)
# its lower near corner has curled up into a scroll: the paper is thick, the curl throws a shadow
CURL = [(15, 70, 'WWWWW'), (14, 71, 'WaaaaaW'), (13, 72, 'WaabbbbaW'), (13, 73, 'WabtDDtba'), (13, 74, 'WabDaDtba'),
        (13, 75, 'WabtaDtbt'), (14, 76, 'abbDttt'), (15, 77, 'bttts'), (22, 76, 'tt'), (22, 77, 'tts'), (20, 78, 'sstt')]
for x, y, row in CURL: put(x, y, row)
STRIPS = [[(79, 21, 25), (80, 21, 25), (81, 22, 25), (82, 22, 24), (83, 23, 24), (84, 23, 23)],
          [(79, 27, 32), (80, 27, 32), (81, 27, 32), (82, 27, 32), (83, 27, 32), (84, 27, 32), (85, 27, 32), (86, 27, 31),
           (87, 26, 31), (88, 26, 30), (89, 25, 29), (90, 24, 28)],
          [(79, 34, 37), (80, 34, 37), (81, 35, 37), (82, 35, 36), (83, 36, 36)],
          [(79, 39, 44), (80, 39, 44), (81, 39, 44), (82, 39, 43), (83, 40, 43), (84, 40, 43), (85, 40, 42), (86, 41, 42), (87, 41, 41)],
          [(79, 46, 50), (80, 46, 50), (81, 47, 50), (82, 47, 49), (83, 48, 49)],
          [(79, 52, 57), (80, 52, 57), (81, 52, 57), (82, 52, 56), (83, 53, 56), (84, 53, 55), (85, 54, 55), (86, 54, 54)],
          [(79, 59, 63), (80, 59, 63), (81, 60, 63), (82, 60, 62), (83, 61, 62)],
          [(79, 65, 70), (80, 65, 70), (81, 65, 70), (82, 65, 70), (83, 65, 70), (84, 65, 70), (85, 65, 70), (86, 65, 69),
           (87, 64, 69), (88, 64, 68), (89, 63, 67), (90, 62, 66)],
          [(79, 72, 77), (80, 72, 77), (81, 73, 76), (82, 73, 76), (83, 74, 75)]]
for strip in STRIPS:
    last = strip[-1][0]
    for y, a, b in strip:
        for x in range(a, b + 1):
            L[y][x] = 'W' if x == a else 's' if (y == last and y >= 89) else 't' if x == b else 'b' if (x >= b - 1 or y >= last - 1) else 'a'
# the crease of the old fold, between the two writing places: a browned valley, a lit lip under it; it steps
for a, b, y in [(20, 38, 58), (39, 58, 59), (59, 77, 58)]:
    for x in range(a, b + 1):
        L[y][x] = 't'
        if L[y + 1][x] == 'a' and y + 1 < 60: L[y + 1][x] = 'W'

# ---- the hood: y: (left, dark from, dark to, fold, right) ----
HOOD = {2: (52, 0, 0, 54, 53), 3: (50, 0, 0, 54, 54), 4: (48, 0, 0, 54, 55), 5: (46, 0, 0, 54, 55), 6: (44, 0, 0, 54, 56),
        7: (42, 0, 0, 54, 56), 8: (40, 0, 0, 54, 57), 9: (38, 0, 0, 54, 57), 10: (36, 0, 0, 54, 57), 11: (34, 0, 0, 54, 58),
        12: (32, 0, 0, 54, 58), 13: (31, 0, 0, 54, 58), 14: (30, 0, 0, 54, 58), 15: (30, 31, 40, 54, 58),
        16: (30, 31, 41, 54, 58), 17: (31, 32, 41, 54, 58), 18: (31, 32, 41, 54, 58), 19: (31, 32, 41, 54, 58),
        20: (31, 32, 41, 54, 58), 21: (31, 32, 41, 54, 58), 22: (31, 32, 41, 54, 58), 23: (31, 32, 41, 54, 58),
        24: (31, 32, 41, 54, 58), 25: (32, 33, 41, 54, 57), 26: (32, 33, 40, 53, 57), 27: (33, 34, 40, 53, 57),
        28: (34, 35, 39, 53, 56), 29: (35, 36, 38, 52, 56), 30: (36, 0, 0, 52, 55)}
for y, (hl, da, db, fold, hr) in HOOD.items():
    for x in range(hl, hr + 1):
        if da and da <= x <= db: c = 'D'
        elif da and x < da: c = 'a' if x == hl else 'b'                     # the far rim
        elif da and x == db + 1: c = 'W'                                    # the near rim's lit lip
        elif x == hr: c = 't'
        elif x >= fold: c = 'b'
        elif x <= hl + 2 and not da and y < 13: c = 'W'                     # the ridge, lit
        else: c = 'a'
        L[y][x] = c
put(31, 14, 'ttttttttttt'); put(41, 14, 'W')                                # the brow's underside
put(37, 30, 'WWW')                                                          # the chin of the hood
NECK = [(40, 31, 'tbbatbbatbbats'), (41, 32, 'sbatsbatsbat'), (41, 33, 'tsbatsbatsba'), (40, 34, 'btsbatsbatsbat'),
        (38, 35, 'sstsbbtsbbtsbbtsss')]                                     # the paper wrung into a neck: the twist shows
for x, y, row in NECK: put(x, y, row)
for x, y in [(40, 17), (40, 18), (40, 19), (40, 20), (40, 21), (40, 22), (40, 23), (40, 24), (40, 25), (39, 26), (39, 27),
             (41, 17), (41, 18), (41, 19), (41, 20), (41, 21), (41, 22), (41, 23), (41, 24), (41, 25), (40, 26)]:
    L[y][x] = 'P'                                                           # the inside wall of the hood, faintly lit
for x, y in [(45, 12), (46, 13), (46, 14), (47, 15), (47, 16), (48, 17), (48, 18), (49, 19), (49, 20), (50, 21), (50, 22), (51, 23), (51, 24)]:
    L[y][x] = 'b'; L[y][x + 1] = 'W'                                        # one crease down the near side
# the eyes: two thin slanted slits of violet light, nothing else in there
EYES = [(36, 20, 'V'), (37, 21, 'E'), (38, 22, 'V'), (33, 21, 'V'), (34, 22, 'E'), (35, 21, 'P'), (36, 21, 'P'), (37, 20, 'P'),
        (37, 22, 'P'), (38, 21, 'P'), (33, 22, 'P'), (34, 21, 'P'), (39, 22, 'P')]
for x, y, row in EYES: put(x, y, row)

# ---- the front arm: down to a sharp crease at the elbow, then up and forward; the hand is ripped into slivers ----
ARM = [(17, 30, 'Waa'), (16, 31, 'Waaat'), (15, 32, 'Waaatt'), (14, 33, 'Waaatt'), (14, 34, 'Waatts'), (13, 35, 'Waatts'),
       (12, 36, 'Waatts'), (11, 37, 'Waaatts'), (11, 38, 'Waatts'), (10, 39, 'Waatts'), (9, 40, 'Waaatts'), (9, 41, 'Waatts'),
       (8, 42, 'Waatts'), (7, 43, 'Waaatts'), (7, 44, 'Wattss'), (7, 45, 'ttsss'), (8, 46, 'sss'),
       (4, 43, 'Wat'), (4, 42, 'Wat'), (3, 41, 'Waat'), (3, 40, 'Wat'), (3, 39, 'Wat'), (2, 38, 'Waat'), (2, 37, 'Wat'),
       (2, 36, 'Wat'), (1, 35, 'Waat'), (1, 34, 'Waatt'), (1, 33, 'Wa_Wa_t'), (1, 32, 'Wa__Wa_t'), (1, 31, 'W___Wa__t'),
       (1, 30, 'W____a'), (6, 29, 'a')]
for x, y, s in ARM: put(x, y + DY, s.replace('tts', 'bts').replace('at', 'ab') if False else s.replace('s', 'S').replace('t', 'b').replace('S', 't'))

# ---- age: brown spots, outside the writing places ----
SPOTS = [(22, 46), (23, 47), (22, 47), (73, 44), (74, 45), (23, 80), (24, 81), (60, 82), (61, 83), (33, 86), (72, 62),
         (73, 63), (22, 68), (23, 69), (49, 81), (72, 52), (23, 55), (51, 9), (52, 10), (47, 9), (40, 11), (50, 27)]
for x, y in SPOTS:
    if L[y][x] in 'aWb': L[y][x] = 't'

# ---- outline pass ----
filled = lambda x, y: 0 <= x < W and 0 <= y < H and L[y][x] != '.'
for x, y in [(x, y) for y in range(H) for x in range(W) if L[y][x] == '.' and any(filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
    L[y][x] = 'D'

for y in list(range(40, 58)) + list(range(60, 78)):            # the two writing places: one pale flat tone
    for x in range(25, 71): assert L[y][x] == 'a', (x, y, L[y][x])
used = sorted({c for r in L for c in r if c != '.'})
out = ['# Blank Page, standing 1, new design (96x96, faces left, feet row 90, middle x=48). Words: x25-70, rows 40-57 and 60-77.',
       'SIZE %d %d' % (W, H)] + ['%s=%s' % (c, LEG[c]) for c in used] + [''.join(r) for r in L]
open(os.path.join(HERE, 'blank_page_stand_1.txt'), 'w', newline='\n').write('\n'.join(out) + '\n')
print('blank_page_stand_1.txt', sum(c != '.' for r in L for c in r), 'px', len(used), 'colours')
