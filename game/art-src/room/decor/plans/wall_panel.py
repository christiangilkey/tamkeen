# wall_panel: wood panelling for the cottage wall (cottage decor), planned by hand to game/ART-STYLE.md.
# A 64 x 51 piece repeated along the wall (y 15-65 of the room, between the beam and the stone footing); it wraps at
# both edges. Eight upright boards 8 px wide (a lit left edge, a body with grain running down, a shaded right edge,
# a dark gap), in two tones; a dado rail across rows 31-33 (lit top, shaded under); the top four rows in the beam's
# shadow. The board rows are typed by hand (two tones, several of each so no board repeats its neighbour); each
# board takes them in its own order.
PAL = """O=#120c18
1=#2e1c14
2=#46291a
3=#5e3a22
4=#7a4e2c
5=#966636
6=#b28048
7=#cc9e62
8=#e2bc84"""
LIGHT = ["65555442", "65545542", "65555432", "75555542", "65554542", "65455542", "65555542", "66555442",
         "65555542", "65545442", "75555432", "65555542"]
DARK = ["54444432", "54443432", "54444431", "54444432", "64444432", "54434432", "54444332", "54444432",
        "54443431", "54444432", "64444331", "54344432"]
SHADE = {0: "3", 1: "3", 2: "4", 3: "4"}  # the beam's shadow: rows 0-3 a shade or two darker
DARKER = {"8": "7", "7": "6", "6": "5", "5": "4", "4": "3", "3": "2", "2": "1", "1": "1"}
RAIL = ["7878878787887878778787887878778787887878878787887878778787887877",
        "5655565556555655565556555655565556555655565556555655565556555655",
        "2222122221222212222122221222212222122221222212222122221222212222"]
TONES = [1, 0, 1, 1, 0, 1, 0, 0]  # board by board: 1 light, 0 dark
R = []
for y in range(51):
    if 31 <= y <= 33:
        R.append(RAIL[y - 31]); continue
    line = ""
    for b in range(8):
        pool = LIGHT if TONES[b] else DARK
        s = pool[(y * 7 + b * 5) % len(pool)]
        if y in SHADE:
            s = "".join(DARKER[c] if (SHADE[y] == "3" or (x + y) % 2) else c for x, c in enumerate(s))
            if SHADE[y] == "3":
                s = "".join(DARKER[c] for c in s)
        if y == 34:  # under the rail: the rail's cast shade
            s = "".join(DARKER[c] for c in s)
        line += s
    R.append(line)
assert all(len(x) == 64 for x in R)
if __name__ == "__main__":
    head = "# wall_panel: wood panelling (cottage decor), typed by hand in wall_panel.py (see there).\nSIZE 64 51\n"
    open("wall_panel.txt", "w").write(head + PAL + "\n" + "\n".join(R) + "\n")
