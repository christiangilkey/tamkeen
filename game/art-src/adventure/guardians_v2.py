"""Adventure's two new guardians (game/adventure-foes-art-brief.md section 9), drawn by the asset chat to
game/ART-STYLE.md. 96 px frames laid out as the raid bosses are: idle 4, attack 6, hit 2, faint 6.

Same method as foes_v2.py (its frame() shades, outlines and writes the plans): each frame is a 96 x 96 part map,
facing left, the ground on row 94. The tide leviathan's map is built from its spine (a curve with a thickness), so all
18 frames are poses of one animal: the body and pale belly come from the spine, then the crest, crown, fin-limbs,
barnacles, eye, water and fog are placed along it.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/guardians_v2.py [kind ...]
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import foes_v2 as F  # noqa: E402

N = 96
GROUND = 94
F.SOFT = "~^wWz"                                                   # fog and streaming water: no outline round them

# ================================================================ Tide leviathan: the Lantern bay shore's guardian
# The pond's guardian fish (web/game-art/fish/leviathan.png) in its walking form: the same teal body and pale belly,
# the gold crown behind the head and the blue-violet crest along the back, now hauling itself over the flats on
# strong fin-limbs. Barnacles on its back, sea water streaming off it, fog clinging to its spine, the fog's violet in
# its eye. Its colours are the fish's, moved onto Resurrect 64.
TEAL = "0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2"
BELLY = "0b8a8f 30e1b9 8ff8e2 ffffff"
CREST = "323353 484a77 4d65b4 905ea9 a884f3"
FIN = "323353 484a77 4d65b4 4d9be6 8fd3ff"
GOLD = "9e4539 e6904e f9c22b fbff86"
BARN = "625565 9babb2 c7dcd0"
LV = dict(h=(TEAL, 2, 1.1, 0.3), b=(TEAL, 2, 1.1, 0.3), B=(TEAL, 2, 1.0, 0.3), u=(BELLY, 1, 1.0, 0.3),
          c=(CREST, 2, 1.0, 0.2), r="#484a77", k=(GOLD, 2, 1.2, 0), f=(FIN, 3, 0.9, 0.3), g=(FIN, 1, 0.8, 0.3),
          R="#323353", a=(BARN, 1, 1.0, 0), A="#625565", n="#0b5e65", m="#2e222f", t="#ffffff", E="#45293f",
          e="#a884f3", o="#eaaded", w="#8fd3ff", W="#4d9be6", z="#ffffff", **{"~": "#a884f3", "^": "#eaaded"})
LV_CLEAR = dict(LV, e="#8fd3ff", o="#ffffff")                    # the fog gone from its eye
_LVO = "eEotmnaAkrcuhfbBgR"

# The spine at rest (x, y, half-thickness): snout, head, neck, chest (raised on the front fin-limbs), the low belly
# dragging on the sand, the rear hump, the tail and its tip, curling away behind.
REST = [(8, 44, 4.5), (20, 40, 10.0), (32, 47, 9.0), (41, 61, 12.0), (56, 80, 11.0), (70, 72, 9.5), (79, 84, 6.0),
        (86, 89, 2.5)]


def grid():
    return [["."] * N for _ in range(N)]


def put(g, pts):
    for x, y, ch in pts:
        if 0 <= x < N and 0 <= y < N:
            g[y][x] = ch
    return g


def catmull(pts, steps=28):
    """Samples (x, y, r, s) along a Catmull-Rom curve through pts; s runs 0 (snout) to 1 (tail tip)."""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    segs = len(pts) - 1
    for i in range(segs):
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        for j in range(steps):
            t = j / steps
            v = [0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                        + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(3)]
            out.append((v[0], v[1], v[2], (i + t) / segs))
    out.append((pts[-1][0], pts[-1][1], pts[-1][2], 1.0))
    return out


def frames_along(sp):
    """Each sample with its unit tangent and its 'down' normal (the belly side)."""
    out = []
    for i, (x, y, r, s) in enumerate(sp):
        a, b = sp[max(0, i - 1)], sp[min(len(sp) - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, ty) or 1
        tx, ty = tx / L, ty / L
        nx, ny = -ty, tx
        if ny < 0 or (abs(ny) < 1e-6 and nx < 0):
            nx, ny = -nx, -ny
        out.append((x, y, r, s, tx, ty, nx, ny))
    return out


def nearest(fr, x, y):
    """The sample whose surface is nearest (x, y): (distance past the surface, sample, offset across the body)."""
    best = None
    for f in fr:
        d = math.hypot(x - f[0], y - f[1]) - f[2]
        if best is None or d < best[0]:
            best = (d, f)
    d, f = best
    off = ((x - f[0]) * f[6] + (y - f[1]) * f[7]) / max(f[2], 1)
    return d, f, off


def at_s(fr, s, side=-1.0, out=0.0):
    """The point at s along the spine on its top (side -1) or belly (side 1) surface, moved out px further out
    (negative: in)."""
    f = min(fr, key=lambda f: abs(f[3] - s))
    k = side * (f[2] + out)
    return f[0] + f[6] * k, f[1] + f[7] * k, f


def f_r(fr, s):
    return min(fr, key=lambda f: abs(f[3] - s))[2]


def disc(g, cx, cy, r, ch, only=None, sx=1.0):
    for yy in range(int(cy - r) - 1, int(cy + r) + 2):
        for xx in range(int(cx - r * sx) - 1, int(cx + r * sx) + 2):
            if ((xx + 0.5 - cx) / sx) ** 2 + (yy + 0.5 - cy) ** 2 <= r * r and 0 <= xx < N and 0 <= yy < N:
                if only is None or g[yy][xx] in only:
                    g[yy][xx] = ch


def tri(g, p, q, r_, ch, only=None):
    xs, ys = (p[0], q[0], r_[0]), (p[1], q[1], r_[1])
    for yy in range(int(min(ys)) - 1, int(max(ys)) + 2):
        for xx in range(int(min(xs)) - 1, int(max(xs)) + 2):
            x, y = xx + 0.5, yy + 0.5
            d1 = (x - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1])
            d2 = (x - r_[0]) * (q[1] - r_[1]) - (q[0] - r_[0]) * (y - r_[1])
            d3 = (x - p[0]) * (r_[1] - p[1]) - (r_[0] - p[0]) * (y - p[1])
            if not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0)):
                if 0 <= xx < N and 0 <= yy <= GROUND and (only is None or g[yy][xx] in only):
                    g[yy][xx] = ch


def inside(poly, x, y):
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def body(spine, crest=1.0, crest_ph=0.0, jaw=0.0, belly=0.5):
    """The body: teal back (head, front and rear lit as three rounded forms), the pale belly, and the crest of
    blue-violet fin along the spine, its dark rays standing up through the membrane."""
    g = grid()
    fr = frames_along(catmull(spine))
    for y in range(GROUND + 1):                                      # pressed flat where it lies on the sand
        for x in range(N):
            d, f, off = nearest(fr, x + 0.5, y + 0.5)
            s = f[3]
            if d < 0:
                if jaw and s < 0.16 and 0.0 < off < 0.7 * jaw * (1.15 - s / 0.16):
                    continue                                       # the open mouth: a gap under the upper jaw
                g[y][x] = "u" if off > belly and s < 0.9 else ("h" if s < 0.17 else "b" if s < 0.55 else "B")
            elif off < 0 and crest and 0.2 < s < 0.86 and y <= GROUND:
                env = math.sin(math.pi * (s - 0.2) / 0.66) ** 0.7
                ph = (105 * s + crest_ph) % (2 * math.pi)
                h = crest * (3 + 10 * env) * (0.55 + 0.45 * math.cos(ph / 2) ** 2)
                if d < h:
                    g[y][x] = "r" if ph < 0.9 else "c"
    return g, fr


def crown(g, fr, lift=0.0, flip=False):
    """Three gold horns swept back from behind the head, as on the fish."""
    for s, ln, ang in ((0.11, 7, 70), (0.145, 10, 52), (0.18, 8, 36)):
        bx, by, _f = at_s(fr, s, -1.0, -1.5)
        a = math.radians(180 - ang - 14 * lift if flip else ang + 14 * lift)
        for j in range(ln):
            disc(g, bx + math.cos(a) * j, by - math.sin(a) * j, 1.7 * (1 - j / ln) + 0.35, "k", ".cr")
    return g


def head_marks(g, fr, eye="open", jaw=0.0):
    """The eye (the fog's violet, deep-set under a heavy brow), the nostril, the mouth line or the open jaw's teeth,
    and dark gill slits behind the head."""
    ex, ey, _f = at_s(fr, 0.1, -1.0, -4.0)
    ex, ey = round(ex), round(ey)
    if eye == "open":
        put(g, [(ex - 1, ey, "E"), (ex, ey, "E"), (ex + 1, ey, "E"), (ex, ey - 1, "e"), (ex + 1, ey - 1, "o"),
                (ex - 1, ey - 1, "E")])
    else:
        put(g, [(ex - 1, ey - 1, "m"), (ex, ey, "m"), (ex + 1, ey, "m"), (ex + 2, ey - 1, "m")])
    put(g, [(ex - 2, ey - 2, "n"), (ex - 1, ey - 3, "n"), (ex, ey - 3, "n"), (ex + 1, ey - 3, "n"), (ex + 2, ey - 3, "n"),
            (ex + 3, ey - 2, "n")])
    nx, ny, _f = at_s(fr, 0.015, -1.0, -1.6)
    put(g, [(round(nx), round(ny), "m"), (round(nx) + 1, round(ny), "n")])
    if not jaw:
        for s in [i / 120 for i in range(1, 19)]:
            x, y, _f = at_s(fr, s, 1.0, -f_r(fr, s) * 0.55)
            put(g, [(round(x), round(y), "m")])
    else:
        for s in [i / 100 for i in range(2, 15, 3)]:
            x, y, _f = at_s(fr, s, 1.0, -f_r(fr, s))
            put(g, [(round(x), round(y) + 1, "t")])
    for k in range(3):                                               # gill slits
        x, y, _f = at_s(fr, 0.19 + 0.012 * k, -1.0, -5.5 - k * 1.5)
        put(g, [(round(x), round(y), "n"), (round(x), round(y) + 1, "n")])
    return g


def flipper(g, root, elbow, toe, far=False, lift=0, w=5.0):
    """A strong fin-limb, a sea lion's front flipper: a short thick limb from the body down to the bend, then a flat
    webbed blade lying forward along the sand, two dark rays running down it and its tip notched; no hand."""
    ch = "g" if far else "f"
    only = "." if far else None
    (rx, ry), (ex, ey), tx = root, elbow, toe
    gy = GROUND - lift
    L = math.hypot(ex - rx, ey - ry)
    for i in range(int(L) + 1):
        t = i / max(L, 1)
        disc(g, rx + (ex - rx) * t, ry + (ey - ry) * t, w * (1 - 0.35 * t), ch, only)
    poly = [(ex + w * 0.7, ey - 1), (ex + w * 0.8, gy + 0.5), (tx, gy + 0.5), (tx + 2, gy - 2.5),
            (ex - w * 0.6, ey - w * 0.5)]
    for yy in range(int(ey - w) - 1, gy + 1):
        for xx in range(int(tx) - 1, int(ex + w) + 2):
            if 0 <= xx < N and 0 <= yy <= GROUND and inside(poly, xx + 0.5, yy + 0.5) and (not far or g[yy][xx] == "."):
                g[yy][xx] = ch
    for k, (y0, y1) in enumerate(((ey + 1, gy - 1.5), (ey + 3.5, gy - 0.2))):     # two rays down the blade
        x0 = ex - 1 + k * 2
        x1 = tx + 3 + k * 2
        n = int(abs(x1 - x0)) + 1
        for j in range(2, n):
            t = j / n
            x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
            if 0 <= x < N and 0 <= y <= GROUND and g[y][x] == ch:
                g[y][x] = "R"
    for x in (round(tx + 1), round(tx + 4)):                          # the notched tip
        if 0 <= x < N and g[gy][x] == ch:
            g[gy][x] = "."
    return g


def barnacles(g, fr, ss=(0.38, 0.47, 0.6, 0.66, 0.72), dy=0):
    """Barnacle clusters on its back: pale cones with dark mouths."""
    for i, s in enumerate(ss):
        x, y, _f = at_s(fr, s, -1.0, -2.0 - (i % 2))
        x, y = round(x), round(y) + dy
        big = i % 2 == 0
        put(g, [(x - 1, y, "a"), (x, y, "a"), (x + 1, y, "a"), (x, y - 1, "a"), (x, y, "A")] +
            ([(x - 1, y - 1, "a"), (x + 1, y - 1, "a"), (x, y - 2, "a"), (x, y - 1, "A"), (x + 2, y, "a")] if big else []))
    return g


def tail_fin(g, fr, open_=1.0):
    """The violet tail fin, fanned up behind the tail tip."""
    x, y, f = at_s(fr, 0.985, -1.0, -2.0)
    for k in range(5):
        a = math.radians(20 + 22 * k * open_)
        tri(g, (x, y), (x + math.cos(a) * 9, y - math.sin(a) * 9), (x + math.cos(a + 0.32) * 8, y - math.sin(a + 0.32) * 8),
            "c", ".")
        for j in range(2, 9):
            px, py = round(x + math.cos(a) * j), round(y - math.sin(a) * j)
            if 0 <= px < N and 0 <= py < N and g[py][px] == "c":
                g[py][px] = "r"
    return g


def drips(g, fr, k=0, ss=(0.04, 0.1, 0.3, 0.42, 0.55, 0.8), long_=1.0):
    """Sea water streaming off it: lines running down off the chin and belly, a drop below each (no outline)."""
    for i, s in enumerate(ss):
        x, y, _f = at_s(fr, s, 1.0, 0.0)
        x, y = round(x) + (i % 2), round(y) + 1
        n = int((2 + (i * 7 + k * 3) % 4) * long_)
        for j in range(n):
            if 0 <= y + j <= GROUND and 0 <= x < N and g[y + j][x] == ".":
                g[y + j][x] = "w"
        yd = y + n + 1 + (k + i) % 2
        if 0 <= yd <= GROUND and 0 <= x < N and g[yd][x] == ".":
            g[yd][x] = "W"
    return g


def fog(g, fr, ph=0.0, amt=1.0, lift=0.0, ss=(0.26, 0.33, 0.41, 0.49, 0.57, 0.65, 0.73, 0.8), trail=0.0):
    """Fog clinging along its spine: soft violet puffs over the crest, drifting back (trail: streaming off)."""
    for i, s in enumerate(ss):
        x, y, _f = at_s(fr, s, -1.0, 7 + 1.5 * math.sin(ph + i * 1.7) + lift * (1 + i * 0.4))
        x += trail * (3 + 2 * i)
        r = (1.3 + 0.8 * (i % 3 == 1)) * amt
        if r < 0.6:
            continue
        for yy in range(int(y - r) - 1, int(y + r) + 2):
            for xx in range(int(x - r * 1.8) - 1, int(x + r * 1.8) + 2):
                if ((xx + 0.5 - x) / 1.8) ** 2 + (yy + 0.5 - y) ** 2 <= r * r and 0 <= xx < N and 0 <= yy < N:
                    if g[yy][xx] == ".":
                        g[yy][xx] = "^" if yy + 0.5 < y - r * 0.2 and (xx + i) % 4 else "~"
    return g


def surge(g, fr, amt, k=0):
    """The surge: sea water pouring from its open mouth down onto the sand in a widening torrent, foam at its edges
    and a wave thrown up where it hits."""
    mx, my, _f = at_s(fr, 0.03, 1.0, -f_r(fr, 0.03) * 0.6)
    bottom = my + (GROUND - my) * amt
    for y in range(int(my), int(bottom) + 1):
        t = (y - my) / max(GROUND - my, 1)
        left = mx - 1 - 9 * t - 2 * t * t + math.sin(y * 0.7 + k) * 0.8
        right = mx + 2 + 3 * t
        for x in range(max(1, int(left)), int(right) + 1):
            if x < N - 1 and 0 < y <= GROUND and g[y][x] == ".":
                edge = x - left < 1.2 or right - x < 1.0
                g[y][x] = ("z" if (x + y + k) % 3 == 0 else "w") if edge else ("W" if (x * 3 + y + k) % 7 else "w")
    if amt >= 1:
        for x, y, c in splash(int(mx - 4), 1):
            if g[y][x] == ".":
                g[y][x] = c
    return g


def splash(x0, k=0):
    """Water thrown up where it slams down, both sides of the blow (no outline)."""
    pts = []
    for side, n in ((-1, 4), (1, 6)):
        for i in range(n):
            x = x0 + side * (2 + i * 2)
            h = int(12 - abs(i - 1.5) * 2.6) + k
            for j in range(max(1, h)):
                xx = x + side * (j * j // 18)
                pts.append((xx, GROUND - j, "z" if j >= h - 2 else ("W" if (i + j) % 4 == 0 else "w")))
            pts.append((x + side * (h * h // 18 + 1), GROUND - h - 2, "W"))
            pts.append((x + side * (h * h // 18 + 2), GROUND - h - 4 + (i % 2), "w"))
    return [(x, y, c) for x, y, c in pts if 0 < x < N - 1 and 0 < y < N - 1]


def moved(spine, dx=0, dy=0, head=(0, 0), tail=(0, 0), front=(0, 0)):
    """The spine moved by (dx, dy), plus extra on the head end, the chest (front) and the tail end, fading out."""
    n = len(spine)
    out = []
    for i, (x, y, r) in enumerate(spine):
        wh = max(0.0, 1 - i / 3)
        wf = {2: 0.5, 3: 1.0, 4: 0.4}.get(i, 0.0)
        wt = max(0.0, (i - (n - 4)) / 3)
        out.append((x + dx + head[0] * wh + front[0] * wf + tail[0] * wt,
                    y + dy + head[1] * wh + front[1] * wf + tail[1] * wt, r))
    return out


def leviathan(spine=REST, crest=1.0, crest_ph=0.0, eye="open", jaw=0.0, near=(0, 0, 0), far=(0, 0, 0),
              back=(0, 0, 0), k=0, fogamt=1.5, foglift=0.0, fogtrail=0.0, wet=1.0, crown_lift=0.0, crown_flip=False, tail_open=1.0, jet=0.0,
              extra=(), soft=()):
    """One pose. near/far/back: (dx, dy, lift) of each fin-limb from where it stands at rest."""
    g, fr = body(spine, crest=crest, crest_ph=crest_ph, jaw=jaw)
    tail_fin(g, fr, tail_open)
    crown(g, fr, crown_lift, crown_flip)
    head_marks(g, fr, eye=eye, jaw=jaw)
    barnacles(g, fr)
    cx, cy, _f = at_s(fr, 0.4, 1.0, -4.0)
    flipper(g, (cx + 7, cy - 2), (cx + 2 + far[0], GROUND - 9 + far[1]), cx - 9 + far[0], far=True, lift=far[2],
            w=4.0)
    bx, by, _f = at_s(fr, 0.6, 1.0, -3.0)
    flipper(g, (bx + 4, by - 1), (bx + 6 + back[0], GROUND - 5 + back[1]), bx - 2 + back[0], far=True,
            lift=back[2], w=3.0)
    flipper(g, (cx, cy - 1), (cx - 5 + near[0], GROUND - 10 + near[1]), cx - 20 + near[0], lift=near[2])
    put(g, extra)
    if jet:
        surge(g, fr, jet, k)
    if wet:
        drips(g, fr, k=k, long_=wet)
    if fogamt:
        fog(g, fr, ph=k * 1.1, amt=fogamt, lift=foglift, trail=fogtrail)
    put(g, soft)
    for y in range(N):                                               # nothing on the frame's own edge
        for x in range(N):
            if (x in (0, N - 1) or y in (0, N - 1)) and g[y][x] != ".":
                assert g[y][x] in F.SOFT, (x, y, g[y][x])
                g[y][x] = "."
    return ["".join(r) for r in g]


LEV = {}
for _k in range(4):                                                   # idle: it breathes, heaving, crest rippling
    LEV[f"tide_leviathan_idle_{_k + 1}"] = (
        leviathan(moved(REST, front=(0, (0, 1, 2, 1)[_k]), head=(0, (0, 1, 2, 1)[_k])), crest_ph=0.6 * _k, k=_k),
        LV, _LVO, f"Tide leviathan idle {_k + 1} (96x96, faces left, ground on row 94)")

_ATT = [  # (spine, options, title): it rears and slams, then a surge from its mouth
    (moved(REST, head=(6, -8), front=(3, -6)), dict(near=(5, -2, 5), crest=1.15, crown_lift=0.5, k=1),
     "Tide leviathan attack 1: it rears back"),
    (moved(REST, head=(8, -14), front=(4, -11)), dict(near=(7, -4, 10), far=(3, -2, 4), crest=1.25, crown_lift=1.0,
     jaw=0.4, k=2), "Tide leviathan attack 2: reared high, jaw open"),
    (moved(REST, head=(-1, 12), front=(-3, 5)), dict(near=(-4, 0, 0), crest=0.9, k=3, wet=1.4,
     soft=splash(12, 0)), "Tide leviathan attack 3: it slams down, sea water flying"),
    (moved(REST, head=(5, -9), front=(2, -5)), dict(jaw=0.9, crest=1.2, crown_lift=0.6, near=(3, -1, 3), k=0),
     "Tide leviathan attack 4: head up, jaw wide, drawing up the sea"),
    (moved(REST, head=(2, 2)), dict(jaw=1.0, crest=1.25, crown_lift=0.2, jet=1.0, k=1),
     "Tide leviathan attack 5: the surge pours from its mouth"),
    (moved(REST, head=(1, 1)), dict(jaw=0.35, crest=1.05, jet=0.45, k=2, wet=1.3),
     "Tide leviathan attack 6: the last of the surge, settling"),
]
for _i, (_sp, _o, _t) in enumerate(_ATT):
    LEV[f"tide_leviathan_attack_{_i + 1}"] = (leviathan(_sp, **_o), LV, _LVO, _t)

LEV["tide_leviathan_hit_1"] = (leviathan(moved(REST, head=(9, -7), front=(4, -4)), eye="shut", crest=0.6,
                                         near=(3, -1, 3), k=1, wet=1.2), LV, _LVO,
                               "Tide leviathan hit 1: it flinches back, eye shut, crest flat")
LEV["tide_leviathan_hit_2"] = (leviathan(moved(REST, head=(3, -2), front=(1, -1)), crest=0.85, k=2), LV, _LVO,
                               "Tide leviathan hit 2: it shakes it off")

# Beaten: it slumps, the fog streams off its back, the violet leaves its eye, and it turns its head to the sea.
_LOW = moved(REST, head=(-2, 22), front=(0, 16))
_UP = [(31, 48, 4.5), (31, 58, 10.0), (31, 69, 9.0), (39, 80, 11.0), (56, 85, 10.5), (70, 80, 9.0), (79, 86, 6.0),
       (86, 89, 2.5)]
_BACK = [(46, 56, 4.5), (36, 60, 10.0), (28, 70, 9.0), (39, 82, 11.0), (56, 86, 10.5), (70, 81, 9.0), (79, 86, 6.0),
         (86, 89, 2.5)]
_MID = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (6 if i < 3 else 0), a[2]) for i, (a, b) in enumerate(zip(_LOW, _BACK))]
_FAINT = [
    (moved(REST, head=(0, 7), front=(0, 5)), dict(crest=0.9, foglift=2, k=1), LV, "Tide leviathan faint 1: it sags"),
    (moved(REST, head=(-2, 15), front=(0, 11)), dict(crest=0.75, foglift=5, fogtrail=1, near=(-2, 0, 0), k=2), LV,
     "Tide leviathan faint 2: its chest sinks, the fog lifting"),
    (_LOW, dict(crest=0.65, foglift=9, fogtrail=2, fogamt=1.3, near=(-3, 4, 0), k=3, wet=0.8), LV,
     "Tide leviathan faint 3: down on the sand, the fog streaming off"),
    (_LOW, dict(crest=0.6, foglift=15, fogtrail=4, fogamt=0.9, near=(-3, 4, 0), k=0, wet=0.6), LV_CLEAR,
     "Tide leviathan faint 4: the fog drifts away; the violet leaves its eye"),
    (_MID, dict(crest=0.6, fogamt=0, near=(-1, 6, 0), k=1, wet=0.5), LV_CLEAR,
     "Tide leviathan faint 5: it lifts its head"),
    (_BACK, dict(crest=0.6, fogamt=0, crown_flip=True, near=(-1, 6, 0), k=2, wet=0.4), LV_CLEAR,
     "Tide leviathan faint 6: it turns its head toward the sea (held)"),
]
for _i, (_sp, _o, _pal, _t) in enumerate(_FAINT):
    LEV[f"tide_leviathan_faint_{_i + 1}"] = (leviathan(_sp, **_o), _pal, _LVO, _t)

FOE = {"tide_leviathan": LEV}
ANIMS = {"idle": 4, "attack": 6, "hit": 2, "faint": 6}


def build(kind):
    out = []
    for name, (rows, parts, order, title) in FOE[kind].items():
        grid_ = F.frame(rows, parts, order)
        edge = [(x, y) for y, r in enumerate(grid_) for x, c in enumerate(r)
                if c and c != F.OUT and (x in (0, N - 1) or y in (0, N - 1))]
        assert not edge, (name, edge[:4])
        out.append((name, grid_, F.write_plan(name, grid_, title)))
    return out


if __name__ == "__main__":
    for kind in sys.argv[1:] or ["tide_leviathan"]:
        fr_ = build(kind)
        F.preview(kind, fr_, scale=4)
        for name, _g, n in fr_:
            print(name, n, "colours")
