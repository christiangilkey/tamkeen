# Recolour the original dirt to Cibola's rust, one dirt colour to one Resurrect 64 colour (the hub's mapping).
import sys
from PIL import Image
MAP = {"#281727": "#2e222f", "#351e29": "#2e222f", "#3a2228": "#6e2727", "#43282c": "#7a3045", "#523432": "#7a3045",
       "#52302c": "#7a3045", "#614239": "#9e4539", "#6c4232": "#9e4539", "#88583c": "#b33831", "#a4724a": "#cd683d",
       "#bf8f5e": "#e6904e", "#605868": "#625565", "#847a86": "#966c6c", "#aaa0a4": "#ab947a"}
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def recolour(src, dst, extra=None):
    im = Image.open(src).convert("RGBA"); out = im.copy()
    m = dict(MAP, **(extra or {}))
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]: out.putpixel((x, y), rgb(m["#%02x%02x%02x" % p[:3]]) + (255,))
    out.save(dst)
if __name__ == "__main__":
    T = "C:/Users/chris/Documents/arabic-tts/podcast-studio/web/game-art/battle/terrain/"
    recolour(T + "dirt.png", "re_sheet0.png"); recolour(T + "dirt_fill.png", "re_fill0.png")
    def L(h): r, g, b = rgb(h); return round(0.2126 * r + 0.7152 * g + 0.0722 * b)
    for k, v in MAP.items(): print(k, L(k), "->", v, L(v))
