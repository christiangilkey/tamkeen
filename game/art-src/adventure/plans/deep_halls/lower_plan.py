# The last grounds of the deep halls: the Archive's ink pool, and the floor below in each level. All three start from tiles
# that are there already, with the colours changed (the owner left it to the hub, 2026-12-24); the ink, the wet, the cracks
# and every other mark on top are typed here. Letters: kit.py's PAL; '.' leaves what is under it.

# ---- the lower floors: `base` the tiles they start from, `swap` what each colour becomes, `marks` typed on the middle tiles
LOWER = {
 # the dungeon's flags a floor further down: black wet slate, the damp standing in the joints
 'dungeon_lower_floor': dict(base='stone_floor',
  swap={'202026': '0', '131317': '0', '303037': '0', '414148': '0', '54545b': 'w', '68686e': '1', '7d7d82': '2', '959598': '4', 'aeacaa': '5'},
  marks=[
   [],
   [(3, 7, ["xx.xxx.x"]), (7, 8, ["x", "x", ".", "x"])],
   [(5, 6, ["..xxx.", "xxtTxxx", ".xxttxx.", "...xx"])],
   [(2, 10, ["0..", "00.", ".00", "..0", "..00"]), (11, 7, ["xxx"])]]),
 # the Archive's boards a floor further down: older, brown and near black with damp, the ink from above dried where it dripped
 'archive_lower_floor': dict(base='ink_boards',
  swap={'3e3546': '0', '45293f': '0', '625565': 'g', '694f62': 'a', '966c6c': '1'},
  marks=[
   [],
   [(9, 5, [".00.", "0kk0", ".00."]), (13, 9, ["0"])],
   [(12, 14, ["k"])],
   [(4, 5, ["00", "0."])]]),
}

# ---- the ink pool: the original shallows' outline, everything in it typed. Black, thick and shining, heaped up in a violet
# lip all the way round, so it can't be taken for floor
POOL_SHORE = {'5a4436': 'm', '463430': 'm', '34262c': 'l', '134060': 'k', '18587a': 'a'}
POOL_FOAM = {'f0fff8': 'n', 'b4e6de': 'm', '72c6c6': 'm', '44a8b4': 'l'}
POOL_NEAR = 3
POOL = [
 ["................", "................", "................", ".....aaaaa......", "...aa.....aa....", "............a...", "................", "................",
  "................", "................", "..a.............", "...aa...........", ".....aaaa.......", "................", "................", "................"],
 ["................", "................", "................", "................", "................", "................", "................", "................",
  "................", "................", "................", "................", "..........aaa...", ".............a..", "................", "................"],
 ["................", "................", "................", "................", ".aaa............", "a...a...........", "................", "................",
  "................", "................", "................", "................", "................", "................", "................", "................"],
 ["................", "................", ".........aaaa...", ".......aa....a..", "................", "................", "................", "................",
  "................", "................", "................", ".aa.............", "...aaa..........", "................", "................", "................"],
]
# the slow shine sliding over it: (middle tile, x, y, rows, the sway's start)
SHINE = [(1, 3, 4, ["..kllk..", "klmnmlk.", ".kk..kkk"], 0), (3, 6, 7, [".kllk", "kk..k"], 2)]
SWAY = [0, 1, 2, 1]
# one fat bubble: it swells, stands, bursts, and the ring goes out
BUBBLE_TILE, BUBBLE_AT = 2, (7, 8)
BUBBLE = [["......", "..kk..", ".klmk.", "..kk..", "......"], [".kkkk.", "klmnlk", "kl..lk", "klaalk", ".kkkk."],
          ["m....m", "..kk..", "k....k", "..kk..", "l....l"], [".kkkk.", "k....k", "......", "k....k", ".kkkk."]]
