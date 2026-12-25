# Flooded floor (Sunken dungeon), animated, 4 frames, smooth edges like shallows. Black water a hand deep over the hall's own
# flagstones: the sunken stones and their joints show through, so it reads as wet floor you can wade, not as a pool.
# The outlines and the way the shore moves are the original shallows tiles; every colour, stone, ripple and ring here is typed.
#
# '.' the water over a stone. The 16x16 middle tile is four 8x8 stones on the same grid as stone_floor: their joints lie on
# columns 7 and 15 and rows 7 and 15.
COL = {'.': '#323353', 'k': '#2e222f', 'j': '#313638', 'g': '#374e4a', 'l': '#484a77', 'c': '#547e64', 'm': '#0b5e65',
       'R': '#0b8a8f', 'r': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'W': '#ffffff'}
# the drowned stones, 4 kinds of middle tile: j a joint nearly lost in the murk, k where one is still deep, l a stone's lit
# edge, g weed, m a dull teal light in the water. Quiet: the stones are guessed at more than seen
TILES = [
    ["................", ".......k........", ".......k........", "................", ".......k........", "................",
     "..........kk....", ".kk..kkkkk...kk.", "...............k", "...............k", "................", "................",
     "...............k", "...............k", "......kk........", "kk.kk........kkk"],
    ["........l.......", "...............j", "...............j", "................", "................", ".......j........",
     ".......j........", "jj.........jj..j", "................", ".......j........", "................", "................",
     "...............j", "................", "................", "..jj.........jj."],
    [".l.l............", ".......j.......j", "l......k........", ".......j........", "...............j", "................",
     "................", "..jj.jjj........", "................", "................", ".......j.......j", "...............j",
     "...............j", "................", "...........j....", ".....jj..jj.jkjj"],
    ["................", "................", ".......k........", ".......k........", "..........mm....", "................",
     "...............k", "kk...........kkk", ".........l.l....", ".......k........", ".......k........", "................",
     "..mmm...........", "................", ".......k........", "kkk.gkkk.....kk."],
]
# slow ripples on top: (middle tile, x, y, the crest, the sway's start). The dark trough lies on the row below, one in from
# each end. Only one tile in four has any, and only one.
RIPPLES = [(2, 9, 5, "mRRm", 0)]
SWAY = [0, 1, 1, 0]
# a drip from the roof: a drop, then two rings, then still water, on middle tile 1 (x, y of the grid)
DRIP_TILE, DRIP_AT = 1, (4, 9)
DRIP = [["......", "......", "..P...", "......", "......"], ["......", "..mR..", ".m..m.", "..mm..", "......"],
        [".mRm..", "m....m", "......", "m....m", "..mmm."], ["......", "......", "......", "......", "......"]]
# the shore: which colour each of the original shallows' shore tones becomes. All the way round a pale wet line parts the
# water from the dry floor, bright enough to follow in a dark room: north the broken floor's lit lip with the drop under
# it, south the water's edge catching the light.
SHORE = {'5a4436': '#9babb2', '463430': '#625565', '34262c': '#3e3546', '134060': '#2e222f', '18587a': '#2e222f'}
FOAM = {'f0fff8': '#ffffff', 'b4e6de': '#c7dcd0', '72c6c6': '#9babb2', '44a8b4': '#0b5e65'}
FOAM_NEAR = 3        # foam tones this close to the south shore are shore; further out they are the original's waves (dropped)
