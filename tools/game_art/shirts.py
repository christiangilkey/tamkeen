"""Shirts cut to fit each new creature: from the art session's shirt masks to the game's data.

    python tools/game_art/shirts.py take <masks folder> [--points <folder>]   new or corrected masks into game/art-src-16bit/creatures/shirts/
    python tools/game_art/shirts.py build                                     those into the game (needs no other build)

So a corrected mask needs no code: `take`, `build`, commit. `take` reads the delivery as it comes:
<id>_<form>/<strip>_<i>.png (the shirt in three greys), edge/ (the creature's line beside it, drawn on top as it is), cut/
(creature pixels hidden while a shirt is worn) and table.json (per frame the middle of the neck line and of the hem, per
strip the pattern's length). `--points`: the folder with the unrounded lines (<id>_<form>/pts.json): the pattern then
lies exactly as on the artist's sheets; where they and table.json disagree, table.json is right. `take` keeps each strip as one
picture (three rows: mask, edge, cut) and everything else in shirts.json, with `place`: where the strip's top left
corner lies on the creature's own frame (0, 0 unless the masks were made on another canvas; kept when a strip is taken again).

`build` writes, per look and action, <anim>_fit_shirt.png, laid out like the frames of <anim>.png, three layers one below
the other (blue is always 255, red and green under 128: data, not a picture; palette_gate.is_mask):
  1  where in the pattern the pixel lies: red u - U0, green v - V0 (whole pixels)
  2  red: the light on it (0 dark, 1 middle, 2 light) + 4 * the first fine pattern's key + 16 * the second's
     (a pattern whose edges run between whole pixels, zigzag and camo, is worked out here, not in the game);
  3  red: 0 cloth, 1 hide the creature here, 2 + n the line, colour n of the palette file
and web/js/game/cloth.js, the fabrics (shirt_fabrics.py). The game lays the one on the other: render.js fittedFrames.

Masks may be given for any action by its name (<id>_grown/rest_0.png). An action without (a baby breathing or flying,
made by moving its parts; Kasturi's leap; Kraisorn's rest) wears the standing shirt, each pixel moved as the creature's
pixel under it moved.
"""

from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import shirt_fabrics  # noqa: E402

ROOT = HERE.parents[1]
SRC = ROOT / "game" / "art-src-16bit" / "creatures" / "shirts"
JS = ROOT / "web" / "js" / "game" / "cloth.js"
U0 = V0 = 40              # taken off u and v (the middle of the neck line is 100, 100)
FORMS = {"juvenile": "grown", "hatchling": "baby"}
CLOTH, HIDE, LINE = 0, 1, 2


def table() -> dict:
    p = SRC / "shirts.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def colours() -> list[tuple[int, int, int]]:
    lines = (ROOT / "game" / "palette-resurrect64.gpl").read_text(encoding="utf-8").splitlines()
    return [tuple(int(v) for v in t[:3]) for line in lines if len(t := line.split()) >= 3 and t[0].isdigit()]


# ---------- the delivery ----------

def take(masks: Path, points: Path | None) -> None:
    given = json.loads((masks / "table.json").read_text(encoding="utf-8"))
    kept, out, pal, exact, wrong = table(), {}, set(colours()), 0, []
    SRC.mkdir(parents=True, exist_ok=True)
    for key, t in given.items():
        form, strip = key.split("/")
        w, h = t["size"]
        if t.get("missing") or len(t["frame"]) != t["frames"]:
            wrong.append(f"{key}: frames missing: {t.get('missing')}")
            continue
        sheet = Image.new("RGBA", (w * t["frames"], h * 3), (0, 0, 0, 0))
        fine = json.loads((points / form / "pts.json").read_text(encoding="utf-8")) if points and (points / form / "pts.json").exists() else {}
        lines = []
        for i, f in enumerate(t["frame"]):
            layers = [np.array(Image.open(masks / form / sub / f"{strip}_{i}.png").convert("RGBA")) for sub in ("", "edge", "cut")]
            for sub, a in zip(("mask", "edge", "cut"), layers):
                if a.shape[:2] != (h, w):
                    wrong.append(f"{key} {i} {sub}: {a.shape[1]}x{a.shape[0]}, not {w}x{h}")
                elif not set(np.unique(a[..., 3])) <= {0, 255}:
                    wrong.append(f"{key} {i} {sub}: half-clear pixels")
            if wrong:
                continue
            greys = {tuple(int(v) for v in c[:3]) for c in layers[0][layers[0][..., 3] > 0]}
            off = {tuple(int(v) for v in c[:3]) for c in layers[1][layers[1][..., 3] > 0]} - pal
            if len(greys) > 3 or off:
                wrong.append(f"{key} {i}: {len(greys)} greys, edge colours off the palette: {sorted(off)}")
            for r, a in enumerate(layers):
                a[a[..., 3] == 0] = 0
                sheet.paste(Image.fromarray(a, "RGBA"), (i * w, r * h))
            if not f["neck"]:  # (only a few loose pixels of shirt in this frame: the pattern lies as in the nearest frame with a line)
                near = min((j for j, g in enumerate(t["frame"]) if g["neck"]), key=lambda j: abs(j - i))
                lines.append([*t["frame"][near]["neck"], *t["frame"][near]["hem"]])
                continue
            line = [*f["neck"], *f["hem"]]
            p = (fine.get(strip) or [])[i:i + 1]
            if p and p[0]:  # (the unrounded points are on a square canvas: the frame in its middle, on its bottom)
                shift = [round(a - b) for a, b in zip(p[0][:4], line)]
                better = [a - b for a, b in zip(p[0][:4], shift)]
                if shift[:2] == shift[2:] and max(abs(a - b) for a, b in zip(better, line)) < 0.051:
                    line, exact = better, exact + 1
            lines.append(line)
        sheet.save(SRC / f"{form}-{strip}.png", optimize=True)
        out[key] = {"frames": t["frames"], "size": [w, h], "length": t["length"],
                    "place": kept.get(key, {}).get("place", [0, 0]), "lines": lines}
    if wrong:
        raise SystemExit("not taken:\n" + "\n".join(wrong[:20]))
    for old in set(kept) - set(out):  # (a strip left out of a delivery stays as it was)
        out[old] = kept[old]
    (SRC / "shirts.json").write_text("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(out.items())) + "\n}\n",
                                     encoding="utf-8", newline="\n")
    print(f"{len(given)} strips taken, {sum(t['frames'] for t in given.values())} frames ({exact} with unrounded lines)")


# ---------- the fabrics ----------

def _tile(pat, most: int = 60) -> list[list[str]] | None:
    """The smallest piece of `pat` that repeats, or None when it has edges between whole pixels."""
    for u in range(100, 124):
        for v in range(100, 124):
            if len({pat(u + a, v + b) for a in (0, .24, .49, .74, .99) for b in (0, .24, .49, .74, .99)}) > 1:
                return None
    n = 4 * most
    whole = [[pat(u, v) for u in range(n)] for v in range(n)]
    w = next(p for p in range(1, most + 1) if all(r[p:] == r[:-p] for r in whole))
    h = next(p for p in range(1, most + 1) if whole[p:] == whole[:-p])
    return [r[:w] for r in whole[:h]]


def fabrics() -> dict:
    """id -> {"keys", "tile" (or None), "fine" (its place among the fine ones, or None), "pat", "ramps"}."""
    out, fine = {}, 0
    for i in shirt_fabrics.ORDER:
        f = shirt_fabrics.fabric(i)
        keys = list(f["ramps"])
        tile = _tile(f["pat"])
        out[i] = {"keys": keys, "tile": tile, "fine": None if tile else fine, "pat": f["pat"], "ramps": f["ramps"]}
        if tile is None:
            fine += 1
            if fine > 2 or len(keys) > 4:
                raise SystemExit(f"{i}: a third pattern with edges between whole pixels: there is room for two")
    return out


def write_js(cloth: dict) -> None:
    hexed = lambda c: "%02x%02x%02x" % tuple(c)  # noqa: E731
    lines = ["// Made by tools/game_art/shirts.py build from tools/game_art/shirt_fabrics.py: don't edit by hand.",
             "// The shirts' fabrics (ITEMS.shirt, by id) for the creatures drawn afresh. `ramps`: for each key of the pattern its",
             "// colour in the dark, in the middle and in the light. `tile`: the piece that repeats, a row a string, a key a digit;",
             "// `fine`: instead, which of the two patterns worked out beforehand, pixel by pixel, in <anim>_fit_shirt.png.",
             f"export const CLOTH_AT = [{U0}, {V0}]; // what is taken off a pixel's place in the pattern there",
             "export const CLOTH = {"]
    for i, f in cloth.items():
        ramps = ", ".join('"' + " ".join(hexed(c) for c in f["ramps"][k]) + '"' for k in f["keys"])
        tile = "" if f["tile"] is None else ', tile: "' + " ".join("".join(str(f["keys"].index(k)) for k in r) for r in f["tile"]) + '"'
        fine = "" if f["fine"] is None else f", fine: {f['fine']}"
        lines.append(f"  {i}: {{ ramps: [{ramps}]{tile}{fine} }},")
    JS.write_text("\n".join([*lines, "};", ""]), encoding="utf-8", newline="\n")


# ---------- the masks ----------

def lay(mask: np.ndarray, line, length: float) -> dict[tuple[int, int], tuple[float, float, int]]:
    """{(x, y): (u, v, light)} for every shirt pixel, step by step as the art session's tool does it (handshirt.lay by way
    of pat.do_lay): a pattern's edge often falls exactly on a pixel's, where another order of sums gives another colour."""
    ys, xs = np.nonzero(mask[..., 3] >= 128)
    if not len(ys):
        return {}
    lum = {(int(x), int(y)): round(.299 * int(mask[y, x, 0]) + .587 * int(mask[y, x, 1]) + .114 * int(mask[y, x, 2])) for y, x in zip(ys, xs)}
    count: dict[int, int] = {}
    for v in lum.values():
        count[v] = count.get(v, 0) + 1
    base = max(count, key=count.get)  # (the commonest grey is the cloth's middle colour)
    n, h = np.array(line[:2]), np.array(line[2:])
    a = (n - h) / (np.linalg.norm(n - h) or 1)
    side = np.array([a[1], -a[0]]) * 5

    def mid(p, q):
        x, y = math.hypot(q[0] - p[0], q[1] - p[1]) / 2, math.hypot(q[0] - p[0], q[1] - p[1])
        t = x / y if y else 0
        return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t
    nm, hm = mid(tuple(n - side), tuple(n + side)), mid(tuple(h - side), tuple(h + side))
    ax = (hm[0] - nm[0], hm[1] - nm[1])
    far = math.hypot(*ax) or 1
    ax = (ax[0] / far, ax[1] / far)
    nrm = (ax[1], -ax[0])
    if nrm[1] > 0:
        nrm = (-nrm[0], -nrm[1])
    out = {}
    for (px, py), v in lum.items():
        x, y = px + .5 - nm[0], py + .5 - nm[1]
        t = (x * ax[0] + y * ax[1]) / far
        out[px, py] = (100 + t * length, 100 - (x * nrm[0] + y * nrm[1]), 1 if v == base else 2 if v > base else 0)
    return out


def tidy(m: np.ndarray, solid: np.ndarray) -> None:
    """A shirt carried over by looking for each pixel in the standing drawing has a ragged edge: threads and lone bits go,
    single gaps close (with the pixel beside them)."""
    around = ((1, 0), (-1, 0), (0, 1), (0, -1))
    for _ in range(4):
        on = (m[2, ..., 2] > 0) & (m[2, ..., 0] == CLOTH)
        near = sum(np.roll(on, d, (0, 1)).astype(int) for d in around)
        m[:, on & (near <= 1)] = 0
        for y, x in np.argwhere(~on & solid & (near >= 3)):
            dy, dx = next(d for d in around if on[y - d[0], x - d[1]])
            m[:, y, x] = m[:, y - dy, x - dx]


class Shirts:
    """The masks of one look, as numbers: three layers a frame (see the top), on that look's canvas."""

    def __init__(self, look, cloth: dict | None = None):
        self.look, self.table, self.kind = look, table(), look.cid.split("/")[-1]
        self.fine = [f for f in (cloth or fabrics()).values() if f["fine"] is not None]
        self.pal = {c: i for i, c in enumerate(colours())}
        self.lost = 0  # line and hide marks beyond the canvas
        self.has = f"{self.kind}_{FORMS[look.form]}/stand" in self.table

    def key(self, ready: str) -> str | None:
        """The strip that dresses the frames `ready` ("baby_walk_{}.png", "walk_bare_{}.png")."""
        strip = re.sub(r"^baby_|_\{\}\.png$", "", ready)
        bare = "_bare" if strip.endswith("_bare") else ""
        key = f"{self.kind}{bare}_{FORMS[self.look.form]}/{strip.removesuffix('_bare')}"
        return key if key in self.table else None

    def frame(self, key: str, i: int, at) -> np.ndarray:
        """Frame `i` of strip `key` on the canvas, the creature's own frame having its top left corner at `at`:
        [layer][y, x] = (red, green, on)."""
        t = self.table[key]
        w, h = t["size"]
        a = np.array(Image.open(SRC / f"{key.replace('/', '-')}.png").convert("RGBA"))[:, i * w:(i + 1) * w]
        out = np.zeros((3, self.look.h, self.look.w, 3), np.uint8)
        ox, oy = at[0] + t["place"][0], at[1] + t["place"][1]

        def put(x, y, *layers):
            if 0 <= x + ox < self.look.w and 0 <= y + oy < self.look.h:
                for n, (r, g) in enumerate(layers):
                    if not (0 <= r < 128 and 0 <= g < 128):
                        raise SystemExit(f"{key} {i}: {r}, {g} at {x}, {y} doesn't fit in the mask")
                    out[n, y + oy, x + ox] = (r, g, 1)
            else:
                self.lost += 1
        for (x, y), (u, v, light) in lay(a[:h], t["lines"][i], t["length"]).items():
            deep = [f["keys"].index(f["pat"](u, v)) for f in self.fine]
            put(x, y, (int(u) - U0, int(v) - V0), (light + sum(k << (2 + 2 * n) for n, k in enumerate(deep)), 0), (CLOTH, 0))
        for y, x in np.argwhere(a[h:2 * h, :, 3]):
            put(int(x), int(y), (0, 0), (0, 0), (LINE + self.pal[tuple(int(c) for c in a[h + y, x, :3])], 0))
        for y, x in np.argwhere(a[2 * h:, :, 3]):
            put(int(x), int(y), (0, 0), (0, 0), (HIDE, 0))
        return out

    def sheets(self, anims: dict, trim) -> dict[str, np.ndarray]:
        """{action: the pixels of its <anim>_fit_shirt.png}."""
        import skinmap

        if not self.has:
            return {}
        look, d = self.look, self.look.main
        x0, y0, x1, y1 = trim
        cw, ch = x1 - x0, y1 - y0
        stand = self.frame(f"{self.kind}_{FORMS[look.form]}/stand", 0, (d.cx, d.cy))
        out = {}
        for name, a in anims.items():
            spec = look.spec.get(name) or {}
            key = self.key(spec.get("ready") or name)  # (masks for an action made by moving parts would be used too)
            px = np.zeros((ch * 3, cw * len(a["frames"]), 4), np.uint8)
            if key and self.table[key]["frames"] != len(a["frames"]):
                raise SystemExit(f"{key}: {self.table[key]['frames']} masks for {len(a['frames'])} frames")
            for i, fr in enumerate(a["frames"]):
                if key:
                    off = spec.get("offset", (0, 0))
                    m = np.roll(self.frame(key, i, (d.cx + off[0], d.cy + off[1])), -fr.get("up", 0), 1)
                else:  # the standing shirt, each pixel where the creature's pixel under it has gone
                    seen = fr["img"] != 0
                    if spec.get("ready"):
                        src = np.roll(skinmap.Finder(look).find(np.roll(fr["img"], fr["up"], 0), fr["moved"], fr["reach"]), -fr["up"], 1)
                    else:
                        src = np.stack([np.clip(fr["src"][0] + d.cy, 0, look.h - 1), np.clip(fr["src"][1] + d.cx, 0, look.w - 1)])
                        if spec.get("drawing"):  # (another drawing of it: where its pixels are in the standing one)
                            other = look.drawings[spec["drawing"]]
                            found = skinmap.Finder(look).find(other.img["open"], (0, 0), skinmap.REACH)
                            src = found[:, src[0], src[1]]
                    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):  # (a line just outside the creature goes with the pixel beside it)
                        by = np.roll(seen, (dy, dx), (0, 1)) & (fr["img"] == 0) & ~seen
                        for n, step in ((0, dy), (1, dx)):
                            src[n] = np.where(by, np.roll(src[n], (dy, dx), (0, 1)) + step, src[n])
                        seen = seen | by
                    m = np.where(seen[None, ..., None], stand[:, src[0], src[1]], 0)
                    if spec.get("ready") or spec.get("drawing"):
                        tidy(m, fr["img"] != 0)
                self.lost += int(m[..., 2].sum()) - int(m[:, y0:y1, x0:x1, 2].sum())
                for n in range(3):
                    part, on = m[n, y0:y1, x0:x1], m[n, y0:y1, x0:x1, 2:] > 0
                    px[n * ch:(n + 1) * ch, i * cw:(i + 1) * cw] = np.where(on, np.dstack([part[..., :2], np.full((ch, cw, 2), 255, np.uint8)]), 0)
            out[name] = px
        return out


def build() -> None:
    import anim
    import beasts

    cloth = fabrics()
    write_js(cloth)
    total = files = 0
    for rig in sorted((beasts.SRC / beasts.NEW).glob("*/rig.json")):
        for form in FORMS:
            if not (rig.parent / anim.NAMES[form][0]).exists():
                continue
            cid = f"{beasts.NEW}/{rig.parent.name}"
            look = anim.Look(cid, form)
            shirts = Shirts(look, cloth)
            folder = beasts.OUT / cid if form == "juvenile" else beasts.OUT / cid / form
            for old in folder.glob("*_fit_shirt.png"):
                old.unlink()
            if not shirts.has:
                continue
            anims = look.all()
            for name, px in shirts.sheets(anims, anim.trim_box(anims)).items():
                p = folder / f"{name}_fit_shirt.png"
                Image.fromarray(px, "RGBA").save(p, optimize=True)
                total, files = total + p.stat().st_size, files + 1
            if shirts.lost:
                print(f"{cid} {form}: {shirts.lost} pixels of line or shirt beyond the frame left out")
    print(f"{files} shirt sheets, {total // 1024} KB; {len(cloth)} fabrics -> {JS.relative_to(ROOT)}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "take":
        take(Path(sys.argv[2]), Path(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[3] == "--points" else None)
    elif sys.argv[1:] == ["build"]:
        build()
    else:
        print(__doc__)
