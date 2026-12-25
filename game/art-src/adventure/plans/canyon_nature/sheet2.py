# Preview only: contact sheet 2 (spires and their black shapes, sand pits, travellers' things, floor pieces). Run from podcast-studio's folder:
#   python game/art-src/adventure/plans/canyon_nature/sheet2.py COURT_FLAGS_FILL.png OUT.png RED_SAND_FILL.png
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont
import build, importlib
T = 'web/game-art/battle/terrain/'
CELL = {n: (c[0], len(l)) for m in build.MODULES for n, (c, l) in importlib.import_module(m).PIECES.items()}
art = lambda n: Image.open(build.out_path(n)).convert('RGBA')
def ground(w, h, p=T + 'red_earth_fill.png'):
    f = Image.open(p).convert('RGBA'); n = f.width // 16; im = Image.new('RGBA', (w, h))
    for y in range(0, h, 16):
        for x in range(0, w, 16): v = (x // 16 * 7 + y // 16 * 3) % n; im.paste(f.crop((v * 16, 0, v * 16 + 16, 16)), (x, y))
    return im
def looks(n, gap=6):     # the looks set apart
    im = art(n); w, k = CELL[n]; o = Image.new('RGBA', (k * (w + gap) - gap, im.height))
    for i in range(k): o.paste(im.crop((i * w, 0, i * w + w, im.height)), (i * (w + gap), 0))
    return o
def black(im): o = Image.new('RGBA', im.size); o.putdata([(0, 0, 0, 255) if p[3] == 255 else (0, 0, 0, 0) for p in im.get_flattened_data()]); return o
F = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), s)
W = 512; S = 3; c = Image.new('RGB', (W * S + 80, 4000), '#1b1520'); d = ImageDraw.Draw(c); Y = 24
def head(t, s=32): global Y; d.text((40, Y), t, font=F(s), fill='#ffffff'); Y += s + 18
def strip(names, h, bg=None, sil=False, s=S, label=True):
    global Y
    g = ground(W * S // s, h, *([bg] if bg else [])) if not sil else Image.new('RGBA', (W * S // s, h), '#c7dcd0'); x = 8; tags = []
    for n in names:
        im = looks(n); im = black(im) if sil else im; g.alpha_composite(im, (x, h - 4 - im.height)); tags.append((n, x, h - 4 - im.height)); x += max(im.width, len(n.replace('decal_', '')) * 3 + 4) + 12
    assert x - 12 <= g.width, (names, x, g.width)
    c.paste(g.convert('RGB').resize((g.width * s, h * s), 0), (40, Y))
    if label and not sil:
        for n, a, b in tags: d.text((40 + a * s, Y + b * s - 25), n.replace('decal_', '').replace('_', ' '), font=F(17), fill='#ffffff', stroke_width=3, stroke_fill='#2e222f')
    Y += h * s + 10
head('Canyon sheet 2: spires, sand pits, what travellers left, floor marks', 40)
SP = ['hoodoo', 'hoodoo_big', 'balanced_rock']
head('Spires, now broken layers of rock'); strip(SP, 80); strip(SP, 72, sil=True)
head('Sand pit, six frames of the turn'); strip(['sand_pit'], 78, sys.argv[3]); strip(['sand_pit_small', 'sand_pit_pull', 'pit_stake'], 62, sys.argv[3])
head('What travellers left'); strip(['old_bones', 'wagon_wreck', 'wagon_wheel', 'trail_cairn', 'decal_small_bones'], 48)
head('Floor marks'); strip(['decal_earth_cracks', 'decal_scree', 'decal_sand_drift', 'decal_dry_tuft', 'decal_old_tracks'], 32)
strip(['decal_court_weeds', 'decal_court_broken_flag', 'decal_temple_dust'], 32, sys.argv[1]); strip(['decal_stream_pebbles'], 32, T + 'river_bed_fill.png')
strip(['decal_cracked_pan', 'decal_sand_ripples'], 48)
head('The same at 1x, about as small as on a phone', 28)
strip(['sand_pit', 'sand_pit_small', 'sand_pit_pull', 'pit_stake'], 72, sys.argv[3], s=1, label=False)
strip(SP + ['old_bones', 'wagon_wreck'], 72, s=1, label=False)
strip(['wagon_wheel', 'trail_cairn', 'decal_small_bones', 'decal_earth_cracks', 'decal_scree', 'decal_sand_drift', 'decal_dry_tuft', 'decal_old_tracks', 'decal_cracked_pan', 'decal_sand_ripples'], 40, s=1, label=False)
c = c.crop((0, 0, c.width, Y + 20)); c.save(sys.argv[2]); print(c.size)
