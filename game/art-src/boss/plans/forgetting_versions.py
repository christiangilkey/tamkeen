"""The Forgetting's three raid versions (the owner's picks, 2026-12-19: A Whiteout, B Burning Pages, E Stolen Gold).
Two things happen here, and neither makes art by itself:
 1. today's hand-drawn sheets (web/game-art/boss/forgetting) get exact colour swaps, by part: the cloud, the cloaked
    figure, and the attack's rings and letters (FX);
 2. the hand-typed pieces below (ice, flames, page scraps, coins) are laid at the hand-typed places in FRAMES.
Run from podcast-studio:  python game/art-src/boss/plans/forgetting_versions.py layers <version> <out folder>
writes <version>_body.png and <version>_extras.png (576x384: idle, attack, hit, faint), imported into Aseprite as two layers.
                          python ... split <version> <aseprite export.png>   cuts the export into the four sheets
                          python ... check <version>                         the sheets against this plan, and the palette
"""
import os, sys
from PIL import Image
ROOT = "web/game-art/boss/forgetting"
ANIMS = [("idle", 4), ("attack", 6), ("hit", 2), ("faint", 6)]
KEY = {"#": "2e222f", "w": "ffffff", "c": "c7dcd0", "b": "8fd3ff", "B": "4d9be6", "D": "4d65b4", "g": "9babb2",
       "y": "fbff86", "Y": "f9c22b", "o": "f79617", "O": "fb6b1d", "r": "ea4f36", "R": "b33831", "n": "cd683d",
       "p": "fdcbb0", "t": "ab947a", "T": "966c6c", "k": "3e3546"}
# today's colours by letter
K = dict(e="eaaded", l="a884f3", p="905ea9", d="6b3e75", k="45293f", g="3e3546", h="7f708a", m="625565", b="9babb2",
         c="c7dcd0", w="ffffff", n="323353", x="8ff8e2", y="30e1b9", z="0eaf9b")
SWAPS = {
 "whiteout": {
  "cloud": "e=ffffff l=ffffff p=c7dcd0 d=9babb2 k=4d65b4 g=484a77",
  "low": "l=ffffff p=ffffff d=c7dcd0 k=9babb2 g=4d65b4",
  "body": "e=ffffff l=ffffff p=8fd3ff d=4d9be6 k=4d65b4 g=484a77 h=4d65b4 m=484a77 b=8fd3ff c=ffffff n=323353 x=f68181 y=e83b3b z=ae2334",
  "fx": "e=ffffff l=8fd3ff p=4d9be6 d=4d65b4 c=ffffff w=ffffff x=8fd3ff y=4d9be6 z=4d65b4"},
 "burningpages": {
  "cloud": "e=c7dcd0 l=9babb2 p=625565 d=3e3546 k=45293f g=313638",
  "low": "l=9babb2 p=7f708a d=625565 k=3e3546 g=45293f",
  "body": "e=fbff86 l=f9c22b p=fb6b1d d=b33831 k=6e2727 g=45293f h=966c6c m=694f62 b=f79617 c=f9c22b w=fbff86 n=45293f x=f9c22b y=fb6b1d z=ea4f36",
  "fx": "e=fbff86 l=f9c22b p=fb6b1d d=b33831 c=f9c22b w=fbff86 x=f79617 y=fb6b1d z=ea4f36"},
 "stolengold": {
  "cloud": "e=ffffff l=fbff86 p=f9c22b d=f79617 k=cd683d g=9e4539",
  "low": "l=ffffff p=fbff86 d=f9c22b k=f79617 g=cd683d",
  "body": "e=f68181 l=f04f78 p=c32454 d=831c5d k=45293f g=6e2727 h=e6904e m=cd683d b=fbb954 c=fbff86 n=45293f x=ffffff y=fbff86 z=f9c22b",
  "fx": "e=ffffff l=fbff86 p=f9c22b d=f79617 c=fbff86 w=ffffff x=f9c22b y=f79617 z=cd683d"}}

# ---- hand-typed pieces: '.' is empty, the letters are KEY ----
P = {}
# ice
P["ICE"] = """
.....#......
....#w#.....
....#wb#....
...#wwb#....
...#wcbB#...
..#wwcbB#...
..#wccbB#...
..#wcbbBD#..
.#wwcbbBD#..
.#wccbBBD#..
#wwcbbBDD#..
#wcccbBBD#..
#wwcbbBDDD#.
.wccbbBBDD#."""
P["ICE_LEAN"] = """
.#.........
#w##.......
#wcb##.....
.#wcbB##...
.#wwcbBB#..
..#wwcbBD#.
..#wccbbBD#
...#wwcbBD#
...#wccbBD."""
P["ICE_S"] = """
...#...
..#w#..
..#wb#.
.#wcb#.
.#wcB#.
#wwcbB#
#wcbBD#
.wcbBD."""
P["ICE_TALL"] = """
........#....
.......#w#...
.......#wb#..
......#wwb#..
......#wcbB#.
.....#wwcbB#.
.....#wwcbB#.
.....#wccbBD#
....#wwccbBD#
....#wwcbbBD#
....#wccbbBD#
...#wwccbBBD#
...#wwcbbBBD#
...#wccbbBDD#
..#wwccbbBDD#
..#wwcbbBBDD#
.#wwccbbBBDD#
.#wwcbbBBBDD#
.#wccbbBBDDD#
#wwccbbBBDDD#
#wwcbbbBBDDD#
.wccbbBBBDD#."""
P["ICE_TALL_L"] = """
....#........
...#w#.......
..#wcb#......
..#wcb#......
.#wwcbB#.....
.#wwcbB#.....
.#wwccbB#....
.#wwccbBD#...
..#wwcbBD#...
..#wwcbbBD#..
..#wwccbBD#..
..#wwccbbBD#.
...#wwcbbBD#.
...#wwccbBDD#
...#wwccbbBD#
...#wwcccbBD#
....#wwcbbBD#
....#wwccbBD#
....#wwccbbBD
....wwwcccbBD"""
P["ICE_CUT"] = """
...##...
..#wb##.
.#wwcbB#
#wwccbB#
#wwcbBD#
#wccbBD#
.wcbBDD."""
P["ICE_STUB"] = """
..##..
.#wb#.
#wcbB#
#wcBD#
.wcbBD"""
P["CHIP"] = """
..##.
.#wb#
#wbB#
#bB#.
.##.."""
P["CHIP_S"] = """
.##.
#wB#
#b#.
.#.."""
P["FLAKE"] = """
..#..
.#w#.
#wbw#
.#w#.
..#.."""
P["SNOW"] = """
.#.
#w#
.#."""
P["GLINT"] = """
..w..
..w..
wwwww
..w..
..w.."""
P["GLINT_S"] = """
.w.
www
.w."""
# fire
P["FIRE1"] = """
......#.....
.....#r#....
.....#rr#...
..#.#rOr#...
.#r##rOOr#..
.#rr#rOOr#.#
.#rOrrOoOr#r
#rOOrOooOrrr
#rOoOOoYoOOr
#rOoYooYYoOr
#OoYYoYyYoOr
.OoYyYYyyYoO
.o.oO..Oo.r."""
P["FIRE2"] = """
....#.......
...#r#...#..
...#rr#.#r#.
.#.#rOr##rr#
#r##rOOr#Or#
#rr#rOOrrOr#
#rOrrOoOrOr#
.rOOrOooOOr#
#rOoOOoYoOr.
#rOoYooYYoOr
#OoYYoYyYoOr
.OoYyYYyyYo.
.O..oO.oO.r."""
P["FIRE3"] = """
......##....
..#...#r#...
.#r#.#rrr#..
.#rr##rOr#..
#rOr#rOOr#..
#rOr#rOoOr#.
#rOOrrOoOr#.
.rOoOrOooOr#
#rOoOOoYoOr#
#rOooYoYYoOr
#OoYoYYyYoOr
.OoYyYyyYYoO
.r.Oo..oO.O."""
P["FIRE_S1"] = """
...#...
..#r#..
..#rr#.
.#rOr#.
#rrOOr#
#rOoOr#
#OoYoO#
.oYyYo.
.O.oO.."""
P["FIRE_S2"] = """
..#....
.#r#.#.
.#rr#r#
#rOr#r#
#rOOrr#
#rOoOr#
#OoYoO.
.oYyYo.
..Oo.O."""
P["FIRE_S3"] = """
....#..
.#.#r#.
#r##rr#
#rr#rO#
.rOrOO#
#rOoOr#
#OoYoOr
.oYyYo.
.r.oO.."""
P["FIRE_T"] = """
..#..
.#r#.
.#Or#
#rYO#
.oyo."""
P["FIRE_TALL1"] = """
.......#........
......#r#.......
......#rr#......
.......#rr#.....
...#...#rOr#....
..#r#.#rrOr#....
..#rr##rOOr#....
..#rOr#rOOrr#.#.
.#rrOr#rOoOr##r#
.#rOOrrOOoOr#rr#
#rrOoOrOooOOrrOr
#rOOoOOOooYOrOOr
#rOooOOoYYoOOOr#
#rOoYoOoYYoOoOr#
#rOoYYooYyYoooOr
#OOoYYoYyyYoYoOr
#OooYyYYyyyYYoOO
.OoYYyyYywyyYYoO
.OoYyyywywyyyYo.
.O.oOo..Oo.oO.r."""
P["FIRE_TALL2"] = """
........#.......
...#...#r#......
..#r#.#rr#......
..#rr##rOr#.....
...#rr#rOrr#....
...#rOrrOOr#.#..
.#.#rOOrOOr##r#.
#r#rrOOrOoOr#rr#
#rrrOoOrOoOrrrO#
.#rOOoOOOooOrOr#
.#rOooOOoYoOrOr#
#rrOoYoOoYYoOOr#
#rOOoYYooYYoOoOr
#rOooYYoYyYooYOr
#OOoYyYoYyyYoYoO
#OoYYyYYyyyYYYoO
.OoYyyyYywyyYYo.
.r.Oo.oO..oOo.O."""
P["CRACKS"] = """
..................y...............
.................Y................
.......y.........o................
........Yo......oOo...............
..........ooYYooO..oo.........Yoo.
.........O...........oYoo..ooo....
........oO..............Yyoo......
.......oY...............O.........
.....oo.Yo..............oO........
...oY.....oo..............Yoo.....
..O.........O................oo...
.O............O................Y.."""
P["CRACKS_DIM"] = """
..................o...............
.................o................
.......Y.........O................
........oO......OrO...............
..........OOooOOr..OO.........oOO.
.........r...........OoOO..OOO....
........Or..............oYOO......
.......Oo...............r.........
.....OO.oO..............Or........
...Oo.....OO..............oOO.....
..r.........r................OO...
.r............r................o.."""
P["COALS"] = """
...............Yo..................
....oO........O..oo.........oYo....
.........Yo.......O......OO....O...
..O....oO..oO.........oY..........O
............r........O...........r."""
P["COALS_DIM"] = """
.......Oo.............o.......
..oO......r.....oYO......O....
....r........O.......r........"""
P["EMBER"] = """
Y
o"""
P["EMBER_S"] = """
O"""
P["SCRAP1"] = """
.#######.
#wwpwwwp#
#wTTTwTp#
#wwwpwwo#
#pTTwTYO#
#wwwwYOr#
#wTTYOr#.
#pYOOr#..
.#####..."""
P["SCRAP2"] = """
...###.....
..#wwp##...
.#wTwwwp##.
.#wwTTwTwp#
#wTwwpTTwO#
#pwTTwwwYr#
.##wwTTYOr#
...##wYOr#.
.....####.."""
P["SCRAP3"] = """
.#####.
#wwwpo#
#wTTYO#
#pwYOr#
#TYOr#.
.####.."""
# gold
P["COIN"] = """
..####..
.#yyYY#.
#yY##Yo#
#yYY#Yo#
#yY##Yo#
#YY#Yoo#
#YY##oo#
.#oooo#.
..####.."""
P["COIN_TURN"] = """
..##..
.#yY#.
#yY#o#
#y#Yo#
#yY#o#
#y#Yo#
#YY#o#
.#oo#.
..##.."""
P["COIN_EDGE"] = """
.##.
#yo#
#yo#
#Yo#
#Yo#
#Yo#
#oo#
.##."""
P["COIN_FLAT"] = """
.######.
#yyyYYo#
#oYYooO#
.######."""
P["LET_N"] = """
..######
.#yyyyY#
#yYYYYo#
#y#YY#o#
#y##Y#o#
#y#Y##o#
#Y#YY#o#
#Yooooo#
########"""
P["LET_AIN"] = """
.######.
#yyyyYY#
#yY##Yo#
#Y#YYYo#
#YY##Yo#
#Y#YYYo#
#YY###o#
#Yooooo#
.######."""
P["LET_REN"] = """
.#######.
#yyyyyYY#
#yyy#YYo#
#yyy#YYo#
#yy#Y#Yo#
#Y#YYY#o#
#YYYYooo#
#Yoooooo#
.#######."""
P["SPARK"] = """
..w..
..y..
wywyw
..y..
..w.."""
P["SPARK_S"] = """
.w.
wyw
.w."""
# coin rims showing in the hoard (inside the cloud only)
P["RIMS"] = """
..........ooo..............................
.........o...o.........ooo.................
....oo................o...o......oo........
...o..o.........oo..............o..o.......
...............o..o........................
........ooo..........................ooo...
.......o...o.......................oo...o.."""
P["RIMS_LOW"] = """
.....nn..............nn...............
....n..n....nnn.....n..n......nn......
...........n...n.............n..n.....
..nn.............nn................nn.
.n..n...........n..n..............n..n"""

# ---- where each piece goes: idle, hit and attack in idle frame 1's places (they move with the body); faint as is ----
DY = {"idle": [0, -1, -2, -1], "attack": [-2, -3, 2, 1, 0, 0], "hit": [-2, -1], "faint": [0] * 6}
ICE = [("ICE", 66, 63), ("ICE", 24, 61), ("ICE_LEAN", 14, 74), ("ICE_S", 82, 73), ("ICE_S", 57, 66), ("ICE_S", 37, 71)]
GOLD = [("RIMS", 28, 66), ("COIN", 30, 71), ("LET_N", 58, 64), ("LET_AIN", 42, 74), ("COIN", 79, 74)]


def fire(a, b, s, t, u, cr="CRACKS"):
    return [(cr, 28, 66), (a, 61, 59), (b, 21, 64), (s, 81, 73), (t, 53, 58), (u, 14, 78)]


FRAMES = {
 "whiteout": {
  "idle": [ICE + [("SNOW", 8, 30), ("SNOW", 47, 12), ("FLAKE", 84, 12)],
           ICE + [("GLINT_S", 70, 64), ("SNOW", 10, 36), ("SNOW", 45, 17), ("FLAKE", 85, 17)],
           ICE + [("GLINT", 69, 64), ("SNOW", 4, 46), ("SNOW", 30, 13), ("FLAKE", 19, 20)],
           ICE + [("GLINT_S", 28, 65), ("SNOW", 7, 25), ("SNOW", 28, 18), ("FLAKE", 20, 26)]],
  "attack": [ICE + [("GLINT_S", 28, 64), ("GLINT_S", 70, 66)],
             ICE + [("GLINT", 27, 63), ("GLINT", 69, 64), ("GLINT_S", 84, 75)],
             [("ICE_CUT", 67, 69), ("ICE_CUT", 26, 68), ("ICE_STUB", 16, 78), ("ICE_STUB", 82, 76), ("ICE_STUB", 57, 69), ("ICE_STUB", 37, 74)],
             [("ICE_TALL", 63, 54), ("ICE_TALL_L", 20, 55), ("ICE_LEAN", 13, 73), ("ICE_S", 82, 73), ("ICE", 51, 63), ("ICE_S", 37, 69), ("GLINT", 67, 57)],
             [("ICE_TALL", 64, 57), ("ICE_TALL_L", 21, 57), ("ICE_LEAN", 14, 74), ("ICE_S", 82, 73), ("ICE_S", 55, 67), ("ICE_S", 37, 71), ("CHIP_S", 5, 60), ("CHIP_S", 88, 58)],
             ICE + [("GLINT_S", 70, 64)]],
  "hit": [[("ICE_CUT", 67, 70), ("ICE", 24, 61), ("ICE_LEAN", 14, 74), ("ICE_S", 82, 73), ("ICE_S", 57, 66), ("ICE_STUB", 37, 74), ("CHIP", 72, 60), ("CHIP_S", 81, 64), ("CHIP_S", 37, 65), ("CHIP", 45, 60)],
          ICE + [("CHIP_S", 85, 68), ("CHIP_S", 48, 70)]],
  "faint": [[("ICE", 66, 66), ("ICE_CUT", 26, 71), ("ICE_LEAN", 14, 76), ("ICE_S", 82, 75), ("ICE_S", 57, 69), ("ICE_STUB", 37, 76), ("CHIP_S", 20, 62), ("CHIP_S", 36, 68)],
            [("ICE_CUT", 67, 73), ("ICE_STUB", 26, 77), ("ICE_LEAN", 14, 76), ("ICE_STUB", 83, 79), ("ICE_STUB", 56, 73), ("ICE_STUB", 39, 78), ("CHIP", 78, 66), ("CHIP_S", 49, 76)],
            [("ICE_STUB", 64, 79), ("ICE_STUB", 20, 80), ("ICE_STUB", 82, 80), ("CHIP_S", 46, 81), ("CHIP", 88, 70), ("CHIP_S", 12, 70)],
            [("ICE_CUT", 47, 67), ("ICE_STUB", 24, 78), ("ICE_STUB", 70, 78), ("CHIP", 56, 79), ("CHIP_S", 37, 81), ("FLAKE", 33, 52), ("FLAKE", 60, 47), ("CHIP", 47, 40), ("CHIP_S", 76, 58), ("CHIP_S", 22, 62)],
            [("ICE_STUB", 46, 75), ("ICE_STUB", 26, 81), ("CHIP", 64, 80), ("CHIP_S", 77, 82), ("FLAKE", 27, 58), ("FLAKE", 37, 46), ("FLAKE", 58, 37), ("SNOW", 49, 29), ("SNOW", 72, 50)],
            [("ICE_STUB", 43, 81), ("CHIP_S", 62, 84), ("CHIP_S", 30, 84), ("FLAKE", 34, 53), ("FLAKE", 45, 36), ("SNOW", 59, 25), ("SNOW", 68, 43)]]},
 "burningpages": {
  "idle": [fire("FIRE1", "FIRE2", "FIRE_S1", "FIRE_S2", "FIRE_S3") + [("EMBER", 50, 14), ("EMBER", 72, 17), ("EMBER", 30, 22), ("EMBER_S", 18, 52), ("SCRAP3", 8, 18)],
           fire("FIRE2", "FIRE3", "FIRE_S2", "FIRE_S3", "FIRE_S1") + [("EMBER", 52, 10), ("EMBER", 70, 13), ("EMBER", 28, 18), ("EMBER_S", 20, 47), ("SCRAP3", 9, 14)],
           fire("FIRE3", "FIRE1", "FIRE_S3", "FIRE_S1", "FIRE_S2", "CRACKS_DIM") + [("EMBER", 50, 17), ("EMBER", 73, 10), ("EMBER", 30, 13), ("EMBER_S", 17, 42), ("SCRAP3", 11, 10)],
           fire("FIRE2", "FIRE3", "FIRE_S1", "FIRE_S2", "FIRE_S3") + [("EMBER", 51, 20), ("EMBER", 71, 21), ("EMBER", 31, 26), ("EMBER_S", 19, 56), ("SCRAP3", 10, 22)]],
  "attack": [fire("FIRE2", "FIRE1", "FIRE_S1", "FIRE_S3", "FIRE_S2") + [("EMBER", 50, 14), ("EMBER", 30, 22)],
             [("CRACKS", 28, 66), ("FIRE3", 61, 58), ("FIRE2", 21, 63), ("FIRE1", 79, 69), ("FIRE_S1", 53, 57), ("FIRE_S3", 14, 77), ("EMBER", 52, 9), ("EMBER", 28, 16), ("EMBER", 70, 12)],
             [("CRACKS_DIM", 28, 66), ("FIRE_S2", 64, 64), ("FIRE_S1", 24, 68), ("FIRE_T", 82, 76), ("FIRE_T", 54, 61), ("FIRE_T", 15, 81)],
             [("CRACKS", 28, 66), ("FIRE_TALL1", 59, 52), ("FIRE_TALL2", 18, 59), ("FIRE_S2", 82, 73), ("FIRE3", 41, 59), ("FIRE_T", 13, 82), ("SCRAP1", 29, 3), ("SCRAP2", 73, 4), ("SCRAP3", 4, 33)],
             [("CRACKS", 28, 66), ("FIRE_TALL2", 59, 54), ("FIRE3", 20, 63), ("FIRE_S3", 81, 73), ("FIRE_S2", 46, 61), ("FIRE_S2", 14, 78), ("SCRAP2", 21, 2), ("SCRAP3", 80, 12)],
             fire("FIRE1", "FIRE2", "FIRE_S2", "FIRE_S1", "FIRE_S3") + [("EMBER", 36, 10), ("EMBER", 70, 14)]],
  "hit": [[("CRACKS", 28, 66), ("FIRE_S3", 64, 63), ("FIRE_S2", 24, 67), ("FIRE_T", 82, 76), ("FIRE_T", 54, 61), ("FIRE_T", 15, 81), ("EMBER", 60, 52), ("EMBER", 76, 58), ("EMBER", 20, 60), ("EMBER", 82, 66), ("SCRAP3", 84, 55), ("SCRAP3", 22, 22)],
          fire("FIRE2", "FIRE3", "FIRE_S3", "FIRE_S1", "FIRE_S2") + [("EMBER", 78, 54), ("EMBER", 18, 56)]],
  "faint": [[("CRACKS", 28, 69), ("FIRE3", 61, 63), ("FIRE_S1", 24, 70), ("FIRE_S3", 81, 75), ("FIRE_T", 54, 65), ("FIRE_T", 15, 82), ("EMBER", 30, 18), ("EMBER", 72, 16)],
            [("CRACKS_DIM", 28, 72), ("FIRE_S2", 63, 70), ("FIRE_T", 26, 74), ("FIRE_T", 83, 79), ("EMBER", 50, 24), ("EMBER", 80, 60), ("SCRAP3", 14, 40)],
            [("COALS", 28, 81), ("FIRE_T", 64, 79), ("FIRE_T", 22, 81), ("SCRAP3", 16, 32), ("EMBER", 52, 30), ("EMBER", 76, 34)],
            [("COALS", 33, 74), ("COALS_DIM", 20, 81), ("COALS_DIM", 58, 81), ("FIRE_S3", 49, 65), ("FIRE_T", 72, 77), ("SCRAP1", 32, 46), ("SCRAP2", 59, 45), ("SCRAP3", 46, 36), ("EMBER", 41, 40), ("EMBER", 69, 38), ("EMBER", 26, 58)],
            [("COALS_DIM", 38, 80), ("COALS_DIM", 24, 84), ("FIRE_T", 51, 74), ("SCRAP1", 26, 55), ("SCRAP2", 36, 42), ("SCRAP3", 59, 35), ("SCRAP3", 50, 25), ("EMBER", 46, 52), ("EMBER", 66, 48)],
            [("COALS_DIM", 36, 85), ("SCRAP2", 33, 51), ("SCRAP3", 44, 34), ("SCRAP3", 59, 22), ("EMBER", 52, 44), ("EMBER", 40, 70), ("EMBER_S", 62, 62)]]},
 "stolengold": {
  "idle": [GOLD + [("SPARK", 22, 62), ("SPARK_S", 70, 60)],
           GOLD + [("SPARK_S", 23, 63), ("SPARK", 69, 59), ("SPARK_S", 53, 70)],
           GOLD + [("SPARK_S", 70, 60), ("SPARK", 52, 69), ("SPARK_S", 84, 72)],
           GOLD + [("SPARK_S", 53, 70), ("SPARK", 83, 71), ("SPARK_S", 23, 63)]],
  "attack": [GOLD + [("SPARK", 52, 69), ("SPARK_S", 23, 63), ("SPARK_S", 70, 60)],
             [("RIMS", 28, 66), ("COIN", 30, 69), ("LET_N", 58, 62), ("LET_AIN", 42, 72), ("COIN", 79, 72), ("SPARK", 22, 62), ("SPARK", 69, 59), ("SPARK", 52, 69), ("SPARK", 83, 70)],
             [("RIMS", 28, 66), ("COIN_FLAT", 30, 77), ("LET_N", 58, 67), ("LET_AIN", 42, 76), ("COIN_FLAT", 79, 79)],
             [("RIMS", 28, 66), ("COIN_FLAT", 34, 76), ("COIN_FLAT", 56, 72), ("COIN", 25, 60), ("LET_AIN", 5, 34), ("LET_N", 39, 1), ("COIN_TURN", 73, 6), ("LET_REN", 84, 10), ("COIN_EDGE", 14, 14), ("COIN_TURN", 62, 60), ("SPARK", 36, 60), ("SPARK_S", 86, 4), ("SPARK_S", 25, 8)],
             [("RIMS", 28, 66), ("COIN_FLAT", 34, 76), ("LET_N", 58, 60), ("COIN_TURN", 29, 61), ("LET_AIN", 42, 68), ("COIN_EDGE", 81, 62), ("LET_REN", 3, 22), ("COIN_TURN", 83, 10), ("SPARK_S", 52, 72), ("SPARK_S", 24, 4)],
             GOLD + [("SPARK_S", 52, 69), ("SPARK", 69, 59)]],
  "hit": [[("RIMS", 28, 66), ("COIN_TURN", 29, 62), ("LET_N", 59, 58), ("LET_AIN", 42, 68), ("COIN_EDGE", 82, 63), ("COIN_FLAT", 34, 77), ("SPARK", 50, 60), ("SPARK_S", 74, 64)],
          [("RIMS", 28, 66), ("COIN", 30, 69), ("LET_N", 58, 62), ("LET_AIN", 42, 73), ("COIN_TURN", 80, 72), ("SPARK_S", 53, 69)]],
  "faint": [[("RIMS", 28, 70), ("COIN", 28, 75), ("LET_N", 59, 67), ("LET_AIN", 42, 76), ("COIN_TURN", 81, 74), ("SPARK_S", 24, 66), ("SPARK_S", 70, 63)],
            [("RIMS", 28, 74), ("COIN_TURN", 25, 78), ("LET_N", 62, 72), ("LET_AIN", 41, 78), ("COIN_FLAT", 80, 81), ("COIN_EDGE", 56, 76), ("SPARK", 47, 71)],
            [("COIN_FLAT", 18, 82), ("LET_N", 64, 78), ("LET_AIN", 38, 78), ("COIN", 82, 78), ("COIN_EDGE", 55, 79), ("SPARK_S", 31, 70), ("SPARK_S", 71, 68)],
            [("RIMS", 28, 80), ("LET_N", 34, 78), ("COIN", 56, 77), ("COIN_FLAT", 16, 85), ("COIN_FLAT", 74, 83), ("COIN_TURN", 46, 67), ("LET_AIN", 32, 48), ("LET_REN", 59, 45), ("COIN_EDGE", 49, 37), ("SPARK", 43, 43), ("SPARK_S", 72, 42), ("SPARK_S", 27, 60)],
            [("RIMS_LOW", 30, 83), ("COIN", 56, 78), ("COIN_FLAT", 33, 84), ("COIN_FLAT", 73, 85), ("LET_AIN", 28, 54), ("LET_REN", 37, 36), ("LET_N", 59, 33), ("SPARK", 51, 50), ("SPARK_S", 49, 27), ("SPARK_S", 72, 46), ("SPARK_S", 44, 76)],
            [("COIN_FLAT", 34, 84), ("COIN", 53, 79), ("COIN_FLAT", 68, 86), ("LET_AIN", 33, 46), ("LET_REN", 44, 26), ("LET_N", 60, 14), ("SPARK_S", 55, 36), ("SPARK_S", 39, 60), ("SPARK", 60, 74), ("SPARK_S", 72, 27)]]},
}
# outline spikes on today's beaten cloud (frames 4 and 5): DROP goes, the light pixel just inside it becomes outline
DROP = [(3, 52, 59), (3, 50, 90), (3, 38, 70), (3, 66, 70), (4, 52, 69), (4, 50, 91)]
LINE = [(3, 52, 60), (3, 50, 89), (3, 39, 70), (3, 65, 70), (4, 52, 70), (4, 50, 90)]

# single pixels set by hand over the swaps
FIX = {("stolengold", "attack", 3): {(85, 81): "f9c22b"}}


def hx(p):
    return "%02x%02x%02x" % p[:3]


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def src(a, i):
    return Image.open("%s/%s.png" % (ROOT, a)).convert("RGBA").crop((96 * i, 0, 96 * i + 96, 96))


def grow(px, seeds, cols):
    got, st = set(), [q for q in seeds if px[q][3] and hx(px[q]) in cols]
    while st:
        q = st.pop()
        if q in got or not (0 <= q[0] < 96 and 0 <= q[1] < 96) or not px[q][3] or hx(px[q]) not in cols:
            continue
        got.add(q)
        st += [(q[0] + a, q[1] + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    return got


FOG = {K[c] for c in "elpd"}


def parts(a, i):
    """Which part each solid pixel of today's frame belongs to: cloud, low (the last frames' cloud), body or fx."""
    f = src(a, i)
    px = f.load()
    on = {(x, y) for y in range(96) for x in range(96) if px[x, y][3]}
    if a == "faint" and i >= 3:
        big = grow(px, [(x, 86) for x in range(96)] + [(x, 88) for x in range(96)], {hx(px[q]) for q in on})
        return f, {q: ("cloud" if i == 3 else "low") if q in big else "gone" for q in on}
    dy = DY[a][i]
    cloud = grow(px, [(x, y + dy) for y in range(78, 88) for x in range(20, 70) if y + dy < 96], FOG)
    if a == "faint":   # the puffs swallowing the arms, frames 2 and 3
        for q in {1: [(27, 70), (70, 67), (30, 74), (29, 75)], 2: [(16, 81), (38, 74), (66, 74), (85, 66), (10, 86)]}.get(i, []):
            cloud |= grow(px, [q], FOG | {K["k"]})
        if i == 2:   # shade left between the puffs
            cloud |= {q for q in on if q[1] >= 76 and q[0] >= 60 and hx(px[q]) in (K["k"], K["g"])}
        if i == 0:   # the robe's right shoulder runs into the cloud
            cloud -= {q for q in cloud if q[0] >= 58 and q[1] <= 69}
    out = {q: "cloud" if q in cloud else "body" for q in on}
    if a == "attack":
        b = src("idle", 0).load()
        face = lambda x, y: 34 <= x <= 52 and 38 + dy <= y <= 54 + dy
        for x, y in on:
            same = 0 <= y - dy < 96 and b[x, y - dy][3] and hx(b[x, y - dy]) == hx(px[x, y])
            if not same and not face(x, y) and (x, y) in on:
                out[x, y] = "fx"
    return f, out


def body(v, a, i):
    f, part = parts(a, i)
    m = {k: {K[s[0]]: s[2:] for s in t.split()} for k, t in SWAPS[v].items()}
    px = f.load()
    for q, k in part.items():
        if k == "gone" or (a == "faint" and (i,) + q in DROP):
            px[q] = (0, 0, 0, 0)
        elif a == "faint" and (i,) + q in LINE:
            px[q] = rgb(KEY["#"])
        elif hx(px[q]) in m[k]:
            px[q] = rgb(m[k][hx(px[q])])
    for q, c in FIX.get((v, a, i), {}).items():
        px[q] = rgb(c)
    return f


def extras(v, a, i):
    o = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    px = o.load()
    f, part = parts(a, i)
    for name, x, y in FRAMES[v][a][i]:
        for j, row in enumerate(P[name].strip("\n").split("\n")):
            for n, ch in enumerate(row):
                q = (x + n, y + j + DY[a][i])
                if ch == "." or not (0 <= q[0] < 96 and 0 <= q[1] < 96):
                    continue
                if name[:4] in ("RIMS", "CRAC", "COAL") and (part.get(q) not in ("cloud", "low") or hx(f.getpixel(q)) == KEY["#"]):
                    continue   # marks in the cloud's surface stay on it
                px[q] = rgb(KEY[ch])
    return o


def layers(v):
    b, e = Image.new("RGBA", (576, 384)), Image.new("RGBA", (576, 384))
    for r, (a, n) in enumerate(ANIMS):
        for i in range(n):
            b.paste(body(v, a, i), (96 * i, 96 * r))
            e.paste(extras(v, a, i), (96 * i, 96 * r))
    return b, e


if __name__ == "__main__":
    cmd, v = sys.argv[1:3]
    if cmd == "layers":
        b, e = layers(v)
        b.save("%s/%s_body.png" % (sys.argv[3], v))
        e.save("%s/%s_extras.png" % (sys.argv[3], v))
    elif cmd == "split":
        big = Image.open(sys.argv[3]).convert("RGBA")
        os.makedirs("%s/%s" % (ROOT, v), exist_ok=True)
        for r, (a, n) in enumerate(ANIMS):
            big.crop((0, 96 * r, 96 * n, 96 * r + 96)).save("%s/%s/%s.png" % (ROOT, v, a), optimize=True)
    elif cmd == "check":
        b, e = layers(v)
        b.alpha_composite(e)
        pal = {l.strip().lstrip("#").lower() for l in open(sys.argv[3]).read().split()}
        for r, (a, n) in enumerate(ANIMS):
            o = Image.open("%s/%s/%s.png" % (ROOT, v, a)).convert("RGBA")
            want = b.crop((0, 96 * r, 96 * n, 96 * r + 96))
            off = sum(1 for p, q in zip(o.getdata(), want.getdata()) if (p[3] or q[3]) and p != q)
            cols = {hx(p) for p in o.getdata() if p[3]}
            print(v, a, o.size, "off plan", off, "off palette", sorted(cols - pal), "alpha", sorted({p[3] for p in o.getdata()}))
