# Rat Penat (glow_bat) frames, put together from hand-typed pieces only: the B half and its two wing-beat halves, the
# hanging half, and the hand-typed touches below (fog wisp, flattened ears, open mouth, sound arcs). Transport only.
import sys
from PIL import Image
K = dict(t.split('=') for l in open('keys.txt') for t in l.split())
K.update({'i': '#c7dcd0', 'q': '#9babb2', 'n': '#7f708a', 'k': '#0b8a8f'})
def half(name):
    rows = {}
    for line in open(name):
        if line.startswith('#') or not line.strip(): continue
        n, r = line.split(); rows[int(n)] = r
    return rows
H = {'spread': (half('b2_half.txt'), 4), 'up': (half('b2_up.txt'), 2), 'down': (half('b2_down.txt'), 6),
     'hang': (half('b2_hang.txt'), 0)}
# the fog wisp rising off its back behind the head, trailing to the right (it faces left): (dx, dy, key)
WISP = [(17, 5, 'q'), (18, 5, 'i'), (18, 4, 'q'), (19, 4, 'i'), (20, 4, 'i'), (19, 3, 'n'), (20, 3, 'q'), (21, 3, 'i'),
        (22, 3, 'q'), (21, 2, 'n'), (22, 2, 'q'), (23, 2, 'n'), (23, 1, 'n'), (21, 0, 'l'), (25, 2, 'L'), (17, 2, 'l')]
# ears laid flat (warn): drop the tips, lay them out sideways; the mouth open; on the left half, mirrored
EARS_FLAT = {'erase': [(12, 2), (12, 3), (13, 3), (12, 4), (13, 4), (14, 4)],
             'draw': [(10, 4, 'O'), (11, 4, 'O'), (9, 5, 'O'), (10, 5, 'V'), (11, 5, 'V'), (12, 5, 'V'), (10, 6, 'O'), (11, 6, 'O'), (12, 4, 'O'), (13, 4, 'O'), (14, 4, 'O')]}
MOUTH_OPEN = [(14, 10, 'P'), (15, 10, 'P'), (15, 11, 'P'), (14, 11, 'z')]
MOUTH_WIDE = MOUTH_OPEN + [(15, 12, 'P'), (14, 12, 'O')]
# sound arcs in front (to the left), three sizes, each a hand-typed list (x, y, key)
ARC1 = [(9, 8, 'm'), (8, 9, 'm'), (8, 10, 'C'), (9, 11, 'm')]
ARC2 = [(6, 6, 'm'), (5, 7, 'C'), (5, 8, 'm'), (4, 9, 'm'), (4, 10, 'C'), (5, 11, 'm'), (5, 12, 'C'), (6, 13, 'm')]
ARC3 = [(3, 4, 'C'), (2, 5, 'm'), (1, 6, 'C'), (1, 7, 'm'), (0, 8, 'm'), (0, 9, 'C'), (0, 10, 'm'), (1, 11, 'C'), (1, 12, 'm'),
        (2, 13, 'C'), (3, 14, 'm')]
GLOW = {'up': {'c': 'C', 'C': 'm'}, 'dim': {'C': 'c', 'c': 'k'}, 'flare': {'c': 'C', 'C': 'm', 'm': 'w'}}
def frame(pose, dy=0, dx=0, glow=None, eyes=None, ears=False, mouth=None, wisp=(0, 0), wisp_keep=1.0, extra=(), body_dy=0):
    rows, base = H[pose]
    g = {}
    for y, r in rows.items():
        r = list(r)
        for x, ch in enumerate(r):
            if ch == '.': continue
            if glow: ch = GLOW[glow].get(ch, ch)
            if eyes and ch == 'l': ch = eyes
            g[(x, y + base)] = ch
    B = 4   # touches are typed against the B half's rows; every pose keeps its body where B's is (B half row + 4)
    if ears:
        for x, y in EARS_FLAT['erase']: g.pop((x, y + B), None)
        for x, y, ch in EARS_FLAT['draw']: g[(x, y + B)] = ch
    for x, y, ch in (mouth or []): g[(x, y + B)] = ch
    full = {}
    for (x, y), ch in g.items(): full[(x, y)] = ch; full[(31 - x, y)] = ch
    if wisp is not None:
        for k, (x, y, ch) in enumerate(WISP):
            if k < len(WISP) * wisp_keep:
                p = (x + wisp[0], y + B + wisp[1])
                if p not in full: full[p] = ch
    for x, y, ch in extra: full[(x, y + B)] = ch
    im = Image.new('RGBA', (32, 32))
    for (x, y), ch in full.items():
        x2, y2 = x + dx, y + dy
        if 0 <= x2 < 32 and 0 <= y2 < 32: im.putpixel((x2, y2), tuple(int(K[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im
def rot(im, k): return im.rotate(90 * k)
STRIPS = {
 'idle': [frame('spread'), frame('up', dy=1, glow='up'), frame('spread', dy=-1), frame('down', dy=-1, glow='dim')],
 'move': [frame('up', dy=1), frame('spread', dy=-1), frame('down', dy=-2, glow='up'), frame('spread', dy=0)],
 'warn': [frame('spread', ears=True), frame('spread', ears=True, mouth=MOUTH_OPEN, glow='up'),
          frame('spread', dy=-1, ears=True, mouth=MOUTH_WIDE, glow='flare')],
 'attack': [frame('down', dy=-1, ears=True, mouth=MOUTH_WIDE, glow='up', extra=ARC1),
            frame('down', dy=-1, ears=True, mouth=MOUTH_WIDE, glow='flare', extra=ARC1 + ARC2),
            frame('down', ears=True, mouth=MOUTH_WIDE, glow='flare', extra=ARC2 + ARC3),
            frame('spread', ears=True, mouth=MOUTH_OPEN, glow='up', extra=ARC3)],
 'hurt': [rot(frame('spread', eyes='O', wisp=None), 1), rot(frame('spread', eyes='O', wisp=None), 2)],
 'leave': [frame('spread', eyes='m', wisp=(1, -2)), frame('up', dy=-3, eyes='m', wisp=(3, -5), wisp_keep=0.5),
           frame('spread', dy=-5, eyes='m', wisp=None), frame('hang', dy=-4, eyes='m', wisp=None),
           frame('hang', dy=-4, eyes='m', glow='up', wisp=None)],
}
if __name__ == '__main__':
    out = sys.argv[1]
    for name, fr in STRIPS.items():
        s = Image.new('RGBA', (32 * len(fr), 32))
        for i, f in enumerate(fr): s.paste(f, (32 * i, 0))
        s.save('%s/%s.png' % (out, name))
