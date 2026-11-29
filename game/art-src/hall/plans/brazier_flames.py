"""The brazier's fire, moving (the owner, 2026-11-29: "the flames in this room should be animated"). The championship
hall's two braziers and every brazier in a battle's dungeon or fortress use this one picture
(web/game-art/battle/terrain/prop_brazier.png), so all of them flicker.

A strip of 4 frames, each the brazier as it was (16 x 32: the iron bowl and its legs, untouched from props_more.py),
with its fire redrawn by hand in each frame, in the fire's own ramp (#5a1410 at the edge, then #c8420e, #f07a18,
#ffb83a, #ffe88a, the white-hot #fffbe6 at the heart); no outline round a flame, as before. The fire's root in the bowl
stays put while its tongues sway: frame 1 as it was, frame 2 leaning right, frame 3 tall and leaning left with a
small tongue breaking off on the right, frame 4 low and wide in two tongues. Two embers rise through the loop
(one a frame higher each time, then gone), a third flickers once. The game shows each frame for 140 ms (the wall
torches' pace), and holds frame 1 with "reduce motion".

Every pixel is placed here by hand. Writes brazier.txt, the plan the Aseprite drawing
(game/art-src/hall/brazier.aseprite, 4 frames) follows exactly.
    .venv/Scripts/python game/art-src/hall/plans/brazier_flames.py
"""
from pathlib import Path

W, H, FRAMES = 16, 32, 4
PAL = {
    "K": "#ffb83a", "a": "#5a1410", "b": "#f07a18", "c": "#c8420e", "d": "#ffe88a", "e": "#fffbe6",  # the fire
    "f": "#120c18", "g": "#565666", "h": "#1e1819", "i": "#bcbec6", "j": "#e4e6ea", "k": "#9496a2",  # the iron
    "l": "#3e3e4e", "m": "#2a2a38", "n": "#727282", "o": "#1a1a26", "p": "#0e0e16",
    "q": "#140a266e",  # its ground shadow
}

# the bowl and the legs (rows 13-31), as props_more.py drew them; the same in every frame
IRON = [
    ".fgbbdeeeedbhgf.",
    ".fibcbbhhbKKbgf.",
    ".fjjikkkkkgglmf.",
    ".fiiiiikknglmof.",
    ".fnninggnmmnppf.",
    ".fkikkknnglmopf.",
    "..fkkknnglmopf..",
    "...fkkngglopf...",
    "....fnnglopf....",
    "...fnffklfflf...",
    "...fnffklfflf...",
    "...fnffklfflf...",
    "..fggggklllllf..",
    "..fnfffklffflf..",
    "..fnf.fklf.flf..",
    ".fnf..fklf.flf..",
    ".fnfqqfklfqqflf.",
    "fgnfqfkkllfqflmf",
    ".ff..qffffqqqff.",
]

# the fire, rows 0-12 of each frame
FIRE = [
    [  # 1: as it was (a tall tongue, its tip at 8, 1; embers at 11, 0 and 13, 1 and 3, 3)
        "...........K....",
        "........a....b..",
        ".......aba......",
        "...K..acbca.....",
        "......abbca.....",
        ".....acbKcca....",
        "...aaabKKbbca...",
        "..acbcbKKbbba...",
        "...abbKdKbKKca..",
        "...abKKddbKKca..",
        "...abdKddKdKca..",
        "...abddedKdKca..",
        "..fabddeeddbca..",
    ],
    [  # 2: leaning right, its tip at 10, 0, a little tongue curling up on the left; the left ember higher and dimmer
        "..........a.....",
        "..b......aba....",
        "........acba....",
        ".......acbba....",
        "......acbKbca...",
        "...a..abKKbbca..",
        "...acaabKKKbca..",
        "...abcbKKdKbba..",
        "...abbKddKKKca..",
        "...abKddddKKca..",
        "...abKdeddKdca..",
        "...abddedKdKca..",
        "..fabddeeddbca..",
    ],
    [  # 3: tall and leaning left, its tip at 6, 0; a small tongue breaking off on the right; a new ember at 12, 4
        "......a.........",
        ".....aba........",
        ".....acba.......",
        "....acbbca......",
        "....abKbca..K...",
        "...acbKKbca.....",
        "...abKKKbbca.a..",
        "..abKKdKbbcaca..",
        "...abKddKbKbca..",
        "...abKddKKKKca..",
        "...abdKddKdKca..",
        "...abddedKdKca..",
        "..fabddeeddbca..",
    ],
    [  # 4: low and wide, two tongues (tips at 6, 2 and 10, 3); the right ember rising (13, 2), the left one starting
        "................",
        "................",
        "......a......K..",
        ".....aba..a.....",
        ".....acba.aca...",
        "....Kacbbacbca..",
        "....acbKbbKbca..",
        "...acbKKdKKbca..",
        "...abKKddKKKca..",
        "...abKddddKKca..",
        "...abKdeddKdca..",
        "...abddedKdKca..",
        "..fabddeeddbca..",
    ],
]


def plan():
    """The strip, 64 x 32: the frames side by side."""
    frames = []
    for fire in FIRE:
        rows = fire + IRON
        assert len(rows) == H and all(len(r) == W for r in rows), [len(r) for r in rows]
        assert all(c == "." or c in PAL for r in rows for c in r)
        frames.append(rows)
    return ["".join(f[y] for f in frames) for y in range(H)]


if __name__ == "__main__":
    rows = plan()
    used = {c for r in rows for c in r if c != "."}
    head = ["# The brazier's 4 frames, plan (placed by hand: game/art-src/hall/plans/brazier_flames.py)", f"SIZE {W * FRAMES} {H}"]
    head += [f"{k}={v}" for k, v in PAL.items() if k in used]
    out = Path(__file__).resolve().parent / "brazier.txt"
    out.write_bytes(("\n".join(head + rows) + "\n").encode("utf-8"))
    print(out)
    print("\n".join(f"{i:02d} {r}" for i, r in enumerate(rows[:14])))
