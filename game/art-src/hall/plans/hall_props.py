"""The championship hall's furniture, redrawn to game/ART-STYLE.md (the owner, 2026-11-29: "I feel like this needs to
get redrawn"): the red crown banner, the knight's statue, the bookshelf, the clerk's counter (scales, ledger, bottle),
the chest, the armour stand, the weapon rack and the champion's purple pennant, each at its old size and with its foot
in the same place, so the hall's layout and the battle maps that use the same props don't move. Method A: drawn pixel
by pixel through the Aseprite MCP from the plans written here.

How: each piece starts from its old picture typed out row by row (prop_rows.py, the drawing the owner already knew),
then is reworked by hand to the guide here: the flat runs (the counter's front, the shelves' boards, the banners'
cloth, the chest's planks, the stands' and the rack's rails) are retyped with grain, folds and flecks (EDITS, every
string typed by hand), and the dark lines inside each piece (rule 4: one outline, round the outside only) become a
step in shade: each takes the darker of the colours either side of it (unline()). The outline round the outside and the
see-through ground shadow are kept.
    .venv/Scripts/python game/art-src/hall/plans/hall_props.py
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import prop_rows as R  # noqa: E402

OUTLINE, SHADOW = "#120c18", "#140a266e"

# (row, first column, the new pixels typed by hand); each replaces exactly as many pixels as it has
EDITS = {
    "COUNTER": [
        (13, 27, "qbqsqqb"), (13, 40, "bqsqq"),
        (14, 3, "bBb"), (14, 27, "bBbqbb"), (14, 41, "bqbB"),
        (15, 27, "qbqsqq"), (15, 33, "sqssrss"),
        (16, 3, "bBbqbbB"), (16, 20, "qsqqbq"), (16, 26, "bbqbBbbqbbBbqb"),
        (17, 2, "CCCBCCCCCBCCCCCCBCCCCCBCCCCCCBCCCCCBCC"),
        (18, 2, "rrrrDrrrrrrrDrrrrrrrrDrrrrrrrDrrrrrrrrDrrrrr"),
        (19, 3, "qqbqqqsqqqqbqqqqsqqqbqqqqsqqqqbqqqsqqqqbqq"),
        (20, 3, "ssqsssrsssssqssssrssssqssssssrssssqssssrss"),
        (21, 4, "BbbbbqbbbbBb"), (21, 18, "BbbqbbbbbBbb"), (21, 32, "Bbbbbbqbbbbb"),
        (22, 5, "sqsrssqsrs"), (23, 5, "srssqsssrq"), (24, 5, "ssqsrsqrss"), (25, 5, "qssrsssqsr"),
        (22, 19, "ssrsqssrsq"), (23, 19, "qsssrsqsss"), (24, 19, "srqsssrssq"), (25, 19, "ssrsqsssrs"),
        (22, 33, "qsrssqssrs"), (23, 33, "ssqsrsssqs"), (24, 33, "rssqssrsqs"), (25, 33, "sqssrsqssr"),
        (27, 3, "sssqssrsssssqsssrssssqssssrsssssqsssrssssq"),
        (28, 3, "qbqqqsqqqqbqqqsqqqqqbqqqsqqqqbqqqqsqqqbqqq"),
        (29, 3, "DDEDDDDDDEDDDDDDDEDDDDDDDDEDDDDDDDEDDDDDDD"),
    ],
    "SHELF_BOOKS": [
        (1, 2, "aaabaaaaabaaaaaaabaaaaabaabb"),
        (2, 2, "cccbccccccbcccccccbcccccbccc"),
        (3, 2, "ddddedddddddeddddddddeddddde"),
        (11, 4, "ccbcccccbcccccccbccccbcc"), (12, 4, "ddddeddddddeddddddeddddd"),
        (20, 4, "ccbccccccbccccccccccMcbc"),
        (28, 4, "cbcccccbccccccbccccccbcc"), (29, 2, "dddedddddddddedddddddddeddde"),
    ],
    "BANNER": [(y, 3, v) for y, v in zip(
        list(range(11, 16)) + list(range(22, 30)),
        ["olnjiijmkj", "olnjipjmkj", "oljniijmkj", "olnjiijlkj", "plnjiijmkj",
         "olnjiijmkj", "oljnipjmkj", "olnjiijlkj", "plnjiijmkj", "olnjipjmkj",
         "oljniijmkj", "olnjiijmkj", "olnjiijlkj"])] + [
        (6, 1, "beeeeeeeeeggc"[:1] + "eegeeeeegeee"[:12]), (7, 1, "hffqffffqfff"), (43, 4, "urrsrrrs"), (44, 4, "tvvwvvvw"),
        (45, 4, "tvwvvvvw"), (46, 4, "vwwxwwwx")],
    "CHAMPION_PENNANT": [(y, 3, v) for y, v in zip(
        list(range(4, 11)) + list(range(15, 18)) + list(range(22, 29)),
        ["ceffffgggh", "cefefggggh", "cefffgfggh", "ceffffgfgh", "cfefffgggh", "ceffffgggh", "cefefggggh",
         "cefffgfggh", "ceffffgfgh", "cfefffgggh",
         "ceffffgggh", "cefefggggh", "cefffgfggh", "ceffffgfgh", "cfefffgggh", "ceffffgggh", "cefefggggh"])],
    "CHEST": [(4, 4, "eeeefeee"), (5, 4, "ffhfffjf"), (6, 4, "hhjhhhhj"), (12, 4, "llpllllp"), (13, 4, "hhjhhfhh"),
              (14, 4, "ppspppps")],
    "ARMOR_STAND": [(28, 3, "rrrprrrr"), (29, 4, "tstttst")],
    "WEAPON_RACK": [
        (14, 3, "qqyqqqyq"),
        (26, 1, "qttqtttttqttttttqtttttqtttttq"),
        (27, 2, "yyywyyyyyyyyyyywyyyyyyyyywy"),
        (29, 1, "xxxBxxxxxxxxxBxxxxxxxxxxBxxxx"),
    ],
    "STATUE_KNIGHT": [
        (38, 3, "ggaggggggg"), (39, 3, "eeieeeeiee"), (40, 3, "ddddbdddd"), (44, 3, "ddddddjdd"),
        (46, 2, "ddddbddddddk"),
    ],
}
NAMES = {"BANNER": "prop_banner", "STATUE_KNIGHT": "prop_statue_knight", "SHELF_BOOKS": "prop_shelf_books",
         "COUNTER": "prop_counter", "CHEST": "prop_chest", "ARMOR_STAND": "prop_armor_stand",
         "WEAPON_RACK": "prop_weapon_rack", "CHAMPION_PENNANT": "champion_pennant"}


def lum(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return 0.299 * r + 0.587 * g + 0.114 * b


def unline(rows, pal):
    """A dark line inside the piece (an outline pixel with something on all four sides) becomes the darker of the
    colours either side of it: a step in shade, no line."""
    g = [list(r) for r in rows]
    h, w = len(g), len(g[0])
    out = [r[:] for r in g]
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if g[y][x] != "O":
                continue
            nb = [g[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if any(c in ".S" for c in nb):
                continue
            inside = [c for c in nb if c != "O"]
            if inside:
                out[y][x] = min(inside, key=lambda c: lum(pal[c]))
    return ["".join(r) for r in out]


def write(var):
    rows = list(getattr(R, var))
    pal = dict(getattr(R, var + "_PAL"))
    for y, x, s in EDITS.get(var, []):
        r = rows[y]
        assert x + len(s) <= len(r), (var, y, x, s)
        for ch in s:
            assert ch in pal, (var, ch)
        rows[y] = r[:x] + s + r[x + len(s):]
    rows = unline(rows, pal)
    pal["O"], pal["S"] = OUTLINE, SHADOW
    used = sorted({c for r in rows for c in r} - {"."})
    name = NAMES[var]
    lines = [f"# {name} (planned in game/art-src/hall/plans/hall_props.py)", f"SIZE {len(rows[0])} {len(rows)}"]
    lines += [f"{k}={pal[k]}" for k in used] + rows
    (HERE / f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    print("wrote", name, len(rows[0]), "x", len(rows), len(used), "colours")


if __name__ == "__main__":
    for var in NAMES:
        write(var)
