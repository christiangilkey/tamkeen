# tarn_shallows: the original shallow water (its waves, banks, foam and 4 frames) in the tarn's colours, with the marks typed in
# tarn_shallows_marks.txt laid on the fill tiles. Writes the four pictures an animated ground needs.   python tarn_paint.py REPO OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from expand import expand, D
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
WATER = {'#134060': '#323353', '#18587a': '#323353', '#1f7290': '#4d65b4', '#2a8ca2': '#484a77', '#44a8b4': '#4d65b4', '#72c6c6': '#4d9be6',
         '#b4e6de': '#c7dcd0', '#f0fff8': '#ffffff',                                             # dark trough to foam
         '#34262c': '#2e222f', '#463430': '#4c3e24', '#5a4436': '#676633',                       # the peat bank
         '#3e8a44': '#484a77', '#7cc05a': '#484a77', '#1e5a3a': '#484a77', '#ffb4d0': '#484a77'}   # (no lily pads here: plain water)
M = {hx(a): hx(b) + (255,) for a, b in WATER.items()}
def water(path):
    im = Image.open(path).convert('RGBA')
    im.putdata([M[p[:3]] if p[3] else (0, 0, 0, 0) for p in im.get_flattened_data()])      # (an unknown colour stops it)
    return im
if __name__ == '__main__':
    T, out = os.path.join(sys.argv[1], 'web/game-art/battle/terrain/'), sys.argv[2]
    anim, fill = water(T + 'shallows_anim.png'), water(T + 'shallows_fill_anim.png')
    marks = expand(os.path.join(D, 'tarn_shallows_marks.txt'))
    for v in range(4):
        for f in range(4): fill.alpha_composite(marks.crop(((v * 4 + f) * 16, 0, (v * 4 + f) * 16 + 16, 16)), (f * 16, v * 16))
    save = lambda im, n: im.save(os.path.join(out, 'tarn_shallows' + n + '.png'))
    save(anim, '_anim'); save(fill, '_fill_anim')
    save(anim.crop((0, 0, 64, 64)), ''); save(fill.crop((0, 0, 64, 16)), '_fill')
