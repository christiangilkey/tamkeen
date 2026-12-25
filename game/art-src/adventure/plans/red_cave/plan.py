# The red cave (Cibola, brief d): hand-typed plan for red_cave_wall, red_cave_floor and prop_red_stalagmite.
# Resurrect 64 only, light from the top left. paint.py turns this into pixels; nothing is random.

# ---------- the wall ----------
# Tones, darkest first. The top (not walkable) stays in the two darkest; the face is lit.
RAMP = ['#2e222f', '#45293f', '#6e2727', '#7a3045', '#9e4539', '#b33831', '#cd683d', '#e6904e', '#fbb954']
BAND = {'P': '#fca790', 'p': '#e6904e'}          # the one pale band
TOP_BASE = '#45293f'
# The top's grain is the original raised rock's (high_fill.png), recoloured, as on the canyon's rock top.
TOP_MAP = {'#342a3c': '#2e222f', '#463a4e': '#2e222f', '#5a4c60': '#45293f', '#726472': '#45293f',
           '#8a7a86': '#6e2727', '#a8989e': '#753c54', '#c8bab6': '#7a3045'}
FILLS = [0, 1, 2, 3]                               # which of high_fill's tiles the four fills start from

# Each dual-grid tile, by column x = 0..15: (first top row, first face row, last face row).
# Top fills ts..lip-1, face lip..base; None = nothing in that column. The face hangs 3 px into the tile in front.
N = None
def flat(ts, lip, base, xs): return {x: (ts, lip, base) for x in xs}
_base = [10, 10, 11, 11, 11, 10, 10, 10, 9, 10, 10, 11, 11, 10, 10, 10]     # the foot's uneven line
_north = [8, 8, 8, 9, 9, 8, 8, 7, 7, 8, 8, 8, 9, 9, 8, 8]                  # the back edge's uneven line
SHAPES = {
    1: {0: (0, 0, 10), 1: (0, 0, 10), 2: (0, 0, 10), 3: (0, 0, 10), 4: (0, 0, 9), 5: (0, 0, 9), 6: (0, 0, 8), 7: (0, 0, 6)},
    2: {8: (0, 0, 7), 9: (0, 0, 9), 10: (0, 0, 10), 11: (0, 0, 10), 12: (0, 0, 9), 13: (0, 0, 10), 14: (0, 0, 10), 15: (0, 0, 10)},
    3: {x: (0, 0, b) for x, b in enumerate(_base)},
    4: {0: (8, 16, 15), 1: (8, 16, 15), 2: (8, 16, 15), 3: (8, 16, 15), 4: (9, 16, 15), 5: (10, 16, 15), 6: (11, 16, 15), 7: (13, 16, 15)},
    5: flat(0, 16, 15, range(0, 8)),
    6: {0: (8, 16, 15), 1: (7, 16, 15), 2: (6, 16, 15), 3: (6, 16, 15), 4: (5, 16, 15), 5: (4, 16, 15), 6: (3, 16, 15), 7: (1, 9, 15),
        8: (0, 7, 15), 9: (0, 6, 15), 10: (0, 5, 14), 11: (0, 4, 14), 12: (0, 3, 13), 13: (0, 2, 12), 14: (0, 1, 11), 15: (0, 0, 10)},
    7: {**flat(0, 16, 15, range(0, 8)), 8: (0, 5, 14), 9: (0, 3, 13), 10: (0, 2, 12), 11: (0, 1, 11), 12: (0, 1, 11),
        13: (0, 0, 10), 14: (0, 0, 10), 15: (0, 0, 10)},
    8: {8: (12, 16, 15), 9: (11, 16, 15), 10: (10, 16, 15), 11: (9, 16, 15), 12: (9, 16, 15), 13: (8, 16, 15), 14: (8, 16, 15), 15: (8, 16, 15)},
    9: {0: (0, 0, 10), 1: (0, 1, 11), 2: (0, 2, 12), 3: (0, 3, 13), 4: (0, 4, 14), 5: (0, 5, 14), 6: (0, 6, 15), 7: (0, 7, 15),
        8: (1, 9, 15), 9: (3, 16, 15), 10: (4, 16, 15), 11: (5, 16, 15), 12: (6, 16, 15), 13: (6, 16, 15), 14: (7, 16, 15), 15: (8, 16, 15)},
    10: flat(0, 16, 15, range(8, 16)),
    11: {**flat(0, 16, 15, range(8, 16)), 7: (0, 5, 14), 6: (0, 4, 13), 5: (0, 2, 12), 4: (0, 1, 11), 3: (0, 1, 11),
         2: (0, 0, 10), 1: (0, 0, 10), 0: (0, 0, 10)},
    12: {x: (t, 16, 15) for x, t in enumerate(_north)},
    13: {**flat(0, 16, 15, range(0, 8)), 8: (4, 16, 15), 9: (5, 16, 15), 10: (6, 16, 15), 11: (7, 16, 15), 12: (7, 16, 15),
         13: (8, 16, 15), 14: (8, 16, 15), 15: (8, 16, 15)},
    14: {**flat(0, 16, 15, range(8, 16)), 7: (3, 16, 15), 6: (5, 16, 15), 5: (6, 16, 15), 4: (7, 16, 15), 3: (7, 16, 15),
         2: (8, 16, 15), 1: (8, 16, 15), 0: (8, 16, 15)},
}
# Sides that run north-south: how far the side moves in (-) or out (+), by row. Rows 0 and 15 stay put so tiles join.
SIDE_E = [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, -1, 0, 0, 1, 1, 0]
SIDE_W = [0, 0, -1, -1, 0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0]

# The face, by rows down from its lip (0) to its foot. The last row is always the outline.
FACE = [6, 5, 4, 4, 4, 4, 4, 3, 3, 2, 2]
# Rounded lumps along the face, by x: + catches the light, - turns away.
LUMPS = [0, 0, 0, 0, -1, 0, 1, 1, 0, 0, 0, 0, -1, -1, 1, 1]
# Cracks run through part of the face only, so the rock reads as one mass: (row below the lip, x)
CRACKS = [(5, 4), (6, 4), (7, 5), (8, 5), (9, 4), (0, 13), (1, 13), (2, 12), (3, 12), (7, 12), (8, 12)]
LIP_GLINT = {2, 3, 6, 7, 8, 14}                              # where the lip catches most light
LIP_WORN = {10, 11, 0}                                       # where it is worn down
BAND_ROW = [4, 4, 5, 5, 5, 5, 4, 4, 4, 5, 5, 5, 5, 5, 4, 4]   # where the pale band runs, by x
BAND_BREAK = {4}                                             # no band here
BAND_PALE = {1, 2, 7, 8, 14}                          # its palest spots
BAND_THICK = {2, 3, 7, 8, 9, 15}                             # two pixels thick here
# Hand-placed chips and pits on the face: (x, rows below the lip, tone)
FACE_MARKS = [(9, 2, 5), (10, 2, 5), (2, 2, 5), (3, 3, 5), (7, 2, 6), (15, 2, 6), (0, 2, 3), (1, 7, 4), (2, 7, 4), (7, 7, 4), (8, 7, 4),
              (14, 7, 4), (15, 7, 4), (9, 8, 2), (2, 8, 2), (10, 6, 3), (11, 6, 3), (0, 6, 5), (6, 6, 5), (14, 6, 5), (8, 3, 3)]

# Rims of the top, from the outer edge inwards.
NORTH_RIM = [0, 4, 2]
NORTH_GLINT = {1, 5, 6, 9, 14}                               # x where the back rim catches a little more light
WEST_RIM = [0, 6, 4]
EAST_RIM = [0, 1]                                            # in shade
SHADOW = '#2e222f'
SHADOW_S = [130, 105, 60]                                    # alpha, by rows below the foot
SHADOW_E = [110, 60]

# ---------- the floor ----------
# The original dirt's grain in the cave's colours: darker and cooler than red_earth.
FLOOR_MAP = {'#281727': '#45293f', '#351e29': '#45293f', '#24161e': '#45293f', '#3a2228': '#45293f', '#43282c': '#45293f',
             '#52302c': '#4c3e24', '#6c4232': '#6e2727', '#88583c': '#9e4539', '#a4724a': '#625565', '#bf8f5e': '#966c6c', '#d8ae7a': '#966c6c'}
# Which flecks stay, by colour: clumps of (least, most) pixels. The rest go back to the base, so small things read.
FLOOR_BASE = '#6e2727'
FLOOR_CLUMP = {'#4c3e24': (2, 5), '#625565': (3, 99), '#966c6c': (2, 99)}
DIRT_STONES = ('#605868', '#847a86', '#aaa0a4')              # the dirt's round stones go; flat ones are typed below
# Flat stones trodden into the dust. l lit edge, s stone, m its darker patches, d the low edge, . floor
STONE_KEY = {'l': '#966c6c', 's': '#625565', 'm': '#694f62', 'd': '#45293f', 'h': '#ab947a'}
SLAB_A = ['...lll....', '.llhsssl..', 'lsssssmsl.', 'lssmssssd.', '.dsssmssd.', '..dddssd..', '.....dd...']
SLAB_B = ['..ll..', '.lssl.', 'lsmssd', '.dssd.', '..dd..']
SLAB_C = ['.ll..', 'lssl.', '.dssd', '..dd.']
CHIP = ['ll.', 'lsd', '.d.']
STONES = [(1, 3, 6, SLAB_A), (1, 12, 2, CHIP), (3, 8, 9, SLAB_B)]   # tile, x, y

# ---------- the stalagmites ----------
KEY = {'K': '#2e222f', 'a': '#45293f', 'n': '#45293f', 'b': '#45293f', 'v': '#45293f', 'c': '#6e2727', 'd': '#7a3045', 'r': '#7a3045',
       'e': '#9e4539', 'f': '#cd683d', 'g': '#e6904e', 'p': '#e6904e', 'q': '#fca790'}     # one step below the first sample
STALAG = [[
    '................',
    '.........KK.....',
    '........KfK.....',
    '........KeK.....',
    '.......KfdK.....',
    '.......KgrcK....',
    '.......KfrcK....',
    '......KferbK....',
    '......KpedcK....',
    '.....KfeedcK....',
    '.....KgerdcK....',
    '.....KfrrdbK....',
    '......KfedcK....',
    '......KerdcbK...',
    '.....KfeddcbK...',
    '.....KpferdcK...',
    '....KqpeedcbK...',
    '....KpferdccnK..',
    '....KfeerdcbnK..',
    '....KerrddcbnK..',
    '.....KfeddcbaK..',
    '....KfeedrccbK..',
    '....KgferddcbaK.',
    '...KpfeerdcccaK.',
    '...KgfeeddcdbaK.',
    '..KfeerddccKKaK.',
    '..KferddcdKfeKbK',
    '.KfeeddcccKedcbK',
    '.KerrddcbbKrdcnK',
    '.KdedccbbnKdcbaK',
    '..KKdcbbnaaKKKK.',
    '....KKKKKKK.....',
], [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..........KK....',
    '.........KfcK...',
    '.........KfdK...',
    '.........KgcbK..',
    '........KfedbK..',
    '........KfecbK..',
    '........KpgcaK..',
    '...KK...KqpdbK..',
    '..KfcK.KfedcbK..',
    '..KfdK.KfeecbaK.',
    '..KgcbKKgfdcbaK.',
    '..KpdbKfgedcnaK.',
    '.KfedbKfeedcbvK.',
    '.KfecbKeddccbaK.',
    '.KpgdcbKfedcbaaK',
    '.KqpecbKfeddcbaK',
    'KfeddcbKeddccbaK',
    'KfedccbaKdcdcbaK',
    'KeddccbaKccbbnaK',
    '.KcdcbnaaKcbnaK.',
    '..KKKcbaaKKKKK..',
    '.....KKKK.......',
], [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......KKK.......',
    '.....KppqKK.....',
    '....KppqpppK....',
    '....KeppqpfcK...',
    '....KfeefrdcK...',
    '....KferdrdcK...',
    '...KfeeddcdbK...',
    '...KgfeerdcbaK..',
    '...KpferddccaK..',
    '..KfeerddcdcbK..',
    '..KferddcccbaK..',
    '..KgfeedcdcbaKK.',
    '..KerrddccKKKfeK',
    '.KfeeddcbKqfeedK',
    '.KferddcbKperdcK',
    '.KdrdccbnKdcbbK.',
    '..KKcbbnaaKKKK..',
    '....KKKKKK......',
]]
# Soft ground shadow behind each look: row -> (first x, last x), lower right
PROP_SHADOW = [{30: (3, 15), 31: (5, 14)}, {30: (3, 15), 31: (4, 14)}, {30: (3, 15), 31: (5, 15)}]
