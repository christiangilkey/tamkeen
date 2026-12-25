# The second sample picture: a tall snow hill (three tiles) with a smaller level (two tiles) on top. Preview only.
# Run from podcast-studio: python game/art-src/adventure/plans/hills_wild/sample_snow_tall.py OUT.png [SHEETDIR]
import os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview as V
import sample_snow as S
LOW = ['....TTTTTTT....',
       '..TTTTTTTTTT...',
       '.TTTTTTTTTTTT..',
       '.TTTTTTTTTTTTT.',
       'TTTTTTTTTTTTTT.',
       'TTTTTTTTTTTTTT.',
       'TTTTTTTTTTTTFF.',
       'FTTTTTTTTTTTFF.',
       'FFFTTTTTTTFFFF.',
       'FFFFFFSSFFFF...',
       '.FFFFFSSFFFF...',
       '...FFFSSFF.....']
HIGH = ['..TTTT..', '.TTTTTT.', 'TTTTTTTT', 'TTTTTTFF', 'FFSSFFFF', 'FFSSFF..']
def scene(d='web/game-art/adventure/cliffs'):
    P = V.load('snow', d); c = V.ground('snow', 20, 15)
    V.lay_tall(c, LOW, P, 1, 1); V.lay_tall(c, HIGH, P, 4, 2)
    return c, P
def dress(c):
    drift = S.sheet('decal_snowdrift')
    for i, x, y in ((0, 40, 112), (1, 104, 140), (3, 200, 92), (1, 24, 212)):
        c.alpha_composite(drift.crop((i * 16, 0, i * 16 + 16, 16)), (x, y))
    for n, x, b in (('prop_frost_log', 82, 84), ('prop_snow_ghost', 142, 82), ('prop_frost_sapling', 46, 92),
                    ('prop_frost_sapling', 200, 112), ('prop_frost_pine_big', 252, 236)): S.prop(c, n, x, b)
if __name__ == '__main__':
    f = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), s)
    a, _ = scene(*sys.argv[2:]); dress(a); b = S.orig_scene(); z = 3; M = 60
    out = Image.new('RGB', (a.width * z + 2 * M, 178 + a.height * z + 84 + b.height * z + 60), '#1b1520'); d = ImageDraw.Draw(out)
    d.text((M, 40), 'Snow cliffs for High pass, taller', font=f(50), fill='#ffffff')
    d.text((M, 112), 'Three tiles tall, stairs up, a second level on top.', font=f(30, False), fill='#c7dcd0')
    y = 178; out.paste(a.convert('RGB').resize((a.width * z, a.height * z), 0), (M, y))
    d.rectangle((M - 4, y - 4, M + a.width * z + 3, y + a.height * z + 3), outline='#8fd3ff', width=4)
    y += a.height * z + 24
    d.text((M, y), 'Your original ground, same size', font=f(34), fill='#ffffff')
    y += 60; out.paste(b.convert('RGB').resize((b.width * z, b.height * z), 0), (M, y))
    out.save(sys.argv[1])
