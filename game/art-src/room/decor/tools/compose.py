"""Cottage decor mock-ups: put the hand-drawn pieces into today's room. Moves pixels only; draws nothing new
(except the edit mode's grid dots, outlines and labels, which in the game are HTML/UI, not art).

1. shell(): today's room.png with its plaster wall and its floor (and the rag rug) taken out, by the regions
   tools/game_art/room.py draws them (the hearth, window, shelf, hooks, herbs, doorway, posts and slopes kept).
2. light(): room.py's dim() and hearth glow() applied to a new wall or floor tile, so it is lit like the room.
3. room(...): wall tile + floor tile (lit) under the shell, then curtains, then the furniture back to front.
"""
import colorsys, math, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = "C:/Users/chris/Documents/arabic-tts/podcast-studio/"
DEC = ROOT + "game/art-src/room/decor/"
OUT = "C:/Users/chris/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_baaec0af-0d45-4a10-82e7-e6890f9401b9/"
import os as _os
sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from plan import image as plan_image  # noqa: E402

W, H, FLOOR_TOP = 320, 144, 84
ROOM = Image.open(ROOT + "web/game-art/room/room.png").convert("RGBA")


def plasterish(p):
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in p[:3]])
    return p[3] > 0 and 18 / 360 <= h <= 46 / 360 and 0.22 <= s <= 0.62 and v >= 0.30


def greyish(p):
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in p[:3]])
    return p[3] > 0 and s < 0.32 and 0.2 <= v <= 0.8


def in_round_top(x, y, x0, y0, x1, y1):
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx, r = (x0 + x1 + 1) / 2, (x1 - x0 + 1) / 2
    if y >= y0 + r:
        return True
    return (x + 0.5 - cx) ** 2 + (y + 0.5 - (y0 + r)) ** 2 <= r * r


def wall_mask():
    m = set()
    for y in range(15, 66):
        for x in range(W):
            p = ROOM.getpixel((x, y))
            # never: slopes, posts, chimney/hearth/mantel, poker, doorway arch
            nl = round(34 * (1 - (y - 15) / 30)) + 3 if y < 45 else 0
            nr = round(18 * (1 - (y - 15) / 16)) + 3 if y < 31 else 0
            if x < nl or x > W - 1 - nr:
                continue
            if (x <= 4 and y >= 45) or (x >= 315 and y >= 31):
                continue
            if 30 <= x <= 62 or (18 <= x <= 74 and y >= 44) or (12 <= x <= 80 and 42 <= y <= 47) or (76 <= x <= 78 and y >= 62):
                continue
            if 33 <= y <= 41 and (14 <= x <= 18 or 72 <= x <= 76 or 63 <= x <= 69):  # candles, clock
                continue
            if in_round_top(x, y, 256, 14, 305, 83):
                continue
            if 199 <= x <= 215 and 18 <= y <= 30 and greyish(p):  # the bare stones patch: part of the wall
                m.add((x, y)); continue
            if plasterish(p):
                m.add((x, y))
    return m


def floor_mask():
    m = set()
    for y in range(FLOOR_TOP, H):
        for x in range(W):
            if 12 <= x <= 80 and y <= FLOOR_TOP + 5:  # the hearthstone
                continue
            if 258 <= x <= 303 and y <= FLOOR_TOP + 2:  # the door step
                continue
            m.add((x, y))
    return m


WALL, FLOOR = wall_mask(), floor_mask()


def shell():
    s = ROOM.copy()
    for (x, y) in WALL | FLOOR:
        s.putpixel((x, y), (0, 0, 0, 0))
    return s


def light(px, x, y):
    """room.py: dim() then glow(46, 74, 120, .42) and glow(46, 80, 40, .35, warm)."""
    r, g, b, a = px
    hx, hy = 46, 74
    far = min(1.0, math.hypot(x - hx, (y - hy) * 1.4) / 300)
    k = 0.86 - 0.3 * far - (0.12 if y < 15 else 0) - max(0, (y - 128) / 16) * 0.08
    if (x + y) % 2 and far > 0.6:
        k -= 0.03
    tint = (1.0, 0.9, 0.76)
    c = [min(255, round(v * k * tint[i])) for i, v in enumerate((r, g, b))]
    for (cx, cy, rad, st, col) in ((46, 74, 120, 0.42, (255, 160, 80)), (46, 80, 40, 0.35, (255, 190, 110))):
        d = math.hypot(x - cx, (y - cy) * 1.2)
        if d >= rad:
            continue
        aa = st * (1 - d / rad) ** 1.6
        if (x * 7 + y * 13) % 5 < 2:
            aa *= 0.7
        c = [round(c[i] * (1 - aa) + col[i] * aa) for i in range(3)]
    return tuple(c) + (a,)


def tiles_layer(wall_png, floor_png):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wt = wall_png and plan_image(DEC + "plans/" + wall_png + ".txt")
    ft = floor_png and plan_image(DEC + "plans/" + floor_png + ".txt")
    for (x, y) in WALL:
        p = wt.getpixel((x % wt.width, (y - 15) % wt.height)) if wt else ROOM.getpixel((x, y))
        lay.putpixel((x, y), light(p, x, y) if wt else p)
    for (x, y) in FLOOR:
        p = ft.getpixel((x % ft.width, (y - FLOOR_TOP) % ft.height)) if ft else ROOM.getpixel((x, y))
        lay.putpixel((x, y), light(p, x, y) if ft else p)
    return lay


def piece(name):
    return Image.open(DEC + "export/" + name + ".png").convert("RGBA")


def trophy_case(shelves=2, trophies=4):
    full = Image.open(ROOT + "web/game-art/room/trophy_case.png").convert("RGBA")
    tro = Image.open(ROOT + "web/game-art/room/trophies.png").convert("RGBA")
    keep = 4 + 11 * shelves + 7
    im = Image.new("RGBA", (full.width, keep), (0, 0, 0, 0))
    im.alpha_composite(full.crop((0, 0, full.width, 4)), (0, 0))
    im.alpha_composite(full.crop((0, full.height - (keep - 4), full.width, full.height)), (0, 4))
    top_tier = 4 + 11 * (shelves - 1)  # the bottom tier starts here; its trophies stand on row +8
    for i in range(trophies):
        t = tro.crop((i * 6, 0, i * 6 + 6, 8))
        im.alpha_composite(t, (3 + i * 6, top_tier + 1))
    return im


def room(wall=None, floor=None, curtains=False, items=(), rug=True):
    """items: (name or Image, x, base_y, flip). base_y is where its feet stand (its picture's bottom row)."""
    im = Image.new("RGBA", (W, H), (36, 44, 70, 255))  # the sky behind the window and the door (as by day)
    im.alpha_composite(tiles_layer(wall, floor))
    if rug and not floor:  # today's rag rug comes with today's floor
        pass
    im.alpha_composite(shell())
    if curtains:
        im.alpha_composite(lit(piece("curtains_velvet"), 102, 13), (102, 13))
    flat = [it for it in items if it[0] in ("rug_runner",)]
    tall = sorted([it for it in items if it[0] not in ("rug_runner",)], key=lambda it: it[2])
    for name, x, by, flip in flat + tall:
        p = name if isinstance(name, Image.Image) else piece(name)
        if flip:
            p = p.transpose(Image.FLIP_LEFT_RIGHT)
        im.alpha_composite(lit(p, x, by - p.height), (x, by - p.height))
    return im


FLAMES = {(255, 246, 192), (252, 228, 124), (240, 204, 74), (216, 170, 48)}


def lit(p, ox, oy):
    """A piece in the room's light (the game would do the same): every pixel but the flames and the shadow."""
    q = p.copy()
    for yy in range(p.height):
        for xx in range(p.width):
            px = p.getpixel((xx, yy))
            if px[3] < 200 or px[:3] in FLAMES:
                continue
            q.putpixel((xx, yy), light(px, ox + xx, oy + yy))
    return q


def x(im, k=3):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


FONT = "C:/Windows/Fonts/segoeui.ttf"
FONTB = "C:/Windows/Fonts/segoeuib.ttf"


def label(d, xy, text, size=26, fill=(240, 232, 214), bold=False):
    d.text(xy, text, font=ImageFont.truetype(FONTB if bold else FONT, size), fill=fill)
