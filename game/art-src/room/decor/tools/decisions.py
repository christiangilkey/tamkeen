"""Cottage decor decision pictures (cottage-decor-decision-1..5.png): one decision per picture, the question on top, the
options side by side (A / B / C), the recommended one marked. Presentation only: the art is the existing exports and
today's room; the boxes, labels and marks are the picture's layout."""
from PIL import Image, ImageDraw, ImageFont
import compose as c
from mockups import FIXED, LAYOUTS

BG, PANEL, LINE, INK, INK2, TEAL, GOLD = (19, 17, 22), (32, 29, 37), (55, 50, 63), (239, 235, 243), (163, 156, 174), (43, 184, 198), (241, 207, 123)
ART = c.ROOT + "web/game-art/"
PW = 700  # one option's width (a room at x2 fits)
PAD = 28


def font(size, bold=False):
    return ImageFont.truetype(c.FONTB if bold else c.FONT, size)


def wrap(d, text, width, f):
    lines = []
    for para in text.split("\n"):
        words, line = para.split(), ""
        for w in words:
            t = (line + " " + w).strip()
            if d.textlength(t, font=f) <= width:
                line = t
            else:
                lines.append(line); line = w
        lines.append(line)
    return lines


def text_block(d, xy, text, width, size=24, fill=INK, bold=False, gap=8):
    f = font(size, bold)
    x, y = xy
    for ln in wrap(d, text, width, f):
        d.text((x, y), ln, font=f, fill=fill)
        y += size + gap
    return y


def sheet(n, question, sub, options, pick, note=""):
    """options: [(letter, title, picture (Image) or None, words)]."""
    cols = len(options)
    W = PAD + cols * (PW + PAD)
    pic_h = max((o[2].height for o in options if o[2] is not None), default=0)
    probe = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    words_h = max(len(wrap(probe, o[3], PW - 2 * PAD, font(23))) for o in options) * 31
    H = 190 + 70 + pic_h + 30 + words_h + 50 + (60 if note else 0)
    im = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(im, "RGBA")
    y = text_block(d, (PAD, 24), f"Decision {n}: {question}", W - 2 * PAD, 40, INK, True)
    y = text_block(d, (PAD, y + 4), sub, W - 2 * PAD, 24, INK2) + 16
    top = y
    for i, (letter, title, pic, words) in enumerate(options):
        x0 = PAD + i * (PW + PAD)
        mine = letter == pick
        d.rounded_rectangle([x0, top, x0 + PW, H - PAD - (60 if note else 0)], radius=18, fill=PANEL,
                            outline=TEAL if mine else LINE, width=5 if mine else 2)
        d.text((x0 + PAD, top + 18), letter, font=font(46, True), fill=TEAL if mine else INK)
        text_block(d, (x0 + PAD + 52, top + 26), title, PW - 2 * PAD - 52, 28, INK, True)
        py = top + 90
        if pic is not None:
            im.alpha_composite(pic, (x0 + (PW - pic.width) // 2, py + (pic_h - pic.height) // 2))
            py += pic_h + 24
        text_block(d, (x0 + PAD, py), words, PW - 2 * PAD, 23, INK)
        if mine:
            tw = d.textlength("Recommended", font=font(22, True)) + 28
            d.rounded_rectangle([x0 + PW - tw - 18, top + 22, x0 + PW - 18, top + 60], radius=10, fill=TEAL)
            d.text((x0 + PW - tw - 4, top + 26), "Recommended", font=font(22, True), fill=(3, 38, 43))
    if note:
        text_block(d, (PAD, H - PAD - 46), note, W - 2 * PAD, 22, INK2)
    im.convert("RGB").save(c.OUT + f"cottage-decor-decision-{n}.png")


def fit(img, w):
    k = max(1, w // img.width)
    big = c.x(img, k)
    if big.width > w:
        big = img.resize((w, int(img.height * w / img.width)), Image.NEAREST)
    return big


def room_pic(**kw):
    return fit(c.room(**kw), PW - 2 * PAD)


def d1():
    base = dict(LAYOUTS["1"][1])
    # A: the floor spots (the edit mode's dots)
    a = c.room(**base)
    bare = c.room(**{**base, "items": FIXED})
    A = c.x(a, 1).copy()
    dd = ImageDraw.Draw(A, "RGBA")
    for gy in range(94, 140, 8):
        for gx in range(14, 307, 8):
            if a.getpixel((gx, gy)) == bare.getpixel((gx, gy)):
                dd.point([(gx, gy), (gx + 1, gy), (gx, gy + 1), (gx + 1, gy + 1)], fill=(255, 240, 200, 200))
    # B: free placement: pieces wherever they were dropped, one overlapping another
    items = [it for it in base["items"] if it[0] not in ("chair_heart",)] + [("chair_heart", 151, 118, False), ("chair_heart", 171, 124, False), ("fern_pot", 279, 133, False)]
    B = c.room(**{**base, "items": items})
    # C: fixed slots: 8 numbered places, nothing else
    C = c.room(**{**base, "items": FIXED}).copy()
    dc = ImageDraw.Draw(C, "RGBA")
    slots = [(40, 128), (100, 112), (150, 136), (196, 112), (246, 128), (290, 136), (130, 100), (210, 100)]
    for i, (sx, sy) in enumerate(slots):
        dc.ellipse([sx - 7, sy - 7, sx + 7, sy + 7], fill=(43, 184, 198, 200))
        dc.text((sx - 3, sy - 7), str(i + 1), font=font(11, True), fill=(3, 38, 43))
    sheet(1, "How do players place furniture?",
          "In a Decorate mode the room stays on screen and a tray of what you own opens below it. Works with touch, mouse and the Xbox controller.",
          [("A", "Floor spots: tap or drag", fit(A, PW - 2 * PAD),
            "The floor is a grid of 8 px spots. Drag a piece or tap it then a spot; it snaps in place, green where it fits, red where it can't go (in front of the fire, blocking the door). Turn = face left or right. Easy with a finger and a controller."),
           ("B", "Free placement", fit(B, PW - 2 * PAD),
            "Put a piece anywhere, to the pixel. The most freedom, but fiddly on a phone and with a controller, and pieces end up overlapping oddly (the chairs here)."),
           ("C", "Fixed slots", fit(C, PW - 2 * PAD),
            "About 8 set places; each takes one piece. The simplest, but it feels like filling slots rather than decorating.")],
          "A", "Either way: Done keeps the new room, Cancel puts it back; anything can be put away and is never lost.")


def strip(names, h=34, gap=10, scale=2):
    ims = [n if isinstance(n, Image.Image) else Image.open(n).convert("RGBA") for n in names]
    ims = [c.x(i, scale) for i in ims]
    W = sum(i.width for i in ims) + gap * (len(ims) - 1)
    H = max(i.height for i in ims)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = 0
    for i in ims:
        out.alpha_composite(i, (x, H - i.height)); x += i.width + gap
    return out


def d2():
    dory = Image.open(ART + "muffle/boatbuilder.png").convert("RGBA").crop((0, 0, 40, 40))
    coin = Image.open(ART + "icon/coin.png").convert("RGBA")
    stall = strip([dory, coin, c.piece("chair_heart"), c.piece("fern_pot"), c.piece("candle_stand")], scale=2)
    keeps = strip([ART + "decor/story_jar.png", ART + "decor/carved_boat.png", ART + "decor/festival_loaf.png", ART + "decor/harvest_lantern.png"], scale=2)

    def stack(*ims):
        W = max(i.width for i in ims); H = sum(i.height for i in ims) + 16 * (len(ims) - 1)
        out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); y = 0
        for i in ims:
            out.alpha_composite(i, ((W - i.width) // 2, y)); y += i.height + 16
        return out
    chap = strip([c.piece("bookshelf_cottage")], scale=2)
    sheet(2, "Where do decorating pieces come from?",
          "The reward rules hold in every option: only studying earns them, no real money, no battle strength, nothing for fast tapping.",
          [("A", "Dory's carpenter stall", stack(stall),
            "Dory the boatbuilder (from Lantern Cove, already drawn) sells floors, walls, curtains and furniture for coins, which only studying earns. Small pieces 20-40 coins, furniture 40-90, floors and walls 80-150."),
           ("B", "Stall + keepsakes + festivals", stack(stall, keeps),
            "A, plus what already gives decorations: each Muffle story ends with a keepsake, each season's festival gives its lantern (and could give a seasonal piece)."),
           ("C", "B + glyph chapter rewards", stack(stall, keeps, chap),
            "B, plus a piece at some of the glyph's chapters, e.g. a rocking chair at 1,500 known words (the Story Circle). Ties decorating to real progress in the language.")],
          "B", "Everyone starts with today's honey boards, whitewash, gingham curtains and braided rug, owned. Not recommended: a daily rotating stock (pushes checking in, not studying).")


def d3():
    base = dict(LAYOUTS["1"][1])
    few = FIXED + [it for it in base["items"] if it[0] in ("bed_quilt", "table_farm", "chair_heart", "fern_pot")][:6]
    lots = base["items"] + [("fern_pot", 104, 104, False), ("candle_stand", 205, 103, False), ("bookshelf_cottage", 258, 120, False),
                            ("chair_heart", 70, 118, False), ("fern_pot", 230, 140, False), ("candle_stand", 108, 140, False),
                            ("table_farm", 196, 140, False), ("chair_heart", 236, 122, False), ("fern_pot", 150, 140, False),
                            ("candle_stand", 20, 112, False), ("chair_heart", 90, 140, False)]
    sheet(3, "How many pieces can a room hold?",
          "The hearth, window and door always stay where they are. Nothing may block the way to the door or stand in front of the fire.",
          [("A", "8, as today", room_pic(**{**base, "items": few}),
            "Today's limit for decorations. Tidy, but too few once floors, rugs and lights count as pieces."),
           ("B", "16 floor, 4 rugs, 6 wall, 2 lights", room_pic(**base),
            "Room for a bed, a table and chairs, shelves, plants and lights, with space left for the creature to walk. The trophy cabinet, dresser and fish table can be moved but never put away."),
           ("C", "No limit", room_pic(**{**base, "items": lots}),
            "Anything goes. On a phone the room soon becomes a jumble and the creature has nowhere to walk.")],
          "B", "Festival lanterns and story keepsakes count as floor pieces. Friends don't see your cottage; a visit could come later.")


def d4():
    shell = c.shell()
    bg = Image.new("RGBA", shell.size, (36, 44, 70, 255)); bg.alpha_composite(shell)
    wall = Image.new("RGBA", shell.size, (0, 0, 0, 0)); floor = Image.new("RGBA", shell.size, (0, 0, 0, 0))
    for (x, y) in c.WALL:
        wall.putpixel((x, y), c.ROOM.getpixel((x, y)))
    for (x, y) in c.FLOOR:
        floor.putpixel((x, y), c.ROOM.getpixel((x, y)))

    def onbg(i):
        b = Image.new("RGBA", i.size, (60, 56, 66, 255)); b.alpha_composite(i); return b
    layers = strip([onbg(bg), onbg(wall), onbg(floor)], scale=1, gap=12)
    layers = layers.resize((layers.width * 1, layers.height * 1), Image.NEAREST)
    pic = fit(layers, PW - 2 * PAD)
    sheet(4, "How is today's room split into layers for the game?",
          "To swap floors and walls, the game needs today's room as three layers: the fixed part (hearth, window, door, beams), the wall and the floor (shown below each option). All three ways give the same pixels; the room looks exactly as it does today.",
          [("A", "A small script cuts it", pic,
            "Cut today's picture by region, moving existing pixels only. This is how the mock-ups were made. Quickest, and nothing is drawn or re-run."),
           ("B", "Re-run the room's recipe", pic,
            "Run room.py (the script that made the room) once to write the same room out in layers. Same result, but it runs a recipe, which needs your OK."),
           ("C", "Cut by hand in Aseprite", pic,
            "Erase the wall and floor by hand in Aseprite into separate layers. Same result, slowest.")],
          "A")


def d5():
    pics = [room_pic(**LAYOUTS[k][1]) for k in ("1", "2", "3")]
    sheet(5, "Which styles go in the first batch?",
          "The three rooms below use all of the new art: 3 floors, 3 walls, velvet curtains, and 8 pieces (bed, table, chair, bookshelf, runner rug, fern, candle stand, chandelier). Pick what to keep or what to redraw.",
          [("A", "Warm and cosy", pics[0], "Dark oak boards, sprig wallpaper, moss velvet curtains."),
           ("B", "Old stone", pics[1], "Flagstones, fieldstone wall, today's gingham curtains."),
           ("C", "Bright and tidy", pics[2], "Red and cream clay tiles, wood panelling, velvet curtains.")],
          None, "Recommended: keep all three and all 8 pieces as the first batch (more come later: a stove, a rocking chair, a wardrobe, seasonal pieces). Or say which to redraw, e.g. \"flagstones look like bricks\".")


if __name__ == "__main__":
    d1(); d2(); d3(); d4(); d5()
    print("done")
