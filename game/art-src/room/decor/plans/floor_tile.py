# floor_tile: red and cream clay tiles for the cottage floor (cottage decor), planned by hand to ART-STYLE.md.
# A 64 x 60 piece repeated across the floor; it wraps at both edges. Six rows of 16 px tiles, deeper towards us (6,
# 8, 10, 12, 14, 10 rows), red and cream in turn, the next row shifted one tile (a checker): a dark grout line above
# each row and between tiles, each tile lit along its top and left, darker along its bottom and right, glaze flecks,
# a worn spot now and then. The tile rows are typed by hand (15 px each): a top, bodies and a bottom for red and for
# cream, two of each so neighbours differ; each band lists which typed body rows it uses, in order.
PAL = """O=#120c18
0=#2a1c12
1=#44301e
a=#3e1414
b=#5c1e18
c=#7c2c1e
d=#9a3e26
e=#b45430
f=#cc6e40
g=#e08e58
m=#7e6044
n=#9c7c58
o=#b89a70
p=#d2b88c
q=#e6d4ac
r=#f4e8c8"""
GROUT = "1011101111011110110111101110111101111011101111011110111011110111"
RED_TOP = ["gfgggfgggfggfgf", "ggfggggfgggfggf"]
RED = [  # bodies: lit left column, darker right column
 "feeeeeeeeeeeedc", "fededeeeeeedeec", "feeeeedeeeeeeed", "geeeeeeefeeeedc",
 "feeedeeeeeeeeec", "feeeeeeeedeeedc", "fedeeeeeeeeedec", "feeeeeefeeeeeec",
 "geeeeedeeeeeedc", "feeeeeeeeedeeec", "fdeeeeeeeeeeedc", "feeeeefeeeedeec",
]
RED_BOT = ["dcdccdcdcdccdcb", "cdcdcdccdcdcdcb"]
CRM_TOP = ["rqrrrqrrrqrrqrq", "rrqrrrrqrrrqrrq"]
CRM = [
 "qppppppppppppon", "qpppoppppppppon", "qppppppqpppppon", "rppppopppppppon",
 "qpppppppppoppon", "qppqpppppppppon", "qppppppppppopon", "qpoppppppppppon",
 "rpppppppqppppon", "qppppopppppppon", "qppppppppppppnn", "qpppppqppppoppn",
]
CRM_BOT = ["onononnonononnm", "nononoonononomm"]
BANDS = [6, 8, 10, 12, 14, 10]
R = []
for b, h in enumerate(BANDS):
    R.append(GROUT[b * 7 % 64:] + GROUT[: b * 7 % 64])
    for r in range(h - 1):
        line = []
        for t in range(4):
            red = (t + b) % 2 == 0
            v = (t // 2 + b) % 2
            if r == 0:
                s = (RED_TOP if red else CRM_TOP)[v]
            elif r == h - 2:
                s = (RED_BOT if red else CRM_BOT)[v]
            else:
                pool = RED if red else CRM
                s = pool[(r * 5 + t * 3 + b * 7) % len(pool)]
            line.append("0" + s)
        R.append("".join(line))
assert len(R) == 60 and all(len(x) == 64 for x in R)
if __name__ == "__main__":
    head = "# floor_tile: red and cream clay tiles (cottage decor), typed by hand in floor_tile.py (see there).\nSIZE 64 60\n"
    open("floor_tile.txt", "w").write(head + PAL + "\n" + "\n".join(R) + "\n")
