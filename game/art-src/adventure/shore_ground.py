"""Lantern bay shore ground for Adventure (game/adventure-areas-art-brief.md section 1), on Resurrect 64.

The same helper as ground_v2.py (Willow falls): it works out each pixel by the rules of game/ART-STYLE.md, the
rules the original sand, shallows and mud follow (terrain/terrain.py), and only the dual-grid outlines come from
terrain/corners.py. Every pixel is then drawn into the .aseprite through the Aseprite MCP and the export checked
against the plan. Dusk on the outer coast: navy water, grey-pink wet sand, sea-glass green, small amber sparks.

    wet_sand   wet sand, a touch lower than dry sand (smooth, like sand): sky sheen, ripples, worm casts, sea glass
    shingle    a low bank of pebbles (smooth, a bump like grass)
    rock_pool  a pool in the black wreck-rock (smooth, animated 4 frames, like shallows): anemones, a starfish, weed
    kelp_bed   dark wet ground under washed-up kelp (smooth, animated 4 frames, like mud): the fronds sway

    .venv/Scripts/python game/art-src/adventure/shore_ground.py plans          write the plans (plans/ground/*.txt)
    .venv/Scripts/python game/art-src/adventure/shore_ground.py preview [png]  a test map, for looking at
ops, check and assemble are ground_v2.py's (the plans sit in the same folder).
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ground_v2 as g  # noqa: E402
from ground_v2 import T, hx, rng, blank, put, speckle, free, stamp, Ground, each, SHADOW, SOFT, SHADE_DOWN  # noqa: E402

# ---------- colours (Resurrect 64) ----------

SAND = {k: hx(v) for k, v in dict(deep="#3e3546", dark="#625565", shade="#966c6c", body="#ab947a", lit="#fdcbb0",
                                   sheen="#c7dcd0", sky="#9babb2").items()}
GLASS = {k: hx(v) for k, v in dict(green="#30e1b9", teal="#0eaf9b", pale="#8ff8e2", amber="#f9c22b",
                                    orange="#e6904e").items()}
SHELLC = {"a": hx("#ffffff"), "b": hx("#fdcbb0"), "c": hx("#cf657f"), "s": SHADOW}
PEB = {k: hx(v) for k, v in dict(deep="#3e3546", dark="#625565", body="#7f708a", lit="#9babb2", hi="#c7dcd0",
                                  warm="#966c6c", warmlit="#ab947a", warmdark="#694f62").items()}
POOL = {k: hx(v) for k, v in dict(navy="#323353", dark="#0b5e65", body="#0b8a8f", light="#0eaf9b", crest="#30e1b9",
                                   pale="#8ff8e2", foam="#c7dcd0", white="#ffffff").items()}
ROCK = [hx("#7f708a"), hx("#625565"), hx("#3e3546"), hx("#2e222f")]   # lit top, face, deep face, crack
ANEM = {"a": hx("#f68181"), "b": hx("#cf657f"), "c": hx("#a24b6f"), "d": hx("#753c54")}
STAR = {"a": hx("#fbb954"), "b": hx("#e6904e"), "c": hx("#cd683d")}
WEED = {"a": hx("#91db69"), "b": hx("#1ebc73"), "c": hx("#239063"), "d": hx("#165a4c")}
KELP = {k: hx(v) for k, v in dict(bed="#374e4a", wet="#313638", deep="#2e222f", sage="#547e64", dark="#4c3e24",
                                   body="#676633", lit="#a2a947", hi="#d5e04b", gloss="#9babb2").items()}

for a, b in (("ab947a", "966c6c"), ("966c6c", "625565"), ("fdcbb0", "ab947a"), ("c7dcd0", "9babb2"),
             ("9babb2", "7f708a"), ("7f708a", "625565"), ("625565", "3e3546"), ("694f62", "3e3546"),
             ("30e1b9", "0eaf9b"), ("374e4a", "313638"), ("547e64", "374e4a"), ("676633", "4c3e24")):
    SHADE_DOWN[hx(a)[:3]] = hx(b)

SWAY = [0, 1, 1, 0]


def ripple(img, r, ok, dark, lit, n=(5, 9)):
    """A short curved ripple in the sand: a shaded line with a lit line just above it, bowed in the middle."""
    L = int(r.integers(*n))
    mid = L // 2
    for _ in range(40):
        x, y = int(r.integers(1, T - L)), int(r.integers(2, T - 2))
        if not free(ok, x, y - 1, L, 3, 0):
            continue
        for i in range(L):
            yy = y + (1 if abs(i - mid) <= L // 4 else 0)
            put(img, x + i, yy, dark)
            if 0 < i < L - 1:
                put(img, x + i, yy - 1, lit)
        ok[max(y - 2, 0):y + 3, max(x - 1, 0):x + L + 1] = False
        return


def rim_dip(img, sh, deep, mid, lit, side):
    """Ground a touch lower than what's round it: far (north) and west rims in shade, the near rims lit."""
    for x, y in each(sh):
        if sh.dN[y, x] == 1 or sh.dW[y, x] == 1:
            img[y, x] = deep
        elif sh.dN[y, x] == 2:
            img[y, x] = mid
        elif sh.dS[y, x] == 1:
            img[y, x] = lit
        elif sh.dE[y, x] == 1:
            img[y, x] = side


# ---------- wet sand ----------

class WetSand(Ground):
    """The flats the tide has just left: darker than dry sand, with the dusk sky shining in a film of water."""
    id = "wet_sand"

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), SAND["body"],
                       [(SAND["shade"], 0.18, 2), (SAND["lit"], 0.05, 1), (SAND["sheen"], 0.02, 1),
                        (SAND["dark"], 0.02, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        if variant == 0:   # a film of water catching the sky: a pale streak over a grey one
            L = int(r.integers(4, 7))
            for _ in range(40):
                x, y = int(r.integers(1, T - L - 1)), int(r.integers(2, T - 2))
                if free(ok, x, y, L + 1, 2, 0):
                    for i in range(L):
                        put(img, x + i, y, SAND["sheen"] if 0 < i < L - 1 else SAND["sky"])
                        if 0 < i < L:
                            put(img, x + i + 1, y + 1, SAND["sky"] if i < L - 1 else SAND["shade"])
                    ok[max(y - 1, 0):y + 3, max(x - 1, 0):x + L + 2] = False
                    break
        ripple(img, r, ok, SAND["shade"], SAND["lit"])
        if variant == 1:   # a chip of sea glass, its lit edge up-left
            stamp(img, ok, r, ["ab", "bs"], {"a": GLASS["pale"], "b": GLASS["green"], "s": SHADOW})
            stamp(img, ok, r, ["ab.", ".bs"], {"a": SAND["lit"], "b": SAND["dark"], "s": SHADOW})   # worm cast
        elif variant == 2:
            stamp(img, ok, r, [".ab", "abb", "bcs"], SHELLC)
        elif variant == 3:
            for _ in range(2):   # worm casts
                stamp(img, ok, r, ["ab.", ".bs"], {"a": SAND["lit"], "b": SAND["dark"], "s": SHADOW})
            stamp(img, ok, r, ["a", "s"], {"a": GLASS["amber"], "s": SHADOW})   # a spark of lantern glass

    def rim(self, img, sh, frame):
        rim_dip(img, sh, SAND["dark"], SAND["shade"], SAND["lit"], SAND["shade"])


# ---------- shingle ----------

PEBBLES = [[".ab", "abc", "ccs"], [".aab", "abbc", ".ccs"], ["ab", "cs"], [".ab.", "abbc", "bccs"], ["aab", "bcs"]]


class Shingle(Ground):
    """A low bank of rounded grey pebbles, a few warm ones among them; a bump, like grass."""
    id = "shingle"

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), PEB["dark"],
                       [(PEB["deep"], 0.18, 2), (PEB["body"], 0.10, 2), (PEB["warmdark"], 0.04, 1), (PEB["lit"], 0.02, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        for i in range([6, 5, 7, 6][variant]):
            rows = PEBBLES[int(r.integers(0, len(PEBBLES)))]
            if r.random() < 0.3:
                cmap = {"a": SAND["lit"], "b": PEB["warmlit"], "c": PEB["warm"], "s": SHADOW}
            else:
                cmap = {"a": PEB["hi"], "b": PEB["lit"], "c": PEB["body"], "s": SHADOW}
            stamp(img, ok, r, rows, cmap)
        if variant == 3:
            stamp(img, ok, r, ["a", "s"], {"a": GLASS["amber"], "s": SHADOW})
        if variant == 1:
            stamp(img, ok, r, ["ab", "bs"], {"a": GLASS["pale"], "b": GLASS["green"], "s": SHADOW})

    def rim(self, img, sh, frame):
        for x, y in each(sh):
            if sh.dS[y, x] == 1:
                img[y, x] = hx("#2e222f")
            elif sh.dS[y, x] == 2:
                img[y, x] = PEB["deep"]
            elif sh.dN[y, x] == 1:
                img[y, x] = PEB["lit"] if (x * 5 + y) % 3 else PEB["hi"]
            elif sh.dE[y, x] == 1:
                img[y, x] = PEB["deep"]
            elif sh.dW[y, x] == 1:
                img[y, x] = PEB["body"]

    def outside(self, img, sh, frame):
        r = rng(self.id, "spill", sh.bits)
        for y in range(T):   # a few pebbles rolled off the bank
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and (sh.inside(x - 1, y) or sh.inside(x + 1, y)
                                                               or sh.inside(x, y - 1)) and r.random() < 0.10:
                    put(img, x, y, PEB["lit"] if r.random() < 0.5 else PEB["body"])
        for y in range(T):   # the soft shadow under the bank's south edge
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and sh.inside(x, y - 1):
                    put(img, x, y, SOFT)


# ---------- rock pool ----------

def rock_banks(img, sh, frame):
    """A pool sunk in the black wreck-rock: the far rock face along the north edge, thin rock sides, foam at the near edge."""
    for x, y in each(sh):
        dn, ds, dw, de = sh.dN[y, x], sh.dS[y, x], sh.dW[y, x], sh.dE[y, x]
        if dn <= 3:
            img[y, x] = ROCK[dn - 1] if not (dn == 2 and (x * 7 + y) % 5 == 0) else ROCK[3]
            if dn == 1 and dw == 1:
                img[y, x] = ROCK[1]
        elif dn == 4:
            img[y, x] = POOL["navy"] if (x * 3 + frame * 2) % 7 else POOL["light"]
        elif dn == 5:
            img[y, x] = POOL["dark"]
        elif dw == 1:
            img[y, x] = ROCK[2]
        elif de == 1:
            img[y, x] = ROCK[0]
        elif ds == 1:
            img[y, x] = POOL["foam"] if (x + frame * 3) % 6 else POOL["white"]
        elif ds == 2:
            img[y, x] = POOL["pale"]
        elif ds == 3 or (ds == 4 and (x + y) % 2):
            img[y, x] = POOL["light"]
        elif dw == 2:
            img[y, x] = POOL["dark"]


def waves(img, r, ok, frame, n):
    for _ in range(n):
        L = int(r.integers(3, 6))
        x, y = int(r.integers(0, T - L - 2)), int(r.integers(1, T))
        ph = int(r.integers(0, 4))
        if not all(ok[y, x + k] and ok[y - 1, x + k] for k in range(L + 1)):
            continue
        s = SWAY[(frame + ph) % 4]
        for k in range(L):
            put(img, x + s + k, y, POOL["dark"])
        for k in range(1, L - 1):
            put(img, x + s + k, y - 1, POOL["light"])


def find(ok, r, w, h):
    for _ in range(40):
        x, y = int(r.integers(1, T - w)), int(r.integers(1, T - h))
        if free(ok, x, y, w, h):
            ok[max(y - 1, 0):y + h + 1, max(x - 1, 0):x + w + 1] = False
            return x, y
    return None


class RockPool(Ground):
    """A tide pool in the black wreck-rock: a sea anemone that opens and closes, a starfish, weed that sways."""
    id = "rock_pool"
    frames = 4

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), POOL["body"], [(POOL["dark"], 0.16, 2), (POOL["light"], 0.05, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        if variant == 1:   # an anemone: the tentacles open (frames 0, 1) and curl in (2, 3)
            p = find(ok, r, 4, 4)
            if p:
                x, y = p
                rows = [".ab.", "abbc", "cbbd", ".dd."] if frame < 2 else ["....", ".ab.", "cbbd", ".dd."]
                for j, row in enumerate(rows):
                    for i, ch in enumerate(row):
                        if ch != ".":
                            put(img, x + i, y + j, ANEM[ch])
                put(img, x + 4, y + 2, POOL["dark"])
        if variant == 3:   # a starfish on a stone, still
            p = find(ok, r, 5, 4)
            if p:
                x, y = p
                for j, row in enumerate(["..a..", "abbbc", ".bcb.", ".c.c."]):
                    for i, ch in enumerate(row):
                        if ch != ".":
                            put(img, x + i, y + j, STAR[ch])
                put(img, x + 4, y + 2, POOL["dark"])
                put(img, x + 2, y + 4, POOL["dark"])
        if variant in (0, 2):   # weed rooted in a crack, its tips swaying a pixel
            p = find(ok, r, 4, 5)
            if p:
                x, y = p
                for k, (sx, h) in enumerate(((0, 4), (2, 3))):
                    put(img, x + sx, y + 4, WEED["d"])
                    for j in range(1, h):
                        s = SWAY[(frame + k) % 4] if j >= h - 1 else 0
                        put(img, x + sx + s, y + 4 - j, WEED["c"] if j < h - 1 else WEED["b"])
                    put(img, x + sx + SWAY[(frame + k) % 4], y + 4 - h, WEED["a"])
        waves(img, r, ok, frame, 3)
        for _ in range(2):   # glints of the last light, winking on and off
            x, y = int(r.integers(1, T - 1)), int(r.integers(1, T - 1))
            ph = int(r.integers(0, 4))
            if ok[y, x] and (frame + ph) % 4 < 2:
                put(img, x, y, POOL["pale"])

    def rim(self, img, sh, frame):
        rock_banks(img, sh, frame)


# ---------- kelp bed ----------

class KelpBed(Ground):
    """Dark wet ground under washed-up kelp: olive ribbons with float bladders; their loose ends sway in the wash."""
    id = "kelp_bed"
    frames = 4

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), KELP["bed"],
                       [(KELP["wet"], 0.26, 2), (KELP["sage"], 0.10, 2), (KELP["deep"], 0.03, 1)])

    def frond(self, img, r, ok, frame, ph):
        """A ribbon of kelp lying roughly east-west, 2 px wide: lit top edge, body, dark underside; the east end sways."""
        L = int(r.integers(8, 14))
        for _ in range(40):
            x, y = int(r.integers(0, T - L - 1)), int(r.integers(1, T - 5))
            if free(ok, x, y, L, 5, 0):
                break
        else:
            return
        wave = [0, 0, 1, 1, 1, 0, 0, 1, 1, 1][int(r.integers(0, 3)):] + [0] * 10
        bl = int(r.integers(1, L - 3))
        for i in range(L):
            dy = wave[i]
            if i >= L - 3:   # the loose end lifts and falls with the wash
                dy += SWAY[(frame + ph) % 4]
            put(img, x + i, y + dy, KELP["lit"] if (i + ph) % 3 == 0 else KELP["body"])
            put(img, x + i, y + dy + 1, KELP["body"])
            put(img, x + i, y + dy + 2, KELP["dark"])
            put(img, x + i, y + dy + 3, KELP["deep"])
            if i == bl:   # a float bladder on the ribbon, lit up-left
                put(img, x + i, y + dy, KELP["hi"])
                put(img, x + i, y + dy + 1, KELP["lit"])
        ok[max(y - 1, 0):y + 6, max(x - 1, 0):x + L + 1] = False

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        for k in range([2, 1, 2, 2][variant]):
            self.frond(img, r, ok, frame, int(r.integers(0, 4)))
        if variant == 1:   # a pool of water left in a hollow, the sky in it
            p = find(ok, r, 4, 2)
            if p:
                x, y = p
                for i, c in enumerate((KELP["wet"], KELP["gloss"], KELP["gloss"], KELP["wet"])):
                    put(img, x + i, y, c)
                for i in range(1, 4):
                    put(img, x + i, y + 1, KELP["wet"])
        for _ in range(3):   # wet glints that come and go
            x, y = int(r.integers(1, T - 1)), int(r.integers(1, T - 1))
            ph = int(r.integers(0, 4))
            if ok[y, x] and (frame + ph) % 4 == 0:
                put(img, x, y, KELP["gloss"])

    def rim(self, img, sh, frame):
        rim_dip(img, sh, KELP["deep"], KELP["wet"], KELP["sage"], KELP["wet"])


TERRAINS = {t.id: t for t in (WetSand(), Shingle(), RockPool(), KelpBed())}


def plans():
    g.PLANS.mkdir(parents=True, exist_ok=True)
    ok = {"#" + c for c in g.R64}
    bad = 0
    for t in TERRAINS.values():
        names = []
        if t.frames == 1:
            g.write(t.id, g.to_plan(t.sheet(), f"{t.id}: dual-grid sheet"))
            g.write(f"{t.id}_fill", g.to_plan(t.fill_strip(), f"{t.id}: 4 middle tiles"))
            names = [t.id, f"{t.id}_fill"]
        else:
            for k in range(t.frames):
                g.write(f"{t.id}_f{k}", g.to_plan(t.sheet(k), f"{t.id}: dual-grid sheet, frame {k}"))
                strip = blank(4 * T, T)
                for v in range(4):
                    strip[:, v * T:(v + 1) * T] = t.fill(v, k)
                g.write(f"{t.id}_fill_f{k}", g.to_plan(strip, f"{t.id}: 4 middle tiles, frame {k}"))
                names += [f"{t.id}_f{k}", f"{t.id}_fill_f{k}"]
        for n in names:
            P, _ = g.read_plan(n)
            bad += sum(1 for v in P.values() if v[:7] not in ok)
    print("shore plans written; colours off Resurrect 64:", bad)


def preview():
    """A test beach at 3x: wet sand everywhere, a shingle bank, a rock pool, a kelp bed; frame 0 and frame 2."""
    from PIL import Image
    cols, rows = 14, 9
    lay = {
        "shingle": {(x, y) for x in range(0, 5) for y in range(0, 3)} | {(5, 1)},
        "kelp_bed": {(x, y) for x in range(2, 6) for y in range(5, 8)} | {(6, 6)},
        "rock_pool": {(x, y) for x in range(8, 13) for y in range(3, 7)} | {(9, 2), (7, 5)},
    }
    shots = []
    for frame in (0, 2):
        out = Image.new("RGBA", (cols * T, rows * T))
        w = TERRAINS["wet_sand"]
        for ty in range(rows):
            for tx in range(cols):
                out.alpha_composite(Image.fromarray(w.fill((tx * 5 + ty * 3) % 4), "RGBA"), (tx * T, ty * T))
        for tid, tiles in lay.items():
            t = TERRAINS[tid]
            f = frame if t.frames > 1 else 0
            sheet = t.sheet(f)
            fills = [t.fill(v, f) for v in range(4)]
            for cy in range(rows + 1):
                for cx in range(cols + 1):
                    m = ((1 if (cx - 1, cy - 1) in tiles else 0) | (2 if (cx, cy - 1) in tiles else 0)
                         | (4 if (cx - 1, cy) in tiles else 0) | (8 if (cx, cy) in tiles else 0))
                    if m == 0:
                        continue
                    tile = fills[(cx * 7 + cy * 5) % 4] if m == 15 else \
                        sheet[(m // 4) * T:(m // 4 + 1) * T, (m % 4) * T:(m % 4 + 1) * T]
                    out.alpha_composite(Image.fromarray(np.ascontiguousarray(tile), "RGBA"), (cx * T - 8, cy * T - 8))
        shots.append(out)
    both = Image.new("RGBA", (cols * T * 2 + 8, rows * T), (20, 20, 20, 255))
    both.alpha_composite(shots[0], (0, 0))
    both.alpha_composite(shots[1], (cols * T + 8, 0))
    p = Path(sys.argv[2] if len(sys.argv) > 2 else "shore_preview.png")
    both.resize((both.width * 3, both.height * 3), Image.NEAREST).save(p)
    print(p)


if __name__ == "__main__":
    {"plans": plans, "preview": preview}[sys.argv[1]]()
