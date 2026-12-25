# Cibola floor set (slickrock, red_sand, river_bed, thin_stream): the original tiles recoloured by the hand-chosen maps below,
# plus hand-typed touches (potholes, ripples, pebbles, twigs, pebbles under water). Writes cs_<id>_<part>.png to check the .aseprite exports against.
from PIL import Image
T = "web/game-art/battle/terrain/"   # run from podcast-studio; reads the ORIGINAL high, sand, dirt and shallows tiles
S = "./"
MAPS = {
 # slickrock <- high: one step under the sand; seams and shade 9e4539, fbb954 only on lit edges; lichen cut to a third
 "slickrock": {"#140a26": "#2e222f", "#16111e": "#2e222f", "#241c2c": "#6e2727", "#342a3c": "#7a3045", "#463a4e": "#7a3045",
               "#5a4c60": "#9e4539", "#706070": "#cd683d", "#8a7a86": "#e6904e", "#a8989e": "#fbb954", "#c8b8b4": "#fbb954",
               "#24442a": "#374e4a", "#33602e": "#547e64", "#3a8443": "#92a984", "#4a7c34": "#547e64", "#7db756": "#92a984"},
 # red_sand <- sand: warm orange sand, ripples lit fbb954 and shaded cd683d, fdcbb0 only as rare sparkles
 "red_sand": {"#7c5444": "#7a3045", "#7b614b": "#9e4539", "#846e57": "#9e4539", "#a0744e": "#cd683d", "#c0945c": "#cd683d",
              "#d4ac6a": "#e6904e", "#e4c482": "#fbb954", "#f2dca2": "#fbb954", "#605868": "#7a3045", "#847a86": "#9e4539",
              "#aaa0a4": "#cd683d", "#fbe8e0": "#fdcbb0", "#d8a898": "#cd683d", "#f0b8a8": "#fdcbb0", "#c07a78": "#cd683d"},
 # river_bed <- dirt: pale tan-and-cream gravel, calmer than the dirt's dark grain; its stones become cool grey pebbles
 "river_bed": {"#281727": "#694f62", "#351e29": "#694f62", "#3a2228": "#966c6c", "#43282c": "#966c6c", "#523432": "#966c6c",
               "#52302c": "#966c6c", "#614239": "#ab947a", "#6c4232": "#ab947a", "#88583c": "#ab947a", "#a4724a": "#fdcbb0",
               "#bf8f5e": "#fdcbb0", "#605868": "#7f708a", "#847a86": "#9babb2", "#aaa0a4": "#c7dcd0"},
 # thin_stream <- shallows: teal, soft ripples close to the original's steps, wet dark-red banks
 "thin_stream": {"#134060": "#0b5e65", "#18587a": "#0b5e65", "#1f7290": "#0b8a8f", "#2a8ca2": "#0b8a8f", "#44a8b4": "#0eaf9b",
                 "#72c6c6": "#30e1b9", "#b4e6de": "#8ff8e2", "#f0fff8": "#8ff8e2", "#34262c": "#2e222f", "#463430": "#6e2727",
                 "#5a4436": "#7a3045"},
}
SRC = {"slickrock": "high", "red_sand": "sand", "river_bed": "dirt", "thin_stream": "shallows"}
K = {"y": "#fbb954", "Y": "#e6904e", "o": "#cd683d", "d": "#9e4539", "D": "#7a3045", "k": "#6e2727", "w": "#fdcbb0",
     "g": "#966c6c", "W": "#ffffff", "p": "#9babb2", "P": "#c7dcd0", "q": "#7f708a", "s": "#0b5e65", "b": "#547e64", "B": "#92a984"}
for m in MAPS.values():
    for v in list(m.values()) + list(K.values()): m.setdefault(v, v)   # touches drawn in final colours keep them
# hand-typed touches (x, y in the fill strip)
POT = ["..dd..", ".dDDo.", "dDDooY", ".dooY.", "..YY.."]          # a shallow water pothole: shaded bowl, lit lower rim
RIPPLE = ["..gg......gg..", ".g..g....g..g.", "g....gggg....g", "w.....ww.....w"]   # a line where the water ran
PEBBLE = [".Pp", "Ppq", ".qq"]
TWIG = ["D...", ".DY.", "..YD"]
SUBPEB = [".Bb", "Bbb", ".ss"]                                     # a pebble seen through the water
TOUCH = {
 "slickrock": [(POT, 21, 6), (POT, 100, 8), (POT, 165, 3)],
 "red_sand": [(TWIG, 40, 9), (TWIG, 150, 4)],
 "river_bed": [(RIPPLE, 1, 2), (RIPPLE, 66, 10), (RIPPLE, 145, 6), (PEBBLE, 52, 3), (PEBBLE, 120, 12), (PEBBLE, 180, 2)],
 "thin_stream": [(SUBPEB, 9, 9), (SUBPEB, 44, 3)],
}
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def hx(p): return "#%02x%02x%02x" % p[:3]
def stamp(im, pat, x0, y0, fy=0):
    for j, r in enumerate(pat):
        for i, c in enumerate(r):
            if c != ".": im.putpixel((x0 + i, y0 + j + fy), rgb(K[c]))
def recol(im, m):
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]: out.putpixel((x, y), rgb(m[hx(p)]))
    return out
MOSS = {"#24442a", "#33602e", "#3a8443", "#4a7c34", "#7db756"}
KEEP_MOSS = [(81, 84), (88, 91), (112, 115), (116, 119), (33, 36)]   # x ranges of the clumps kept (two loose clumps and the tuft)
def unmoss(fill):
    """Take out about two thirds of high's moss dots; each pixel takes the grain from the same spot in another tile of its group."""
    for y in range(fill.height):
        for x in range(fill.width):
            if hx(fill.getpixel((x, y))) not in MOSS or any(a <= x <= b for a, b in KEEP_MOSS): continue
            g0 = x // 64 * 64
            for d in (32, 16, 48, -16, -32, -48):
                sx = x + d
                if g0 <= sx < g0 + 64 and hx(fill.getpixel((sx, y))) not in MOSS:
                    fill.putpixel((x, y), fill.getpixel((sx, y))); break
def build(name):
    m = MAPS[name]; src = SRC[name]
    if name == "thin_stream":
        fill = Image.open(T + "shallows_fill_anim.png").convert("RGBA")       # 4 frames of 64x16, stacked (the shipped one)
        PAD = {"#3e8a44", "#7cc05a", "#1e5a3a", "#ffb4d0"}                   # the lily pad goes: no pads in a canyon stream
        for y in range(fill.height):
            for x in range(fill.width):
                if hx(fill.getpixel((x, y))) in PAD: fill.putpixel((x, y), fill.getpixel((x - 24, y)))
        for f in range(4):
            for pat, x, y in TOUCH[name]: stamp(fill, pat, x, y, f * 16)
        fill = recol(fill, m); sheet = recol(Image.open(S + "sh_frames.png").convert("RGBA"), m)
        return {"fill_anim": fill, "fill": fill.crop((0, 0, 64, 16)), "anim": sheet, "sheet": sheet.crop((0, 0, 64, 64))}
    fill = Image.open(T + src + "_fill.png").convert("RGBA")
    if name == "slickrock": unmoss(fill)
    for pat, x, y in TOUCH[name]:
        if x + len(pat[0]) <= fill.width: stamp(fill, pat, x, y)
    return {"fill": recol(fill, m), "sheet": recol(Image.open(T + src + ".png").convert("RGBA"), m)}
if __name__ == "__main__":
    for n in MAPS:
        for k, im in build(n).items(): im.save(S + f"cs_{n}_{k}.png")
