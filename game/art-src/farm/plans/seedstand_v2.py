"""The seed stand (32 x 32), redrawn by hand to game/ART-STYLE.md: a striped awning (CANVAS cream and GREEN, the top
lit, the front valance in shade, scalloped tabs), plank posts and counter (PLANK: a lit top, boards below), four seed
packets (PAPER-like cream with a little picture of the seed) against the shaded back board, an open sack of seed
(SACK) in front, one #120c18 outline, the ground shadow under the counter and to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "p": "#6e6270", "q": "#968a92", "r": "#bcb2b2", "s": "#dcd4cc", "t": "#f2ece2", "u": "#fffaf2",
       "B": "#1a4c26", "C": "#24662e", "D": "#328238", "E": "#46a044", "F": "#68bc54", "G": "#98d670",
       "J": "#2e1c14", "K": "#46291a", "L": "#5e3a22", "M": "#7a4e2c", "N": "#966636", "P": "#b28048", "Q": "#cc9e62",
       "R": "#e2bc84",
       "o": "#ea8020", "l": "#c25812", "w": "#d0342e", "x": "#a01e24", "y": "#ecc84c", "z": "#ae8426",
       "1": "#2a1c12", "2": "#44301e", "3": "#604630", "4": "#7e6044", "5": "#9c7c58", "6": "#b89a70", "7": "#d2b88c"}
g = Grid(32, 32, PAL)
g.rows(0, 3, [
    "..." + "O" * 26 + "...",
    "..O" + "tutsFGFFtstsFFEFstssEFEEss" + "O..",
    ".O" + "s" + "tsts" + "FFGF" + "ssts" + "EFFE" + "srss" + "EEDE" + "rs" + "r" + "O.",
    ".O" + "s" + "stsr" + "EFEE" + "srss" + "EEDE" + "rsrr" + "DEDD" + "rr" + "q" + "O.",
    ".O" + "r" + "srsr" + "DEDD" + "rsrr" + "DDCD" + "qrrq" + "CDCC" + "qr" + "q" + "O.",
    ".O" + "q" + "rqrq" + "CDCC" + "qrqq" + "CCBC" + "pqqp" + "BCBB" + "qp" + "p" + "O.",
    "..OKqpJKCBKJqpJKCBKJppJKBBKJpO..",  # (the tabs hang against the shaded back board: no outline there)
    ".OPN" + "JJJKJJKJJJJKJJKJJJJKJJKJ" + "MLO.",
    ".OPN" + "K" + "tssr" + "J" + "tssr" + "J" + "tssr" + "J" + "tsrr" + "JKLK" + "MLO.",
    ".OQN" + "L" + "rqqp" + "J" + "rqqp" + "J" + "rqpp" + "J" + "rqqp" + "JLKK" + "LKO.",
    ".OPM" + "K" + "sooq" + "J" + "swwq" + "J" + "syyq" + "J" + "sEEq" + "JKLK" + "MLO.",
    ".OPN" + "K" + "solq" + "J" + "swxq" + "J" + "syzq" + "J" + "sECq" + "JKKL" + "MKO.",
    ".OQN" + "L" + "srrq" + "J" + "srqq" + "J" + "srrq" + "J" + "rrqq" + "JKLK" + "LKO.",
    ".OPM" + "K" + "qqpp" + "J" + "qppp" + "J" + "qqpp" + "J" + "qppp" + "JJKJ" + "MLO.",
    ".O" + "RQRQRRQRQQRQRRQRQRQQRQRQRQPN" + "O.",
    ".O" + "QPQPPQPQQPQPPQPQPQQPQPPQPQNM" + "OS",
    ".O" + "NMNMMNMNNMNMMNMNMNNMNMMNMNML" + "OS",
    ".O" + "MLMLLMLMMLMLLMLMLMMLMLLMLMLK" + "OS",
    ".O" + "KJKJJKJKKJKJJKJKJKKJKJJKJKJJ" + "OS",
    ".O" + "PM" + "O" * 24 + "LK" + "OS",
])
POST_L, POST_R = [".OPNO", ".OQMO", ".OPNO", ".OQNO"], ["OMLOS", "OLKOS", "OMKOS", "OLKOS"]
for i, y in enumerate(range(23, 30)):
    g.rows(0, y, [POST_L[i % 4] + ("S" * 22 if y >= 27 else "." * 22) + POST_R[i % 4]])
g.rows(0, 30, [".OOOO" + "S" * 22 + "OOOO" + "S"])
g.rows(2, 31, ["S" * 30])
g.rows(11, 24, [  # an open sack of seed, standing on the ground in front
    "..OOOOOO..",
    ".O7yzyy5O.",
    ".O654545O.",
    "O76565544O",
    "O65655443O",
    "O65545433O",
    "O54443322O",
    ".OOOOOOOO.",
])
g.write("seedstand_v2")
