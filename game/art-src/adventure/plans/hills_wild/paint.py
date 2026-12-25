# Turns a hill set's typed letters (snow.py, ...) into its pictures: transport only, every pixel is typed in the plan.
# Run from podcast-studio:  python game/art-src/adventure/plans/hills_wild/paint.py SET OUTDIR
import importlib, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PAL = set(l.split()[0] for l in '''2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831
ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86
165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77
4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790
fdcbb0'''.replace('\n', ' ').split())
SIZES = dict(face_end_w=(16, 16), face_end_e=(16, 16), corner_sw=(16, 16), corner_se=(16, 16), corner_nw=(16, 16),
             corner_ne=(16, 16), inner_sw=(16, 16), inner_se=(16, 16), inner_nw=(16, 16), inner_ne=(16, 16),
             rim_n=(32, 16), rim_w=(16, 32), rim_e=(16, 32), ramp_s=(32, 16), ramp_n=(32, 16), ramp_w=(16, 32),
             ramp_e=(16, 32), top_tint=(16, 16))
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)

def picture(P, name, text, size, variant=0):
    """The typed text as a picture. A set whose top is solid (WASH is None) has it showing wherever a piece says ~."""
    top = P.TOP.strip('\n').split('\n') if P.WASH is None else None
    w, h = size; rows = text.strip('\n').split('\n')
    if name == 'top': rows = [r.rstrip('~').ljust(w, '~') for r in rows]     # (only the marks are typed exactly)
    if name == 'rim_w': rows = [r.ljust(w, '~') for r in rows]
    if name == 'rim_e': rows = [r.rjust(w, '~') for r in rows]
    assert len(rows) == h, f'{name}: {len(rows)} rows, wants {h}'
    im = Image.new('RGBA', size)
    for y, r in enumerate(rows):
        assert len(r) == w, f'{name} row {y}: {len(r)} wide, wants {w}: {r}'
        for x, c in enumerate(r):
            if c == '.': continue
            if c == '~' and top: c = top[y % 16][(x + 16 * variant) % 64]
            im.putpixel((x, y), hx(*P.WASH) if c == '~' else hx(P.KEY[c]))
    return im

def build(name):
    P = importlib.import_module(name)
    for c in list(P.KEY.values()) + [P.SHADOW] + ([P.WASH[0]] if P.WASH else []): assert c[1:] in PAL, c
    out = {}
    face = Image.new('RGBA', (16 * len(P.FACE), 16))
    for i, t in enumerate(P.FACE): face.paste(picture(P, f'face {i}', t, (16, 16)), (16 * i, 0))
    out['face'] = face
    for i, (n, size) in enumerate(SIZES.items()): out[n] = picture(P, n, getattr(P, n.upper()), size, 0 if n == 'top_tint' else i % 4)
    out['top'] = picture(P, 'top', P.TOP, (64, 16))
    for n, w, names in (('FACE_TALL', 16 * len(P.FACE), 'face_%s'), ('END_W_TALL', 16, 'face_%s_end_w'),
                              ('END_E_TALL', 16, 'face_%s_end_e'), ('RAMP_S_TALL', 32, 'ramp_s_%s')):
        if not hasattr(P, n): continue
        im = picture(P, n, getattr(P, n).replace('|', ''), (w, 48))
        for i, r in enumerate(('top', 'mid', 'foot')): out[names % r] = im.crop((0, 16 * i, w, 16 * i + 16))
    s = Image.new('RGBA', (16, 10)); e = Image.new('RGBA', (6, 16))
    for y, a in enumerate(P.SHADOW_S):
        for x in range(16):
            if y < P.SHADOW_S_SOLID or (x + y) % 2 == 0: s.putpixel((x, y), hx(P.SHADOW, a))
    for x, a in enumerate(P.SHADOW_E):
        for y in range(16):
            if x < P.SHADOW_E_SOLID or (x + y) % 2 == 0: e.putpixel((x, y), hx(P.SHADOW, a))
    out['shadow_s'], out['shadow_e'] = s, e
    return out
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    for n, im in build(sys.argv[1]).items(): im.save(os.path.join(sys.argv[2], f'{sys.argv[1]}_{n}.png'))
