"""The cottage decor mock-ups (cottage-decor-1..5.png) from the hand-drawn pieces. See compose.py."""
from PIL import Image, ImageDraw
import compose as c

DRESSER = Image.open(c.ROOT + "web/game-art/room/dresser.png").convert("RGBA")
TROPHY = c.trophy_case(2, 4)
FIXED = [(TROPHY, 82, 93, False), (DRESSER, 229, 93, False)]

LAYOUTS = {
    "1": ("Warm and cosy: dark oak, sprig wallpaper, velvet curtains",
          dict(wall="wall_paper", floor="floor_oak", curtains=True, items=FIXED + [
              ("rug_runner", 132, 124, False), ("table_farm", 142, 122, False), ("chair_heart", 124, 121, False),
              ("chair_heart", 180, 121, False), ("chandelier", 140, 35, False), ("bed_quilt", 4, 141, False),
              ("candle_stand", 52, 134, False), ("bookshelf_cottage", 290, 142, False), ("fern_pot", 268, 141, False)])),
    "2": ("Old stone: flagstones, fieldstone, today's gingham curtains",
          dict(wall="wall_stone", floor="floor_flag", curtains=False, items=FIXED + [
              ("rug_runner", 132, 139, False), ("table_farm", 142, 137, False), ("chair_heart", 124, 136, False),
              ("chair_heart", 180, 136, False), ("chandelier", 140, 35, False), ("bookshelf_cottage", 6, 142, False),
              ("fern_pot", 34, 142, False), ("bed_quilt", 270, 141, True), ("candle_stand", 102, 101, False),
              ("candle_stand", 204, 101, False)])),
    "3": ("Bright and tidy: clay tiles, wood panelling, velvet curtains",
          dict(wall="wall_panel", floor="floor_tile", curtains=True, items=FIXED + [
              ("bed_quilt", 136, 106, False), ("fern_pot", 115, 106, False), ("candle_stand", 182, 105, False),
              ("rug_runner", 100, 134, False), ("table_farm", 210, 136, False), ("chair_heart", 192, 134, False),
              ("chair_heart", 248, 134, False), ("bookshelf_cottage", 8, 142, False), ("fern_pot", 36, 142, False),
              ("chandelier", 140, 35, False)])),
}

SURF, LINE, INK, INK2, TEAL = (28, 26, 32), (55, 50, 63), (239, 235, 243), (163, 156, 174), (43, 184, 198)


def framed(img, title, k=3):
    big = c.x(img, k)
    out = Image.new("RGBA", (big.width, big.height + 56), (19, 17, 22, 255))
    out.alpha_composite(big, (0, 56))
    d = ImageDraw.Draw(out)
    c.label(d, (16, 10), title, 28, bold=True)
    return out


def rooms():
    for n, (title, kw) in LAYOUTS.items():
        framed(c.room(**kw), title).convert("RGB").save(c.OUT + f"cottage-decor-{n}.png")


def before_after():
    """Today's room beside layout 1, both at x2."""
    A, B = c.x(c.room(items=FIXED), 2), c.x(c.room(**LAYOUTS["1"][1]), 2)
    out = Image.new("RGBA", (A.width * 2 + 24, A.height + 56), (19, 17, 22, 255))
    out.alpha_composite(A, (0, 56)); out.alpha_composite(B, (A.width + 24, 56))
    d = ImageDraw.Draw(out)
    c.label(d, (12, 12), "Today", 26, bold=True); c.label(d, (A.width + 36, 12), "Decorated", 26, bold=True)
    return out


def edit_mode():
    k = 3
    kw = dict(LAYOUTS["1"][1])
    items = [it for it in kw["items"] if not (it[0] == "chair_heart" and it[1] == 180)]
    small = c.room(**{**kw, "items": items})
    bare = c.room(**{**kw, "items": FIXED})
    im = c.x(small, k)
    d = ImageDraw.Draw(im, "RGBA")
    # the floor's spots: faint dots every 8 px on the walkable floor
    for gy in range(94, 140, 8):
        for gx in range(14, 307, 8):
            if small.getpixel((gx, gy)) != bare.getpixel((gx, gy)):
                continue  # a piece stands there
            d.rectangle([gx * k - 2, gy * k - 2, gx * k + 1, gy * k + 1], fill=(255, 240, 200, 190))
    # the chair being moved: a see-through copy at its new spot, green corners (it fits), its footprint
    chair = c.piece("chair_heart")
    ghost = c.x(chair, k); ghost.putalpha(ghost.getchannel("A").point(lambda v: v * 150 // 255))
    gx, gby = 196, 121
    im.alpha_composite(ghost, (gx * k, (gby - chair.height) * k))
    x0, y0, x1, y1 = gx * k - 6, (gby - chair.height) * k - 6, (gx + chair.width) * k + 6, gby * k + 6
    for (ax, ay, sx, sy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        d.line([ax, ay, ax + 18 * sx, ay], fill=(120, 220, 140, 255), width=4)
        d.line([ax, ay, ax, ay + 18 * sy], fill=(120, 220, 140, 255), width=4)
    d.rectangle([gx * k, (gby - 5) * k, (gx + chair.width) * k, gby * k], fill=(120, 220, 140, 70))
    # a red one: a plant can't stand in front of the fire
    fern = c.piece("fern_pot")
    rg = c.x(fern, k); r_, g_, b_, a_ = rg.split()
    rg = Image.merge("RGBA", (r_.point(lambda v: min(255, v + 90)), g_.point(lambda v: v // 2), b_.point(lambda v: v // 2),
                              a_.point(lambda v: v * 140 // 255)))
    im.alpha_composite(rg, (38 * k, (98 - fern.height) * k))
    d.rectangle([38 * k, 93 * k, (38 + fern.width) * k, 98 * k], fill=(229, 72, 77, 90))
    W, tray_h = im.width, 300
    out = Image.new("RGBA", (W, im.height + tray_h + 56), (19, 17, 22, 255))
    out.alpha_composite(im, (0, 56))
    od = ImageDraw.Draw(out, "RGBA")
    c.label(od, (16, 10), "Decorating (edit mode): drag or tap; the room stays on screen", 28, bold=True)
    # the chip over the moving chair
    cx, cy = gx * k - 40, 56 + (gby - chair.height) * k - 54
    od.rounded_rectangle([cx, cy, cx + 210, cy + 40], radius=10, fill=SURF)
    c.label(od, (cx + 16, cy + 5), "Turn", 22, INK)
    od.line([cx + 82, cy + 8, cx + 82, cy + 32], fill=LINE, width=2)
    c.label(od, (cx + 100, cy + 5), "Put away", 22, INK)
    c.label(od, (96 * k, 56 + 86 * k), "← not in front of the fire", 20, (255, 170, 170))
    # the tray
    ty = 56 + im.height
    od.rectangle([0, ty, W, ty + tray_h], fill=SURF)
    od.line([0, ty, W, ty], fill=LINE, width=2)
    tx = 24
    for t in ["Floor", "Wall", "Window", "Furniture", "Lights"]:
        on = t == "Furniture"
        c.label(od, (tx, ty + 16), t, 26, TEAL if on else INK2, bold=on)
        wtab = 26 * len(t) * 0.55 + 10
        if on:
            od.line([tx, ty + 54, tx + wtab, ty + 54], fill=TEAL, width=4)
        tx += int(wtab) + 26
    c.label(od, (W - 300, ty + 18), "Cancel", 26, INK2)
    od.rounded_rectangle([W - 170, ty + 10, W - 24, ty + 56], radius=12, fill=TEAL)
    c.label(od, (W - 135, ty + 16), "Done", 26, (3, 38, 43), bold=True)
    names = [("bed_quilt", "Quilted bed"), ("table_farm", "Table"), ("chair_heart", "Chair ×2"), ("bookshelf_cottage", "Bookshelf"),
             ("rug_runner", "Runner rug"), ("fern_pot", "Fern"), ("candle_stand", "Candles"), ("chandelier", "Chandelier")]
    px = 24
    for name, lab in names:
        p = c.piece(name)
        s = 2 if p.width <= 44 else 1.6
        pp = p.resize((int(p.width * s), int(p.height * s)), Image.NEAREST)
        cellw = max(pp.width, 96) + 20
        out.alpha_composite(pp, (px + (cellw - pp.width) // 2, ty + 170 - pp.height))
        if name == "chair_heart":
            od.rounded_rectangle([px + 2, ty + 74, px + cellw - 6, ty + 222], radius=14, outline=TEAL, width=3)
        c.label(od, (px + 6, ty + 184), lab, 20, INK)
        px += cellw
    c.label(od, (24, ty + 236), "Phone: drag a piece, or tap it and then a spot.     Mouse: drag it; the wheel turns it.", 19, INK2)
    c.label(od, (24, ty + 262), "Controller: the stick moves, A picks up and puts down, X turns, Y puts away, LB / RB tabs, B done.", 19, INK2)
    out.convert("RGB").save(c.OUT + "cottage-decor-4.png")


def sample_sheet():
    k = 3
    tiles = [("floor_oak", "Dark oak boards"), ("floor_flag", "Flagstones"), ("floor_tile", "Red and cream tiles"),
             ("wall_paper", "Sprig wallpaper"), ("wall_panel", "Wood panelling"), ("wall_stone", "Fieldstone")]
    pieces = [("bed_quilt", "Quilted bed"), ("table_farm", "Farmhouse table"), ("chair_heart", "Heart chair"),
              ("bookshelf_cottage", "Cottage bookshelf"), ("rug_runner", "Runner rug"), ("fern_pot", "Potted fern"),
              ("candle_stand", "Candle stand"), ("chandelier", "Iron chandelier"), ("curtains_velvet", "Moss velvet curtains")]
    tw, cols = 128, 3  # two repeats of a 64 px tile
    W = cols * (tw * k + 40) + 40
    rowh = 60 * k + 70
    out = Image.new("RGBA", (W, 4000), (19, 17, 22, 255))
    d = ImageDraw.Draw(out, "RGBA")
    c.label(d, (24, 16), "The sample set: 3 floors, 3 walls, 9 pieces (hand-drawn; floors and walls x3, unlit)", 28, bold=True)
    y = 70
    for i, (name, lab) in enumerate(tiles):
        t = c.plan_image(c.DEC + "plans/" + name + ".txt")
        strip = Image.new("RGBA", (tw, t.height))
        strip.alpha_composite(t, (0, 0)); strip.alpha_composite(t, (64, 0))
        X, Y = 40 + (i % cols) * (tw * k + 40), y + (i // cols) * rowh
        c.label(d, (X, Y), lab, 24)
        out.alpha_composite(c.x(strip, k), (X, Y + 36))
    X, Y, rowmax = 40, y + 2 * rowh + 20, 0
    for name, lab in pieces:
        p = c.piece(name)
        P = c.x(p, 2 if p.width > 60 else k)
        if X + max(P.width, 160) > W - 20:
            X, Y, rowmax = 40, Y + rowmax + 60, 0
        c.label(d, (X, Y), lab, 22)
        bg = Image.new("RGBA", (max(P.width, 160) + 24, P.height + 24), (96, 64, 40, 255))
        out.alpha_composite(bg, (X, Y + 32)); out.alpha_composite(P, (X + 12, Y + 44))
        rowmax = max(rowmax, P.height + 24)
        X += max(P.width, 160) + 60
    out.crop((0, 0, W, Y + rowmax + 60)).convert("RGB").save(c.OUT + "cottage-decor-5.png")


if __name__ == "__main__":
    rooms()
    before_after().convert("RGB").save(c.OUT + "cottage-decor-0-before-after.png")
    edit_mode()
    sample_sheet()
    print("done")
