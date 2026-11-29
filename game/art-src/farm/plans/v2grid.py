"""The farm's buildings redrawn by hand to game/ART-STYLE.md (the owner, 2026-11-29: "some of the buildings in our farms
sprites need to be redone according to the art guide"). Each <name>_v2.py places hand-typed pixel grids (every pixel
chosen; nothing random, nothing computed) and writes <name>_v2.txt, the plan that is drawn into Aseprite through the
MCP (draw_pixels), saved as game/art-src/farm/<name>.aseprite and exported to web/game-art/farm/<name>.png (the owner
approved all 13 on 2026-11-29). Letters: '.' clear; a letter whose colour has an alpha below ff goes on the "ground
shadow" layer under the object.
"""
from pathlib import Path

OUTLINE = "#120c18"
SHADOW = "#140a266e"


class Grid:
    def __init__(self, w, h, pal):
        self.w, self.h, self.pal = w, h, dict(pal)
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h and ch not in ". ":
            self.g[y][x] = ch

    def rows(self, x0, y0, art):
        """Places a hand-typed part with its top left at (x0, y0); '.' and ' ' leave what is under it."""
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                self.put(x0 + i, y0 + j, ch)

    def write(self, name, where=None):
        used = sorted({c for r in self.g for c in r} - {"."})
        missing = [c for c in used if c not in self.pal]
        assert not missing, f"no colour for {missing}"
        home = f"game/art-src/{Path(where).parent.name}/plans" if where else "game/art-src/farm/plans"
        lines = [f"# {name} (planned by hand in {home})", f"SIZE {self.w} {self.h}"]
        lines += [f"{k}={self.pal[k]}" for k in used]
        lines += ["".join(r) for r in self.g]
        (Path(where) / f"{name}.txt" if where else Path(__file__).with_name(f"{name}.txt")).write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
        print("wrote", name, self.w, "x", self.h, len(used), "letters")


def _check(rows_fn):
    def rows(self, x0, y0, art):
        for j, row in enumerate(art):
            assert x0 + len(row) <= self.w and y0 + j < self.h, f"part row {j} at ({x0},{y0}) is {len(row)} wide: off the {self.w} x {self.h} grid"
        rows_fn(self, x0, y0, art)
    return rows


Grid.rows = _check(Grid.rows)
