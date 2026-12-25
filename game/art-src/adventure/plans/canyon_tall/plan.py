# Cibola canyon, the tall wall as a tile set (pass 4: the sample corner Chris picked, with stronger light and rounded,
# outlined corners). Everything here is hand-typed: where each cleft runs row by row, how wide each mass's lit and
# shaded sides are, the bands, flutes, ledge, scree, the pieces' edges and corners. paint.py only paints it.
#
# Tones are steps on the red rock ramp (Resurrect 64), 0 darkest:
RAMP = ['#2e222f', '#45293f', '#6e2727', '#7a3045', '#9e4539', '#b33831', '#cd683d', '#e6904e', '#fbb954', '#fca790',
        '#fdcbb0']
N = None
FACE_W = 208          # 13 tiles: the face strip repeats only every 13 tiles
ROWS = ('top', 'mid', 'foot')

# ---- the clefts between the rock masses: base x, then x offset for each of the 16 rows of each row type (N = no
# cleft on that row: the masses merge). Offsets are 0 on the first and last rows, so any row type stacks on any.
CLEFTS = [
    dict(x=23, body=4, top=[N] * 16,
         mid=[N, N, N, 0, 1, 1, 1, 0, 0, -1, -1, -2, -2, -1, 0, 0],
         foot=[0, 0, 1, 1, 0, 0, -1, -1, -1, 0, 0, 1, 1, 0, 0, 0]),
    dict(x=70, body=5, top=[0, 0, 1, 1, 2, 2, 1, 1, 0, 0, -1, -1, -1, 0, 0, 0],
         mid=[0, -1, -1, -2, -2, -1, 0, 1, 1, 2, 2, 1, 1, 0, 0, 0],
         foot=[0, 0, 1, 1, 1, 0, 0, -1, -2, -2, -1, -1, 0, 0, 1, 1]),
    dict(x=124, body=4, top=[0, 0, -1, -1, -2, -3, -3, -2, -2, -1, -1, 0, 0, 0, 0, 0],
         mid=[0, -1, -2, -2, -3, -4, -4, -3, -3, -2, -1, -1, 0, 0, 0, 0],
         foot=[0, 0, -1, -1, -1, -2, -3, -3, -2, -2, -1, -1, -1, 0, 0, 0]),
    dict(x=164, body=4, top=[0, 1, 1, 2, 2, 3, 3, 2, 2, 2, N, N, N, N, N, N], mid=[N] * 16, foot=[N] * 16),
    dict(x=186, body=5, top=[0, 0, -1, -1, 0, 0, 1, 1, 1, 2, 2, 1, 0, 0, 0, 0],
         mid=[0, 1, 1, 2, 2, 2, 1, 0, -1, -1, -2, -2, -1, -1, 0, 0],
         foot=[0, 0, 0, -1, -1, -2, -2, -1, 0, 0, 1, 1, 2, 2, 1, 1]),
]
# each mass's lit side (px from its left cleft) and shaded side (px from its right cleft), row: px, per row type.
# A lump bulges where the lit width jumps up. The first and last rows agree across row types, so stacks join.
LIT = [
    dict(top=[(0, 5)], mid=[(0, 5), (5, 3), (6, 8), (11, 4), (15, 5)], foot=[(0, 5), (4, 4), (5, 9), (10, 3), (15, 5)]),
    dict(top=[(0, 6), (6, 3), (7, 9), (15, 6)], mid=[(0, 6), (3, 4), (4, 10), (10, 4), (11, 8), (15, 6)],
         foot=[(0, 6), (7, 3), (8, 9), (15, 6)]),
    dict(top=[(0, 4), (4, 2), (5, 7), (12, 3), (15, 4)], mid=[(0, 4), (8, 2), (9, 8), (15, 4)],
         foot=[(0, 4), (5, 6), (11, 2), (15, 4)]),
    dict(top=[(0, 4), (5, 6), (9, 3), (15, 4)], mid=[(0, 4)], foot=[(0, 4)]),
    dict(top=[(0, 5), (3, 3), (4, 8), (10, 4), (11, 7), (15, 5)], mid=[(0, 5), (6, 3), (7, 9), (15, 5)],
         foot=[(0, 5), (3, 7), (9, 3), (10, 8), (15, 5)]),
]
SHADE = [
    dict(top=[(0, 9)], mid=[(0, 9), (7, 13), (15, 9)], foot=[(0, 9), (6, 6), (12, 12), (15, 9)]),
    dict(top=[(0, 12), (5, 8), (11, 14), (15, 12)], mid=[(0, 12), (8, 16), (15, 12)],
         foot=[(0, 12), (4, 9), (10, 15), (15, 12)]),
    dict(top=[(0, 8), (7, 12), (15, 8)], mid=[(0, 8), (5, 5), (11, 11), (15, 8)], foot=[(0, 8), (9, 13), (15, 8)]),
    dict(top=[(0, 6), (6, 9), (15, 6)], mid=[(0, 6)], foot=[(0, 6)]),
    dict(top=[(0, 10), (8, 14), (15, 10)], mid=[(0, 10), (4, 7), (12, 13), (15, 10)], foot=[(0, 10), (7, 15), (15, 10)]),
]
# the tones of a mass by its body: cleft core, the crack's lip, deep shade, shade, body, lit, the lit edge
TONES = {5: dict(core=0, lip=1, deep=3, shade=4, body=5, lit=6, edge=7),
         4: dict(core=0, lip=1, deep=2, shade=3, body=4, lit=6, edge=7)}

# ---- bands across the masses: (row, rows, tone step, sag in px at the mass's middle, x ranges where it breaks)
BANDS = dict(
    top=[(10, 2, -1, 3, [(30, 44), (100, 116), (150, 160), (190, 200)])],
    mid=[(5, 2, +1, 4, [(44, 56), (82, 96), (160, 174)])],
    foot=[(2, 2, -1, 3, [(20, 34), (110, 122), (140, 152)])])
# the top row's cap: row 0 the bright edge (with a paler glint every so often on the lit parts), row 1 the cap,
# row 2 the thin dark line under it (broken where listed)
GLINT_EVERY = 7
LIP_BREAKS = [(12, 15), (47, 50), (96, 99), (141, 143), (178, 181), (203, 206)]
# the rim dips into each cleft: rows (0, 1, 2) of the bright edge at offsets from the cleft line
NOTCH = {-2: 1, -1: 2, 0: 2, 1: 1}
# chunks broken out of the top edge, inside the tiles (never at a tile's first or last 2 px, so pieces still join):
# (x0, x1, depth in rows); the ends are one row shallower. The wall's top shows in the dip, the bright edge follows it.
TOP_CHUNKS = [(8, 12, 2), (35, 39, 2), (52, 57, 1), (89, 92, 3), (100, 106, 2), (138, 141, 1), (148, 152, 2), (196, 200, 1)]
# where the bright edge thins (a step darker) or breaks (the cap's colour), also inside the tiles
EDGE_THIN = [(24, 29), (73, 77), (114, 119), (168, 173), (203, 205)]
EDGE_BREAK = [(42, 44), (130, 132), (180, 181)]
# the foot: rows 10-15 get no lighter than these, the last row is the outline
FOOT_CAP = {10: 4, 11: 3, 12: 3, 13: 2, 14: 1, 15: 0}
# where the foot stands a row higher (row 15 there is floor, row 14 the outline)
FOOT_UP = [(10, 17), (55, 61), (96, 104), (140, 146), (176, 181), (199, 203)]
# short broken flutes (a dark line with a lit line to its right): (x, first row, rows), per row type
FLUTES = dict(
    top=[(52, 5, 6), (108, 6, 7), (176, 4, 5)],
    mid=[(10, 3, 8), (58, 2, 6), (112, 7, 7), (150, 4, 8), (198, 1, 9)],
    foot=[(36, 1, 6), (96, 0, 5), (158, 2, 6)])
# how a flute jogs sideways, row by row from its first row
FLUTE_JOG = [0, 0, 1, 1, 1, 0, 0, -1, -1, 0]
# a ledge in the middle row: its rows from 3 above `row`: (indent left, indent right, tone)
LEDGE = dict(x0=90, x1=120, row=9)
LEDGE_ROWS = [(5, 4, 'l'), (2, 2, 'E'), (1, 1, 'L'), (0, 0, 'l'), (0, 1, 'm'), (1, 1, 'e'), (2, 2, 's'), (3, 4, 'd'),
              (6, 7, 'd')]
# a tuft of brush on the ledge (x, mid row, colour)
TUFT = [(101, 5, '#374e4a'), (102, 4, '#547e64'), (102, 5, '#547e64'), (103, 3, '#676633'), (103, 4, '#a2a947'),
        (103, 5, '#547e64'), (104, 4, '#547e64'), (104, 5, '#374e4a'), (105, 3, '#547e64'), (105, 4, '#676633'),
        (106, 5, '#374e4a'), (100, 4, '#2e222f'), (101, 4, '#374e4a'), (102, 3, '#2e222f'), (103, 2, '#2e222f'),
        (104, 3, '#2e222f'), (105, 2, '#2e222f'), (106, 4, '#2e222f'), (107, 5, '#2e222f')]
# a streak of dark desert varnish down all three rows: per row type, per row, the x of its two darker pixels
VARNISH = dict(
    top=[N, N, N, (147, 148), (147, 148), (147,), (148,), (147, 148), (147, 148), (146, 147), (147,), (147, 148),
         (147, 148), (148,), (147, 148), (147, 148)],
    mid=[(147, 148), (147,), (147, 148), (146, 147), (146, 147), (147,), (147, 148), (147, 148), (148,),
         (147, 148), (147, 148), (146, 147), (147,), (147, 148), (147, 148), (148,)],
    foot=[(147, 148), (147, 148), (147,), (146, 147), (146, 147), (147, 148), (147,), (148,), N, N, N, N, N, N, N, N])
# fallen stones at the foot: (x, top row in the foot, shape); shapes in tones (8 lit top, 6, 4, 2 under)
SCREE = [(5, 9, 1), (48, 9, 0), (83, 10, 1), (118, 9, 2), (171, 9, 0), (194, 10, 1)]
STONES = [["..aaab..", ".aabbbbc", "aabbbbcc", "abbbbccs", ".bbcccs.", "..ccss.."],
          [".aab...", "aabbbc.", "abbbccs", ".bccss.", "..cs..."],
          ["...aab...", ".aaabbbc.", "aabbbbbcc", "abbbbbccs", "bbbbcccss", ".cccccss."]]
STONE_TONE = {'a': 8, 'b': 6, 'c': 4, 's': 2}

# ---- the face's own end pieces, 16 px each, for every row type. Their inner side ends in a cleft, so they join any
# column of the strip. 'outer' is what their open side does: lit (a west end), shade (an east end), turn (an inner
# corner: the bands turn into shade), occl (the far side of an inner corner, a little shade).
PIECES = [
    dict(name='end_w', left='lit', right='cleft', body=5, lit=[(0, 5), (6, 7), (11, 5), (15, 5)], sh=[(0, 4)]),
    dict(name='end_e', left='cleft', right='shade', body=5, lit=[(0, 4), (7, 6), (15, 4)], sh=[(0, 5), (8, 7), (15, 5)]),
    dict(name='inner_w', left='turn', right='cleft', body=4, lit=[(0, 0)], sh=[(0, 3)]),
    dict(name='inner_e', left='cleft', right='occl', body=4, lit=[(0, 3), (9, 4), (15, 3)], sh=[(0, 3)]),
    dict(name='pillar', left='lit', right='shade', body=5, lit=[(0, 5), (7, 6), (15, 5)], sh=[(0, 5), (9, 6), (15, 5)]),
]
# the end pieces' inner crack jogs: px left (a crack on the right side) or right (on the left side), row by row;
# 0 on the first and last rows so the pieces stack
PIECE_JOG = dict(top=[0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0], mid=[0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0],
                 foot=[0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0])
# the rounded foot corners: per row of the foot (13, 14, 15), how many px are floor before the outline
FOOT_ROUND = {13: 1, 14: 2, 15: 3}
# the top row of a west end: the bright edge bends up into the lit side strip (x: row of the bright edge)
END_W_CAP = {1: 0, 2: 0, 3: 0, 4: 0}
END_E_CAP = {11: 0, 12: 0, 13: 0, 14: 0}

# ---- the top of the wall (seen from above): fills are the original high fill recoloured; edge pieces are a fill
# with hand-typed edges. North edge: the outline's row per column (0 or 1; above it is floor), then two dark rows.
N_EDGE = dict(a=[0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], b=[0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0])
N_TONES = [0, 1, 2]
# west side strip (lit): its width per row; outline at x 0, then tones from outside in
W_EDGE = dict(a=[4, 4, 4, 5, 5, 4, 3, 3, 4, 4, 4, 5, 4, 4, 4, 4], b=[4, 4, 5, 5, 4, 4, 4, 3, 3, 4, 5, 5, 4, 4, 4, 4])
W_TONES = {3: [7, 8, 6], 4: [7, 8, 7, 6], 5: [7, 8, 8, 7, 6]}
# east side strip (shade): width per row; outline at x 15, then tones from outside in
E_EDGE = dict(a=[4, 4, 4, 3, 3, 4, 4, 5, 5, 4, 4, 4, 3, 4, 4, 4], b=[4, 4, 5, 4, 4, 4, 3, 3, 4, 4, 5, 5, 4, 4, 4, 4])
E_TONES = {3: [2, 3, 4], 4: [2, 3, 3, 4], 5: [2, 3, 3, 4, 4]}
# rounded outer corners at the back, 6 x 6 ('.' floor, '*' the fill, digits tones)
CORNER_NW = [". . . 0 0 0", ". . 0 8 1 1", ". 0 8 7 2 2", "0 7 8 6 * *", "0 7 8 7 6 *", "0 7 8 7 6 *"]
CORNER_NE = ["0 0 0 . . .", "1 1 2 0 . .", "2 2 3 2 0 .", "* 4 3 3 2 0", "* 4 3 3 2 0", "* 4 3 3 2 0"]
# inner corners at the back (laid over a fill where the floor comes in diagonally): '*' leaves the fill
INNER_NW = ["0 7 8 7 6 *", "1 2 7 8 6 *", "2 3 6 7 6 *", "* * 4 6 * *"]
INNER_NE = ["* 4 3 3 2 0", "* * 4 3 2 1", "* * * 4 3 2"]
FILLS = [0, 4, 7, 10]            # which 16 px tiles of the original high fill
# Chris's pick B (2026-12-24): a quieter, redder top than the walkable terrace (slickrock): base #b33831, a soft
# darker grain, rare #cd683d glints; no bright specks or moss. (A was base #cd683d with #e6904e specks.)
TOPMAP = {'#342a3c': '#7a3045', '#463a4e': '#7a3045', '#5a4c60': '#9e4539', '#706070': '#b33831', '#8a7a86': '#b33831',
          '#a8989e': '#cd683d', '#33602e': '#9e4539', '#4a7c34': '#9e4539', '#24442a': '#7a3045', '#3a8443': '#9e4539',
          '#7db756': '#b33831'}
TOP_SHOWS = 5                    # the top's base tone (RAMP), where it shows in the face's broken top chunks

# ---- shadows on the floor: #45293f, alpha per row (south) or column (east); dithered past the first rows
SHADOW_S = [150, 130, 110, 92, 76, 62, 50, 40, 31, 23, 16, 10, 0, 0, 0, 0]
SHADOW_E = [120, 92, 68, 48, 32, 20, 10, 0]
SHADOW_SOLID = 3
