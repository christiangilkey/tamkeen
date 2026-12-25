# The sample picture for Chris: the snow hill on the original snow, above an original grass, dirt, water and tree scene
# at the same 3x size. Preview only. Run from podcast-studio: python game/art-src/adventure/plans/hills_wild/sample_snow.py OUT.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview as V
SP = {}
def sheet(n):
    if n not in SP: SP[n] = Image.open(V.TERR + n + '.png').convert('RGBA')
    return SP[n]
def over(c, name, m, ch):
    """The original dual-grid tiles of `name` over c, wherever map m says ch."""
    H, W = len(m), len(m[0]); at = lambda x, y: m[min(max(y, 0), H - 1)][min(max(x, 0), W - 1)] in ch
    big = Image.new('RGBA', (c.width + 32, c.height + 32))
    for cy in range(H + 1):
        for cx in range(W + 1):
            k = at(cx - 1, cy - 1) + 2 * at(cx, cy - 1) + 4 * at(cx - 1, cy) + 8 * at(cx, cy)
            if not k: continue
            if k == 15:
                f = sheet(name + '_fill'); v = (cx * 7 + cy * 5) % (f.width // 16); t = f.crop((v * 16, 0, v * 16 + 16, 16))
            else: t = sheet(name).crop((k % 4 * 16, k // 4 * 16, k % 4 * 16 + 16, k // 4 * 16 + 16))
            big.alpha_composite(t, (cx * 16 + 8, cy * 16 + 8))
    c.alpha_composite(big.crop((16, 16, 16 + c.width, 16 + c.height)))
def prop(c, name, x, bottom): im = sheet(name); c.alpha_composite(im, (x, bottom - im.height))

def snow_scene():
    c = V.ground('snow', 20, 11)
    V.lay(c, V.HILL, V.load('snow', 'web/game-art/adventure/cliffs'), 2, 2)
    prop(c, 'prop_frost_pine_big', 224, 158)
    return c
ORIG = ['ggggggggggggggwwwwww', 'gggggggggggggggwwwww', 'gggggggggdddggggwwww', 'gggggggddddddggggwww',
        'ddgggdddddgddddggggg', 'dddddddddggggddddggg', 'gdddddggggggggdddddd', 'ggggggggggggggggdddd', 'gggggggggggggggggggg']
def orig_scene():
    c = V.ground('grass', 20, 9); over(c, 'dirt', ORIG, 'd'); over(c, 'shallows', ORIG, 'w')
    prop(c, 'prop_tree', 40, 66); prop(c, 'prop_tree', 176, 138); return c

if __name__ == '__main__':
    f = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), s)
    a, b = snow_scene(), orig_scene(); z = 3; M = 60
    H = 190 + a.height * z + 90 + b.height * z + 60
    out = Image.new('RGB', (a.width * z + 2 * M, H), '#1b1520'); d = ImageDraw.Draw(out)
    d.text((M, 40), 'Snow hill for High pass', font=f(50), fill='#ffffff')
    d.text((M, 112), 'Snow on top, dark icy rock, steps up the south side.', font=f(30, False), fill='#c7dcd0')
    y = 178; out.paste(a.convert('RGB').resize((a.width * z, a.height * z), 0), (M, y))
    d.rectangle((M - 4, y - 4, M + a.width * z + 3, y + a.height * z + 3), outline='#8fd3ff', width=4)
    y += a.height * z + 24
    d.text((M, y), 'Your original ground, same size', font=f(34), fill='#ffffff')
    y += 60; out.paste(b.convert('RGB').resize((b.width * z, b.height * z), 0), (M, y))
    out.save(sys.argv[1])
