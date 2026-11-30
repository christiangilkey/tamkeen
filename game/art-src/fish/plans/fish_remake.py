"""The flattest fish redrawn to game/ART-STYLE.md (the owner, 2026-11-29: "I think some of the fish that are lower
quality too", and his pick: the 11 with only 6 shades first). Each keeps its design (its silhouette, its markings, its
eye) from game-art/fish/<id>.png; what changes is the painting:

  - every flat colour becomes a 7-step ramp built the art guide's way (the dark end leaning violet, the light end
    leaning warm), the old colour in the middle;
  - the body is shaded as a rounded form lit from the top left: a lit back, a darker belly, the tail end a step darker;
  - scaled fish get rows of small scales (a lit top edge each, staggered rows), smooth ones (eel, jelly, shrimp) 1-2 px
    specks instead;
  - one #120c18 outline round the outside only; accents (the eye, its glint, the white highlights, sparks) stay as drawn.

Writes <id>.txt beside this file (24 x 16, the game's FISH_ART); each is drawn through the Aseprite MCP (draw_pixels)
into game/art-src/fish/<id>.aseprite and exported to web/game-art/fish/<id>.png, 0 px off. `speck` is a fixed pattern
(the same every run), so the plan is the drawing.
"""
import colorsys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parents[3]
OUT = "#120c18"
OLD_OUT = {"#1b1420", "#2b1e50"}  # the old outline colours
POOL = "ABCDEFGHIJLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!$%&*+/:;<>?^_~|()[]{}',`"

# per fish: which colours are accents (drawn as they are), whether it has scales
FISH = {
    "seahorse": {"accent": {"#ffffff", "#5ce1ff"}, "scales": False, "rings": True},
    "lionfish": {"accent": {"#ffffff", "#5ce1ff", "#fff1e0"}, "scales": False},
    "minnow": {"accent": {"#ffffff"}, "scales": True},
    "eel": {"accent": {"#ffffff", "#ffe14a"}, "scales": False},
    "static_shrimp": {"accent": {"#ffffff", "#ffe466"}, "scales": False, "rings": True},
    "killifish": {"accent": {"#ffffff", "#ffe466"}, "scales": True},
    "swordfish": {"accent": {"#ffffff", "#ffe466"}, "scales": False},
    "coelacanth": {"accent": {"#ffffff", "#5ce1ff", "#eef4f8"}, "scales": True},
    "quartz_crab": {"accent": {"#ffffff", "#b0f0ff"}, "scales": False},
    "ghost_koi": {"accent": {"#ffffff", "#ff3fd0"}, "scales": True},
    "wisp_jelly": {"accent": {"#ffffff"}, "scales": False},
}


def speck(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


def hexc(rgb):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v))) for v in rgb)


def ramp(c):
    """7 shades round colour c (index 3): darker steps lean towards violet, lighter towards warm cream."""
    r, g, b = (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    toward = lambda h0, t, amt: (h0 + (((t - h0 + 0.5) % 1) - 0.5) * amt) % 1  # the short way round
    out = []
    for k in range(-3, 4):
        if k < 0:
            hh = toward(h, 0.75, 0.06 * -k)  # towards violet
            ll = l * (1 - 0.16 * -k)
            ss = s * (1 - 0.06 * -k)  # (a little greyer as it darkens, never hotter)
        elif k > 0:
            hh = toward(h, 0.13, 0.05 * k)  # towards warm
            ll = l + (0.96 - l) * 0.22 * k
            ss = s * (1 - 0.1 * k)
        else:
            hh, ll, ss = h, l, s
        out.append(hexc([v * 255 for v in colorsys.hls_to_rgb(hh, max(0, min(1, ll)), max(0, min(1, ss)))]))
    out[3] = c
    return out


def remake(fid):
    cfg = FISH[fid]
    old = Image.open(ROOT / "web" / "game-art" / "fish" / f"{fid}.png").convert("RGBA")
    W, H = old.size
    src = [[None if old.getpixel((x, y))[3] <= 40 else hexc(old.getpixel((x, y))[:3]) for x in range(W)] for y in range(H)]
    body = lambda x, y: 0 <= x < W and 0 <= y < H and src[y][x] not in (None,) and src[y][x] not in OLD_OUT
    ramps = {}
    out = [[None] * W for _ in range(H)]
    xs = [x for y in range(H) for x in range(W) if body(x, y)]
    x0, x1 = min(xs), max(xs)
    for y in range(H):
        for x in range(W):
            c = src[y][x]
            if c is None:
                continue
            if c in OLD_OUT:  # an old dark line inside the shape (a pupil, a seam): the darkest step of what it sits in
                near = [src[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + a < W and 0 <= y + b < H]
                inner = [n for n in near if n not in (None,) and n not in OLD_OUT and n not in cfg["accent"]]
                if len(near) == 4 and None not in near and inner:
                    base = max(set(inner), key=inner.count)
                    ramps.setdefault(base, ramp(base))
                    out[y][x] = ramps[base][0]
                continue
            if c in cfg["accent"]:
                out[y][x] = c
                continue
            if c not in ramps:
                ramps[c] = ramp(c)
            # the column's body span: how far down this pixel sits in its body (0 the back, 1 the belly)
            top = y
            while body(x, top - 1):
                top -= 1
            bot = y
            while body(x, bot + 1):
                bot += 1
            v = (y - top) / max(1, bot - top)
            i = 3
            if bot - top >= 2:
                i += 2 if v < 0.12 else 1 if v < 0.35 else 0 if v < 0.62 else -1 if v < 0.85 else -2
            else:
                i += 1 if v < 0.5 else 0  # (a thin fin or spine: lit, a touch darker below)
            h = (x - x0) / max(1, x1 - x0)
            if h < 0.18:
                i -= 1  # (the tail end, away from the light; fish face right)
            if cfg.get("scales") and bot - top >= 3 and 0.15 < v < 0.9:
                row = (y - top) // 2
                if (x + row * 2) % 4 == 0:
                    i -= 1  # a scale's edge
                elif (x + row * 2) % 4 == 1 and (y - top) % 2 == 0:
                    i += 1  # its lit top
            elif cfg.get("rings") and (y + x // 3) % 3 == 0 and bot - top >= 2:
                i -= 1  # (a seahorse's and a shrimp's rings)
            else:
                sv = speck(x, y, len(fid))
                if sv < 0.16:
                    i -= 1
                elif sv > 0.88:
                    i += 1
            out[y][x] = ramps[c][max(0, min(6, i))]
    # the outline: round the outside only
    for y in range(H):
        for x in range(W):
            if out[y][x] is None and any(0 <= x + a < W and 0 <= y + b < H and out[y + b][x + a] not in (None, OUT)
                                         for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out[y][x] = OUT
    return out


def write(fid, px):
    colours = sorted({c for r in px for c in r if c})
    pal = {c: ("K" if c == OUT else None) for c in colours}
    free = iter(POOL)
    for c in colours:
        if pal[c] is None:
            pal[c] = next(free)
    lines = [f"# {fid} (planned by hand: game/art-src/fish/plans/fish_remake.py)", f"SIZE {len(px[0])} {len(px)}"]
    lines += [f"{pal[c]}={c}" for c in colours] + ["".join(pal[c] if c else "." for c in r) for r in px]
    (HERE / f"{fid}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))
    return len(colours)


if __name__ == "__main__":
    print({fid: write(fid, remake(fid)) for fid in FISH})
