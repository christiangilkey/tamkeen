# curtains_velvet: moss-green velvet curtains on a brass rod (cottage decor, window dressing), planned by hand.
# 111 x 52, drawn at room x 102, y 13 over the window (it hides today's gingham curtains): a brass rod with round
# finials, two drapes hanging from it beside the glass, each in deep vertical folds (lit side, body, dark valley),
# gathered at a gold tie-back two thirds down and flaring out to a lit hem. The right drape, further from the light,
# a shade darker. Light from the top left; the outline only round the outside. Each drape row is typed by hand from
# its window side outwards (the left drape from its outer edge in); this file places them and writes the plan text.
PAL = """O=#120c18
1=#0e1a14
2=#16281c
3=#1f3a26
4=#2c4e30
5=#3c663a
6=#528044
7=#6e9a52
8=#92b866
g=#8a5c16
h=#b48420
i=#d8aa30
j=#f0cc4a
k=#fce47c"""
# the left drape, rows 4-50: (left edge column, typed row). Its right edge is column 16 (the window's edge).
LEFT = [(2, "433344333443334"),
 (2, "675436775436754"), (2, "675435775436754"), (2, "765436775436654"), (2, "675436765436754"),
 (2, "675446775435754"), (2, "675436775436754"), (2, "665436775436754"), (2, "675436775426754"),
 (2, "675436774436754"), (2, "675436775436754"),
 (3, "75436775436754"), (3, "75436765436754"), (4, "5436775436754"), (4, "5435775436754"),
 (5, "436775436754"), (5, "436765436754"), (6, "36775436754"), (6, "36775436654"),
 (7, "6775436754"), (7, "6765436754"), (8, "775436754"), (8, "765436754"), (9, "75436754"),
 (9, "hijkjihg"), (9, "ghiihhgg"),
 (9, "54326543"), (8, "654326543"), (8, "675436754"), (7, "5675436754"), (7, "6675436754"),
 (7, "5765436754"), (6, "45675436754"), (6, "56765436754"), (6, "45675436654"), (5, "345675436754"),
 (5, "456765436754"), (5, "345675436754"), (5, "456675436754"), (4, "6345675436754"), (4, "5456765436754"),
 (4, "6345675436754"), (4, "5456675436754"), (4, "6345765436754"), (4, "5456675436654"),
 (4, "7686767676867"), (4, "3232323232322")]
assert len(LEFT) == 47
DARKER = {"8": "7", "7": "6", "6": "5", "5": "4", "4": "3", "3": "2", "2": "1", "1": "1",
          "k": "j", "j": "i", "i": "h", "h": "g", "g": "g"}
W, H = 111, 52
G = [["."] * W for _ in range(H)]
def put(x, y, c):
    G[y][x] = c
# the rod and its finials
for x in (1, 2, 108, 109): put(x, 0, "O")
put(0, 1, "O"); put(1, 1, "k"); put(2, 1, "j"); put(108, 1, "j"); put(109, 1, "i"); put(110, 1, "O")
for x in range(3, 108): put(x, 1, "O")
ROD2 = "jkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjjjkjjjjkjj"
ROD3 = "hihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhhihhhihhhh"
put(0, 2, "O"); put(1, 2, "j"); put(2, 2, "h"); put(108, 2, "h"); put(109, 2, "g"); put(110, 2, "O")
put(0, 3, "O"); put(1, 3, "h"); put(2, 3, "g"); put(108, 3, "g"); put(109, 3, "g"); put(110, 3, "O")
for i, x in enumerate(range(3, 108)):
    put(x, 2, ROD2[i % len(ROD2)]); put(x, 3, ROD3[i % len(ROD3)])
put(1, 4, "O"); put(109, 4, "O")
for x in range(17, 94): put(x, 4, "O")
# the drapes
for k, (L, s) in enumerate(LEFT):
    y = 4 + k
    w = 17 - L
    s = (s + s)[:w]
    for i, ch in enumerate(s):
        put(L + i, y, ch)                       # left drape, cols L..16
    r = "".join(DARKER[c] for c in s[::-1][::-1])
    for i, ch in enumerate(r):
        put(94 + i, y, ch)                      # right drape, cols 94..110-L (from the window side out)
    if y > 4:
        put(L - 1, y, "O"); put(17, y, "O")
        put(93, y, "O"); put(94 + w, y, "O")
# the hems' outline and the outline over each step where a drape's edge moves
for y in range(5, 51):
    for x in range(W):
        if G[y][x] == "." and any(0 <= y + dy < H and 0 <= x + dx < W and G[y + dy][x + dx] not in ".O"
                                  for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            G[y][x] = "O"
for x in range(W):
    if G[50][x] not in ".O": G[51][x] = "O"
R = ["".join(r) for r in G]
if __name__ == "__main__":
    head = "# curtains_velvet: moss velvet curtains (cottage decor), typed by hand in curtains_velvet.py (see there).\nSIZE 111 52\n"
    open("curtains_velvet.txt", "w").write(head + PAL + "\n" + "\n".join(R) + "\n")
