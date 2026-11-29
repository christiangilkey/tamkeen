"""The compost bin (32 x 32), redrawn by hand to game/ART-STYLE.md: a plank bin (PLANK) seen from above and the south,
a lit back rim, a heap of compost (DIRT) rising out of it with scraps (a leaf, peel, eggshell, carrot), three front
boards each with a lit top line, two body rows and a dark gap, corner posts lit on the left and shaded on the right,
one #120c18 outline, the ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "2": "#2e1c14", "3": "#46291a", "4": "#5e3a22", "5": "#7a4e2c", "6": "#966636", "7": "#b28048", "8": "#cc9e62", "9": "#e2bc84",
       "a": "#24161e", "b": "#3a2228", "c": "#52302c", "d": "#6c4232", "e": "#88583c",
       "G": "#66b04e", "o": "#ea8020", "y": "#ecc84c", "w": "#dcd4cc", "r": "#d0342e"}
g = Grid(32, 32, PAL)
g.rows(0, 9, [
    "............OOOOOOOO............",
    "...........OeedGeddcO...........",
    ".........OeedewdcdcdcdO.........",
    "....OOOOOdeoedcdyedccbcOOOOO....",
    "....O8788cdedGcdedrbedc8776O....",
    "....O7bcdcedcdwdcdcedcbdcb6O....",
    "....O7cbdcGdcbcdeocdcbcdcb5O....",
    "....O6abcbcbcabcbcbacbcbab5O....",
    "....O9898899898989889898877O....",
    "....O87787787878778787877" + "54O....",
    "....O76636665765665676536" + "43O....",
    "....O86565655656556565545" + "54O....",
    "....O76232322323232232322" + "43O....",
    "....O87778787877877878787" + "54O....",
    "....O76635676566656656636" + "43O....",
    "....O76556565565655565545" + "43O....",
    "....O86323232232322323232" + "54O....",
    "....O76787877878787787877" + "43O....",
    "....O76656566656756566565" + "43OS...",
    "....O65555455545455545444" + "32OS...",
    "....O65444344434434443433" + "32OS...",
    "....OOOOOOOOOOOOOOOOOOOOOOOOSS..",
    ".....SSSSSSSSSSSSSSSSSSSSSSSS...",
])
g.write("compost_v2")
