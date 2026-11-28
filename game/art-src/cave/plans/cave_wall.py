"""The cave's back wall: eleven 16 x 16 tiles, each written out by hand, pixel by pixel (a letter a pixel; nothing made up
by code). They sit side by side in one strip, cave_wall.txt (the plan grid.py reads), in this order:
  0 top     the wall's top edge against the dark above, a jagged rim lit from the upper left
  1 top B   another rim
  2 rock A  layered rock: three strata, a lit top edge on each, dark crevices between, a few joints and chips
  3 rock B  the same strata with other joints (so a long wall doesn't repeat)
  4 vein    rock A with a glowing blue vein cracking down through the layers
  5 words A a carved tablet of the Muffles' dot-signs (non-letters): two lit, one still dark
  6 words B another tablet: one lit, two dark
  7 words A, dark   tablet A with all three signs only carved (no word of its share known yet)
  8 words A, lit    tablet A with all three signs glowing (every word of its share known)
  9 words B, dark   tablet B, all dark
 10 words B, lit    tablet B, all lit
Every tile's left and right columns are the same, so any of them sit next to each other; rows 15 and 0 meet at a crevice.
The tablets' signs light up as words are known: each tablet stands for 250 of the 3,000 words, dark while none of them is
known, part lit (5, 6) once some are, all lit when every one is (glyphcave.js tabletLook).
"""
from pathlib import Path

PAL = {"0": "#0f0e1c", "1": "#201e30", "2": "#2e2a40", "3": "#3e3a52", "4": "#524c66", "5": "#6a6280", "6": "#847c98",
       "7": "#a8a0b8", "G": "#4f6f99", "C": "#86fcff", "g": "#2b8fb3"}

TOP = [
    "0000000000000000",
    "0000000000000000",
    "0000011000000000",
    "0011155111000110",
    "1155544551101551",
    "5544444445515545",
    "4443444442554444",
    "4444434442444444",
    "3444444442444443",
    "3343333332333333",
    "2222232222222222",
    "1111111111111111",
    "5556555552555555",
    "4444444442444444",
    "3333333332333333",
    "1111111111111111",
]
TOP_B = [  # (another rim, so a long wall's top doesn't repeat every 16 pixels)
    "0000000000000000",
    "0000000000110000",
    "0000000001551000",
    "0000110015444100",
    "1101551154444511",
    "5515445544444455",
    "4444444444434444",
    "4434444424444444",
    "3444444424444443",
    "3333333324333333",
    "2222222222232222",
    "1111111111111111",
    "5555556555555555",
    "4444442444444444",
    "3333332333333333",
    "1111111111111111",
]
ROCK_A = [
    "5565555556555555",
    "4444444424444444",
    "4444434424444444",
    "4444444423444444",
    "3333333322333333",
    "1112111111211111",
    "5555565555111155",
    "4444444444555544",
    "3444443444444443",
    "3343333333433333",
    "2222222322222222",
    "1111111111111111",
    "5556555552555555",
    "4444444442444444",
    "3333333332333333",
    "1111111111111111",
]
ROCK_B = [
    "5555555655555555",
    "4442444444446444",
    "4442444444443444",
    "4432444444444444",
    "3332333333333333",
    "1111111211111111",
    "5555555555555555",
    "4444444444442444",
    "3444434444442443",
    "3333333333332333",
    "2222222222222222",
    "1111111111111111",
    "5555565555555555",
    "4444424444444444",
    "3333323333333333",
    "1111111111111111",
]
WORDS_A = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "424C444C44424464",
    "32C4C44444444463",
    "324C44C4C4424463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
WORDS_B = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "422424C444424464",
    "3244444C44242463",
    "32424444C4424463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
# the same two tablets dark and lit (only their signs change; column 1 is the tablet's frame, not a sign)
WORDS_A_DARK = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "4242444244424464",
    "3224244444444463",
    "3242442424424463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
WORDS_A_LIT = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "424C444C444C4464",
    "32C4C44444444463",
    "324C44C4C44C4463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
WORDS_B_DARK = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "4224242444424464",
    "3244444244242463",
    "3242444424424463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
WORDS_B_LIT = ROCK_A[:5] + [
    "1222222222222221",
    "5244444444444465",
    "42C4C4C4444C4464",
    "3244444C44C4C463",
    "324C4444C44C4463",
    "2244444444444462",
    "1666666666666661",
] + ROCK_A[12:]
# the vein: rock A with a glowing crack from (12, 1) down to (5, 14), its light on the stone to its right
VEIN_PATH = [(12, 1), (11, 2), (11, 3), (12, 4), (11, 5), (10, 6), (10, 7), (9, 8), (9, 9), (10, 10), (9, 11), (8, 12),
             (8, 13), (7, 14)]
VEIN_BRANCH = [(11, 8), (12, 9), (12, 10)]  # a short fork off to the right


def vein():
    rows = [list(r) for r in ROCK_A]
    for (x, y) in VEIN_PATH:
        if x + 1 < 16 and (x + 1, y) not in VEIN_PATH:
            rows[y][x + 1] = "G"
    for i, (x, y) in enumerate(VEIN_PATH):
        rows[y][x] = "g" if i in (0, len(VEIN_PATH) - 1) else "C"  # (dimmer where it starts and ends)
    for i, (x, y) in enumerate(VEIN_BRANCH):
        rows[y][x] = "g" if i == len(VEIN_BRANCH) - 1 else "C"
    return ["".join(r) for r in rows]


TILES = [TOP, TOP_B, ROCK_A, ROCK_B, vein(), WORDS_A, WORDS_B, WORDS_A_DARK, WORDS_A_LIT, WORDS_B_DARK, WORDS_B_LIT]

if __name__ == "__main__":
    for t in TILES:
        assert len(t) == 16 and all(len(r) == 16 for r in t), t
        assert all(t[y][0] == t[y][15] for y in range(16)), "a tile's two edges must match"
    lines = ["# The cave's back wall, eleven 16 x 16 tiles (hand-written rows: game/art-src/cave/plans/cave_wall.py)", f"SIZE {16 * len(TILES)} 16"]
    lines += [f"{k}={v}" for k, v in PAL.items()]
    lines += ["".join(t[y] for t in TILES) for y in range(16)]
    Path(__file__).with_name("cave_wall.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF on every system: write_text gives CRLF on Windows)
    print("ok")
