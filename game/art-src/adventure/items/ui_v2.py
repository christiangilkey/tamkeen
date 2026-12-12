"""Adventure UI pieces from game/adventure-items-art-brief.md sections 7 and 8, drawn by the asset chat to
game/ART-STYLE.md: the tier frames (20 x 20 and 40 x 40) and the HUD icons.

Each picture is worked out here pixel by pixel and written to plans/<name>.txt, which the Aseprite drawing (through
the MCP) must match pixel for pixel. Resurrect 64 only; the one #2e222f outline round the outside.

A tier frame: a rounded square band (2 px at 20, 4 px at 40) round a transparent middle where the item icon sits.
The band is the tier's light colour on its top-left half and its dark colour on its bottom-right half, with the
outline round the outside only. Each tier then gets its small mark (the brief's "extra").

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/items/ui_v2.py
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from foes_v2 import R64  # noqa: E402

OUT = "#2e222f"
TIERS = {  # light, dark (the brief's table)
    "common": ("#c7dcd0", "#625565"),
    "uncommon": ("#1ebc73", "#165a4c"),
    "legendary": ("#f9c22b", "#9e4539"),
    "guardian": ("#d5e04b", "#676633"),
    "fog": ("#a884f3", "#905ea9"),
    "echo": ("#c32454", "#831c5d"),
    "relic": ("#30e1b9", "#0b5e65"),
    "unknown": ("#3e3546", "#2e222f"),
}
PICS = {}


def blank(n):
    return [[None] * n for _ in range(n)]


def rounded(n, r):
    """The outer shape: a rounded square of side n, corner radius r (a quarter circle cut at each corner)."""
    inside = set()
    for y in range(n):
        for x in range(n):
            cx = min(x, n - 1 - x)
            cy = min(y, n - 1 - y)
            if cx < r and cy < r:
                dx, dy = r - cx - 0.5, r - cy - 0.5
                if dx * dx + dy * dy > r * r:
                    continue
            inside.add((x, y))
    return inside


def tier_frame(tier, n):
    light, dark = TIERS[tier]
    b = n // 10                                   # band: 2 px at 20, 4 px at 40
    shape = rounded(n, 3 if n == 20 else 6)
    g = blank(n)
    band = {(x, y) for (x, y) in shape if not (b <= x < n - b and b <= y < n - b)}
    for (x, y) in band:
        g[y][x] = light if x + y < n - 1 else dark
    # the outline: band pixels on the outside of the shape
    for (x, y) in band:
        if any((x + dx, y + dy) not in shape for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            g[y][x] = OUT
    if n == 40:                                   # the big frame: a darker inner lip so the band reads as a bevel
        for (x, y) in band:
            if g[y][x] != OUT and (x in (b - 1, n - b) or y in (b - 1, n - b)) and b - 1 <= x <= n - b and b - 1 <= y <= n - b:
                g[y][x] = dark
        # a softer second tone on the lit half: the outer band row stays light, the middle row eases toward dark
    mark = MARKS.get(tier)
    if mark:
        mark(g, n, light, dark)
    return g


def put(g, x, y, c):
    if 0 <= y < len(g) and 0 <= x < len(g):
        g[y][x] = c


def legendary(g, n, light, dark):
    # a small gleam on the top-left corner
    if n == 20:
        for x, y in ((3, 1), (1, 3), (2, 2)):
            put(g, x, y, "#fbff86")
        put(g, 4, 1, "#ffffff")
    else:
        for x, y in ((6, 1), (7, 1), (1, 6), (1, 7), (2, 4), (3, 3), (4, 2), (5, 2), (2, 5)):
            put(g, x, y, "#fbff86")
        for x, y in ((8, 1), (1, 8), (3, 2), (2, 3)):
            put(g, x, y, "#ffffff")


def stamp(g, ox, oy, rows, key):
    """Lay a little hand-typed pattern on the frame: '.' leaves the pixel, ' ' clears it, other letters by key."""
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == ".":
                continue
            put(g, ox + x, oy + y, None if ch == " " else key[ch])


def guardian(g, n, light, dark):
    # a little crown badge at the middle of the top edge: three points, a gleam on each, hanging just inside
    key = dict(O=OUT, Y="#fbff86", L=light, D=dark)
    m = n // 2
    if n == 20:
        stamp(g, m - 4, 0, [" O OO O ", "OYOYYOYO", "OLLLLLLO", ".OOOOOO."], key)
    else:
        stamp(g, m - 6, 0, [" O   OO   O ", "OYO OYYO OYO", "OLLOLLLLOLLO", "OLLLLLLLLLLO", "ODDDDDDDDDDO",
                            ".OOOOOOOOOO."], key)


def fog(g, n, light, dark):
    # wisps of fog leaking out over the top-right corner (soft, no outline round them)
    if n == 20:
        pts = {(15, 0): "#a884f3", (16, 0): "#eaaded", (17, 1): "#a884f3", (18, 2): "#a884f3", (14, 1): "#eaaded",
               (19, 4): "#a884f3", (18, 5): "#eaaded"}
    else:
        pts = {}
        for x, y in ((29, 0), (30, 0), (31, 1), (32, 1), (28, 1), (33, 2), (34, 2), (35, 3), (36, 4), (37, 5),
                     (38, 7), (39, 8), (38, 9), (27, 2), (26, 2)):
            pts[(x, y)] = "#a884f3"
        for x, y in ((30, 1), (33, 1), (36, 3), (38, 6), (39, 9), (25, 1)):
            pts[(x, y)] = "#eaaded"
    for (x, y), c in pts.items():
        put(g, x, y, c)


def echo(g, n, light, dark):
    # a faint second edge, the band's bottom-right drawn again 1 px further in (the frame's echo)
    b = n // 10
    lo, hi = b, n - b - 1
    for i in range(lo + 2, hi + 1):
        put(g, i, hi, dark); put(g, hi, i, dark)


def relic(g, n, light, dark):
    # a small ring at the top, like the eyelet of a hanging tag (its hole shows what is behind)
    key = dict(O=OUT, H="#8ff8e2", L=light, D=dark)
    m = n // 2
    if n == 20:
        stamp(g, m - 3, 0, [".OOO.", "OHLDO", "OL DO", "OLDDO", ".OOO."], key)
    else:
        stamp(g, m - 3, 0, [".OOOO.", "OHLLDO", "OL  DO", "OL  DO", "OLDDDO", ".OOOO."], key)


def unknown(g, n, light, dark):
    # a little "?" in the middle in #625565
    q = "#625565"
    if n == 20:
        rows = [".qq.", "q..q", "...q", "..q.", ".q..", "....", ".q.."]
        ox, oy = 8, 6
    else:
        rows = ["..qqqq..", ".qqqqqq.", "qq....qq", "qq....qq", "......qq", ".....qq.", "....qq..", "...qq...",
                "...qq...", "........", "...qq...", "...qq..."]
        ox, oy = 16, 14
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == "q":
                put(g, ox + x, oy + y, q)


MARKS = dict(legendary=legendary, guardian=guardian, fog=fog, echo=echo, relic=relic, unknown=unknown)


def write_plan(name, grid, title):
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:] not in R64]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans").mkdir(exist_ok=True)
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


for t in TIERS:
    PICS[f"tier_{t}"] = tier_frame(t, 20)
    PICS[f"tier_{t}_big"] = tier_frame(t, 40)


def preview(path, names, scale=6):
    from PIL import Image
    cols = 4
    cell = 46
    rows_n = -(-len(names) // cols)
    im = Image.new("RGBA", (cols * cell * scale, rows_n * cell * scale), (58, 52, 70, 255))
    for k, nm in enumerate(names):
        g = PICS[nm]
        ox, oy = (k % cols) * cell + 2, (k // cols) * cell + 2
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c:
                    rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
                    for a in range(scale):
                        for b in range(scale):
                            im.putpixel(((ox + x) * scale + a, (oy + y) * scale + b), rgb)
    im.save(path)


if __name__ == "__main__":
    for nm, g in PICS.items():
        write_plan(nm, g, f"Adventure UI {nm} ({len(g)} px)")
    if len(sys.argv) > 1:
        preview(sys.argv[1], [n for n in PICS if n.startswith("tier_")])
