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


# ================================================================ 8. The HUD icons
def outlined(g):
    """The one #2e222f outline round the outside of whatever is drawn."""
    H, W = len(g), len(g[0])
    ring = [(x, y) for y in range(H) for x in range(W) if not g[y][x] and any(
        0 <= x + dx < W and 0 <= y + dy < H and g[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        g[y][x] = OUT
    return g


def from_rows(rows, key):
    return [[key[ch] if ch != "." else None for ch in r] for r in rows]


def hud_letter():
    """The loose-letter counter, 12 x 12: the Muffle eye glyph of letters.png drawn a size up (a ring and a pupil, one
    stroke a pixel wide, dark between), violet with a pale glint at the top left and its shade at the bottom right."""
    g = [[None] * 12 for _ in range(12)]
    for y in range(11):
        for x in range(11):
            d = ((x - 5) ** 2 + (y - 5) ** 2) ** 0.5
            lit = (x - 5) + (y - 5)                # < 0 toward the light, > 0 away from it
            if 3.6 <= d < 4.6:
                g[y][x] = "#905ea9" if lit >= 3 else "#a884f3"
            elif abs(x - 5) + abs(y - 5) == 1:         # the pupil: a small diamond, dark in the middle
                g[y][x] = "#905ea9" if lit > 0 else "#a884f3"
            elif d < 4.6:
                g[y][x] = OUT                     # the dark between the strokes, as in letters.png
    g[2][3] = g[3][2] = "#eaaded"                  # glint on the ring
    g[4][5] = "#eaaded"                            # and on the pupil
    return outlined(g)


FOG_LEVEL = [9, 8, 7, 6, 5, 3, 0]                  # the top fog row in each of the 7 fog steps (Mist ... The Forgetting)


def hud_fog_clock(step):
    """The fog clock, 12 x 12, one frame per fog step: a brass-rimmed round face filling with violet fog from the
    bottom. Mist is a thin wisp along the bottom; the fog darkens as it rises; at The Forgetting it is full, dark and
    the hands are gone."""
    g = [[None] * 12 for _ in range(12)]
    top = FOG_LEVEL[step]
    body, surf = (("#905ea9", "#a884f3") if step < 4 else ("#6b3e75", "#905ea9") if step < 6
                  else ("#45293f", "#6b3e75"))
    for y in range(12):
        for x in range(12):
            d = ((x + 0.5 - 6) ** 2 + (y + 0.5 - 6) ** 2) ** 0.5
            lit = (x - 5.5) + (y - 5.5)
            if 3.9 <= d < 5.0:                     # the brass rim
                g[y][x] = "#fbb954" if lit < -3 else "#e6904e" if lit > 3 else "#f9c22b"
            elif d < 3.9:                          # the face
                g[y][x] = "#9babb2" if lit > 3 else "#c7dcd0"
    face = [(x, y) for y in range(12) for x in range(12) if g[y][x] in ("#c7dcd0", "#9babb2")]
    for x, y in face:
        wave = (x + step) % 3 == 0                 # the fog's top edge laps up a pixel here and there
        if step == 0:
            if y == 9 and x % 4 != 1 or y == 8 and x in (4, 5):
                g[y][x] = surf if y == 8 or x % 4 == 0 else body
        elif y > top or y == top and not wave:
            g[y][x] = surf if y == top or (y == top + 1 and wave) else body
        elif y == top - 1 and wave and step < 6:
            g[y][x] = surf
    if step == 6:                                  # The Forgetting: a few slow swirls in the dark
        for x, y in ((4, 4), (5, 4), (7, 6), (8, 6), (3, 7), (6, 8)):
            if (x, y) in face:
                g[y][x] = "#905ea9"
    if step < 6:                                   # the hands, over the fog: a long one to the top right, a short one left
        for x, y in ((5, 6), (6, 5), (7, 4), (8, 3), (4, 6), (3, 6)):
            g[y][x] = OUT
    return outlined(g)


BOOK = ["................",
        "...SLLLLLLLLL...",
        "..SSLWWCCCCCCD..",
        "..YYLWCCCCCCCD..",
        "..SSLCCCYYCCCD..",
        "..SSLCCYEVyCCD..",
        "..SSLCCCyyCCCD..",
        "..SSLCCCCCCCCD..",
        "..SSLCCCCCCCCD..",
        "..YYDDDDDDDDDD..",
        "..SSPPPPPPPPPP..",
        "..SSppppppRRpp..",
        "...SDDDDDDRrDD..",
        "..........Rr....",
        "..........R.....",
        "................"]
BOOK_KEY = dict(S="#7a3045", L="#cd683d", W="#fdcbb0", C="#9e4539", D="#6e2727", Y="#f9c22b", y="#e6904e",
                E="#eaaded", V="#a884f3", P="#c7dcd0", p="#9babb2", R="#e83b3b", r="#ae2334")


def hud_book():
    """The Item book button, 16 x 16: a small bound book, leather cover with a gold-set violet gem, gold bands on the
    spine, the page edges below and a red ribbon marker hanging out, a glint on the cover's top left."""
    return outlined(from_rows(BOOK, BOOK_KEY))


HUD = {"letter": hud_letter(), "book": hud_book()}
HUD["fog_clock"] = [sum((hud_fog_clock(s)[y] for s in range(7)), []) for y in range(12)]   # a strip of 7 frames
PICS.update(HUD)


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
