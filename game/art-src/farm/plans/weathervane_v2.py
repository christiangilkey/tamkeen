"""The weathervane decoration (16 x 32), redrawn by hand to game/ART-STYLE.md: a brass rooster (GOLD, a red comb)
on an iron rod (IRON) with an east-west arrow, set in a stone block (ROCK, lit top, shaded south face), lit from the
left, one #120c18 outline, a grass tuft and the see-through ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "2": "#8a5c16", "3": "#b48420", "4": "#d8aa30", "5": "#f0cc4a", "6": "#fce47c", "7": "#fff6c0",
       "e": "#3a2008", "b": "#c25812", "r": "#d0342e", "R": "#f0604a",
       "j": "#3e3e4e", "k": "#565666", "l": "#727282", "m": "#9496a2", "n": "#bcbec6",
       "A": "#463a4e", "B": "#5a4c60", "C": "#706070", "D": "#8a7a86", "E": "#a8989e", "F": "#c8b8b4",
       "g": "#2a6a3c", "G": "#559d4b", "h": "#7db756"}
g = Grid(16, 32, PAL)
g.rows(0, 0, [
    "................",
    "...OO....OO.....",
    "..O76O..ORrO....",
    "..O65O.O77e5b...",
    "..O545OO6654O...",
    "..O54456655O....",
    "...O4345543O....",
    "....O33433O.....",
    ".....OO2OO......",
    "......OmO.......",
    "..OOOOOmOOOOOO..",
    ".O54nmmnmmll43O.",
    "..OOOOOmkOOOOO..",
    "......OmkO......",
    "......OnkO......",
    "......OmjO......",
    "......OlkO......",
    "......OmkO......",
    "......OmjO......",
    "......OnkO......",
    "......OlkO......",
    "......OmjO......",
    "......OmkO......",
    "......OljO......",
    "......OmkO......",
    "....OOOmkOOO....",
    "...OFEEmkCDDO...",
    "...OEDEDCBCCO...",
    "..hOBBABAAAAO...",
    "..GOBAAAABAAOS..",
    "..gOOOOOOOOOOSS.",
    "....SSSSSSSSS...",
])
g.write("weathervane_v2")
