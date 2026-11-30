# wall_stone: a fieldstone wall for the cottage (cottage decor), planned by hand to game/ART-STYLE.md.
# A 64 x 51 piece repeated along the wall; it wraps at both edges. Seven courses of rough stones of different widths
# (7, 8, 7, 9, 8, 6, 6 rows), set in pale lime mortar; most grey, some warm brown; each stone lit along its top and
# left, shaded along its bottom and right, its corners rounded off into the mortar, 1-2 px flecks; the top rows in the
# beam's shadow. The stone rows are typed by hand (grey and brown, a top, bodies, a bottom); each course lists its
# joints and which stones are brown.
PAL = """O=#120c18
1=#2a2436
2=#433c4e
3=#605868
4=#847a86
5=#aaa0a4
6=#d0c8c4
a=#44301e
b=#604630
c=#7e6044
d=#9c7c58
e=#b89a70
k=#8f7656
l=#b09574
m=#cdb290"""
G_TOP = ["5655565556555655565556", "5565556555655565556555"]
G = ["4444343444434443444432", "5444344443444434444432", "4434444344443444434432", "5443444434444344443442",
     "4444434444344443444332", "5434444434444434444432"]
G_BOT = ["3232322323232232323221", "2323232232323223232321"]
B_TOP = ["edeeedeeedeeedeeedeeed", "eedeeedeeedeeedeeedeee"]
B = ["dcccccdcccccccdccccccb", "dccdcccccccbccccdccccb", "dcccccccdccccccccbcccb", "eccccbcccccdcccccccdcb"]
B_BOT = ["bbcbbbbcbbbbbcbbbbcbba", "cbbbbcbbbbbcbbbbcbbbba"]
MORTAR = "lmllmllllmlllmllmlllllmllmllllmlllmllmlllllmllmllllmlllmllmlllll"
COURSES = [(7, [0, 11, 27, 44], {2}), (8, [5, 19, 38, 52], set()), (7, [2, 16, 30, 47], {3}),
           (9, [9, 25, 41, 57], set()), (8, [0, 14, 33, 49], {1}), (6, [6, 20, 37, 54], set()),
           (6, [3, 18, 29, 45], {0})]


def fit(s, w):
    mid = s[1:-1]
    while len(mid) < w - 2:
        mid += s[1:-1]
    return s[0] + mid[: w - 2] + s[-1]


R = []
n = 0
for h, joints, brown in COURSES:
    R.append(MORTAR[n % 9:] + MORTAR[: n % 9]); n += 1
    for r in range(h - 1):
        line = ["l"] * 64
        for k, j in enumerate(joints):
            nxt = joints[(k + 1) % len(joints)] + (64 if k == len(joints) - 1 else 0)
            w = nxt - j - 1
            isb = k in brown
            if r == 0:
                s = (B_TOP if isb else G_TOP)[(k + n) % 2]
            elif r == h - 2:
                s = (B_BOT if isb else G_BOT)[(k + n) % 2]
            else:
                pool = B if isb else G
                s = pool[(r * 3 + k * 5 + n) % len(pool)]
            s = list(fit(s, w))
            if r in (0, h - 2):  # rounded corners
                s[0] = "m" if r == 0 else "k"; s[-1] = "l" if r == 0 else "k"
            for i, ch in enumerate(s):
                line[(j + 1 + i) % 64] = ch
            line[j % 64] = "k" if r else "l"  # the joint: mortar in shade
        R.append("".join(line)); n += 1
assert len(R) == 51, len(R)
DARKER = {"6": "5", "5": "4", "4": "3", "3": "2", "2": "1", "1": "1", "e": "d", "d": "c", "c": "b", "b": "a", "a": "a",
          "m": "l", "l": "k", "k": "k"}
for y in range(4):
    R[y] = "".join(DARKER[c] if (y < 2 or (x + y) % 2 == 0) else c for x, c in enumerate(R[y]))
if __name__ == "__main__":
    head = "# wall_stone: fieldstone (cottage decor), typed by hand in wall_stone.py (see there).\nSIZE 64 51\n"
    open("wall_stone.txt", "w").write(head + PAL + "\n" + "\n".join(R) + "\n")
