"""Archive foes (index_mites, shelf_golem, collector_jar): turns a hand-typed layered plan into the flat pixel plan.

A layered plan (<id>_<frame>.src.txt) is typed by hand: every character is one pixel of one fixed colour (KEY below),
in parts placed at an x, y; later parts lie over earlier ones ('.' leaves what is under it, '_' clears it). This
script only places those typed pixels, rings the outside with the one outline colour (#2e222f, 4 neighbours, so the
line has no doubled corners), checks the result is Resurrect 64, and writes plans/<id>/<id>_<frame>.txt (SIZE,
letter=#colour, rows), which the Aseprite drawing must match pixel for pixel. It never shades or invents pixels.

Run: python layers.py <src.txt> <flat plan out.txt> [preview.png]
"""
import sys

OUT = "#2e222f"
KEY = {
    "o": "2e222f",
    "A": "45293f", "B": "7a3045", "C": "9e4539", "D": "cd683d", "E": "e6904e", "F": "fbb954",      # wood
    "k": "3e3546", "K": "625565", "p": "966c6c", "P": "ab947a", "Q": "fdcbb0", "f": "fca790",      # parchment
    "g": "694f62", "G": "7f708a", "h": "9babb2", "H": "c7dcd0", "X": "ffffff",                      # glass
    "v": "6b3e75", "w": "905ea9", "W": "a884f3", "e": "eaaded",                                    # violet
    "n": "323353", "N": "484a77", "b": "4d65b4", "c": "4d9be6", "s": "8fd3ff",                      # ink, blue
    "m": "6e2727", "M": "b33831", "R": "ea4f36", "O": "f57d4a",                                    # wax red
    "y": "f79617", "Y": "f9c22b",                                                                  # brass, gold
    "t": "0b8a8f", "T": "0eaf9b", "u": "30e1b9", "U": "8ff8e2",                                    # teal
    "l": "239063", "L": "1ebc73",
    "1": "4c3e24", "2": "676633", "3": "966c6c", "4": "ab947a", "5": "fdcbb0",                    # the golem's brown wood
    # the same colours with no outline put round them (a claw tip, a mote of light)
    "!": "c7dcd0", "|": "9babb2", "^": "4d65b4", "~": "484a77", ":": "a884f3", ";": "eaaded", "$": "f9c22b", "'": "fdcbb0",
}
NORING = set("o!|^~:;$'")
R64 = set("""2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334
e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73
91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff
45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0""".split())
assert all(v in R64 for v in KEY.values())


def load(path):
    W = H = 0
    grid = None
    part = None
    title = ""
    for raw in open(path, encoding="utf-8").read().split("\n"):
        line = raw.rstrip()
        if not line:
            continue
        if line.startswith("#"):
            title = title or line[1:].strip()
            continue
        if line.startswith("SIZE"):
            W, H = map(int, line.split()[1:3])
            grid = [["."] * W for _ in range(H)]
        elif line.startswith("PART"):
            _, name, x, y = line.split()
            part = [name, int(x), int(y), 0]
        elif line == "END":
            part = None
        else:
            assert part, ("row outside a part", line)
            name, px, py, n = part
            for i, ch in enumerate(line):
                if ch == ".":
                    continue
                x, y = px + i, py + n
                assert 0 <= x < W and 0 <= y < H, (name, x, y)
                assert ch == "_" or ch in KEY, (name, ch)
                grid[y][x] = "." if ch == "_" else ch
            part[3] += 1
    ring = [(x, y) for y in range(H) for x in range(W) if grid[y][x] == "." and any(
        0 <= x + dx < W and 0 <= y + dy < H and grid[y + dy][x + dx] != "." and grid[y + dy][x + dx] not in NORING
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        grid[y][x] = "o"
    return title, [[("#" + KEY[c]) if c != "." else None for c in r] for r in grid]


def write_plan(path, title, grid):
    colours = sorted({c for r in grid for c in r if c})
    assert all(c[1:] in R64 for c in colours)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    open(path, "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
    return len(colours)


def read_plan(path):
    pal, rows = {}, []
    for line in open(path, encoding="utf-8").read().split("\n"):
        if not line or line.startswith("#") or line.startswith("SIZE"):
            continue
        if len(line) > 2 and line[1] == "=" and line[2] == "#":
            pal[line[0]] = line[2:]
        else:
            rows.append([pal.get(c) for c in line])
    return rows


if __name__ == "__main__":
    title, grid = load(sys.argv[1])
    n = write_plan(sys.argv[2], title, grid)
    rows = [r for r in grid if any(r)]
    bottom = max(y for y, r in enumerate(grid) if any(r))
    print(sys.argv[2], f"{len(grid[0])}x{len(grid)}", n, "colours, lowest row", bottom)
    if len(sys.argv) > 3:
        from PIL import Image
        im = Image.new("RGBA", (len(grid[0]), len(grid)), (0, 0, 0, 0))
        for y, r in enumerate(grid):
            for x, c in enumerate(r):
                if c:
                    im.putpixel((x, y), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
        im.save(sys.argv[3])
