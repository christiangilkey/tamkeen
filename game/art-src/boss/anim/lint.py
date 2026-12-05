"""Check a sprite (PNG, or a hand plan .txt) against the owner's 2026-12-04 rules.
Usage: python lint.py FILE [--outline 2e222f] [--show]
- palette: every opaque pixel is one of Resurrect 64, fully opaque
- gaps: an opaque non-outline pixel touching transparency (or the edge) side-on = the outline is missing there
- doubles: an outline pixel with outline neighbours both side-on and above/below (an L) whose removal opens no gap
- clumps: a 2x2 block of outline colour
Prints x,y for each finding (plan coordinates = column,row from 0)."""
import sys
from PIL import Image

R64 = set("""2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831
ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954
4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a
547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6
8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454
f04f78 f68181 fca790 fdcbb0""".split())


def load(path):
    if path.endswith(".txt"):
        pal, rows = {}, []
        for l in open(path, encoding="utf-8").read().splitlines():
            if l.startswith("#") or not l.strip() or l.startswith("SIZE"):
                continue
            if len(l) >= 3 and l[1] == "=" and l[2] == "#" and not rows:
                pal[l[0]] = l[3:].lower(); continue
            rows.append(l)
        w, h = max(map(len, rows)), len(rows)
        return w, h, {(x, y): (pal[c], 255) for y, r in enumerate(rows) for x, c in enumerate(r) if c in pal}
    im = Image.open(path).convert("RGBA")
    px = {}
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]:
                px[(x, y)] = ("%02x%02x%02x" % p[:3], p[3])
    return im.width, im.height, px


def main():
    path = sys.argv[1]
    ol = sys.argv[sys.argv.index("--outline") + 1] if "--outline" in sys.argv else "2e222f"
    w, h, px = load(path)
    off = [(k, v) for k, v in px.items() if v[0] not in R64 or v[1] != 255]
    is_o = lambda p: p in px and px[p][0] == ol
    opaque = lambda p: p in px
    side = ((1, 0), (-1, 0), (0, 1), (0, -1))
    gaps = [p for p in px if not is_o(p) and any(not opaque((p[0] + dx, p[1] + dy)) for dx, dy in side)]
    doubles = []
    for p in px:
        if not is_o(p):
            continue
        x, y = p
        hs = [dx for dx in (1, -1) if is_o((x + dx, y))]
        vs = [dy for dy in (1, -1) if is_o((x, y + dy))]
        if not hs or not vs:
            continue
        # would removing p leave an inside pixel touching the outside side-on?
        if any(opaque(q) and not is_o(q) for q in ((x + dx, y + dy) for dx, dy in side)):
            continue
        # only outer-edge corners (p touches transparency)
        if not any(not opaque((x + dx, y + dy)) for dx, dy in side):
            continue
        doubles.append(p)
    clumps = [(x, y) for (x, y) in px if all(is_o((x + a, y + b)) for a in (0, 1) for b in (0, 1))]
    cols = len({v[0] for v in px.values()})
    print(f"{path.split('/')[-1].split(chr(92))[-1]}: {w}x{h}, {cols} colours, {len(off)} pixels off palette "
          f"({len({v[0] for _, v in off})} colours off palette), {len(gaps)} outline gaps, {len(doubles)} doubles, {len(clumps)} clumps")
    if "--show" in sys.argv:
        for name, lst in (("off", [k for k, _ in off]), ("gap", gaps), ("double", doubles), ("clump", clumps)):
            if lst:
                print(f"  {name}: " + " ".join(f"{x},{y}" for x, y in sorted(lst, key=lambda p: (p[1], p[0]))[:80]))


main()
