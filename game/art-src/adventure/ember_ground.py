"""Ember springs ground for Adventure (game/adventure-areas-art-brief.md section 2), on Resurrect 64.

The same helper as ground_v2.py and shore_ground.py: each pixel is worked out by the rules of game/ART-STYLE.md (the
rules the original dirt and spring follow), only the dual-grid outlines come from terrain/corners.py. Every pixel is
then drawn into the .aseprite through the Aseprite MCP and the export checked against the plan.

    cooled_crust  old lava, cooled into dark plates (smooth, a low bump like grass): cracked charcoal plates, ash
                  dust, a crack still glowing red here and there, a cinder newt's little tracks
    mineral_pool  a hot spring in pale mineral crust (smooth, animated 4 frames, in the style of spring): teal
                  water, cream travertine banks with rust stains, bubbles rising and popping, a mineral film

    .venv/Scripts/python game/art-src/adventure/ember_ground.py plans          write the plans (plans/ground/*.txt)
    .venv/Scripts/python game/art-src/adventure/ember_ground.py preview [png]  a test map, for looking at
ops, check and assemble are ground_v2.py's (the plans sit in the same folder).
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ground_v2 as g  # noqa: E402
from ground_v2 import T, hx, rng, blank, put, speckle, free, stamp, Ground, each, SOFT, SHADE_DOWN  # noqa: E402

CRUST = {k: hx(v) for k, v in dict(black="#2e222f", deep="#45293f", body="#3e3546", lit="#625565", hi="#7f708a",
                                    ash="#9babb2", ember="#6e2727", red="#b33831", glow="#fb6b1d",
                                    gold="#f9c22b").items()}
POOL = {k: hx(v) for k, v in dict(navy="#323353", dark="#0b5e65", body="#0b8a8f", light="#0eaf9b", crest="#30e1b9",
                                   pale="#8ff8e2", white="#ffffff").items()}
TRAV = {k: hx(v) for k, v in dict(cream="#c7dcd0", grey="#9babb2", mid="#7f708a", dark="#625565",
                                   rust="#cd683d", ochre="#e6904e").items()}

for a, b in (("3e3546", "2e222f"), ("0b8a8f", "0b5e65"), ("0eaf9b", "0b8a8f"), ("0b5e65", "323353"), ("625565", "3e3546"), ("7f708a", "625565"), ("45293f", "2e222f"),
             ("9babb2", "7f708a"), ("c7dcd0", "9babb2"), ("6e2727", "45293f"), ("b33831", "6e2727")):
    SHADE_DOWN[hx(a)[:3]] = hx(b)


def crack(img, r, ok, glow=False):
    """A jagged crack between two crust plates: a dark seam with its lit lip on the upper-left side; a glowing one
    keeps a red core with an orange spark in it."""
    L = int(r.integers(5, 9))
    for _ in range(40):
        x, y = int(r.integers(1, T - L - 1)), int(r.integers(2, T - 3))
        if free(ok, x, y - 1, L, 4, 0):
            break
    else:
        return
    dy = 0
    path = []
    for i in range(L):
        if i and r.random() < 0.4:
            dy = max(-1, min(1, dy + (1 if r.random() < 0.5 else -1)))
        path.append((x + i, y + dy))
    for k, (px, py) in enumerate(path):
        hot = glow and 1 <= k <= L - 2
        put(img, px, py, CRUST["red"] if hot else CRUST["black"])
        put(img, px, py - 1, CRUST["lit"])
        if hot and k == L // 2:
            put(img, px, py, CRUST["glow"])
    if glow:
        put(img, path[L // 2][0], path[L // 2][1] + 1, CRUST["ember"])
    ok[max(y - 3, 0):y + 4, max(x - 1, 0):x + L + 1] = False


class CooledCrust(Ground):
    """Old lava, cooled into dark charcoal plates; ash in the hollows, a crack or two still warm."""
    id = "cooled_crust"

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), CRUST["deep"],
                       [(CRUST["body"], 0.20, 2), (CRUST["black"], 0.06, 1), (CRUST["lit"], 0.04, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        crack(img, r, ok, glow=variant in (1, 3))
        crack(img, r, ok)
        crack(img, r, ok)
        if variant == 0:   # a drift of ash in a hollow
            stamp(img, ok, r, [".ab.", "abbc"], {"a": CRUST["ash"], "b": CRUST["hi"], "c": CRUST["lit"]})
        elif variant == 2:   # a cinder newt's tracks: little paired prints walking by
            x0, y0 = int(r.integers(2, 6)), int(r.integers(3, 6))
            for k in range(4):
                for dx, dy in ((0, 0), (1, 2)):
                    px, py = x0 + k * 3 + dx, y0 + (k % 2) * 3 + dy
                    if 0 < px < T - 1 and 0 < py < T - 1 and ok[py, px]:
                        put(img, px, py, CRUST["black"])
                        put(img, px - 1, py, CRUST["lit"])
        elif variant == 3:   # a lump of pale pumice
            stamp(img, ok, r, [".ab", "abc", "bcs"],
                  {"a": CRUST["ash"], "b": CRUST["hi"], "c": CRUST["lit"], "s": CRUST["black"]})

    def rim(self, img, sh, frame):
        for x, y in each(sh):
            if sh.dS[y, x] == 1:
                img[y, x] = CRUST["black"]
            elif sh.dS[y, x] == 2:
                img[y, x] = CRUST["deep"]
            elif sh.dN[y, x] == 1:
                img[y, x] = CRUST["hi"] if (x * 5 + y) % 4 == 0 else CRUST["lit"]
            elif sh.dN[y, x] == 2:
                img[y, x] = CRUST["body"]
            elif sh.dE[y, x] == 1:
                img[y, x] = CRUST["black"]
            elif sh.dW[y, x] == 1:
                img[y, x] = CRUST["lit"]

    def outside(self, img, sh, frame):
        for y in range(T):   # the soft shadow under the crust's south edge
            for x in range(T):
                if not sh.ins[y, x] and img[y, x, 3] == 0 and sh.inside(x, y - 1):
                    put(img, x, y, SOFT)


BUBBLE = [None, ["a"], ["ab", "bc"], [".a.", "a.b", ".b."]]   # a bubble rising: a dot, a bead, then it pops (a ring)


class MineralPool(Ground):
    """A hot spring sunk in pale mineral crust: teal water, cream travertine banks stained rust, bubbles that rise
    and pop, a film of minerals drifting."""
    id = "mineral_pool"
    frames = 4

    def base(self, salt, frame):
        return speckle(rng(self.id, "base", salt), POOL["body"], [(POOL["dark"], 0.16, 2), (POOL["light"], 0.06, 1)])

    def details(self, img, r, ok, frame, variant):
        ok = ok.copy()
        for k in range([2, 1, 2, 1][variant]):   # bubbles, each at its own point in the loop
            for _ in range(40):
                x, y = int(r.integers(2, T - 4)), int(r.integers(2, T - 4))
                if free(ok, x, y, 3, 3):
                    break
            else:
                continue
            ok[max(y - 1, 0):y + 4, max(x - 1, 0):x + 4] = False
            rows = BUBBLE[(frame + k * 2 + variant) % 4]
            if rows:
                cmap = {"a": POOL["white"], "b": POOL["pale"], "c": POOL["crest"]}
                for j, row in enumerate(rows):
                    for i, ch in enumerate(row):
                        if ch != ".":
                            put(img, x + i, y + j, cmap[ch])
        # a mineral film: a pale streak that drifts a pixel to the east each frame, wrapping round the tile
        L = 4 + variant % 2
        fy = int(r.integers(3, T - 3))
        fx = int(r.integers(0, T))
        for i in range(L):
            xx = (fx + frame + i) % T
            if ok[fy, xx]:
                put(img, xx, fy, POOL["crest"] if 0 < i < L - 1 else POOL["light"])
        for _ in range(2):   # glints that wink
            x, y = int(r.integers(1, T - 1)), int(r.integers(1, T - 1))
            ph = int(r.integers(0, 4))
            if ok[y, x] and (frame + ph) % 4 < 2:
                put(img, x, y, POOL["pale"])

    def rim(self, img, sh, frame):
        for x, y in each(sh):
            dn, ds, dw, de = sh.dN[y, x], sh.dS[y, x], sh.dW[y, x], sh.dE[y, x]
            if dn == 1:
                img[y, x] = TRAV["cream"] if dw != 1 else TRAV["grey"]
            elif dn == 2:
                img[y, x] = TRAV["rust"] if (x * 7 + y) % 9 == 0 else TRAV["grey"]
            elif dn == 3:
                img[y, x] = TRAV["mid"]
            elif dn == 4:
                img[y, x] = POOL["navy"] if (x * 3 + frame * 2) % 7 else POOL["dark"]
            elif dn == 5:
                img[y, x] = POOL["dark"]
            elif dw == 1:
                img[y, x] = TRAV["grey"]
            elif de == 1:
                img[y, x] = TRAV["cream"]
            elif ds == 1:
                img[y, x] = TRAV["cream"] if (x + frame * 3) % 6 else POOL["white"]
            elif ds == 2:
                img[y, x] = POOL["pale"]
            elif ds == 3:
                img[y, x] = POOL["crest"] if (x + frame) % 3 else POOL["light"]
            elif dw == 2:
                img[y, x] = POOL["dark"]


TERRAINS = {t.id: t for t in (CooledCrust(), MineralPool())}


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
    print("ember ground plans written; colours off Resurrect 64:", bad)


def compose(frame, cols=14, rows=9, base_tid="ash", lay=None):
    """A test map: the arena's ash everywhere, a cooled crust flow and a mineral pool, drawn by the dual grid."""
    from PIL import Image
    lay = lay or {
        "cooled_crust": {(x, y) for x in range(0, 6) for y in range(0, 4)} | {(6, 1), (2, 4), (3, 5)},
        "mineral_pool": {(x, y) for x in range(8, 13) for y in range(3, 7)} | {(9, 2), (7, 5), (10, 7)},
    }
    out = Image.new("RGBA", (cols * T, rows * T))
    fill = Image.open(f"web/game-art/battle/terrain/{base_tid}_fill.png").convert("RGBA")
    for ty in range(rows):
        for tx in range(cols):
            v = (tx * 5 + ty * 3) % 4
            out.alpha_composite(fill.crop((v * T, 0, (v + 1) * T, T)), (tx * T, ty * T))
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
    return out


def preview():
    from PIL import Image
    shots = [compose(f) for f in (0, 2)]
    w, h = shots[0].size
    both = Image.new("RGBA", (w * 2 + 8, h), (20, 20, 20, 255))
    both.alpha_composite(shots[0], (0, 0))
    both.alpha_composite(shots[1], (w + 8, 0))
    p = Path(sys.argv[2] if len(sys.argv) > 2 else "ember_ground_preview.png")
    both.resize((both.width * 3, both.height * 3), Image.NEAREST).save(p)
    print(p)


if __name__ == "__main__":
    {"plans": plans, "preview": preview}[sys.argv[1]]()
