"""The Collector's jar: idle 4, hurt 2, leave 5 (it stands still and has no attack), from parts typed by hand.

Every part is typed pixel by pixel (the KEY in layers.py); a frame is a list of parts placed at an x, y. This script
only places them and writes plans/collector_jar/collector_jar_<anim>_<n>.src.txt. Nothing is shaded, turned or
scaled by code.

Run from plans/:  python _archive_foes/collector_jar_frames.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent / "collector_jar"

WAX = ["....ROR.....", "..RROOOR....", ".ROfORRRRM..", "ROORRRRRMMM.", "RRRRRMMMMMmm", ".MRMMMMmmmm."]
CORD = ["YYyYYyYYyy"]
NECK = ["HHhWWwvvGg", "HhWWWwwvGg"]
SHOULDER = ["..HHWWeWWwwvGg..", ".HHWWWWWWwwvvGg.", "HHWWWWWWWwwwvvGg"]
DRIP = ["Mm.", "Rm.", ".M.", ".Mm", "..R", "..M"]
LABEL = ["HhQQQQQQQPwwvAAg", "HhQkkQkkkPpvvAAg", "HhQQQQQQQPpvvAAg", "HhQkkkQkQPpvAAAg", "HhwQQQPQQPpvAAAg", "hGwvvvPvvvvAAAgg",
         ".HhhhGGGGGggggg.", "..hGGGGggggggg.."]
# the ribbon of light, four steps of its slow turn (9 rows of the glass, above the label)
RIBBON = [
    ["HhWWWWWWeeWwvvGg", "HhWWWWWWWeeWwvGg", "HXWWWWWeeeeWwvvg", "HXWWWeeeWWwWwvvg", "HXWWeeWWWwwXwvAg", "HXWeeWWwwwXXwvAg",
     "HXWeeeWwwwwwwvAg", "HhWWeeeeWwwevvAg", "HhWwWWeeeeWwvvAg"],
    ["HhWWWWWWWeeWwvGg", "HhWWWWWWeeeWwvGg", "HXWWWWeeeeWWwvvg", "HXWWWWeeWWwWwvvg", "HXWWWeeWWwwwXvAg", "HXWWeeWWwwwXXvAg",
     "HXWWeeeWwwwwwvAg", "HhWWWeeeeWwwvvAg", "HhWwWWWeeeWevvAg"],
    ["HhWWWWWWeeWwvvGg", "HhWWWWWWeeWWwvGg", "HXWWWWWeeeWWwvvg", "HXWWWWeeeWwWXvvg", "HXWWWWeeWwwXXvAg", "HXWWWeeeWwwwwvAg",
     "HXWWWeeWwwwwwvAg", "HhWWWWeeeWwwvvAg", "HhWwWWWeeeWwvvAg"],
    ["HhWWWWWeeWWwvvGg", "HhWWWWeeWWWwXvGg", "HXWWWWeeeWWXXvvg", "HXWWWWWeeeWWwvvg", "HXWWWWWWeeeWwvAg", "HXWWWWWweeeWwvAg",
     "HXWWWWeeewwwwvAg", "HhWWWeeeWwwwvvAg", "HhWwWeeeWWwwvvAg"],
]
RIBBON_DIM = ["HhwwwwwwWWwvvvGg", "HhwwwwwwwWWwvvGg", "HhwwwwwWWWWwvvvg", "HhwwwWWWwwvwvvvg", "HhwwWWwwwvvWvvAg", "HhwWWwwvvvWWvvAg",
              "HhwWWWwvvvvvvvAg", "HhwwWWWWwvvWvvAg", "HhwvwwWWWWwvvvAg"]
RIBBON_HOT = ["HheeeeeeXXeWwvGg", "HheeeeeeeXXeWvGg", "HXeeeeeXXXXeWwvg", "HXeeeXXXeeWeWwvg", "HXeeXXeeeWWXWvAg", "HXeXXeeWWWXXWvAg",
              "HXeXXXeWWWWWWvAg", "HheeXXXXeWWeWvAg", "HheWeeXXXXeWwvAg"]
CRACK_A = ["X.", ".X", ".X", "X.", "X."]
CRACK_B = ["..X.", ".X..", ".XX.", "X..X", "X...", ".X.."]
CRACK_C = ["X..", ".X.", ".XX", "..X"]
# what is left as it bursts
HALF_LEFT = ["HhWWWee", "HhWWeeX", "HXWeeXe", "HXeeXXe", "HXeXXee", "HXeeXe.", "HXeeX..", "HheeX..", "HhQQQQ.", "HhQkkQQ", "HhQQQQQ", "HhQkkkQ", "HhwQQQP", "hGwvvvP",
             ".HhhhGG", "..hGGGG"]
HALF_RIGHT = ["eeWwvvGg", "eeWWwvGg", "XeeWwvvg", "XeeWwvGg", ".eXeWvvg", "..eeWvvg", ".eXWwvAg", "..eWwvAg", ".PwwvAAg", "PPpvvAAg", "QPpvvAAg", "kQPpvAAg", "QQPpvAAg",
              "vvvvAAgg", "GGGgggg.", "ggggggg."]
BASE = ["H.....h....g..g", "Hh.G..hG.g.gg.g", "hGwvvvPvvvvAAAgg", ".HhhhGGGGGggggg.", "..hGGGGggggggg.."]
BASE_LOW = ["h.....G.......g", "hGwvvvPvvvvAAAgg", ".HhhhGGGGGggggg.", "..hGGGGggggggg.."]
SHARD_A = ["H.", "Hh", ".G"]
SHARD_B = [".Hh", "hG."]
SHARD_C = ["h", "G", "g"]
SHARD_D = ["Hh", ".G"]
SHARD_E = ["G"]
FLASH = ["..e..", ".eXe.", "eXXXe", ".eXe.", "..e.."]
SPARK = [".;.", ";;;", ".;."]
LID = WAX + CORD
LID_FALLEN = ["..RROOR.....", ".ROfORRRMMm.", "RRRRMMMMMmmm"]
# loose letters, bright then dim (no outline round them: they are light)
# glyph-like strokes, not letters of any real alphabet
LETTERS = [[".;;", ";..", ".;;", "..;"], [";.;", ";.;", ".;.", ";.."], [";;.", "..;", ";;.", ";.."], [".;.", "...", ";.;", ".;;"],
           [";..", ".;.", ";.;"]]
LETTERS_DIM = [[r.replace(";", ":") for r in g] for g in LETTERS]


def jar(ribbon, x=0, y=0, cracks=(), motes=()):
    parts = [("wax", 10 + x, 1 + y, WAX), ("cord", 11 + x, 7 + y, CORD), ("neck", 11 + x, 8 + y, NECK),
             ("shoulder", 8 + x, 10 + y, SHOULDER), ("body", 8 + x, 13 + y, ribbon + LABEL), ("drip", 20 + x, 7 + y, DRIP)]
    parts += [("crack", cx + x, cy + y, rows) for cx, cy, rows in cracks]
    parts += [("mote", mx, my, [ch]) for mx, my, ch in motes]
    return parts


def letters(spots, dim=False):
    return [("letter", x, y, (LETTERS_DIM if dim else LETTERS)[i % 5]) for i, (x, y) in enumerate(spots)]


FRAMES = {
    # the ribbon of light turns slowly; three motes drift up beside the glass
    "idle": [
        jar(RIBBON[0], motes=[(3, 4, ":"), (27, 9, ";"), (27, 16, ":")]),
        jar(RIBBON[1], motes=[(3, 3, ":"), (27, 8, ";"), (27, 15, ":")]),
        jar(RIBBON[2], motes=[(4, 2, ":"), (28, 7, ";"), (27, 14, ":")]),
        jar(RIBBON[3], motes=[(4, 5, ":"), (28, 10, ";"), (26, 17, ":")]),
    ],
    # hit: it rocks, the glass cracks, the light gutters and comes back
    "hurt": [
        jar(RIBBON_DIM, x=1, cracks=[(17, 13, CRACK_A)]),
        jar(RIBBON[1], x=-1, cracks=[(17, 13, CRACK_A), (12, 15, CRACK_C)]),
    ],
    # beaten: the cracks run, the light goes white, the glass bursts and the letters scatter and go out
    # (letters falling loose, never a word set free: only learning wakes a word)
    "leave": [
        jar(RIBBON_HOT, cracks=[(17, 13, CRACK_A), (12, 15, CRACK_C), (14, 12, CRACK_B)]),
        [("lid", 9, 1, LID), ("left", 6, 14, HALF_LEFT), ("right", 18, 14, HALF_RIGHT), ("flash", 13, 15, FLASH),
         ("spark", 15, 20, SPARK)] + letters([(14, 10), (15, 23)]),
        [("lid", 6, 1, LID_FALLEN), ("base", 8, 25, BASE), ("flash", 13, 15, SPARK),
         ("shard", 4, 12, SHARD_A), ("shard", 24, 10, SHARD_B), ("shard", 27, 18, SHARD_C), ("shard", 2, 20, SHARD_D),
         ("shard", 19, 6, SHARD_E), ("shard", 11, 8, SHARD_D)] + letters([(8, 4), (22, 14), (13, 19), (26, 4), (3, 27)]),
        [("lid", 2, 15, LID_FALLEN), ("base", 8, 26, BASE_LOW),
         ("shard", 3, 23, SHARD_A), ("shard", 26, 17, SHARD_B), ("shard", 28, 25, SHARD_C), ("shard", 22, 23, SHARD_E)]
        + letters([(6, 3), (24, 12), (14, 21), (28, 3), (19, 8)], dim=True),
        [("lid", 1, 27, LID_FALLEN), ("base", 8, 26, BASE_LOW), ("shard", 25, 27, SHARD_B), ("shard", 29, 28, SHARD_E)]
        + letters([(23, 16), (12, 22)], dim=True),
    ],
}

if __name__ == "__main__":
    for anim, frames in FRAMES.items():
        for i, parts in enumerate(frames, 1):
            out = [f"# Collector's jar, {anim} {i} (32x32; base on row 30)", "SIZE 32 32"]
            for name, x, y, rows in parts:
                out += [f"PART {name} {x} {y}"] + rows + ["END"]
            (HERE / f"collector_jar_{anim}_{i}.src.txt").write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
    print(sum(len(f) for f in FRAMES.values()), "frames")
