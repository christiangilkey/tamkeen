"""Willow falls ground for Adventure (game/adventure-art-brief.md 2.1), on Resurrect 64.

A helper that works out each pixel of the ground tiles by the rules of game/ART-STYLE.md, the same rules the
original grass, dirt and water follow (terrain/terrain.py): a quiet flecked surface that repeats with no seam,
details kept inside each tile, a low bump for grass, a dip with banks for water, light from the top left, no
outline on ground. Only the dual-grid outlines come from terrain/corners.py, so the tiles join the arena's own.
Every pixel is then drawn into the .aseprite through the Aseprite MCP and the export checked against the plan.

Formats (web/game-art/battle/terrain/README.md): <id>.png is 4x4 tiles of 16 (tile i = the corners that are
this terrain: NW 1, NE 2, SW 4, SE 8; at column i % 4, row i // 4; tile 15 = the plain middle tile); <id>_fill.png
4 middle tiles side by side. Animated ones also get <id>_anim.png (the sheet per frame, 256x64), and their
_fill.png is the 4 frames of middle tile 0, <id>_fill_anim.png the 4 middle tiles down by 4 frames across.

    .venv/Scripts/python game/art-src/adventure/ground_v2.py plans      write the plans (plans/ground/*.txt)
    .venv/Scripts/python game/art-src/adventure/ground_v2.py preview [png]   a test map, for looking at
    .venv/Scripts/python game/art-src/adventure/ground_v2.py ops <plan> [from <plan>]   what to draw (JSON)
    .venv/Scripts/python game/art-src/adventure/ground_v2.py check <plan> <png> [x0]   pixels off
    .venv/Scripts/python game/art-src/adventure/ground_v2.py assemble <id> <sheets.png> <fills.png> <dir>
        an animated terrain's four game files, cut from the two spritesheet exports
"""

from __future__ import annotations

import json
import math
import sys
import zlib
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "terrain"))
from corners import organic  # noqa: E402  (the dual-grid outlines only)

T = 16
PLANS = HERE / "plans" / "ground"
LF = chr(10)


def hx(s: str, a: int = 255) -> tuple:
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def rng(*parts) -> np.random.Generator:
    return np.random.default_rng(zlib.crc32(repr(parts).encode()))


def blank(w=T, h=T):
    return np.zeros((h, w, 4), np.uint8)


SHADE_DOWN = {}   # what a ground colour turns into under a cast shadow


def put(img, x, y, c, wrap=False):
    h, w = img.shape[:2]
    if wrap:
        x %= w
        y %= h
    elif not (0 <= x < w and 0 <= y < h):
        return
    if c[3] < 255:
        if img[y, x, 3] == 255:   # a shadow over drawn ground: the next darker palette shade
            img[y, x] = SHADE_DOWN.get(tuple(int(v) for v in img[y, x, :3]), tuple(int(v) for v in img[y, x]))
        elif img[y, x, 3] == 0 or c[3] > img[y, x, 3]:
            img[y, x] = c
        return
    img[y, x] = c


# ---------- Resurrect 64 ----------

R64 = ("2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 "
       "e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c "
       "239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 "
       "484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 "
       "f04f78 f68181 fca790 fdcbb0").split()

SHADOW = hx("#2e222f", 118)      # cast shadow (see-through, darkens the ground under it)
SOFT = hx("#2e222f", 60)

# Moss grass: darker, damp, teal-leaning greens with olive moss. Darkest first.
MG = {k: hx(v) for k, v in dict(deep="#2e222f", dark="#313638", grey="#374e4a", body="#165a4c", lit="#239063",
                                 sage="#547e64", tip="#1ebc73", glow="#91db69").items()}
MOSS = {k: hx(v) for k, v in dict(dark="#4c3e24", body="#676633", lit="#a2a947", hi="#d5e04b").items()}
DEW = hx("#8ff8e2")
# Willow bark (warm grey) and the dark wet loam between roots.
BARK = {k: hx(v) for k, v in dict(deep="#3e3546", dark="#625565", body="#966c6c", lit="#ab947a", hi="#c7dcd0").items()}
LOAM = {k: hx(v) for k, v in dict(deep="#2e222f", dark="#45293f", body="#3e3546", fleck="#4c3e24", moss="#374e4a").items()}
# Shallow river water and its bank.
W = {k: hx(v) for k, v in dict(deep="#323353", dark="#0b5e65", body="#0b8a8f", light="#0eaf9b", lighter="#30e1b9",
                                pale="#8ff8e2", foam="#c7dcd0", white="#ffffff").items()}
BANK = [hx("#2e222f"), hx("#3e3546"), hx("#4c3e24"), hx("#625565")]
STONE = {k: hx(v) for k, v in dict(deep="#3e3546", dark="#694f62", body="#7f708a", lit="#9babb2", hi="#c7dcd0",
                                    glint="#ffffff", moss="#547e64").items()}

for a, b in (("165a4c", "313638"), ("374e4a", "313638"), ("239063", "165a4c"), ("547e64", "374e4a"),
             ("313638", "2e222f"), ("1ebc73", "239063"), ("91db69", "547e64"), ("676633", "4c3e24"),
             ("a2a947", "676633"), ("4c3e24", "2e222f"), ("3e3546", "2e222f"), ("45293f", "2e222f"),
             ("625565", "3e3546"), ("966c6c", "625565"), ("0b8a8f", "0b5e65"), ("0eaf9b", "0b8a8f"),
             ("0b5e65", "323353")):
    SHADE_DOWN[hx(a)[:3]] = hx(b)


def speckle(r, main, specks):
    """A plain surface with 1-2 px flecks of nearby tones, wrapping round the tile so it repeats with no seam."""
    img = blank()
    img[:, :] = main
    for col, share, clump in specks:
        for _ in range(int(share * T * T / clump)):
            x, y = int(r.integers(0, T)), int(r.integers(0, T))
            put(img, x, y, col, True)
            if clump == 2:
                if r.random() < 0.7:
                    put(img, x + 1, y, col, True)
                else:
                    put(img, x, y + 1, col, True)
    return img


def free(ok, x, y, w, h, pad=1):
    if x - pad < 0 or y - pad < 0 or x + w + pad > T or y + h + pad > T:
        return False
    return bool(ok[y - pad:y + h + pad, x - pad:x + w + pad].all())


def stamp(img, ok, r, rows, cmap, tries=40):
    """Put a small designed group of pixels somewhere free; '.' is see-through. Marks the spot as taken."""
    h, w = len(rows), max(len(s) for s in rows)
    for _ in range(tries):
        x, y = int(r.integers(1, T - w)), int(r.integers(1, T - h))
        if free(ok, x, y, w, h):
            for j, row in enumerate(rows):
                for i, ch in enumerate(row):
                    if ch != ".":
                        put(img, x + i, y + j, cmap[ch])
            ok[max(y - 1, 0):y + h + 1, max(x - 1, 0):x + w + 1] = False
            return x, y
    return None


def blades(img, r, n, ok, dew=False):
    """Tufts of blades: a dark root with a shadow to its right, a lighter stalk, a lit tip."""
    for _ in range(n):
        x, y = int(r.integers(1, T - 3)), int(r.integers(3, T))
        if not (ok[y, x] and ok[y - 2, x]):
            continue
        count = int(r.integers(1, 4))
        for b in range(count):
            bx = x + b - count // 2
            h = int(r.integers(2, 4))
            put(img, bx, y, MG["grey"])
            put(img, bx + 1, y, MG["dark"])
            for k in range(1, h):
                put(img, bx, y - k, MG["lit"] if k < h - 1 else MG["sage"])
            tip = MG["tip"] if r.random() < 0.6 else MG["sage"]
            if dew and r.random() < 0.15:
                tip = DEW
            put(img, bx + (1 if r.random() < 0.3 else 0), y - h, tip)


MOSS_CUSHIONS = [
    [".lb.", "lbbd", ".bd."],
    [".llb.", "lbbbd", ".bbdd", "..d.."],
    ["lb", "bd"],
    [".lbb.", "lbbbd", "bbbdd", ".bdd."],
]


def moss(img, r, ok, k):
    rows = MOSS_CUSHIONS[k % len(MOSS_CUSHIONS)]
    p = stamp(img, ok, r, rows, {"l": MOSS["lit"], "b": MOSS["body"], "d": MOSS["dark"]})
    if p and r.random() < 0.5:   # a lit speck of new growth on top
        put(img, p[0] + 1, p[1], MOSS["hi"])
    if p:   # its shadow on the grass to the lower right
        h, w = len(rows), max(len(s) for s in rows)
        for j in range(h):
            if img[p[1] + j, p[0] + w, :3].tolist() == list(MG["body"][:3]):
                put(img, p[0] + w, p[1] + j, MG["dark"])


# ---------- the terrains ----------

class Ground:
    id = ""
    frames = 1
    m_org = 1.5

    def base(self, salt, frame):
        raise NotImplementedError

    def details(self, img, r, ok, frame, variant):
        pass

    def rim(self, img, sh, frame):
        pass

    def outside(self, img, sh, frame):
        pass

    def fill(self, variant, frame=0):
        img = self.base(("fill", variant), frame)
        self.details(img, rng(self.id, "fill", variant), np.ones((T, T), bool), frame, variant)
        return img

    def edge(self, bits, frame=0):
        if bits == 0:
            return blank()
        if bits == 15:
            return self.fill(0, frame)
        sh = organic(bits, self.m_org, rng(self.id, "shape", bits))
        img = self.base(("edge", bits), frame)
        self.details(img, rng(self.id, "edge", bits), sh.d >= 3, frame, 0)
        self.rim(img, sh, frame)
        img[~sh.ins] = 0
        self.outside(img, sh, frame)
        return img

    def sheet(self, frame=0):
        s = blank(4 * T, 4 * T)
        for i in range(16):
            s[(i // 4) * T:(i // 4 + 1) * T, (i % 4) * T:(i % 4 + 1) * T] = self.edge(i, frame)
        return s

    def fill_strip(self):
        s = blank(4 * T, T)
        for k in range(4):
            s[:, k * T:(k + 1) * T] = self.fill(0, k) if self.frames > 1 else self.fill(k)
        return s


def each(sh):
    for y in range(T):
        for x in range(T):
            if sh.ins[y, x]:
                yield x, y


class MossGrass(Ground):
    """Soft, damp, darker grass with moss: a low bump like the original grass."""
    id = "moss_grass"

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), MG["body"],
                       [(MG["grey"], 0.20, 2), (MG["lit"], 0.12, 2), (MOSS["body"], 0.04, 1), (MG["dark"], 0.03, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        if variant in (1, 3):
            moss(img, r, ok, int(r.integers(0, 4)))
        if variant == 3:
            moss(img, r, ok, int(r.integers(0, 4)))
        if variant == 2:   # a clover sprig
            stamp(img, ok, r, [".a.a", "abbb", ".bcc", "..c."], {"a": MG["tip"], "b": MG["lit"], "c": MG["grey"]})
        blades(img, r, 9, ok, dew=variant == 1)

    def rim(self, img, sh, frame):
        for x, y in each(sh):
            if sh.dS[y, x] == 1:
                img[y, x] = MG["dark"]
            elif sh.dS[y, x] == 2:
                img[y, x] = MG["grey"]
            elif sh.dN[y, x] == 1:
                img[y, x] = MG["sage"]
            elif sh.dE[y, x] == 1:
                img[y, x] = MG["grey"]
            elif sh.dW[y, x] == 1:
                img[y, x] = MG["lit"]

    def outside(self, img, sh, frame):
        r = rng(self.id, "poke", sh.bits)
        for x in range(T):   # blades poking up out of the north rim
            for y in range(T):
                if sh.ins[y, x] or not sh.inside(x, y + 1):
                    continue
                if r.random() < 0.45:
                    h = int(r.integers(1, 3))
                    for k in range(h):
                        put(img, x, y - k, MG["tip"] if k == h - 1 else MG["lit"])
        for y in range(T):
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and (sh.inside(x - 1, y) or sh.inside(x + 1, y)) \
                        and r.random() < 0.13:
                    put(img, x, y, MG["lit"])
        for y in range(T):   # the soft shadow under the bump's south edge
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and sh.inside(x, y - 1):
                    put(img, x, y, SOFT)


# The roots cross every tile's sides at the same places, 3 px wide: west and east at row 5, north and south at
# column 10. So they run on from any tile to any other, while each tile routes them its own way: through, round
# a corner, crossing in a knot, or diving into the loam a few pixels in. (from, to, layer); a lone port dives.
PORT = {"W3": ((-0.5, 3.0), (1, 0)), "W11": ((-0.5, 11.0), (1, 0)), "E3": ((15.5, 3.0), (-1, 0)),
        "E11": ((15.5, 11.0), (-1, 0)), "N5": ((5.0, -0.5), (0, 1)), "N12": ((12.0, -0.5), (0, 1)),
        "S5": ((5.0, 15.5), (0, -1)), "S12": ((12.0, 15.5), (0, -1))}
ROUTES = [
    [("W3", "E11", 1), ("W11", "S5", 2), ("N5", "N12", 3), ("E3", None, 2), ("S12", None, 1)],
    [("W3", "N5", 1), ("N12", "E3", 1), ("W11", "E11", 2), ("S5", "S12", 3)],
    [("W3", "E3", 1), ("N5", "S12", 2), ("N12", None, 1), ("W11", "S5", 1), ("E11", None, 2)],
    [("W11", "N12", 1), ("W3", "N5", 2), ("E3", "S12", 1), ("E11", "S5", 2)],
]


def bez(p0, d0, p3, d3, k, t):
    p1 = (p0[0] + d0[0] * k, p0[1] + d0[1] * k)
    p2 = (p3[0] + d3[0] * k, p3[1] + d3[1] * k)
    u = 1 - t
    return (u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
            u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1])


def root_cover(v, r):
    """Which pixels are root (and which root), and which are the tips that dive into the loam."""
    cover = np.zeros((T, T), int)
    end = np.zeros((T, T), bool)
    for a, b, layer in ROUTES[v]:
        (p0, d0) = PORT[a]
        if b:
            (p3, d3) = PORT[b]
            sag = float(r.uniform(5, 9))
            pts = [(bez(p0, d0, p3, d3, sag, i / 80), 1.0 if i < 14 or i > 66 else 1.5) for i in range(81)]
        else:   # a stub: in a few pixels, bending a little, narrowing to a tip
            L = float(r.uniform(3.5, 6))
            bend = float(r.uniform(-1.5, 1.5))
            pts = []
            for i in range(31):
                t = i / 30
                q = (p0[0] + d0[0] * L * t + d0[1] * bend * t * t, p0[1] + d0[1] * L * t + d0[0] * bend * t * t)
                pts.append((q, 1.0 if t < 0.5 else (0.5 if t < 0.85 else 0.0)))
        for (cx, cy), rad in pts:
            for y in range(T):
                for x in range(T):
                    if (abs(x - cx) <= rad + 0.01 and abs(y - cy) <= rad + 0.01 and (rad <= 1 or (x - cx) ** 2 + (y - cy) ** 2 <= 4.2)) if rad >= 1 else abs(x - cx) + abs(y - cy) <= 0.9:
                        if cover[y, x] <= layer:
                            cover[y, x] = layer
                            end[y, x] = rad == 0.0
    return cover, end


class Roots(Ground):
    """Willow roots knotted over dark wet loam. Walkable; the patch sits level, its edge in shade."""
    id = "roots"

    def base(self, salt, frame):
        r = rng(self.id, "base", salt)
        img = speckle(r, LOAM["body"], [(LOAM["fleck"], 0.22, 2), (LOAM["dark"], 0.08, 2), (LOAM["moss"], 0.10, 2),
                                        (MG["body"], 0.03, 1)])
        v = salt[1] % 4 if salt[0] == "fill" else (salt[1] * 3 + 1) % 4
        cover, end = root_cover(v, rng(self.id, "roots", salt))
        for y in range(T):
            for x in range(T):
                c_ = cover[y, x]
                if not c_:
                    continue
                n = cover[y - 1, x] if y else 0
                wv = cover[y, x - 1] if x else 0
                s_ = cover[y + 1, x] if y < T - 1 else 0
                e = cover[y, x + 1] if x < T - 1 else 0
                if end[y, x]:
                    c = BARK["deep"]          # where the root dives into the loam
                elif n != c_:
                    c = BARK["lit"]           # the lit top of the root
                elif s_ != c_:
                    c = BARK["dark"]          # its underside
                elif wv != c_:
                    c = BARK["lit"] if (x + y) % 2 else BARK["body"]
                elif e != c_:
                    c = BARK["dark"] if (x + y) % 2 else BARK["body"]
                else:
                    c = BARK["body"] if (x * 7 + y * 13) % 9 else BARK["dark"]
                img[y, x] = c
        for y in range(T):   # the cast shade under each root, on the loam to its lower right
            for x in range(T):
                if cover[y, x]:
                    continue
                if y and cover[y - 1, x] and not end[y - 1, x]:
                    img[y, x] = LOAM["deep"]
                elif y and x and cover[y - 1, x - 1] and (x + y) % 2 == 0:
                    img[y, x] = LOAM["deep"]
        self.cover = cover
        return img

    def details(self, img, r, ok, frame, variant):
        ok = ok & (self.cover == 0)
        if variant == 1:     # a tuft of moss in the crook of the roots
            stamp(img, ok, r, [".lb", "lbd"], {"l": MOSS["lit"], "b": MOSS["body"], "d": MOSS["dark"]})
        elif variant == 2:   # a fallen willow leaf
            stamp(img, ok, r, ["ab..", ".bbc"], {"a": MOSS["lit"], "b": MOSS["body"], "c": MOSS["dark"]})
        elif variant == 3:   # a little puddle caught between roots
            stamp(img, ok, r, [".pw", "ppd"], {"p": W["dark"], "w": W["light"], "d": W["deep"]})

    def rim(self, img, sh, frame):
        for x, y in each(sh):
            if sh.dN[y, x] == 1 or sh.dW[y, x] == 1:
                img[y, x] = LOAM["deep"] if self.cover[y, x] == 0 else BARK["deep"]
            elif sh.dS[y, x] == 1 and self.cover[y, x] == 0:
                img[y, x] = LOAM["fleck"]

    def outside(self, img, sh, frame):
        for y in range(T):   # a thin shade where the ground beyond meets the roots' far rim
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and y and sh.inside(x, y - 1) and self.cover[y - 1, x] > 0:
                    put(img, x, y, SOFT)


def water_banks(img, sh, frame):
    """Water in a dip: the far bank's face along the north edge, thin side banks, a foam lip at the near edge."""
    for x, y in each(sh):
        dn, ds, dw, de = sh.dN[y, x], sh.dS[y, x], sh.dW[y, x], sh.dE[y, x]
        if dn <= 3:
            img[y, x] = BANK[[3, 2, 1][dn - 1]]
            if dn == 1 and dw == 1:
                img[y, x] = BANK[2]
        elif dn == 4:
            img[y, x] = W["deep"] if (x * 3 + frame * 2) % 7 else W["light"]
        elif dn == 5:
            img[y, x] = W["dark"]
        elif dw == 1:
            img[y, x] = BANK[1]
        elif de == 1:
            img[y, x] = BANK[3]
        elif ds == 1:
            img[y, x] = W["foam"] if (x + frame * 3) % 6 else W["white"]
        elif ds == 2:
            img[y, x] = W["pale"]
        elif ds == 3 or (ds == 4 and (x + y) % 2):
            img[y, x] = W["light"]
        elif dw == 2:
            img[y, x] = W["dark"]


SWAY = [0, 1, 1, 0]


def waves(img, r, ok, frame, n):
    for _ in range(n):
        L = int(r.integers(3, 6))
        x, y = int(r.integers(0, T - L - 2)), int(r.integers(1, T))
        ph = int(r.integers(0, 4))
        if not all(ok[y, x + k] and ok[y - 1, x + k] for k in range(L + 1)):
            continue
        s = SWAY[(frame + ph) % 4]
        for k in range(L):
            put(img, x + s + k, y, W["dark"])
        for k in range(1, L - 1):
            put(img, x + s + k, y - 1, W["light"])


STONES = [   # a wet glint (h), lit top (a), the stone (b), its shaded side (c), the part under water (u)
    ["..hab...", ".aabbbc.", "abbbbbcc", "bbbbbccc", ".uuuuuu."],
    [".hab.", "abbbc", "bbbcc", ".uuu."],
    ["..ha..", ".abbbc", "abbbcc", "bbbccc", "uuuuu."],
    [".hb..", "abbbc", "abbcc", ".uuu."],
    ["...hab..", ".aabbbbc", "abbbbbcc", ".uuuuuu."],
]


class RiverStones(Ground):
    """Rounded wet stones in shallow water; walkable."""
    id = "river_stones"

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), W["body"], [(W["dark"], 0.16, 2), (W["light"], 0.04, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        n = [2, 1, 3, 2][variant]
        for i in range(n):
            rows = STONES[int(r.integers(0, len(STONES)))]
            h, w = len(rows), max(len(s) for s in rows)
            p = None
            for _ in range(40):
                x, y = int(r.integers(1, T - w)), int(r.integers(1, T - h))
                if free(ok, x, y, w, h):
                    p = (x, y)
                    break
            if not p:
                continue
            x, y = p
            ok[max(y - 1, 0):y + h + 1, max(x - 1, 0):x + w + 1] = False
            mossy = r.random() < 0.4
            for j, row in enumerate(rows):
                for i2, ch in enumerate(row):
                    if ch == ".":
                        continue
                    c = {"h": STONE["hi"], "a": STONE["lit"], "b": STONE["body"], "c": STONE["dark"], "u": W["dark"]}[ch]
                    if ch == "b" and (i2 * 3 + j * 5 + x) % 7 == 0:
                        c = STONE["dark"]
                    if mossy and ch == "a" and (i2 + j) % 2 == 0:
                        c = STONE["moss"]
                    put(img, x + i2, y + j, c)
                if "u" in row:   # the water laps the stone's foot: a pale ripple either side of the waterline
                    L = row.index("u")
                    put(img, x + L - 1, y + j, W["pale"])
                    put(img, x + len(row.rstrip(".")), y + j, W["light"])
        waves(img, r, ok, frame, 3)

    def rim(self, img, sh, frame):
        water_banks(img, sh, frame)


FOAM_RING = [(1, 0), (2, 0), (3, 1), (3, 2), (2, 3), (1, 3), (0, 2), (0, 1)]   # 8 steps round a 4x4 swirl


class FallsPool(Ground):
    """The white-flecked pool at the foot of the falls: deeper, churned water; foam swirls turn once round in 4 frames."""
    id = "falls_pool"
    frames = 4

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), W["dark"], [(W["deep"], 0.10, 2), (W["body"], 0.16, 2)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        for i in range([2, 1, 2, 3][variant]):
            p = None
            for _ in range(40):
                x, y = int(r.integers(1, T - 4)), int(r.integers(1, T - 4))
                if free(ok, x, y, 4, 4):
                    p = (x, y)
                    break
            ph = int(r.integers(0, 8))
            if not p:
                continue
            x, y = p
            ok[max(y - 1, 0):y + 5, max(x - 1, 0):x + 5] = False
            for dx, dy in FOAM_RING:             # the churned ring, lighter than the pool
                put(img, x + dx, y + dy, W["body"])
            for dx, dy in ((1, 1), (2, 2)):      # its darker eye
                put(img, x + dx, y + dy, W["deep"])
            h = (ph + frame * 2) % 8             # the foam running round it: two steps a frame
            for k, c in enumerate((W["white"], W["foam"], W["pale"], W["light"])):
                dx, dy = FOAM_RING[(h - k) % 8]
                put(img, x + dx, y + dy, c)
        for _ in range([5, 4, 6, 5][variant]):  # loose flecks of foam, each circling a pixel
            x, y = int(r.integers(1, T - 1)), int(r.integers(1, T - 1))
            ph = int(r.integers(0, 4))
            c = W["foam"] if r.random() < 0.6 else W["pale"]
            dx, dy = SWIRL[(frame + ph) % 4]
            if ok[y, x] and ok[y + dy, x + dx]:
                put(img, x + dx, y + dy, c)

    def rim(self, img, sh, frame):
        water_banks(img, sh, frame)


SWIRL = [(0, 0), (1, 0), (1, 1), (0, 1)]


class Current(Ground):
    """Shallow river water that flows: flow lines slide 4 px a frame downstream (16 px in 4 frames, so it loops),
    a bright head at the front of each so you can see which way it pushes. `axis` e (east) or s (south): the same
    water turned, drawn pixel by pixel (pixel art isn't rotated)."""
    frames = 4

    def __init__(self, axis):
        self.axis = axis
        self.id = "current_" + axis

    def base(self, salt, frame):
        img = speckle(rng("current", "base", salt), W["body"], [(W["dark"], 0.08, 2), (W["light"], 0.04, 1)])
        return img if self.axis == "e" else np.ascontiguousarray(img.transpose(1, 0, 2))

    def details(self, img, r, ok, frame, variant):
        def at(a, b):   # a along the flow, b across it
            return (a, b) if self.axis == "e" else (b, a)

        rows = [int(v) for v in r.permutation(np.arange(1, T - 1, 3))][:[3, 3, 4, 3][variant]]
        for b in rows:
            a0, L = int(r.integers(0, T)), int(r.integers(5, 9))
            for k in range(L):
                a = (a0 + frame * 4 + k) % T
                x, y = at(a, b)
                if not ok[y, x]:
                    continue
                c = W["pale"] if k == L - 1 else W["lighter"] if k >= L - 3 else W["light"]
                put(img, x, y, c)
                if 0 < k < L - 1:   # the trough behind the crest
                    x2, y2 = at(a, b + 1)
                    if ok[y2, x2]:
                        put(img, x2, y2, W["dark"])

    def rim(self, img, sh, frame):
        water_banks(img, sh, frame)


TERRAINS = {t.id: t for t in (MossGrass(), Roots(), RiverStones(), FallsPool(), Current("e"), Current("s"))}


# ---------- plans, preview, drawing lists, checks ----------

def to_plan(img, title):
    cols = {}
    rows = []
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    for y in range(img.shape[0]):
        row = ""
        for x in range(img.shape[1]):
            p = tuple(int(v) for v in img[y, x])
            if p[3] == 0:
                row += "."
                continue
            key = "#%02x%02x%02x" % p[:3] + ("" if p[3] == 255 else "%02x" % p[3])
            if key not in cols:
                cols[key] = letters[len(cols)]
            row += cols[key]
        rows.append(row)
    out = [f"# {title}", f"SIZE {img.shape[1]} {img.shape[0]}"] + [f"{v}={k}" for k, v in cols.items()] + rows
    return LF.join(out) + LF


def read_plan(name):
    pal, rows = {}, []
    for line in (PLANS / f"{name}.txt").read_text().splitlines():
        if line.startswith("#") or line.startswith("SIZE"):
            continue
        if len(line) > 1 and line[1] == "=":
            pal[line[0]] = line[2:]
            continue
        rows.append(line)
    return {(x, y): pal[c] for y, r in enumerate(rows) for x, c in enumerate(r) if c != "."}, (len(rows[0]), len(rows))


def write(name, text):
    with open(PLANS / f"{name}.txt", "w", newline="") as f:
        f.write(text)


def plans():
    PLANS.mkdir(parents=True, exist_ok=True)
    for t in TERRAINS.values():
        if t.frames == 1:
            write(t.id, to_plan(t.sheet(), f"{t.id}: dual-grid sheet"))
            write(f"{t.id}_fill", to_plan(t.fill_strip(), f"{t.id}: 4 middle tiles"))
        else:   # one plan per frame: frame k of <id>.aseprite, and of <id>_fill.aseprite (the 4 middle tiles)
            for k in range(t.frames):
                write(f"{t.id}_f{k}", to_plan(t.sheet(k), f"{t.id}: dual-grid sheet, frame {k}"))
                strip = blank(4 * T, T)
                for v in range(4):
                    strip[:, v * T:(v + 1) * T] = t.fill(v, k)
                write(f"{t.id}_fill_f{k}", to_plan(strip, f"{t.id}: 4 middle tiles, frame {k}"))
    ok = {"#" + c for c in R64}
    bad = 0
    for f in PLANS.glob("*.txt"):
        P, _ = read_plan(f.stem)
        bad += sum(1 for v in P.values() if v[:7] not in ok)
    print("plans written; colours off Resurrect 64:", bad)


def ops(name, base=None):
    """What to draw: a body colour to lay down first (a rectangle, or bucket fills) and then single pixels."""
    P, (w, h) = read_plan(name)
    if base:
        B, _ = read_plan(base)
        d = [{"x": x, "y": y, "color": P.get((x, y)) or "#00000000"}
             for (x, y) in sorted(set(P) | set(B), key=lambda t: (t[1], t[0])) if P.get((x, y)) != B.get((x, y))]
        print(json.dumps(d, separators=(",", ":")))
        return
    from collections import Counter
    body = Counter(P.values()).most_common(1)[0][0]
    if len(P) == w * h and all(len(v) == 7 for v in P.values()):
        px = [{"x": x, "y": y, "color": c} for (x, y), c in sorted(P.items(), key=lambda t: (t[0][1], t[0][0])) if c != body]
        print(json.dumps({"rect": body, "n": len(px), "pixels": px}, separators=(",", ":")))
        return
    # see-through sheet: draw every other pixel, then bucket-fill the body colour where a fill can't leak
    want = {k for k, c in P.items() if c == body}
    # body pixels next to see-through ones are drawn too: they wall the fills in, so a fill can't leak out
    rim = {(x, y) for (x, y) in want if any(0 <= x + dx < w and 0 <= y + dy < h and (x + dx, y + dy) not in P
                                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    want -= rim
    drawn = {k for k, c in P.items() if c != body} | rim
    seen, seeds, extra = set(), [], []
    for start in sorted(want, key=lambda t: (t[1], t[0])):
        if start in seen:
            continue
        comp, leak, stack = [], False, [start]
        seen.add(start)
        while stack:
            x, y = stack.pop()
            comp.append((x, y))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if not (0 <= q[0] < w and 0 <= q[1] < h) or q in drawn or q in seen:
                    continue
                if q not in want:
                    leak = True
                    continue
                seen.add(q)
                stack.append(q)
        if leak or len(comp) < 6:
            extra += comp
        else:
            seeds.append(min(comp, key=lambda t: (t[1], t[0])))
    px = [{"x": x, "y": y, "color": P[(x, y)]} for (x, y) in sorted(drawn | set(extra), key=lambda t: (t[1], t[0]))]
    print(json.dumps({"body": body, "seeds": seeds, "n": len(px), "pixels": px}, separators=(",", ":")))


def check(name, png, x0=0):
    from PIL import Image
    P, (w, h) = read_plan(name)
    im = Image.open(png).convert("RGBA")
    off = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = im.getpixel((x0 + x, y))
            got = None if a == 0 else "#%02x%02x%02x" % (r, g, b) + ("" if a == 255 else "%02x" % a)
            if got != P.get((x, y)):
                off.append((x, y, got, P.get((x, y))))
    print(name, "size", im.size, "pixels off:", len(off), off[:12])


def assemble(tid, sheets_png, fills_png, out_dir):
    """The game's four files for an animated terrain, cut from the two exported spritesheets (nothing is drawn
    here): <id>_anim.png is the sheets' export as it is; <id>.png its frame 0; <id>_fill_anim.png the middle tiles
    down by frames across; <id>_fill.png that's top row (the 4 frames of middle tile 0)."""
    from PIL import Image
    out = Path(out_dir)
    sheets = Image.open(sheets_png).convert("RGBA")
    fills = Image.open(fills_png).convert("RGBA")   # 256x16: frame k's 4 middle tiles at x = 64k
    assert sheets.size == (256, 64) and fills.size == (256, 16), (sheets.size, fills.size)
    sheets.save(out / f"{tid}_anim.png")
    sheets.crop((0, 0, 64, 64)).save(out / f"{tid}.png")
    fa = Image.new("RGBA", (64, 64))
    for k in range(4):
        for v in range(4):
            fa.paste(fills.crop((64 * k + T * v, 0, 64 * k + T * (v + 1), T)), (T * k, T * v))
    fa.save(out / f"{tid}_fill_anim.png")
    fa.crop((0, 0, 64, T)).save(out / f"{tid}_fill.png")
    print("wrote", [f"{tid}{s}.png" for s in ("", "_anim", "_fill", "_fill_anim")])


def preview():
    """A test map: moss grass everywhere, patches of roots and river stones, drawn by the dual grid, x3."""
    from PIL import Image
    cols, rows = 14, 9
    lay = {
        "roots": {(x, y) for x in range(2, 6) for y in range(1, 4)} | {(6, 2), (3, 4)},
        "river_stones": {(x, y) for x in range(8, 13) for y in range(4, 8)} | {(9, 3), (7, 6), (10, 8)},
    }
    out = Image.new("RGBA", (cols * T, rows * T))
    g = TERRAINS["moss_grass"]
    for ty in range(rows):
        for tx in range(cols):
            f = g.fill((tx * 5 + ty * 3) % 4)
            out.alpha_composite(Image.fromarray(f, "RGBA"), (tx * T, ty * T))
    for tid, tiles in lay.items():
        t = TERRAINS[tid]
        sheet, fills = t.sheet(), t.fill_strip()
        for cy in range(rows + 1):
            for cx in range(cols + 1):
                m = ((1 if (cx - 1, cy - 1) in tiles else 0) | (2 if (cx, cy - 1) in tiles else 0)
                     | (4 if (cx - 1, cy) in tiles else 0) | (8 if (cx, cy) in tiles else 0))
                if m == 0:
                    continue
                if m == 15:
                    v = (cx * 7 + cy * 5) % 4
                    tile = fills[:, v * T:(v + 1) * T]
                else:
                    tile = sheet[(m // 4) * T:(m // 4 + 1) * T, (m % 4) * T:(m % 4 + 1) * T]
                out.alpha_composite(Image.fromarray(np.ascontiguousarray(tile), "RGBA"), (cx * T - 8, cy * T - 8))
    big = out.resize((out.width * 3, out.height * 3), Image.NEAREST)
    p = Path(sys.argv[2] if len(sys.argv) > 2 else "ground_preview.png")
    big.save(p)
    print(p)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "plans":
        plans()
    elif cmd == "preview":
        preview()
    elif cmd == "ops":
        ops(sys.argv[2], sys.argv[4] if len(sys.argv) > 4 else None)
    elif cmd == "check":
        check(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 0)
    elif cmd == "assemble":
        assemble(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
