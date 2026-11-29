"""The ranked champion's stand in the championship hall, remade by hand (the owner, 2026-11-29: "The champion stand
needs to be remade"). 80 x 30, the same size as before, so the champion's party stands where it did: the lead on the
upper tier (its feet at 40, 6), the other two on the lower tier's ends (13, 17) and (67, 17); the name plate hangs
under it (DAIS.y + DAIS.h + 1), clear of the stone.

Built from the room's own stone (game/ART-STYLE.md, method A): the tops are the hall floor's grey flagstone, polished
and lit from the upper left, the upper one with a carved ring; the faces are the walls' sandstone, a fluted band on the
upper tier and a course of blocks on the lower, each under a lit cornice, over a dark foot. Gold only where it means
something: the upper tier's rim (the champion's tier), a purple plaque with the crown in a gold frame, two studs and a
laurel on the lower face. One #120c18 outline round the outside only (the old stand had dark lines between its tiers);
the tiers are told apart by a step in shade and the upper tier's shadow on the lower top, to its lower right. A soft
ground shadow to the lower right.

Every pixel is placed here by hand, row by row: (first column, colours) per row, '.' empty.
Writes champion_dais.txt, the plan the Aseprite drawing (game/art-src/hall/champion_dais.aseprite) follows exactly.
    .venv/Scripts/python game/art-src/hall/plans/champion_stand.py
"""
from pathlib import Path

W, H = 80, 30
PAL = {
    "K": "#120c18",  # the outline
    # the hall floor's grey (stone_floor_fill.png), two paler steps added at the warm end for the lit tops
    "1": "#202026", "2": "#303037", "3": "#414148", "4": "#54545b", "5": "#68686e", "6": "#7d7d82", "7": "#959598",
    "8": "#aeacaa", "9": "#c8c4bc",
    # the hall walls' sandstone (village_ground.py HALL, as hall_wall.png)
    "A": "#2c2420", "B": "#42382f", "C": "#504538", "D": "#685a48", "E": "#807058", "F": "#98876c", "G": "#ae9d80",
    "H": "#c4b496", "I": "#dcd0ba", "J": "#ece4d2",
    # gold (props_more.py GOLD)
    "a": "#5e3a0e", "b": "#8a5c16", "c": "#b48420", "d": "#d8aa30", "e": "#f0cc4a", "f": "#fce47c", "g": "#fff6c0",
    # the champion's purple (the old drape's)
    "n": "#3a1a5a", "o": "#55287e", "p": "#7240a0", "q": "#9466c4",
    # the ground shadow, see-through (ART-STYLE rule 5)
    "s": "#140a266e",
}

ROWS = {
    # ---- the upper tier's top: grey stone, a carved ring (the groove 3-4, its lit lip under it on the front)
    0: [(30, "K" * 20)],
    1: [(23, "KKKKKKK"), (30, "77767766677666566565"), (50, "KKKKKKK")],
    2: [(19, "KKKK"), (23, "777877677" "4434443444434443" "666656655"), (57, "KKKK")],
    3: [(17, "KK"), (19, "787777" "4443444" "7777677667767666" "4434443" "665655"), (61, "KK")],
    4: [(16, "K"), (17, "8777" "4434" "7787777677" "6777667666" "6766566656" "3443" "6555"), (63, "K")],
    5: [(16, "K"), (17, "7877" "4344" "7778776777" "7667767666" "6676656665" "4434" "5655"), (63, "K")],
    6: [(16, "K"), (17, "fe"), (19, "878777" "4344434" "7778777677676666" "4443443" "665655"), (61, "cb"), (63, "K")],
    # ---- its gold rim, coming forward to the middle; the fluted sandstone face under it (lit at the left end)
    7: [(16, "K"), (17, "IH"), (19, "ffef"), (23, "887889888" "4344443444344434" "777676665"), (57, "dccb"), (61, "DC"),
        (63, "K")],
    8: [(16, "K"), (17, "EF" "HIHG"), (23, "fefffee"), (30, "88898888788777877676"), (50, "eddcdcc"), (57, "FEFE" "CB"),
        (63, "K")],
    9: [(16, "K"), (17, "JH" "FFGF" "HIHHGHH"), (30, "fefffefeeeeededdcdcc"), (50, "GGFGGGF" "CDCC" "ED"), (63, "K")],
    # ---- the plaque (gold frame, purple, the crown with a pale jewel) set in the face under a strip of cornice,
    #      hanging a row onto the lower tier
    10: [(16, "K"), (17, "IH" "GEJH" "EEFEEDE"), (30, "HGHHGHGHGGGGFGGFGFGF"), (50, "DDCDDDC" "EDBF" "ED"), (63, "K")],
    11: [(10, "KKKKKKK"), (17, "JH" "GEIH" "FDHGFDH"), (30, "EEE"), (33, "dedddeddddeddc"), (47, "DDD"),
         (50, "ECGFECG" "EDBF" "ED"), (63, "KKKKKKK")],
    12: [(6, "KKKK"), (10, "7787778"), (17, "ED" "GEJH" "FDHGFDH"), (30, "GFD"), (33, "e" "qpeppeeoodon" "b"), (47, "CGF"),
         (50, "ECGFECG" "EDBF" "BA"), (63, "4344455"), (70, "KKKK")],
    13: [(4, "KK"), (6, "78777877787" "55"), (19, "EDED" "FDHGFDH"), (30, "GFD"), (33, "e" "qpeepeeoddon" "b"),
         (47, "CGF"), (50, "ECGFECG" "BBAB"), (61, "33" "4344" "5656665"), (74, "KK")],
    14: [(2, "KK"), (4, "787778877787778" "5545"), (23, "DDEDDCD"), (30, "GED"), (33, "d" "ppeeegeddcnn" "b"), (47, "CGF"),
         (50, "CBCCBCC"), (57, "3333" "434443" "565665656"), (76, "KK")],
    # ---- the lower tier's top: lit at the left, the upper tier's shadow on it to the lower right
    15: [(1, "K"), (2, "777877877787778777877" "5545455"), (30, "DDC"), (33, "d" "pocdcddcdbnn" "a"), (47, "CCB"),
         (50, "3333433" "4444544454" "65665656566"), (78, "K")],
    16: [(1, "K"), (2, "7787787777877787777877787777" "555"), (33, "bcccbcccbcccba"), (47, "443" "44454455455" "66566656665656566"),
         (78, "K")],
    17: [(1, "K"), (2, "98"), (4, "77877787777877778777877787" "7776" "5545454554" "5545555455545" "6665666656666566656"),
         (76, "65"), (78, "K")],
    18: [(1, "K"), (2, "IH"), (4, "98"), (6, "777877787777787777877787" "77767776777677767667" "666566656666657665666566"),
         (74, "65"), (76, "ED"), (78, "K")],
    19: [(1, "K"), (2, "FF" "IH"), (6, "8988"), (10, "77787777877787777877" "77677767776777676776" "666566656665666445" "65"),
         (70, "7666"), (74, "FE" "CC"), (78, "K")],
    20: [(1, "K"), (2, "HG" "FE" "IHIH"), (10, "898898"), (16, "77877787777877" "77767776777677767677" "666566656665" "54"),
         (64, "776767"), (70, "FEFE" "CD" "ED"), (78, "K")],
    21: [(1, "K"), (2, "GG" "HD" "FEFF" "IHIIHI"), (16, "8988988898"), (26, "7877" "77767776777677767677" "6766"),
         (54, "7776777677"), (64, "FEFFEF" "CCDC" "BE" "DD"), (78, "K")],
    # ---- its lit front lip, then the sandstone face: a cornice, its shadow, a course of blocks, the dark foot;
    #      two gold studs and the laurel
    22: [(1, "K"), (2, "ED" "GD" "HGHG" "FFEFEF" "HIHHIHGHHG"), (26, "8898988898888878887877777676"),
         (54, "GGFGGGFGGF" "CDCCCD" "EDED" "BD" "BA"), (78, "K")],
    23: [(2, "KK"), (4, "ED" "GHGG" "HGHDHG" "EEDEEEFEED" "HIHHGH" "HGHHGHGGHGGGHGGG" "GGFGGF" "DDCDDDCDDC" "EDBEDE"
                     "DEDD" "AB"), (76, "KK")],
    24: [(4, "KK"), (6, "EDDE" "GHGDGG" "GHGfdGDGHG" "EEDEEE" "EfDeEDEEDEDEdCcC" "DDCDDC" "FEFCEFecFE" "EDBDED"
                     "BABB"), (74, "KK")],
    25: [(6, "KKKK"), (10, "DEDDED" "GGFdbGDFGF" "HGGHDG" "GefFeFGGFGFdEdcE" "FCFEFE" "EFECEEcbED" "BBABBA"),
         (70, "KKKK")],
    26: [(10, "KKKKKK"), (16, "DDCDDEDDCD" "GGFGDF" "FGdeedFGFFcddcEE" "ECEFEE" "CCBCCCBCBC"), (64, "KKKKKK")],
    27: [(16, "KKKKKKKKKK"), (26, "DCDDDC" "DDCDDcdedcbCDCDC" "CCBCCB"), (54, "KKKKKKKKKK"), (64, "ssssssss")],
    # ---- the ground shadow, to the lower right
    28: [(26, "K" * 28), (54, "s" * 12)],
    29: [(31, "s" * 33)],
}
SIDE_SHADOW = {26: (70, 6), 25: (74, 4), 24: (76, 3), 23: (78, 2), 22: (79, 1), 21: (79, 1), 20: (79, 1), 19: (79, 1),
               18: (79, 1), 17: (79, 1)}


def plan():
    g = [["."] * W for _ in range(H)]
    for y, segs in ROWS.items():
        for x0, cols in segs:
            for i, c in enumerate(cols):
                x = x0 + i
                assert 0 <= x < W, (y, x0, cols)
                assert g[y][x] == ".", f"row {y}: column {x} placed twice"
                assert c in PAL, (y, x, c)
                g[y][x] = c
    for y, (x0, n) in SIDE_SHADOW.items():
        for x in range(x0, x0 + n):
            if g[y][x] == ".":
                g[y][x] = "s"
    return ["".join(r) for r in g]


if __name__ == "__main__":
    rows = plan()
    used = {c for r in rows for c in r if c != "."}
    head = ["# The champion's stand, plan (placed by hand: game/art-src/hall/plans/champion_stand.py)", f"SIZE {W} {H}"]
    head += [f"{k}={v}" for k, v in PAL.items() if k in used]
    out = Path(__file__).resolve().parent / "champion_dais.txt"
    out.write_bytes(("\n".join(head + rows) + "\n").encode("utf-8"))
    print(out, len(used), "colours")
    print("\n".join(f"{i:02d} {r}" for i, r in enumerate(rows)))
