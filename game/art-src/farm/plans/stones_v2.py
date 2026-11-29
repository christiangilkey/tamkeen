"""Stepping stones (32 x 16), redrawn by hand to game/ART-STYLE.md: four flat stones set in the grass, ROCK greys
(cool violet dark end, warm pale top), lit from the top left, a thin south lip, one #120c18 outline round each, a moss
fleck or two, and the see-through ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "3": "#342a3c", "4": "#463a4e", "5": "#5a4c60", "6": "#706070", "7": "#8a7a86", "8": "#a8989e", "9": "#c8b8b4",
       "g": "#3a8443", "G": "#559d4b"}
g = Grid(32, 16, PAL)
g.rows(0, 8, [   # the big stone, nearest
    "..OOOOOO...",
    ".O998878O..",
    "O9887g776O.",
    "O87877676O.",
    "O77676655OS",
    ".O5545444OS",
    "..OOOOOOOS.",
    "...SSSSSS..",
])
g.rows(9, 2, [   # the long one
    "..OOOOOOO...",
    ".O9988787O..",
    "O988877767O.",
    "O8777G76766O",
    "O7767666565O",
    ".O55454443OS",
    "..OOOOOOOOSS",
    "....SSSSSS..",
])
g.rows(19, 9, [  # the round one
    "..OOOOO...",
    ".O98877O..",
    "O9877g67O.",
    "O7776665O.",
    ".O544434OS",
    "..OOOOOOSS",
    "...SSSSS..",
])
g.rows(25, 2, [  # the little one
    ".OOOO..",
    "O9877O.",
    "O8766O.",
    ".O543OS",
    "..OOOS.",
    "...SS..",
])
g.write("stones_v2")
