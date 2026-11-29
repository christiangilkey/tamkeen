"""The greenhouse glass over one bed (16 x 24: the 16 x 16 soil tile is its bottom two thirds), redrawn by hand to
game/ART-STYLE.md: a little cold frame of planks (PLANK, lit top rails, the right side in shade), a sloping glass lid
and a glass front with a cross bar, the glass see-through (TEAL, low alpha) with pale streaks on its upper left so the
crop shows through, one #120c18 outline, a darker band of glass under each rail, and the ground shadow."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "2": "#2e1c14", "3": "#46291a", "4": "#5e3a22", "5": "#7a4e2c", "6": "#966636", "7": "#b28048", "8": "#cc9e62", "9": "#e2bc84",
       "q": "#a0e6d848", "v": "#a0e6d870", "w": "#effcffa0", "Q": "#1e687060"}
g = Grid(16, 24, PAL)
g.rows(0, 0, [
    "................",
    ".OOOOOOOOOOOOOO.",
    "O87788787787765O",
    "O7wvvvvv6wvvvv4O",
    "O7vwvvvv6vwvvv4O",
    "O6vvwvvv5vvwvv3O",
    "O6vvvwvv5vvvwv3O",
    "O99889898988876O",
    "O5QQQQQQ4QQQQQ3O",
    "O6wqqqqq5wqqqq3O",
    "O6qwqqqq5qwqqq3O",
    "O5qqwqqq4qqwqq3O",
    "O6qqqqqq5qqqqq3O",
    "O5qqqqqq4qqqqq2O",
    "O77667676666554O",
    "O5QQQQQQ4QQQQQ2O",
    "O6wqqqqq5wqqqq3O",
    "O5qwqqqq4qwqqq2O",
    "O6qqqqqq5qqqqq3O",
    "O5qqqqqq4qqqqq2O",
    "O5qqqqqq4qqqqq2O",
    "O65566565655443O",
    ".OOOOOOOOOOOOOOS",
    "..SSSSSSSSSSSSSS",
])
g.write("glass_v2")
