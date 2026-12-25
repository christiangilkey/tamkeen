# Cibola red earth v3: the original dirt recoloured to rust (recol.MAP), then hand-typed changes:
# some round stones become flat sandstone chips, two dry cracks, and group 2 = group 0's tiles turned other ways.
from PIL import Image
from collections import Counter
from red_earth_recol import MAP, rgb
T = "C:/Users/chris/Documents/arabic-tts/podcast-studio/web/game-art/battle/terrain/"
PALE = dict(MAP, **{"#88583c": "#cd683d", "#a4724a": "#e6904e", "#bf8f5e": "#fbb954"})
# y = lit edge, Y = top face, o = side face, d = shadow on the ground (hand-typed)
CHIP1 = ["yYYo.", "YYYoo", ".ddd."]
CHIP2 = ["yYo", ".dd"]
SLAB = [".yYYYo.", "yYYYooo", "..dddd."]
CK = {"y": "#e6904e", "Y": "#cd683d", "o": "#b33831", "d": "#7a3045", "D": "#6e2727", "k": "#2e222f"}
# dry cracks: k darkest middle, D, d at the thin ends
CRACK1 = ["d.......", ".D......", "..k.....", "..D.....", "...kD...", ".....D.d", "......D."]
CRACK2 = ["...d..", "..D...", ".kD...", "D...D.", "....d."]
STONES = {1: (CHIP1, 36, 6), 4: (CHIP1, 72, 9), 11: (CHIP1, 87, 10), 15: (SLAB, 101, 13), 17: (CHIP1, 117, 7)}
EXTRA = [(CHIP2, 121, 10)]          # beside the chip that replaced the tall cluster in tile 7
def comps(img):
    S = {(x, y) for x in range(img.width) for y in range(16) if "#%02x%02x%02x" % img.getpixel((x, y))[:3] in ("#605868", "#847a86", "#aaa0a4")}
    seen = set(); out = []
    for p in sorted(S, key=lambda q: (q[0] // 16, q[1], q[0])):
        if p in seen: continue
        st = [p]; seen.add(p); c = []
        while st:
            x, y = st.pop(); c.append((x, y))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in S and q not in seen: seen.add(q); st.append(q)
        out.append(c)
    return out
def stamp(im, pat, x0, y0, key=CK):
    for j, r in enumerate(pat):
        for i, c in enumerate(r):
            if c != ".": im.putpixel((x0 + i, y0 + j), rgb(key[c]) + (255,))
def fill(mapping):
    src = Image.open(T + "dirt_fill.png").convert("RGBA")
    cs = comps(src)
    out = Image.new("RGBA", src.size)
    for y in range(16):
        for x in range(src.width):
            out.putpixel((x, y), rgb(mapping["#%02x%02x%02x" % src.getpixel((x, y))[:3]]) + (255,))
    for idx in STONES:                     # take the round stone away: the earth grain from the same spot in the next tile
        for (x, y) in cs[idx]:
            k = x // 16; nx = ((k + 1) % 4 + (k // 4) * 4) * 16 + x % 16
            out.putpixel((x, y), rgb(mapping["#%02x%02x%02x" % src.getpixel((nx, y))[:3]] if "#%02x%02x%02x" % src.getpixel((nx, y))[:3] not in ("#605868", "#847a86", "#aaa0a4") else "#9e4539") + (255,))
    for idx, (pat, x0, y0) in STONES.items(): stamp(out, pat, x0, y0)
    for pat, x0, y0 in EXTRA: stamp(out, pat, x0, y0)
    g0 = [out.crop((k * 16, 0, k * 16 + 16, 16)) for k in range(4)]
    g1 = [out.crop((k * 16, 0, k * 16 + 16, 16)) for k in range(4, 8)]
    T0, T1 = Image.Transpose.FLIP_TOP_BOTTOM, Image.Transpose.FLIP_LEFT_RIGHT
    g2 = [g0[1].transpose(T0), g0[0].transpose(T1), g0[3].transpose(Image.Transpose.ROTATE_180), g0[2].transpose(T1)]
    stamp(g2[0], CRACK1, 6, 5); stamp(g2[3], CRACK2, 3, 9); stamp(g2[1], CHIP2, 10, 3)
    full = Image.new("RGBA", (192, 16))
    for i, t in enumerate(g0 + g1 + g2): full.paste(t, (i * 16, 0))
    return full
def sheet(mapping, crumbly=None, rimless=None):
    src = Image.open(T + "dirt.png").convert("RGBA"); out = Image.new("RGBA", src.size)
    for y in range(64):
        for x in range(64):
            p = src.getpixel((x, y))
            if p[3]: out.putpixel((x, y), rgb(mapping["#%02x%02x%02x" % p[:3]]) + (255,))
    if rimless:
        for y in range(64):
            for x in range(64):
                if out.getpixel((x, y))[3] and any(not (0 <= x + dx < 64 and 0 <= y + dy < 64) or not out.getpixel((x + dx, y + dy))[3]
                                                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2)) if (x + dx) // 16 == x // 16 and (y + dy) // 16 == y // 16):
                    out.putpixel((x, y), rimless.getpixel((x % 16 + 16 * ((x // 16 + y // 16) % 4), y % 16)))
    if crumbly:                            # the crumbly edge drawn for red_earth_pale: same crumbs and loose flecks
        c = Image.open(crumbly).convert("RGBA")
        for y in range(64):
            for x in range(64):
                a, b = src.getpixel((x, y))[3], c.getpixel((x, y))
                if a and not b[3]: out.putpixel((x, y), (0, 0, 0, 0))
                elif not a and b[3]: out.putpixel((x, y), b)
    return out
fill(MAP).save("c3_fill.png")
sheet(MAP).save("c3_sheet.png")
pf = fill(PALE); pf.crop((0, 0, 64, 16)).save("c3_pale_fill.png")
sheet(PALE, "pale2_sheet_check.png", pf).save("c3_pale_sheet.png")
