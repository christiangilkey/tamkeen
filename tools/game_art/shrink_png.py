"""Make PNGs smaller without changing a single pixel: python tools/game_art/shrink_png.py --since <commit> [--write]

Only pictures that are new or changed since <commit> (the live build): one that players already keep a copy of would only be
fetched again, and the old art is pinned by its bytes (palette_gate.py). Each picture is written with the fewest bits its colours
need (1, 2, 4 or 8 bit palette, else as it was) and the best of zlib's ways to pack it, then read back: unless every pixel is
the same, also under full transparency, it stays as it was. So does a picture that carries a colour profile or a gamma."""
import argparse, io, struct, subprocess, sys, zlib
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = "web/game-art/"
GATE = ROOT / "game" / "art-gate"


def pinned():
    """The pictures palette_gate.py knows by their bytes: they stay as they are."""
    lines = [l for f in ("old-art.txt", "original-ground.txt", "kept-grounds.txt") for l in (GATE / f).read_text(encoding="utf-8").splitlines()]
    return {ART + w for l in lines if not l.startswith("#") for w in l.split() if w.endswith(".png")}


def chunks(raw):
    at = 8
    while at < len(raw):
        n = struct.unpack(">I", raw[at:at + 4])[0]
        yield raw[at + 4:at + 8], raw[at + 8:at + 8 + n]
        at += 12 + n


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def filters(rows, bpp):
    """The rows as PNG filters them: none at all, one filter throughout, and for each row the one with the smallest sum."""
    n = len(rows[0]) if rows else 0
    made = [[], [], [], [], []]
    was = bytes(n)
    for row in rows:
        left = bytes(bpp) + row[:-bpp] if n > bpp else bytes(n)
        ul = bytes(bpp) + was[:-bpp] if n > bpp else bytes(n)
        made[0].append(row)
        made[1].append(bytes((a - b) & 255 for a, b in zip(row, left)))
        made[2].append(bytes((a - b) & 255 for a, b in zip(row, was)))
        made[3].append(bytes((a - ((b + c) >> 1)) & 255 for a, b, c in zip(row, left, was)))
        out = bytearray()
        for a, b, c, d in zip(row, left, was, ul):
            p = b + c - d; pa, pb, pc = abs(p - b), abs(p - c), abs(p - d)
            out.append((a - (b if pa <= pb and pa <= pc else c if pb <= pc else d)) & 255)
        made[4].append(bytes(out)); was = row
    for f in range(5):
        yield b"".join(bytes([f]) + r for r in made[f])
    cost = lambda r: sum(v if v < 128 else 256 - v for v in r)
    yield b"".join(min((cost(made[f][y]), bytes([f]) + made[f][y]) for f in range(5))[1] for y in range(len(rows)))


def pack(data):
    best = None
    for strategy in (zlib.Z_DEFAULT_STRATEGY, zlib.Z_FILTERED, zlib.Z_RLE):
        for mem in (8, 9):
            c = zlib.compressobj(9, zlib.DEFLATED, 15, mem, strategy); z = c.compress(data) + c.flush()
            if best is None or len(z) < len(best): best = z
    return best


def png(w, h, depth, kind, extra, rows, bpp):
    ihdr = struct.pack(">IIBBBBB", w, h, depth, kind, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + extra + chunk(b"IDAT", min((pack(d) for d in filters(rows, bpp)), key=len)) + chunk(b"IEND", b"")


def smaller(raw):
    """The picture in fewer bytes, or None."""
    if any(k in (b"iCCP", b"gAMA", b"cHRM", b"acTL", b"cICP") for k, _ in chunks(raw)): return None
    im = Image.open(io.BytesIO(raw)); im.load()
    if im.mode not in ("P", "RGB", "RGBA", "L", "LA", "1"): return None
    rgba = im.convert("RGBA"); w, h = rgba.size; px = rgba.tobytes(); tries = []
    cols = rgba.getcolors(256)
    if cols:
        by = {}
        order = [c for _, c in sorted(cols, key=lambda q: -q[0])]
        for order in (sorted(order, key=lambda c: c[3] == 255), sorted(order, key=lambda c: (c[3] == 255, sum(c[:3])))):  # (the see-through ones first: a short tRNS)
            by = {bytes(c): i for i, c in enumerate(order)}; depth = next(d for d in (1, 2, 4, 8) if len(order) <= 1 << d)
            idx = bytes(by[px[i:i + 4]] for i in range(0, len(px), 4)); rows = []
            for y in range(h):
                r = idx[y * w:(y + 1) * w]
                if depth < 8:
                    per = 8 // depth; r += bytes(-w % per)
                    r = bytes(sum(r[x + k] << (8 - depth * (k + 1)) for k in range(per)) for x in range(0, len(r), per))
                rows.append(r)
            alpha = bytes(c[3] for c in order if c[3] < 255)
            tries.append(png(w, h, depth, 3, chunk(b"PLTE", b"".join(bytes(c[:3]) for c in order)) + (chunk(b"tRNS", alpha) if alpha else b""), rows, 1))
    else:
        solid = rgba.getextrema()[3][0] == 255; body = rgba.convert("RGB").tobytes() if solid else px; n = 3 if solid else 4
        tries.append(png(w, h, 8, 2 if solid else 6, b"", [body[y * w * n:(y + 1) * w * n] for y in range(h)], n))
    best = min(tries, key=len)
    if len(best) >= len(raw): return None
    back = Image.open(io.BytesIO(best)); back.load()
    return best if back.size == (w, h) and back.convert("RGBA").tobytes() == px else None


def job(p):
    raw = (ROOT / p).read_bytes()
    return p, len(raw), smaller(raw)


def main():
    a = argparse.ArgumentParser(); a.add_argument("--since", required=True); a.add_argument("--write", action="store_true"); a = a.parse_args()
    git = lambda *q: subprocess.run(["git", "-C", str(ROOT), *q], capture_output=True, text=True, check=True).stdout.splitlines()
    stay = pinned()
    todo = [p for p in git("diff", "--name-only", "--no-renames", "--diff-filter=AM", a.since, "--", ART) if p.endswith(".png") and p not in stay]
    was = now = n = 0
    with ProcessPoolExecutor(3) as pool:
        for p, size, best in pool.map(job, todo, chunksize=8):
            was += size; now += len(best) if best else size
            if best:
                n += 1
                if a.write: (ROOT / p).write_bytes(best)
    print(f"{len(todo)} pictures since {a.since}: {n} smaller, {was / 1e6:.2f} MB -> {now / 1e6:.2f} MB")


if __name__ == "__main__": sys.exit(main())
