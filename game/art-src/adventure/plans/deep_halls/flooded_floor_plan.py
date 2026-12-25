# Flooded floor (Sunken dungeon), animated, 4 frames, smooth edges like shallows. Black water a hand deep over the hall's own
# flagstones: the sunken stones and their joints show through, so it reads as wet floor you can wade, not as a pool.
# The outlines and the way the shore moves are the original shallows tiles; every colour, stone, ripple and ring here is typed.
#
# '.' the water over a stone. The 16x16 middle tile is four 8x8 stones on the same grid as stone_floor: their joints lie on
# columns 7 and 15 and rows 7 and 15.
COL = {'.': '#323353', 'k': '#2e222f', 'j': '#313638', 'g': '#374e4a', 'l': '#484a77', 'c': '#547e64', 'm': '#0b5e65',
       'R': '#0b8a8f', 'r': '#7f708a', 'p': '#9babb2', 'P': '#c7dcd0', 'W': '#ffffff'}
# the drowned stones, 4 kinds of middle tile: k a joint, j a joint or side nearly lost in the murk, l a lit top edge, g and c
# weed, m teal light in the water. The joints come and go: some stones are plain to see, some only guessed at
TILES = [
    [".ll.l..j......j.", "l......j........", ".......k.....m..", "...m..jk....mm.j", ".......k.......j", ".j.....j...j....",
     "..jj..jk........", "jkkkjjkkjj..jj.j", "......j.........", "..m....j..ll.l..", ".mm.......l....j", "......j........j",
     "...j..........jk", "...........m...k", "........j..jj.jk", "j...jj.jkkkjkkkk"],
    ["......j..l.ll..j", "...m...j.l.....k", "..mm....l.....jk", "...............k", ".....j..l..j...j", ".j......l.....jk",
     "........j.jj..jk", "jj..j..jkkkkgkkk", ".l.ll..k......gj", "l.....jk.....g..", "...m...k..m.....", "l..mm..j.mm....j",
     "......jk.......j", "..j...jk...j....", "..jj.jjk........", "kkkgkkkkjj..jj.j"],
    ["........l.ll.l.j", "..m.....l.....gk", ".mm...j.......gk", "......j.l..m.gck", "...j....l.....gk", "..........j...jk",
     "j......jj.jj.jjk", "jj..jj.jkkjkkkkk", ".l.l...j........", "l......j...m....", "......jk..mm...j", "..m....k.......j",
     "l.....jk.j......", "...j...k........", ".jj..jjj.....j..", "kkkkgkkkjj..jjjj"],
    ["l.ll.l.k........", "l....m.k...m....", "...mm.jk..mm...j", "l......j.......j", "..j...jk....j...", "......jk........",
     ".jj.jjjk........", "kkkkkgkkjj.jj..j", "......j..l.l.l.k", "..........m....k", ".m......l.....jk", "mm...j.........k",
     "......j.l..j..jk", "........l.....jk", "..j......jj.jj.k", "jj.jj..jkkkkkkkk"],
]
# slow ripples on top: (middle tile, x, y, the crest, the sway's start). The dark trough lies on the row below, one in from
# each end. R teal light, r p P the pale glints of torch and lamp.
RIPPLES = [(0, 9, 4, "mRRm", 0), (1, 2, 5, "mRpRm", 1), (1, 9, 12, "mmRm", 3), (2, 9, 10, "mRRRm", 2), (2, 2, 4, "mmm", 0),
           (3, 9, 5, "mRRm", 1), (3, 1, 13, "mRRm", 3)]
SWAY = [0, 1, 1, 0]
# a drip from the roof: a drop, then two rings, on middle tile 0 (x, y of the grid)
DRIP_AT = (5, 10)
DRIP = [["......", "......", "..P...", "......", "......"], ["......", "..pP..", ".p..R.", "..RR..", "......"],
        [".RpP..", "R....R", "r....R", "R....R", "..RRR."], ["......", "......", "......", "......", "......"]]
# the shore: which colour each of the original shallows' shore tones becomes. North: the broken floor's wet edge, lit on
# its lip, then the dark under it. South: a thin pale wet line, not sea foam.
SHORE = {'5a4436': '#7f708a', '463430': '#625565', '34262c': '#3e3546', '134060': '#2e222f', '18587a': '#313638'}
FOAM = {'f0fff8': '#c7dcd0', 'b4e6de': '#9babb2', '72c6c6': '#547e64', '44a8b4': '#0b5e65'}
FOAM_NEAR = 3        # foam tones this close to the south shore are shore; further out they are the original's waves (dropped)
