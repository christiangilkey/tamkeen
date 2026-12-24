"""The snowball for the village snowball fight: web/game-art/festival/snowball.png, four 10 x 10 frames side by side:
the ball (also the one held in a hand), then its burst in three frames (splat, flying apart, settled). snowfight.js
draws it at its own size beside the 40 px Muffles; its shadow on the snow is drawn by the code.

The frames are typed by hand below; this only lays them side by side into plans/snowball.txt.
"""
from pathlib import Path

PAL = {"O": "#2e222f", "w": "#ffffff", "s": "#c7dcd0", "z": "#9babb2"}
FRAMES = [
    [  # the ball
        "..........",
        "..........",
        "...OOOO...",
        "..OwwwsO..",
        "..OwwssO..",
        "..OwsszO..",
        "..OsszzO..",
        "...OOOO...",
        "..........",
        "..........",
    ],
    [  # the splat
        "..........",
        "..........",
        "....OO....",
        "..OOwwOO..",
        ".OwwwwwsO.",
        ".OwwwsszO.",
        "..OsszzO..",
        "...OOOO...",
        "..........",
        "..........",
    ],
    [  # flying apart
        "..........",
        ".w......w.",
        ".O..OO..O.",
        "...OwwO...",
        "..OwwssO..",
        "w.OsszzO.w",
        "O..OOOO..O",
        "..........",
        "..........",
        "..........",
    ],
    [  # settled
        "w........w",
        "O........O",
        "..........",
        "..........",
        "..........",
        "..........",
        "....OO....",
        ".s.OwsO.s.",
        ".O.OOOO.O.",
        "..........",
    ],
]

if __name__ == "__main__":
    for f in FRAMES:
        assert len(f) == 10 and all(len(r) == 10 for r in f), f
    rows = ["".join(f[y] for f in FRAMES) for y in range(10)]
    head = ["# The snowball and its burst, four 10x10 frames (planned by hand: game/art-src/festival/snowball.py)",
            "SIZE 40 10"] + [f"{k}={v}" for k, v in PAL.items()]
    out = Path(__file__).parent / "plans" / "snowball.txt"
    out.write_text("\n".join(head + rows) + "\n", encoding="utf-8", newline="\n")
    print(out, "written")
