# wall_paper: sprig wallpaper for the cottage wall (cottage decor), planned by hand to game/ART-STYLE.md.
# A 64 x 51 piece repeated along the wall; it wraps at both edges. Warm cream paper with faint flecks and a soft
# ribbon stripe every 16 px, a little sprig (two leaves and a red bud) in a half-drop pattern, the top four rows in
# the beam's shadow. The paper rows and the sprig are typed by hand; the sprig is set at the places listed.
PAL = """O=#120c18
k=#8f7656
l=#b09574
m=#cdb290
n=#dfc8a4
p=#ece0c2
q=#f4ead2
A=#1f5236
B=#2a6a3c
C=#3a8443
D=#559d4b
r=#6c1424
s=#ac2a30
t=#de6a50"""
PAPER = [
 "nnnnpnnnnnnmnnnnnnnnnmnnnnnpnnnnnnnnnnpnnnnnnmnnnnnnpnnnnnnnnnmn",
 "nnmnnnnnpnnnnnnnnnpnnnnnnnnnnmnnnnnnnnnnnnmnnnnnnnnnnnnnnpnnnnnn",
 "npnnnnnnnnnnmnnnnnnnnnnpnnnnnnnnnmnnnnpnnnnnnnnnnmnnnnnnnnnnnnpn",
 "nnnnnmnnnnnnnnnnpnnnnnnnnnmnnnnnnnnnnnnnnnnpnnnnnnnnnnmnnnnnnnnn",
 "nnnnnnnnpnnnnnnnnnnnnmnnnnnnnnnpnnnnnnmnnnnnnnnnnpnnnnnnnnnmnnnn",
 "nmnnnnnnnnnnnpnnnnnnnnnnnnmnnnnnnnnnnnnnnnpnnnnnnnnnnnnnpnnnnnnn",
]
STRIPE = {6: "m", 7: "p"}  # a faint ribbon stripe: columns 6 and 7 of every 16
SPRIG = [  # 7 x 7, '.' = paper
 "...t...",
 "..tst..",
 "...r...",
 "BC.r.CD",
 ".BCrDC.",
 "..BAB..",
 "...A...",
]
SPOTS = [(x, y) for y in (2, 26) for x in (4, 20, 36, 52)] + [(x, y) for y in (14, 38) for x in (12, 28, 44, 60)]
DARKER = {"q": "p", "p": "n", "n": "m", "m": "l", "l": "k", "k": "k"}
R = []
for y in range(51):
    line = list(PAPER[(y * 5) % len(PAPER)][y % 7:] + PAPER[(y * 5) % len(PAPER)][: y % 7])
    for x in range(64):
        if x % 16 in STRIPE and line[x] == "n":
            line[x] = STRIPE[x % 16]
    R.append(line)
for sx, sy in SPOTS:
    for dy, srow in enumerate(SPRIG):
        for dx, ch in enumerate(srow):
            if ch != "." and 0 <= sy + dy < 51:
                R[sy + dy][(sx + dx) % 64] = ch
for y in range(4):  # the beam's shadow
    for x in range(64):
        if y < 2 or (x + y) % 2 == 0:
            R[y][x] = DARKER.get(R[y][x], R[y][x])
            if y == 0:
                R[y][x] = DARKER.get(R[y][x], R[y][x])
R = ["".join(r) for r in R]
if __name__ == "__main__":
    head = "# wall_paper: sprig wallpaper (cottage decor), typed by hand in wall_paper.py (see there).\nSIZE 64 51\n"
    open("wall_paper.txt", "w").write(head + PAL + "\n" + "\n".join(R) + "\n")
