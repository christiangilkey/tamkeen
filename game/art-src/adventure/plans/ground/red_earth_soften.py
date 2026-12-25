# Cibola floor (g): softens the red earth so red creatures and marks read on it. A recolour pass on the shipped PNGs:
# Run once, on the PNGs from commit c857ea18e (running it again would soften them a second time).
# red_earth / red_earth_fill: every other #b33831 grain (the lone specks first) becomes #9e4539.
# red_earth_pale / _pale_fill: #fbb954 goes; about half the #e6904e becomes #cd683d (the lone ones); then any #cd683d left
# on its own (no #cd683d or #e6904e beside it) sinks to #9e4539, so the pale tone stays only in clumps of two or more.
import sys
from PIL import Image
T = sys.argv[1] if len(sys.argv) > 1 else "web/game-art/battle/terrain/"
OUT = sys.argv[2] if len(sys.argv) > 2 else T
hx = lambda p: "%02x%02x%02x" % p[:3]
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
def nb(im, x, y, cols):
    return sum(1 for dx, dy in N4 if 0 <= x + dx < im.width and 0 <= y + dy < im.height and im.getpixel((x + dx, y + dy))[3] and hx(im.getpixel((x + dx, y + dy))) in cols)
def red(name):
    im = Image.open(T + name + ".png").convert("RGBA")
    px = [(x, y) for y in range(im.height) for x in range(im.width) if im.getpixel((x, y))[3] and hx(im.getpixel((x, y))) == "b33831"]
    lone = [p for p in px if nb(im, *p, {"b33831"}) == 0]
    rest = [p for p in px if p not in lone]
    want = len(px) // 2
    pick = lone[:want] if len(lone) >= want else lone + [p for i, p in enumerate(rest) if i % 2 == 0][:want - len(lone)]
    for p in pick: im.putpixel(p, rgb("9e4539"))
    im.save(OUT + name + ".png"); print(name, "b33831", len(px), "->", len(px) - len(pick))
def pale(name):
    im = Image.open(T + name + ".png").convert("RGBA")
    for y in range(im.height):
        for x in range(im.width):
            if im.getpixel((x, y))[3] and hx(im.getpixel((x, y))) == "fbb954": im.putpixel((x, y), rgb("cd683d"))
    lit = [(x, y) for y in range(im.height) for x in range(im.width) if im.getpixel((x, y))[3] and hx(im.getpixel((x, y))) == "e6904e"]
    lit.sort(key=lambda p: nb(im, *p, {"e6904e"}))          # lone ones first
    for p in lit[:len(lit) // 2]: im.putpixel(p, rgb("cd683d"))
    lone = [(x, y) for y in range(im.height) for x in range(im.width) if im.getpixel((x, y))[3] and hx(im.getpixel((x, y))) == "cd683d" and nb(im, x, y, {"cd683d", "e6904e"}) == 0]
    for p in lone: im.putpixel(p, rgb("9e4539"))
    im.save(OUT + name + ".png"); print(name, "e6904e", len(lit), "->", len(lit) - len(lit) // 2, "lone cd683d sunk", len(lone))
red("red_earth"); red("red_earth_fill"); pale("red_earth_pale"); pale("red_earth_pale_fill")
