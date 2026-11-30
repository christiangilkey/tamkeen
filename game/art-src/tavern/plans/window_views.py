"""The view through the guild tavern's window by the time of day (the main chat, 2026-11-30: the window's art "is
painted as a night sky, so by day it shows stars"). Writes window_<time>_v2.txt (day, dawn, dusk, night): 39 x 43,
drawn at (139, 35) over room.png by the indoor lighting (indoorlight.js / indoor-ui.js), which picks and fades them by
the hour. Each covers the window's four panes (x 139-156 and 160-177, y 35-54 and 58-77) and is see-through over the
mullion, the transom and the fern on the sill (room_props_v2.txt), so the frame stays the room's own.

One hand-typed scene, the village outside the tavern like the cottage window's (game/art-src/room/plans/window_view.py):
the far hills (FAR, the grass's greens seen through the air), a leafy tree (LEAF, BARK), a cottage with a red-tiled roof
(ROOF), plaster walls (PLASTER), a stone chimney (STONE) and the meadow in front (GRASS). The far things have no
outline (the ground and the far village never do). The sky is typed in bands, dithered into each other, with its own
ramp for each time; the land takes the same letters a step or more darker along its own ramps as the light goes
(dawn 1, dusk 2, night 4), the cottage's window lit from dusk. Day has two clouds and the chimney's smoke, dawn the sun
coming up on the left with pink streaks, dusk the sun going down on the right, night the moon and the stars.

Run from this folder: ../../../../.venv/Scripts/python window_views.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
W, H = 39, 43
X0, Y0 = 139, 35                      # where the picture sits in room.png

# ---------------------------------------------------------------- ramps (darkest first), copied from the recipe files
FAR = "#2c4e5a #375e66 #446e70 #527e78 #628e80 #76a08a #8cb296 #a6c4a4"      # window_view.py FAR
LEAF = "#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c"  # props.py LEAF
BARK = "#1a1014 #2a1a1a #3e2820 #563828 #6e4a30 #885e3a #a2764a"            # props.py BARK
GRASS = "#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c"   # terrain.py GRASS
ROOF = "#260c10 #3e1414 #5c1e18 #7c2c1e #9a3e26 #b45430 #cc6e40 #e08e58"    # props_more.py ROOF
PLASTER = "#6e5e52 #96846e #baa98c #d8caa8 #ece2c6 #f8f2e2"                 # terrain.py PLASTER
STONE = "#2a2436 #433c4e #605868 #847a86 #aaa0a4 #d0c8c4"                   # terrain.py STONE
LAND = {"abcdefgh": FAR, "klmnovwxy": LEAF, "QRSTUVW": BARK, "GHIJKLMN": GRASS, "12345678": ROOF,
        "pqrstu": PLASTER, "ABCDEF": STONE}

# the sky's bands 0 (top) .. 6 (the horizon), a new ramp for each time, the dark end towards violet
SKY = {
    "day": "#2e5a9e #3a6eb4 #4a84c6 #5e9ad4 #78b0de #96c6e6 #b8dcee",
    "dawn": "#23264f #3a3470 #5e4484 #8e5688 #c06c80 #e48e7a #f8bc88",
    "dusk": "#1a1840 #30245a #54306c #82386c #b44c5c #e0703e #f4a24a",
    "night": "#0c0c22 #10122c #141836 #181d43 #1c2250 #222960 #283070",   # tavern_common SKY's night, as now
}
DARKER = {"day": 0, "dawn": 1, "dusk": 2, "night": 4}   # how many steps down its ramp the land goes
LIT = "#f8c868"                                          # the cottage's window after dark (tavern_common AMBER)
EXTRA = {  # the overlays' letters: clouds ( ) [ ] {, smoke < >, the sun @ $ %, stars ! ? ;
    "day": {"(": "#8fa6cc", ")": "#b0c4de", "[": "#d2e0ee", "]": "#eef4f6", "{": "#fffcf2",
            "<": "#bcb2b2", ">": "#dcd4cc", "z": STONE.split()[1]},
    "dawn": {"[": "#e8a088", "]": "#fcd4a0", "<": "#968a92", ">": "#bcb2b2", "@": "#fff6d8", "$": "#ffe0a0",
             "%": "#f8b878", "?": "#c8b0b8", "z": STONE.split()[0]},
    "dusk": {"[": "#c86a5c", "]": "#f0a060", "<": "#6e6270", ">": "#968a92", "@": "#fff0b8", "$": "#f8c868",
             "%": "#e09a34", "z": LIT},
    "night": {"<": "#4a3e4a", ">": "#6e6270", "!": "#fcf8ea", "?": "#d0c6ae", ";": "#ece4cc", "z": LIT},
}

# ---------------------------------------------------------------- the sky, banded and dithered (39 wide, rows 0-42)
SKY_ROWS = [
    "000000000000000000000000000000000000000",
    "000000000000000000000000000000000000000",
    "000000000100000000000000000010000000000",
    "000010000000000100000001000000000100000",
    "010000010001000000100000000100010000010",
    "001001000100010010001001010001000100100",
    "101010101010101010101010101010101010101",
    "110111011101110111011011101110111011101",
    "111111111111111111111111111111111111111",
    "111111111111211111111111211111111111211",
    "112111112111111121111211111112111111111",
    "121112111211121112112111211121112111211",
    "212121212121212121212121212121212121212",
    "221222122212221222122212221222122212221",
    "222222222222222222222222222222222222222",
    "222232222222223222222232222222222322222",
    "232223222322232223222232223222322232223",
    "323232323232323232323232323232323232323",
    "333233323332333233323332333233323332333",
    "333333333333333333333333333333333333333",
    "333333433333333433333333433333333343333",   # 20-22: behind the transom
    "343334333433343334333433343334333433343",
    "434343434343434343434343434343434343434",
    "444344434443444344434443444344434443444",
    "444444444444444444444444444444444444444",
    "454445444544454445444544454445444544454",
    "545454545454545454545454545454545454545",
    "555455545554555455545554555455545554555",
    "555555565555555655555556555555555655555",
    "565556555655565556555655565556555655565",
    "656565656565656565656565656565656565656",
    "666566656665666566656665666566656665666",
] + ["666666666666666666666666666666666666666"] * 11

# ---------------------------------------------------------------- the land, rows 23-42 ('.' is sky)
LAND_ROWS = [
    "...................................<>..",   # 23: the chimney's smoke
    "..................................<><..",
    "..................................<>...",
    "............xwv...................ED...",   # 26: the tree's top, the chimney
    "..........wxxwvvo.................DB...",
    ".........wxywvvoon................DB...",
    "...gfg...xwwvvovon...........78787DA877",   # 29: the far hill's crest, the roof's ridge
    ".gfeedgf.wvvovoonnfgf.......67676676767",
    "geddedcdevvovonoomefgfgf...565656556565",
    "deddcddcdvovoonnmmeddedegf4545445454545",
    "cdccdcdccdonoonmmdcdcddedcdqqrqqqrqqqrq",   # 33: the wall, in the eaves' shade
    "ccbccdcbcccnmnmlcbccdccbccdttszzstsTSsr",
    "bcbbcbcbbcbbTSbcbcbbcbbcbcbtsszzrssUTrr",
    "MLMLLMLMLLMLUSLMLLMLMMLLMLLsrsrsrrsUTrq",   # 36: the meadow's lit top
    "KLKKJKLKKJKKTRJKKLKKJKKLKJKrqrrqrqrTSqp",
    "KJKKLKJKKKJKKIIJKKLKJKKKLKKJIIJIIJIIJIJ",
    "JKK&IKJKLKKJKKJKKJ|IKJKKLKJKKJKKLKJK&IK",
    "JKJKKJKJKKMKJKJKKJKKJKJKMKJKKJKJKKJKJKK",
    "JJKJJKJJKJLJKJJKJJKJJKJLJJKJJKJJKJJKJJK",
    "IJJIJJJIJJKJIJJIJJJIJJKJIJJJIJJIJJJIJJJ",
]
FLOWERS = {"&": "#d8344a", "|": "#fcdc4a"}              # village_props.py FLOWER (red, yellow)

# ---------------------------------------------------------------- the overlays on the sky: (x, y, rows)
CLOUD_A = ["....{]]{....", "..{]]]][]...", ".{]]][[][]].", "]][[[[)[[[)]", ".))()))()))(", "..((..((((.."]
CLOUD_B = ["...{]]...", ".{]][]]].", "]][[)[[)]", ".(()))((."]
STREAK_A = ["..[[]]]][[[...", "[[]]][[......."]
STREAK_B = ["...[]]]][[..", "[[]][[......"]
STREAK_C = ["..[]][[", "[[]...."]
SUN = [".%$$%.", "%$@@$%", "$@@@@$", "$@@@@$", "%$@@$%", ".%$$%."]
MOON = ["...?;...", "..;!?...", ".;!;....", ".!;.....", ".!;.....", ".;!?....", "..;!;...", "...;?..."]   # as now
OVER = {
    "day": [(2, 5, CLOUD_A), (26, 12, CLOUD_B)],
    "dawn": [(3, 14, STREAK_A), (23, 9, STREAK_B), (24, 25, STREAK_C), (1, 26, SUN), (31, 3, ["?"])],
    "dusk": [(1, 11, STREAK_A), (24, 15, STREAK_B), (2, 24, STREAK_C), (21, 27, SUN)],
    "night": [(26, 3, MOON), (4, 3, [";"]), (13, 10, ["!"]), (8, 16, ["?"]), (36, 15, [";"]), (32, 2, ["?"]),
              (2, 27, [";"]), (11, 31, ["?"]), (24, 26, ["!"]), (15, 24, ["?"]), (35, 9, ["?"]),
              (12, 10, ["?"]), (14, 10, ["?"]), (13, 9, ["?"]), (13, 11, ["?"])],   # a twinkle
}
# (the twinkle: the bright star at 13, 10 with dimmer points above it; the moon in the upper right pane, as now)


def mask():
    """True where the picture shows: inside a pane and not under the frame or the fern (room_props_v2.txt)."""
    rows = [ln for ln in (HERE / "room_props_v2.txt").read_text(encoding="utf-8").splitlines()]
    data, pal = [], True
    for ln in rows:
        if ln.startswith("#") or ln.startswith("SIZE"):
            continue
        if pal and len(ln) >= 3 and ln[1] == "=" and ln[2] == "#":
            continue
        pal = False
        data.append(ln)
    out = []
    for y in range(H):
        row = []
        for x in range(W):
            pane = (x <= 17 or x >= 21) and (y <= 19 or y >= 23)
            row.append(pane and data[Y0 + y][X0 + x] == ".")
        out.append(row)
    return out


BAND = "^~*+-=:"   # the sky bands' letters, top to the horizon (the digits in SKY_ROWS; ROOF has the digits)


def build(time):
    grid = [[BAND[int(SKY_ROWS[y][x])] for x in range(W)] for y in range(H)]
    for ox, oy, part in OVER[time]:
        for j, r in enumerate(part):
            for i, ch in enumerate(r):
                if ch != ".":
                    grid[oy + j][ox + i] = ch
    for j, r in enumerate(LAND_ROWS):
        for i, ch in enumerate(r):
            if ch != ".":
                grid[23 + j][i] = ch
    pal = {BAND[i]: c for i, c in enumerate(SKY[time].split())}
    for letters, ramp in LAND.items():
        cols = ramp.split()
        for i, ch in enumerate(letters):
            pal[ch] = cols[max(0, i - DARKER[time])]
    pal.update(FLOWERS if time in ("day", "dawn") else {"&": GRASS.split()[2], "|": GRASS.split()[3]})
    pal.update(EXTRA[time])
    m = mask()
    rows = ["".join(grid[y][x] if m[y][x] else "." for x in range(W)) for y in range(H)]
    used = sorted({c for r in rows for c in r if c != "."})
    missing = [c for c in used if c not in pal]
    assert not missing, (time, missing)
    head = [f"# window_{time}_v2 (planned by hand in game/art-src/tavern/plans/window_views.py)", f"SIZE {W} {H}"]
    head += [f"{c}={pal[c]}" for c in used]
    (HERE / f"window_{time}_v2.txt").write_text("\n".join(head + rows) + "\n", encoding="utf-8", newline="\n")
    print(time, len(used), "colours", sum(c != "." for r in rows for c in r), "pixels")


assert len(SKY_ROWS) == H and all(len(r) == W for r in SKY_ROWS)
assert len(LAND_ROWS) == 20 and all(len(r) == W for r in LAND_ROWS), [len(r) for r in LAND_ROWS]
if __name__ == "__main__":
    for t in SKY:
        build(t)
