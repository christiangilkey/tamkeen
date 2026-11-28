"""The trophy fish post at the pier (the owner, 2026-11-27: the biggest fish anyone caught this week, hanging at the
dock), 32 x 48, one frame: a hand-designed pixel plan (each part placed on purpose; nothing random). Writes
trophy_post.txt (the plan grid.py reads).

A fisherman's gibbet facing right, lit from the upper left: a timber post on a squat foot, a brass finial on top, a
beam out to the right on a diagonal brace, a twisted rope down from the beam's end to a brass hook (the game hangs the
week's fish on it, head up, its mouth on the hook at HOOK), and a small plank sign nailed to the post with a gold fish
painted on it. Palette: the village props' (props_more PLANK, GOLD; village_props CANVAS).
"""
from pathlib import Path

W, H = 32, 48
HOOK = (24, 18)  # where a fish's mouth hangs (the game's anchor)
PAL = {
    "K": "#1e120e", "E": "#2e1c14", "e": "#46291a", "p": "#5e3a22", "r": "#7a4e2c", "a": "#966636", "q": "#b28048",
    "w": "#cc9e62", "v": "#e2bc84",
    "6": "#fce47c", "7": "#d8aa30", "8": "#b48420", "9": "#8a5c16", "%": "#5e3a0e",
    "x": "#bcb2b2", "k": "#dcd4cc", "X": "#968a92",
}
g = [["."] * W for _ in range(H)]


def put(x, y, ch):
    if 0 <= x < W and 0 <= y < H and ch != ".":
        g[y][x] = ch


def rows(x0, y0, art):
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            put(x0 + i, y0 + j, ch)


# the post: outlined, lit on its left, a little grain
for y in range(6, 44):
    for x, ch in ((3, "K"), (4, "w"), (5, "q"), (6, "a"), (7, "r"), (8, "K")):
        put(x, y, ch)
for (x, y) in ((5, 12), (5, 13), (6, 29), (6, 30), (5, 37), (6, 38)):
    put(x, y, "a" if x == 5 else "r")  # grain streaks
# its squat foot on the deck, and the deck's shadow under it
rows(1, 42, [
    "..KKKKKK..",
    ".KvwqaarK.",
    "KwqqaarrpK",
    "KqaarrppeK",
    ".KKKKKKKK.",
])
rows(1, 47, [".EEEEEEEE."])
# the brass finial on top of the post
rows(2, 0, [
    "..K67K..",
    ".K6778K.",
    ".K7889K.",
    "..K99K..",
    ".KK%%KK.",
    "KwqqaarK",
])
# the beam out to the right (lit on top), its end cut square with a dark end grain
for x in range(8, 29):
    put(x, 6, "K")
    put(x, 7, "v" if x < 16 else "w")
    put(x, 8, "q")
    put(x, 9, "a")
    put(x, 10, "K")
for y in range(6, 11):
    put(29, y, "K")
put(28, 7, "a"); put(28, 8, "r"); put(28, 9, "p")  # end grain
# the diagonal brace from the post to the beam (two wide, outlined)
for k in range(9):
    x, y = 9 + k, 19 - k
    put(x, y, "q"); put(x + 1, y, "r")
    if g[y][x - 1] == ".":
        put(x - 1, y, "K")  # its upper edge
    put(x, y + 1, "K"); put(x + 1, y + 1, "K")
    put(x + 2, y, "K")
# the rope down from the beam's end: a twist of light and dark
for y in range(11, 16):
    put(24, y, "v" if y % 2 else "a")
    put(25, y, "a" if y % 2 else "r")
# the brass hook
rows(22, 16, [
    "..K78K",
    "..K9K.",
    "K..7K.",
    "K7.8K.",
    ".K98K.",
])
# the sign nailed to the post: a plank with a gold fish painted on it
rows(0, 20, [
    "KKKKKKKKKKKK",
    "Kw7qqqqqqq7K",  # two brass nails
    "Kq6qq66%qqaK",  # the fish facing right: its tail's upper tip, its back, its eye
    "Kqq766666qaK",  # the tail's join, the body to its pointed head
    "Kq7qq777qarK",  # the tail's lower tip, its belly
    "Kaaaaaaaar9K",
    "KKKKKKKKKKKK",
])


def write(name, grid):
    lines = [f"# {name} (planned by hand: game/art-src/trophy/plans/trophy_post.py)", f"SIZE {W} {H}"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(r) for r in grid]
    Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system)


if __name__ == "__main__":
    write("trophy_post", g)
    print("ok")
