"""What the special colourings (skins) need to know about a creature drawn afresh, worked out from its drawing.

The game paints a skin by code (web/js/game/skins.js); nobody draws a skin. For each action of a new look the build
writes `<anim>_skin.png`: three layers one below the other, each laid out like `<anim>.png` (the frames, the eyelids below).
Every number in it, 0 to 63, is written as that colour of the game's 64, in the order of the palette file (as `_cuts`
is: a file in the art folder, but no colour off the palette). For every drawn pixel:

- layers 1 and 2: which pixel of the standing drawing this one is (x, then y), so a pattern sits on the body as it moves;
- layer 3: ROLE * 8 + its tone, 0 (darkest) to 7; within three pixels of an eye, 40 + (ROLE - 1) * 8 + its tone.
  An eye's pixels have four tones: 5, 6, 7 for the part that glows when a skin's eyes glow (its colour, from its
  darkest shade to its lightest; an eye that is just dark glows round its pupil, 7), 0 for the rest (its pupil, its glint).

Roles: 0 the outline, 1 the main colour, 2 the second colour, 3 what glows, 4 the eyes. They come from the palette:
the outline is the game's outline colour where it is a line (a filled patch of it is body); the other colours fall into
families of like hue, the biggest being the main one. rig.json may put it right, by colour:

    "skin": {"glow": "#f9c22b", "second": "#ffffff #c7dcd0", "main": "...", "outline": "...", "eyes": [[50, 35], [52, 36]]}

    "skin": {"twin": "second"}   Twin colours its second colour too; "lift": and lightens a dark body, so that it shows

`eyes` adds pixels of the drawing to those its blink covers. `marks` (beasts_new.js) are the spots on the drawing where
a letter or a glint fits whole, clear of the eyes and the edge.

Where a pixel came from is known for frames made by moving parts. For ready-drawn frames it is found here: each little
patch of the frame is looked for in the standing drawing, and neighbours are made to agree.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np

LINE = (0x2E, 0x22, 0x2F)   # the game's outline colour
OUTLINE, MAIN, SECOND, GLOW, EYE = range(5)
NEAR = 8                    # the bit for "beside an eye"
EDGE = 18                   # the margin round the drawing for frames that reach beyond it
REACH = 10                  # how far (px) a ready-drawn frame's pixel may have moved
MARK = (7, 8)               # the room a mark needs: a 3 x 4 letter and two pixels round it


def shades() -> np.ndarray:
    """The palette file's first 64 colours (its older ones), in its order: how a skin map writes its numbers (skins.js PALETTE)."""
    lines = (Path(__file__).resolve().parents[2] / "game" / "palette-resurrect64.gpl").read_text(encoding="utf-8").splitlines()
    out = [[int(v) for v in t[:3]] for line in lines if len(t := line.split()) >= 3 and t[0].isdigit()]
    assert len(out) == 68
    return np.array(out[:64], np.uint8)


def oklab(c) -> np.ndarray:
    v = np.asarray(c, float) / 255
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    lms = np.cbrt(v @ np.array([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376],
                                [0.0514459929, 0.1073969566, 0.6299787005]]))
    return lms @ np.array([[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662],
                           [-0.0040720468, 0.4505937099, -0.8086757660]])


def box(a: np.ndarray, r: int) -> np.ndarray:
    """The sum over a (2r+1)-square round each pixel (last two axes)."""
    p = np.pad(a, [(0, 0)] * (a.ndim - 2) + [(r + 1, r), (r + 1, r)])
    p = p.cumsum(-2, dtype=p.dtype).cumsum(-1, dtype=p.dtype)
    k = 2 * r + 1
    return p[..., k:, k:] - p[..., :-k, k:] - p[..., k:, :-k] + p[..., :-k, :-k]


def grow(m: np.ndarray) -> np.ndarray:
    return box(m.astype(np.int32), 1) > 0


class Roles:
    """A look's colours by role and tone, and its eyes and marks; `img`, `shut`: its standing drawing, eyes open and
    shut (colour numbers, 0 = empty)."""

    def __init__(self, look, img: np.ndarray, shut: np.ndarray):
        say = look.rig.get("skin") or {}
        of = lambda key: {n for n, c in look.colour.items() if "#%02x%02x%02x" % c in say.get(key, "").split()}  # noqa: E731
        self.lab = np.zeros((max(look.colour) + 1, 3))
        for n, c in look.colour.items():
            self.lab[n] = oklab(c)
        self.line = {n for n, c in look.colour.items() if c == LINE} | of("outline")
        self.img = img
        eyes = (img != shut) & (img != 0)
        for x, y in say.get("eyes", []):
            eyes[y, x] = img[y, x] != 0
        self.eyes = eyes
        count = {n: int(((img == n) & ~eyes).sum()) for n in look.colour}
        body = sorted((n for n in count if n not in self.line and count[n]), key=lambda n: -count[n])
        # families of like hue, from the commonest colour down (greys and whites are a family of their own)
        fam: list[list[int]] = []
        for n in body:
            if n in of("glow"):
                continue
            home = next((f for f in fam if self.like(n, f, count)), None)
            fam.append([n]) if home is None else home.append(n)
        fam.sort(key=lambda f: -sum(count[n] for n in f))
        self.role = {n: MAIN if i == 0 else SECOND for i, f in enumerate(fam) for n in f}
        for key, r in (("main", MAIN), ("second", SECOND), ("glow", GLOW)):
            self.role.update({n: r for n in of(key)})
        # tones: half by brightness, half by how much of the creature is darker, so that a black cat and a pale
        # axolotl both use the whole of a skin's ramp, and neither loses its light and shadow
        order = sorted(body, key=lambda n: self.lab[n][0])
        total, run = sum(count[n] for n in order) or 1, 0
        lo, hi = self.lab[order[0]][0], self.lab[order[-1]][0]
        self.tone = {n: 0 for n in look.colour}
        for n in order:
            rank = (run + count[n] / 2) / total
            run += count[n]
            self.tone[n] = round(1 + 6 * (0.5 * rank + 0.5 * (self.lab[n][0] - lo) / ((hi - lo) or 1)))
        for a, b in zip(order, order[1:]):  # (never darker than a darker one, and two lying close still differ)
            self.tone[b] = max(self.tone[a], self.tone[b])
            if self.tone[b] == self.tone[a] and self.tone[b] < 7 and self.lab[b][0] - self.lab[a][0] > 0.03:
                self.tone[b] += 1
        for n in look.colour:  # (a colour only its eyes or another frame use)
            self.role.setdefault(n, SECOND)
            if n not in order and n not in self.line:
                self.tone[n] = round(1 + 6 * min(1, max(0, (self.lab[n][0] - lo) / ((hi - lo) or 1))))
        self.eye_colours = {int(v) for v in np.unique(img[eyes])}
        tinted = {n for n in self.eye_colours if 0.38 < self.lab[n][0] < 0.97 and not (self.lab[n][0] > 0.86 and np.hypot(*self.lab[n][1:]) < 0.05)}
        many = {n: int((img[eyes] == n).sum()) for n in self.eye_colours}
        white = {n for n in self.eye_colours - tinted if self.lab[n][0] > 0.86}
        if sum(many[n] for n in white) < 3 and sum(many[n] for n in tinted) * 4 < int(eyes.sum()):  # (a rim round a dark eye)
            tinted = set()
        self.shine = tinted
        if not tinted and sum(many[n] for n in white) < 3:  # a dark eye glows, or a dark skin would swallow it; its
            dark = sorted((n for n in self.eye_colours if self.lab[n][0] <= 0.38), key=lambda n: self.lab[n][0])  # pupil stays
            self.shine = set(dark[1:]) if sum(many[n] for n in dark[1:]) * 5 >= int(eyes.sum()) else set(dark)
        # (an eye with a white of its own needs none of that: its pupil and its edge stay as drawn)
        shine = sorted(self.shine, key=lambda n: self.lab[n][0])
        bright = self.lab[shine[-1]][0] if shine else 0
        self.glow = {n: 7 if not tinted or bright - self.lab[n][0] < 0.05 else 6 if bright - self.lab[n][0] < 0.17 else 5 for n in shine}

    def like(self, n: int, family: list[int], count: dict) -> bool:
        def grey(v):
            return np.hypot(v[1], v[2]) < 0.035
        a = self.lab[n]
        big = self.lab[max(family, key=lambda m: count[m])]
        if grey(a) or grey(big):
            return bool(grey(a) and grey(big))
        d = abs(np.arctan2(a[2], a[1]) - np.arctan2(big[2], big[1]))
        return min(d, 2 * np.pi - d) < np.radians(48)

    def blue(self, col: np.ndarray, src, lids: np.ndarray | None = None, own: bool = True) -> np.ndarray:
        """Role, nearness and tone for each pixel of a frame (0 where empty). `src`: its pixels' places (ys, xs) in the
        drawing; `lids`: where its shut eyes go, which is where its eyes are; `own` False:
        a frame made from another drawing than the standing one."""
        ys, xs = src
        solid = col != 0
        eye = own & solid & self.eyes[ys, xs] & np.isin(col, list(self.eye_colours))
        if lids is not None:
            eye |= solid & (lids != 0)
        # an outline colour is a line unless it fills a patch
        dark = np.isin(col, list(self.line))
        filled = dark & grow(box((dark & solid).astype(np.int32), 1) == 9)
        out = np.zeros(col.shape, np.int32)
        for n in np.unique(col[solid]):
            at = col == n
            out[at] = (OUTLINE if n in self.line else self.role[n]) * 16 + self.tone[n]
        out[filled & solid] = MAIN * 16
        out[eye] = EYE * 16
        for n, tone in self.glow.items():  # (never flat: an eye keeps its own shades)
            out[eye & (col == n)] = EYE * 16 + tone
        out[solid & grow(grow(grow(eye))) & ~eye] |= NEAR
        return out

    def marks(self) -> list[list[int]]:
        """Spots of the drawing with room for a letter, best first, none close to another."""
        blue = self.blue(self.img, np.mgrid[0:self.img.shape[0], 0:self.img.shape[1]])
        solid = self.img != 0
        inner = solid & (box(solid.astype(np.int32), 1) == 9)
        role = blue >> 4
        small = int(solid.sum()) < 800  # (a baby: its letters come closer, to its eyes and to each other)
        wide = box((role == EYE).astype(np.int32), 3 if small else 6) > 0
        room = (6, 6) if small else MARK
        # the letter must be inside the shape and off the eyes; lines under it cost, but don't forbid
        bad = (~inner).astype(np.int32) * 9 + (role == EYE) * 99 + (wide | (role == GLOW)) * 99 + (role == OUTLINE) * 1
        h, w = bad.shape
        p = np.pad(bad, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
        best = []
        for y in range(1, h - 5):
            for x in range(1, w - 4):  # (x, y): the letter's top left; 3 wide, 4 high
                v = p[y + 4, x + 3] - p[y, x + 3] - p[y + 4, x] + p[y, x]
                if v <= 3:
                    best.append((int(v), (x * 7 + y * 13) % 11, x, y))
        out: list[list[int]] = []
        for _, _, x, y in sorted(best):
            if all(abs(x - a) >= room[0] or abs(y - b) >= room[1] for a, b in out):
                out.append([x, y])
        return out[:14]


def follow(roles: Roles, col: np.ndarray, start: tuple[int, int], last: np.ndarray | None = None, reach: int = REACH):
    """Where each pixel of a ready-drawn frame `col` was in the standing drawing: (ys, xs), and the moves found. All on
    one canvas; `start`: how far the body has moved; `last`: the frame before's moves, to lean on."""
    full, img, lab = col, roles.img, roles.lab
    ys, xs = np.nonzero(full)  # (only the box round the frame's own pixels is worked on)
    y0, y1 = max(0, ys.min() - 1), ys.max() + 2
    x0, x1 = max(0, xs.min() - 1), xs.max() + 2
    col = full[y0:y1, x0:x1]
    last = None if last is None else last[:, y0:y1, x0:x1]
    H, W = col.shape
    solid = col != 0
    moves = np.array([(dy, dx) for dy in range(-reach, reach + 1) for dx in range(-reach, reach + 1)])
    diff = np.sqrt(((lab[:, None] - lab[None]) ** 2).sum(-1))
    diff = np.minimum(diff * 3, 1)
    diff[0, :] = diff[:, 0] = 1
    diff[0, 0] = 0
    pad = np.pad(img, reach)
    there = np.stack([pad[reach - dy + y0:reach - dy + y0 + H, reach - dx + x0:reach - dx + x0 + W] for dy, dx in moves])
    cost = diff.astype(np.float32)[col[None], there]
    near = box(cost, 2) / 25 + 0.5 * box(cost, 4) / 81
    near += 0.012 * np.hypot(moves[:, 0] - start[1], moves[:, 1] - start[0])[:, None, None] + (there == 0) * np.float32(0.5)
    if last is not None:
        near += 0.01 * np.minimum(6, np.hypot(moves[:, 0, None, None] - last[0], moves[:, 1, None, None] - last[1]))
    label = near.argmin(0)
    n = np.maximum(1, box(solid.astype(np.float32), 3))
    for _ in range(6):  # neighbours agree
        same = np.zeros_like(near)
        yy, xx = np.nonzero(solid)
        same[label[yy, xx], yy, xx] = 1
        label = (near + 0.6 * (1 - box(same, 3) / n)).argmin(0)
    move = np.zeros((2, *full.shape), int)
    move[:, y0:y1, x0:x1] = moves[label].transpose(2, 0, 1)
    gy, gx = np.mgrid[0:full.shape[0], 0:full.shape[1]]
    return (np.clip(gy - move[0], 0, full.shape[0] - 1), np.clip(gx - move[1], 0, full.shape[1] - 1)), move


class Finder:
    """follow() for the frames of one action, one after another, on the look's whole canvas."""

    def __init__(self, look):
        d = look.main
        self.room = np.s_[d.cy - EDGE:d.cy + d.dh + EDGE, d.cx - EDGE:d.cx + d.dw + EDGE]
        self.roles = Roles(look, d.img["open"][self.room], d.img["shut"][self.room])
        self.last = None

    def find(self, col: np.ndarray, start, reach: int) -> np.ndarray:
        """[ys, xs]: for each pixel of the canvas, the canvas pixel of the standing drawing it came from."""
        (ys, xs), self.last = follow(self.roles, col[self.room], start, self.last, reach)
        out = np.zeros((2, *col.shape), int)
        out[0][self.room], out[1][self.room] = ys + self.room[0].start, xs + self.room[1].start
        return out


def sheets(look, anims: dict, trim) -> tuple[dict, list[list[int]]]:
    """For each action, the pixels of its `<anim>_skin.png` ({name: RGBA array}), and the look's marks, in the
    drawing's own pixels."""
    d = look.main
    y0, y1, x0, x1 = d.cy, d.cy + d.dh, d.cx, d.cx + d.dw
    roles = Roles(look, d.img["open"][y0:y1, x0:x1], d.img["shut"][y0:y1, x0:x1])
    bx0, by0, bx1, by1 = trim
    cw, ch = bx1 - bx0, by1 - by0
    out, write = {}, shades()
    for name, a in anims.items():
        px = np.zeros((ch * 2, cw * len(a["frames"]), 4), np.uint8)
        finder, own = Finder(look), not (look.spec.get(name) or {}).get("drawing")
        for i, fr in enumerate(a["frames"]):
            col = fr["img"]
            if fr.get("ready"):
                up = fr["up"]
                src = np.roll(finder.find(np.roll(col, up, 0), fr["moved"], fr["reach"]), -up, 1) if fr["found"] is None else fr["found"]
                src = np.stack([np.clip(src[0] - d.cy, 0, d.dh - 1), np.clip(src[1] - d.cx, 0, d.dw - 1)])  # (what reaches beyond counts to its edge)
            else:
                src = np.stack([np.clip(fr["src"][0], 0, d.dh - 1), np.clip(fr["src"][1], 0, d.dw - 1)])
            for row, b in ((0, roles.blue(col, src, None if fr.get("blind") else fr["lids"], own)), (1, np.where(fr["lids"] != 0, roles.blue(np.where(fr["lids"] != 0, fr["lids"], 0), src, None, own) | NEAR, 0))):
                seen = (col if row == 0 else fr["lids"]) != 0
                if row == 1:  # a shut eye is skin and a line, never an eye
                    eye = (b >> 4) == EYE
                    b = np.where(eye, MAIN * 16 + 4, b)
                part = px[row * ch:(row + 1) * ch, i * cw:(i + 1) * cw]
                for c, v in enumerate((src[1], src[0], b, np.full(col.shape, 255))):
                    part[..., c] = np.where(seen, v, 0)[by0:by1, bx0:bx1]
        on = px[..., 3] > 0
        role, tone, near = px[..., 2] >> 4, px[..., 2] & 7, (px[..., 2] & NEAR) > 0
        third = np.where(near & (role >= MAIN) & (role <= GLOW), 40 + (role.astype(int) - 1) * 8 + tone, role * 8 + tone)
        out[name] = np.concatenate([np.dstack([write[np.where(on, v, 0)], on * np.uint8(255)]) * on[..., None]
                                    for v in (px[..., 0], px[..., 1], third)]).astype(np.uint8)
    return out, roles.marks()
