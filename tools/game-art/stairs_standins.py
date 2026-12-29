"""STAND-INS for the walked stairs of the CAVES, the mines and the grotto (prototype walk_stairs; the library's and the
dungeon's are drawn: map-art-rest/FINAL/walk-stairs): cuts and joins the pieces the game tiles together from the
approved pictures <area>_stairs_up.png, at their own pixel size and with the 68 colours only. The pixel artist's real pieces
replace the files one by one (same names, same sizes; the list: advstairs-draw.js's head comment).

    python tools/game-art/stairs_standins.py <folder with the approved pictures> web/game-art/adventure/stairs
"""
import sys
from pathlib import Path
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
C = {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) + (255,) for k, v in dict(
    a="2e222f", b="6e2727", c="966c6c", d="855341", e="d4ac6a", f="f9c22b", g="fbff86", h="b33831", i="ea4f36", j="f79617", k="45293f",
    l="ab947a", m="ffffff", n="3e3546", o="625565", p="7f708a", q="9babb2", r="c7dcd0", s="323353", t="484a77", u="9e4539", v="cd683d",
    w="fbb954", x="694f62").items()}
C["."] = (0, 0, 0, 0)


def pic(rows):
    im = Image.new("RGBA", (len(rows[0]), len(rows)))
    for y, r in enumerate(rows):
        assert len(r) == len(rows[0]), (y, len(r), len(rows[0]))
        for x, ch in enumerate(r):
            im.putpixel((x, y), C[ch])
    return im


def three(ends, middle):
    """Rows of a piece in three parts: 16 px left end, 16 px middle, the left end turned round."""
    return pic([e + m * 16 + e[::-1] if len(m) == 1 else e + m + e[::-1] for e, m in zip(ends, middle)])


def sides(area, west, east, rail_w, rail_e, n=10):
    pic([west] * n).save(OUT / f"{area}_side_w.png")
    pic([east] * n).save(OUT / f"{area}_side_e.png")
    pic([rail_w] * 16).save(OUT / f"{area}_rail_w.png")
    pic([rail_e] * 16).save(OUT / f"{area}_rail_e.png")


def front(area, top, bars, foot):
    pic([r * 3 for r in [ch * 16 for ch in top] + bars + [ch * 16 for ch in foot]]).save(OUT / f"{area}_front.png")


def doorway(area, src, box, jamb, cut, key=None, top=16, rows=(14, 3)):
    """The picture's own arch: `box` in it, its sides (`jamb` px wide) lengthened to 52 rows, its top widened; see-through."""
    A = src.crop(box)
    w, h = A.size
    tall = Image.new("RGBA", (w, 52))
    tall.paste(A.crop((0, 0, w, top)), (0, 0))
    for y in range(top, 52):
        r = rows[0] + (y - top) % rows[1]
        tall.paste(A.crop((0, r, w, r + 1)), (0, y))
    arch = Image.new("RGBA", (80, 52))
    arch.paste(tall.crop((0, 0, cut, 52)), (8 - jamb, 0))
    arch.paste(tall.crop((w - cut, 0, w, 52)), (72 + jamb - cut, 0))
    for x in range(8 - jamb + cut, 72 + jamb - cut):
        arch.paste(tall.crop((cut - 1, 0, cut, 52)), (x, 0))
    for y in range(6, 52):  # (open: the dark between the jambs)
        xs = [x for x in range(8, 72) if arch.getpixel((x, y))[:3] == C["a"][:3]]
        if len(xs) > 30:
            for x in xs:
                if xs[0] <= x <= xs[-1]:
                    arch.putpixel((x, y), (0, 0, 0, 0))
    if key:
        im, at = key
        arch.paste(im, at, im)
    arch.save(OUT / f"{area}_arch.png")


def glow(area, tones):
    """The warm light inside a doorway: brightest at the top step, dark at the top. Flat bands, a checkered line between,
    and the edges of three more steps going on up."""
    im = Image.new("RGBA", (64, 42))
    for y in range(42):
        for x in range(64):
            v = max(0.0, 1 - (41 - y) / 38 - 0.3 * ((x - 31.5) / 32) ** 2) * len(tones)
            k = int(v)
            if v - k > 0.72 and (x + y) % 2 == 0:
                k += 1
            if y in (35, 28, 22) and abs(x - 31.5) < 30 - (41 - y) * 0.4:
                k = max(0, min(len(tones) - 1, k) - 1)
            im.putpixel((x, y), C[tones[min(len(tones) - 1, k)]])
    im.save(OUT / f"{area}_glow.png")


def posts(area, src, w, e, y0):
    for name, x in (("post_w", w), ("post_e", e)):
        src.crop((x, y0, x + 6, y0 + 20)).save(OUT / f"{area}_{name}.png")


def cave(area, S, frame):
    """The caves: steps of blue rock. The mines have a timber frame, the grotto (`frame` False) a rim of rock."""
    rock = "spptttssaa"
    left = ["a" + "".join("a" if y > 7 else "s" if x < 2 else rock[y] for x in range(15)) for y in range(10)]
    mids = dict(a=["s" * 3 + "t" * 13, "p" * 16, "p" * 7 + "t" * 9, "t" * 16, "t" * 16, "t" * 9 + "s" * 7, "s" * 16, "s" * 5 + "a" * 3 + "s" * 8, "a" * 16, "a" * 16])
    mids["b"] = [r[:9] + ("a" if 1 < y < 7 else r[9]) + r[10:] if y % 2 else r[:10] + ("a" if 1 < y < 7 else r[10]) + r[11:] for y, r in enumerate(mids["a"])]
    mids["c"] = [r[:4] + ("sssss" if y in (3, 4) else r[4:9]) + r[9:] for y, r in enumerate(mids["a"])]
    down = {"p": "tsaa", "t": "tsss", "s": "ssaa", "a": "aaaa"}
    for v, m in mids.items():
        three(left, m).save(OUT / f"{area}_step_{v}.png")
    three([r.replace("t", "p") for r in left], [r.replace("p", "c").replace("t", "p") for r in mids["a"]]).save(OUT / f"{area}_step_lit.png")
    for n, v in enumerate("abca"):  # (into the dark, tone by tone)
        dark = str.maketrans({k: q[n] for k, q in down.items()})
        three([r.translate(dark) for r in left], [r.translate(dark) for r in mids[v]]).save(OUT / f"{area}_step_d{n + 1}.png")
    pic([("tts" * 5 + "s") + ("ssa" * 5 + "a") + ("a" * 7 + "ss" + "a" * 7 if y > 13 else "a" * 16) for y in range(16)]).save(OUT / f"{area}_shaft.png")
    lamp = Image.new("RGBA", (48, 20))  # (the mines: a hanging lantern; the grotto: a glowing crystal)
    for k in range(4):
        body = [".....aa.....", "....addaa...", "...adddda...", "...ajffja...", "...affwfa..." if k % 2 else "...afwwfa...", "...affffa...", "...ajffja...", "...adddda...", "....aaaa...."] if frame else [
            ".....aa.....", "....arra....", "...arrqa....", "...arqqaa...", "..aqrqqqa..." if k % 2 else "..arrqqqa...", "..aqqqpqa...", "..aqqpppa...", "..appptpa...", "...aaaaaa..."]
        lamp.paste(pic(body), (k * 12, 6))
    lamp.save(OUT / f"{area}_lamp_w.png"), lamp.save(OUT / f"{area}_lamp_e.png")
    three([("." * 4 + "a" * 12 if y in (0, 8) else ".." + "a" * 2 + ("t" if y < 6 else "s") * 12) for y in range(9)],
          ["a" * 16, "t" * 16, "t" * 6 + "p" * 4 + "t" * 6] + ["t" * 16] * 3 + ["s" * 16] * 2 + ["a" * 16]).save(OUT / f"{area}_mat.png")
    if frame:
        sides(area, "....asstaeddacsa", "ascaeddatssa....", "......aeddacdbaa", "aabdcaedda......")
        posts(area, S, 7, 43, 38)
        front(area, "aedda.", ["..ada.....ada..."] * 9, "attssa"[1:])
        doorway(area, S, (11, 5, 44, 33), 5, 12, (S.crop((32, 10, 38, 18)), (55, 8)), top=9, rows=(15, 5))
    else:
        sides(area, "...asttptssttssa", "assttsstpttsa...", "....asttpttssaaa", "aaassttpttsa....")
        im = pic([".aaaa.", "appppa", "aptttta"[:6], "atttsa", "atttsa", "attssa"] + ["atttsa", "attssa"] * 6 + ["asssaa", ".aaaa."])
        im.save(OUT / f"{area}_post_w.png"), im.save(OUT / f"{area}_post_e.png")
        front(area, "apptts", ["tttttttsattttttt"] * 2 + ["tttttttsaptttttt"] + ["ttttttssattttttt"] * 2 + ["ttssssssatttttss", "ssssssssasssssss", "ssssssssasssssss"], "saaaaa")
        A = Image.new("RGBA", (80, 52))
        for y in range(52):  # (a rough opening in the rock: an uneven rim, light on its upper left)
            for x in range(80):
                bump = (0, 1, 1, 2, 1, 0, 0, 1)[(y // 3 + (x > 40) * 3) % 8]
                e = max(abs(x - 39.5) - (32 - bump * 0.5), 0) if y > 20 else None
                if y <= 20:
                    d = (((x - 39.5) / 32) ** 2 + ((20 - y) / 14) ** 2) ** 0.5
                    e = 0 if d < 1 else (d - 1) * 15 + bump * 0.4
                if e and e < 7:
                    A.putpixel((x, y), C["a" if e < 1.2 or e > 6 else "p" if (x < 40 and e > 4.4) else "t" if (x * 3 + y) % 11 < 7 else "s"])
        A.save(OUT / f"{area}_arch.png")
    glow(area, "akbuvw" if frame else "asstxv")


S = Image.open(SRC / "mines_stairs_up.png").convert("RGBA")
cave("mines", S, True)
cave("grotto", S, False)
