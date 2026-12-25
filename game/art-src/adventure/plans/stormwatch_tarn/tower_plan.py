# Stormwatch tarn: the great watchtower (prop_great_watchtower.png, 48 x 112, footprint 3). Everything is typed here by
# hand: the outline row by row, every course and joint, each stone's tone, the bell, the slates that are left.
# tower_paint.py only turns it into layers for Aseprite.
W, H = 48, 112
CX = 22
# wet slate, darkest first (Resurrect 64)
STONE = ['#2e222f', '#323353', '#484a77', '#625565', '#7f708a', '#9babb2', '#c7dcd0']
SLATE = ['#2e222f', '#323353', '#484a77', '#4d65b4', '#9babb2', '#c7dcd0']
ROOF_ROUND = [(-1.0, 3.6), (-0.8, 3.0), (-0.25, 2.6), (0.1, 2.0), (0.5, 1.4)]    # light round the roof, as ROUND
WOOD = ['#2e222f', '#4c3e24', '#625565', '#966c6c', '#ab947a']
BRASS = ['#2e222f', '#4c3e24', '#676633', '#a2a947', '#f9c22b', '#fbff86']
# light round the tower: (u from, tone); u runs -1 (west side) to 1 (east side)
ROUND = [(-1.0, 4.0), (-0.88, 4.7), (-0.6, 4.3), (-0.3, 3.9), (0.12, 3.4), (0.4, 3.0), (0.62, 2.2), (0.84, 1.6)]
SAG = 3          # how far a course bows down in the middle (seen from above)

# half widths of the shaft: y: (west, east), straight in between; NIBBLE moves single rows (worn stones, a lost corner)
SHAFT = [(50, 16, 15), (66, 16, 16), (84, 17, 17), (92, 18, 18), (99, 20, 19), (105, 21, 21), (108, 21, 21)]
NIBBLE_W = {58: 1, 59: 1, 60: 1, 72: -1, 73: -1, 79: 1, 80: 1, 91: -1, 92: -1}
NIBBLE_E = {55: 1, 56: 1, 57: 2, 58: 2, 59: 1, 60: 1, 75: 1, 76: 1, 86: -1, 87: -1, 95: 1}
# courses: (first row at the edges, [joints as u], [tone step of each stone, west to east])
COURSES = [
    (49, [-.62, -.18, .3, .72], [0, .4, 0, -.4, 0]),
    (54, [-.8, -.36, .1, .5], [0, 0, .6, 0, -.5]),
    (60, [-.55, -.1, .36, .8], [.5, 0, -.5, .3, 0]),
    (65, [-.82, -.4, .08, .56], [0, .5, 0, 0, -.4]),
    (71, [-.58, -.22, .26, .7], [-.4, 0, .5, 0, .4]),
    (77, [-.78, -.3, .16, .52], [0, -.4, .4, -.4, 0]),
    (82, [-.5, -.05, .42, .82], [.5, 0, 0, .5, 0]),
    (88, [-.74, -.4, .3, .64], [0, .4, 0, 0, -.4]),
    (94, [-.56, -.35, .35, .78], [0, 0, .3, .4, 0]),
    (100, [-.8, -.36, .3, .58], [.4, -.3, 0, 0, .3]),
    (106, [-.6, .1, .7], [0, 0, 0, 0]),
]
# stones gone from the wall: rows of dark, (y, x0, x1); the row under each hole's last is its lit sill
HOLE = [(55, 31, 38), (56, 29, 38), (57, 28, 38), (58, 28, 38), (59, 29, 38), (60, 30, 38), (61, 32, 38)]
RUBBLE = [(30, 58, 3), (31, 58, 2), (33, 59, 4), (34, 59, 3), (35, 59, 1), (33, 60, 2), (34, 60, 1), (31, 60, 2),
          (35, 57, 2), (36, 57, 1), (32, 57, 1)]
# a crack that runs down from the hole: x per row from its first row
CRACK = (62, [31, 31, 30, 30, 29, 29, 30, 30, 31, 30, 29, 28, 28, 27, 27, 28, 28])
# the slit window: (y, x0, x1), its stone frame is drawn round it
SLIT = [(68, 15, 16), (69, 14, 17)] + [(y, 14, 17) for y in range(70, 78)]
# the doorway: per row (y, x0, x1), then the arch stones round it
DOOR = [(88, 19, 24), (89, 18, 25), (90, 17, 26)] + [(y, 17, 26) for y in range(91, 109)]
ARCH = [(17, 87), (18, 86), (19, 85), (20, 85), (21, 85), (22, 85), (23, 85), (24, 85), (25, 86), (26, 87), (15, 89),
        (16, 88), (27, 88), (28, 89)]

# the ring of corbels under the belfry
RING = dict(y0=43, y1=48, west=19, east=19)
CORBELS = [-16, -11, -5, 1, 7, 12, 16]
RING_GONE = {43: 14, 44: 15, 45: 16, 46: 18}       # the ring's broken east corner: gone from this x (from the middle)
# belfry: floor, piers and the dark inside
BELFRY = dict(y0=20, y1=44, west=16, east=16)
OPEN_X = {}      # filled by the painter: the opening between the piers
OPENING = [(25, 13, 31), (26, 12, 32)] + [(y, 12, 32) for y in range(27, 42)] + [(42, 13, 31), (43, 15, 29)]
PIER_COURSES = [24, 29, 34, 39]
INSIDE = [(14, 28, 3), (28, 28, 3), (15, 33, 4), (27, 34, 3), (13, 38, 3), (29, 39, 3)]   # far stones: x, y, length
# the beam and the bell
BEAM = dict(y=24, x0=10, x1=34)
#      rows of the bell, 17 wide, digits are BRASS tones, 'x' its crack
BELL = [
    '.......11........',
    '......1331.......',
    '......3211.......',
    '.....344321......',
    '....34543321.....',
    '....45443321.....',
    '...345443x221....',
    '...3454432x21....',
    '...345443x221....',
    '...355443x221....',
    '..23333222211....',
    '..34544332221....',
    '..345443322211...',
    '.3345443332221...',
    '.35544433322211..',
    '2222222111111111.',
    '34555444332222110',
    '.222211111111111.',
    '.......221.......',
    '.......332.......',
    '........1........',
]
BELL_AT = (14, 24)

# the roof: rows from the tip; (y, west x, east x) of the whole old cone, a little swaybacked and leaning
ROOF = [(5, 23, 24), (8, 22, 26), (11, 20, 28), (14, 17, 30), (17, 13, 33), (20, 8, 37), (22, 4, 40), (23, 3, 41)]
ROOF_SAG = 4
SLATE_H = 3
# slates are gone east of this x, row by row; behind it the bare rafters
GONE = {9: 25, 10: 25, 11: 25, 12: 26, 13: 25, 14: 25, 15: 27, 16: 27, 17: 26, 18: 28, 19: 29, 20: 29, 21: 28, 22: 30,
        23: 31, 24: 31, 25: 33, 26: 33}
# what is left of the far slope, seen through the hole: last dark x per row
FAR = {9: 26, 10: 27, 11: 27, 12: 28, 13: 28, 14: 28, 15: 30, 16: 31, 17: 31, 18: 32, 19: 34, 20: 34, 21: 35, 22: 36, 23: 35}
RAFTERS = [((24, 8), (33, 24)), ((25, 9), (40, 22))]
ODD_SLATES = {(2, 5): 1, (3, 4): -1, (4, 3): 1, (4, 6): -1, (5, 4): 1, (5, 7): 1, (3, 7): 1, (5, 9): -1}
ROD = [(23, 0), (23, 1), (24, 2), (24, 3), (24, 4)]          # the bent iron rod on the tip

# moss, and heather that has crept up the foot: (x, y, colour)
G = dict(d='#374e4a', g='#547e64', m='#676633', o='#a2a947', y='#d5e04b')
MOSS = [
    (8, 18, ['..go', '.mog', 'dmg.']), (17, 13, ['.o', 'mo', 'dm']), (12, 25, ['mom', '.d.']),
    (5, 44, ['omoog', 'dmmg.', '.d.m', '...d']), (24, 44, ['.omo', 'dmmd', '.d..']),
    (7, 64, ['mo', 'dm', '.d']), (28, 80, ['om.', 'dmo', '.d.']), (6, 93, ['.mo', 'omg', 'dmm', '.d.']),
]
HE = {'k': '#2e222f', 'v': '#45293f', 's': '#374e4a', 'g': '#547e64', 'p': '#6b3e75', 'q': '#905ea9', 'r': '#a24b6f',
      'l': '#ed8099', 'w': '#eaaded'}
SPRIGS = [
    (1, 101, ['...q...', '.q.pw..', '.pqpq.q', 'gpqspqp', 'spgvspg', 'vsvsvsv', '.vkvkv.']),
    (9, 104, ['..q..', '.pwq.', 'gpqpg', 'svsvs']),
    (31, 102, ['..q...', '.wpq.q', '.qpqpq', 'gpsqpg', 'svgvsv', '.kvkv.']),
    (38, 104, ['.q..', 'qpw.', 'pqpq', 'svsg', '.kv.']),
]
# fallen blocks: (x, y, rows in STONE tones)
BLOCKS = [(36, 99, ['.5554.', '554443', '444332', '433221', '.2211.']), (2, 98, ['.65.', '5544', '4432', '.321'])]
SHADOW = [(104, 6, 44), (105, 3, 46), (106, 2, 47), (107, 2, 47), (108, 3, 47), (109, 5, 46), (110, 9, 43)]
