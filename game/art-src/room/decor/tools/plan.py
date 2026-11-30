"""Read a hand plan (SIZE w h, k=#hex lines, grid rows): check it, preview it, or print draw_pixels batches.
python plan.py check <plan>            row lengths, unknown letters, colour count, outline-inside check
python plan.py preview <plan> <out.png> [scale]   on the room's floor colour and on grass
python plan.py pixels <plan> <out.json>  every non-'.' pixel as {x,y,color}
python plan.py png <plan> <out.png>      the plan as a 1x picture (for comparing with the Aseprite export)
"""
import json, sys
from PIL import Image


def load(path):
    pal, rows, size = {}, [], None
    for raw in open(path, encoding="utf-8"):
        line = raw.rstrip("\n").rstrip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("SIZE "):
            w, h = line.split()[1:3]; size = (int(w), int(h)); continue
        if len(line) >= 3 and line[1] == "=" and line[2] == "#" and len(line) <= 12:
            pal[line[0]] = line[2:]; continue
        rows.append(line)
    return size, pal, rows


def rgba(hx):
    hx = hx.lstrip("#")
    return tuple(int(hx[i:i + 2], 16) for i in range(0, len(hx), 2)) + ((255,) if len(hx) == 6 else ())


def image(path):
    size, pal, rows = load(path)
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    for y, r in enumerate(rows[: size[1]]):
        for x, ch in enumerate(r[: size[0]]):
            if ch != "." and ch in pal:
                im.putpixel((x, y), rgba(pal[ch]))
    return im


def check(path):
    size, pal, rows = load(path)
    ok = True
    if len(rows) != size[1]:
        print(f"rows: {len(rows)} (want {size[1]})"); ok = False
    for i, r in enumerate(rows):
        if len(r) != size[0]:
            print(f"row {i}: {len(r)} chars (want {size[0]})"); ok = False
        bad = {c for c in r if c != "." and c not in pal}
        if bad:
            print(f"row {i}: unknown {bad}"); ok = False
    cols = {c for r in rows for c in r if c not in ".S"}
    print(f"{path}: {size[0]}x{size[1]}, {len(cols)} colours used, ok={ok}")
    return ok


def preview(path, out, scale=4):
    im = image(path)
    w, h = im.size
    pad = 4
    bg = Image.new("RGBA", (w * 2 + pad * 3, h + pad * 2), (150, 101, 56, 255))
    for x in range(bg.width // 2, bg.width):
        for y in range(bg.height):
            bg.putpixel((x, y), (223, 200, 164, 255))
    bg.alpha_composite(im, (pad, pad)); bg.alpha_composite(im, (w + pad * 2, pad))
    bg.resize((bg.width * scale, bg.height * scale), Image.NEAREST).save(out)


def inner_outline(path, fill=None, rows_from=0, rows_to=9999):
    """List (or, given `fill`, replace) outline pixels with no transparent 4-neighbour: outline inside the shape."""
    lines = open(path, encoding="utf-8").read().split("\n")
    size, pal, rows = load(path)
    start = next(i for i, l in enumerate(lines) if l == rows[0])
    hits = []
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != "O" or not (rows_from <= y <= rows_to):
                continue
            nb = [rows[y + dy][x + dx] if 0 <= y + dy < len(rows) and 0 <= x + dx < len(r) else "." for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if "." not in nb and "S" not in nb:
                hits.append((x, y))
    if fill:
        for x, y in hits:
            r = list(lines[start + y]); r[x] = fill; lines[start + y] = "".join(r)
        open(path, "w", encoding="utf-8").write("\n".join(lines))
    print(len(hits), "outline pixels inside the shape", hits[:30])


def compare(path, png):
    a = image(path); b = Image.open(png).convert("RGBA")
    if a.size != b.size:
        print("size differs", a.size, b.size); return
    off = 0
    for y in range(a.height):
        for x in range(a.width):
            p, q = a.getpixel((x, y)), b.getpixel((x, y))
            if p[3] == 0 and q[3] == 0:
                continue
            if any(abs(p[i] - q[i]) > 2 for i in range(4)):
                off += 1
    print(f"{path}: {off} px off")


if __name__ == "__main__":
    cmd, p = sys.argv[1], sys.argv[2]
    if cmd == "check":
        check(p)
    elif cmd == "preview":
        preview(p, sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 4)
    elif cmd == "png":
        image(p).save(sys.argv[3])
    elif cmd == "inner":
        inner_outline(p, sys.argv[3] if len(sys.argv) > 3 else None, int(sys.argv[4]) if len(sys.argv) > 4 else 0, int(sys.argv[5]) if len(sys.argv) > 5 else 9999)
    elif cmd == "compare":
        compare(p, sys.argv[3])
    elif cmd == "pixels":
        size, pal, rows = load(p)
        px = [{"x": x, "y": y, "color": pal[ch]} for y, r in enumerate(rows) for x, ch in enumerate(r) if ch != "."]
        json.dump(px, open(sys.argv[3], "w"), separators=(",", ":"))
        print(len(px), "pixels")


def tiled(path, out, across=3, scale=3):
    im = image(path); w, h = im.size
    c = Image.new("RGBA", (w * across, h), (0, 0, 0, 255))
    for i in range(across):
        c.alpha_composite(im, (i * w, 0))
    c.resize((c.width * scale, c.height * scale), Image.NEAREST).save(out)
