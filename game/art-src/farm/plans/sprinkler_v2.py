"""The earned sprinkler (16 x 24), redrawn by hand to game/ART-STYLE.md: an iron post (IRON) with a brass head (GOLD),
lit from the left, one #120c18 outline; water drops arcing out both sides (WATER: a pale top, a deeper foot, no
outline), a grass tuft at its foot and the see-through ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "a": "#effcff", "b": "#a4def0", "c": "#66bee2", "d": "#2a82bc",
       "1": "#5e3a0e", "2": "#8a5c16", "3": "#b48420", "4": "#d8aa30", "5": "#f0cc4a", "6": "#fce47c", "7": "#fff6c0",
       "j": "#3e3e4e", "k": "#565666", "l": "#727282", "m": "#9496a2", "n": "#bcbec6",
       "g": "#2a6a3c", "G": "#559d4b", "h": "#7db756"}
g = Grid(16, 24, PAL)
g.rows(0, 0, [
    "......b..b......",
    "....a.c..c.a....",
    "....c......c....",
    "..b..........b..",
    "..d..a....a..d..",
    ".b...c....c...b.",
    ".c..b...a..b..c.",
    "....d...c..d....",
    ".a.b...OO...b.a.",
    ".c.d..O75O..d.c.",
    ".....O7654O.....",
    ".....O5443O.....",
    ".....OO32OO.....",
    "......OmkO......",
    "......OnjO......",
    "......OmkO......",
    "......OlkO......",
    "......OmjO......",
    "......OlkO......",
    "....h.OmjO......",
    "....G.OlkO.G....",
    "....gOnmlkOg....",
    ".....OOOOOOSSS..",
    "......SSSSSSS...",
])
g.write("sprinkler_v2")
