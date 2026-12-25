# Expands Mistmere's hand-typed plans into the plan files that are drawn into Aseprite. Nothing is laid out by rule:
#   stone ring: every stone, shadow and speck typed (stone_ring_parts.txt, and the lists below)
#   boardwalk:  all 15 edge tiles and 4 fill tiles typed (boardwalk_tiles.txt)
#   marsh:      the original mud.png and mud_fill.png RECOLOURED by the map below, plus the typed marks (needs Chris's yes)
# Run from podcast-studio: python game/art-src/adventure/plans/mistmere/mistmere.py
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); PLANS = os.path.dirname(HERE)
T = 'web/game-art/battle/terrain/'
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)) + ((255,) if len(h) == 7 else ())

# ---------- the stone ring ----------
def parts(path):
    key, out, cur = {}, {}, None
    for ln in open(path, encoding='utf8').read().split('\n'):
        if ln.startswith('#'):
            for w in ln[1:].split():
                if len(w) in (9, 11) and w[1:3] == '=#': key[w[0]] = w[2:]
        elif ln.startswith('@'): cur = out[ln[1:]] = []
        elif ln: cur.append(ln)
    for n, rows in out.items():
        for i, r in enumerate(rows): assert len(r) == len(rows[0]), (n, i, r, len(r), len(rows[0]))
    return key, out
def stamp(im, key, rows, x0, y0):
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            q = (x0 + x, y0 + y)
            if c != '.' and q[0] < im.width and q[1] < im.height: im.putpixel(q, rgb(key[c]))
# (part, x, y of its top left), back to front
RING = [('tooth', 20, 10), ('snapped', 63, 12), ('tall', 41, 1), ('pool', 33, 40), ('leaning', 3, 17), ('shoulder', 77, 20),
        ('cap', 21, 43), ('capsmall', 17, 47), ('lily', 53, 43), ('fallen', 15, 50), ('chip', 45, 57), ('stub', 59, 44), ('capsmall', 74, 58)]
# where each typed shadow goes, from its stone's top left
SHADOW = dict(tooth=(1, 24), snapped=(1, 21), tall=(1, 30), leaning=(1, 30), shoulder=(1, 27), fallen=(1, 9), stub=(1, 15),
              cap=(1, 5), capsmall=(0, 3), chip=(0, 3))
# the shaded east side of each stone, row by row from the row given (the last column inside the outline): long uneven runs
SIDE = dict(tall=(6, 'bbbbabbbaabbbbaaabaaaabaaa'), tooth=(7, 'bbbbabbbaabbaaabaa'), snapped=(7, 'bbbabbaabbbaaabaa'),
            leaning=(6, 'bbbbabbaabbbaaabbaaabaaa'), shoulder=(9, 'bbbabbbaabbbaaabaaa'), stub=(6, 'bbbabbbaaba'))
# worn specks, chips and lichen on the faces: (x, y, colour), hand placed; lighter ones up left, darker ones down right
FLECKS = dict(
    tall=[(5, 4, 'e'), (6, 4, 'e'), (9, 3, 'c'), (3, 8, 'c'), (10, 6, 'c'), (3, 10, 'e'), (2, 12, 'c'), (7, 12, 'c'), (8, 12, 'c'), (3, 17, 'd'),
          (9, 18, 'd'), (4, 20, 'd'), (9, 21, 'b'), (3, 23, 'd'), (4, 24, 'd'), (8, 24, 'b'), (9, 24, 'b'), (3, 26, 'b'), (7, 26, 'd'),
          (10, 25, 'b'), (5, 28, 'd'), (2, 27, 'c'), (11, 27, 'b'), (3, 19, 'c'), (11, 9, 'c'), (2, 21, 'l'), (1, 22, 'l'), (1, 23, 'm')],
    tooth=[(5, 5, 'c'), (8, 6, 'c'), (4, 9, 'e'), (3, 12, 'c'), (8, 12, 'c'), (2, 15, 'd'), (7, 15, 'd'), (3, 17, 'b'), (4, 17, 'b'), (8, 18, 'b'),
           (2, 20, 'd'), (3, 20, 'd'), (8, 21, 'b'), (3, 22, 'b'), (6, 22, 'd'), (5, 24, 'b'), (9, 19, 'b'), (7, 3, 'c')],
    snapped=[(4, 4, 'e'), (7, 4, 'c'), (3, 6, 'c'), (9, 5, 'c'), (2, 9, 'c'), (3, 13, 'd'), (9, 13, 'b'), (2, 15, 'd'), (4, 16, 'b'), (9, 17, 'b'),
             (10, 17, 'b'), (3, 18, 'd'), (2, 20, 'b'), (6, 19, 'd'), (8, 20, 'b'), (3, 1, 'l'), (3, 2, 'l'), (2, 3, 'm')],
    leaning=[(8, 5, 'e'), (9, 5, 'e'), (11, 5, 'c'), (6, 7, 'c'), (10, 7, 'c'), (5, 9, 'e'), (4, 11, 'c'), (4, 14, 'e'), (9, 16, 'c'), (3, 17, 'c'),
             (10, 17, 'd'), (8, 18, 'd'), (3, 19, 'c'), (10, 20, 'b'), (3, 22, 'd'), (9, 23, 'd'), (3, 25, 'b'), (10, 25, 'b'), (11, 25, 'b'),
             (4, 27, 'd'), (10, 28, 'b'), (3, 29, 'b'), (8, 29, 'd'), (2, 20, 'l'), (1, 21, 'l'), (1, 22, 'm'), (2, 21, 'm')],
    shoulder=[(5, 3, 'e'), (6, 3, 'e'), (8, 4, 'c'), (3, 6, 'c'), (2, 9, 'e'), (11, 11, 'c'), (2, 13, 'c'), (3, 16, 'd'), (9, 17, 'd'), (2, 18, 'd'),
              (4, 21, 'd'), (3, 23, 'b'), (10, 23, 'b'), (11, 23, 'b'), (8, 25, 'd'), (3, 25, 'd'), (4, 25, 'd'), (10, 26, 'b'), (13, 7, 'e'),
              (12, 19, 'b'), (12, 8, 'c'), (6, 1, 'l'), (3, 2, 'm')],
    fallen=[(8, 3, 'c'), (9, 3, 'c'), (17, 3, 'e'), (18, 3, 'e'), (4, 4, 'c'), (13, 5, 'c'), (20, 4, 'c'), (21, 5, 'c'), (5, 6, 'c'), (11, 6, 'c'), (12, 6, 'c'),
            (19, 7, 'b'), (6, 8, 'd'), (3, 8, 'b'), (13, 8, 'b'), (14, 8, 'b'), (17, 7, 'b'), (18, 2, 'l'), (19, 2, 'l'), (20, 3, 'm'), (19, 3, 'l'),
            (11, 2, 'u'), (11, 3, 'u'), (12, 4, 'u'), (12, 5, 'u'), (13, 4, 'e'), (12, 7, 'u'), (13, 6, 'u'), (13, 7, 'd')],
    stub=[(4, 3, 'e'), (7, 4, 'c'), (3, 5, 'c'), (9, 5, 'c'), (2, 9, 'c'), (3, 11, 'd'), (9, 12, 'b'), (3, 14, 'b'), (8, 14, 'd'), (2, 13, 'd'), (9, 15, 'b')])
def worn(n, rows):
    g = [list(r) for r in rows]
    if n in SIDE:
        y0, col = SIDE[n]
        for j, c in enumerate(col):
            r = g[y0 + j]; x = max(i for i, q in enumerate(r) if q == 'k') - 1
            if r[x] in 'abc': r[x] = c                      # moss and lichen stay
    for x, y, c in FLECKS.get(n, []):
        if g[y][x] in 'abcdelmH': g[y][x] = c              # never over a carving or the outline
    return [''.join(r) for r in g]
def ring():
    key, P = parts(os.path.join(HERE, 'stone_ring_parts.txt'))
    im = Image.new('RGBA', (96, 64))
    for n, x, y in RING:
        if n in SHADOW:
            dx, dy = SHADOW[n]
            stamp(im, key, P['shade_' + n], x + dx, y + dy)
    for n, x, y in RING: stamp(im, key, worn(n, P[n]), x, y)
    return im

# ---------- marsh: the original mud's grain and edges in peat violet and grey green, with typed marks ----------
MARSH = {'#382620': '#3e3546', '#2a1c1c': '#313638', '#463026': '#374e4a', '#1e1418': '#2e222f', '#140e12': '#2e222f',
         '#563c2e': '#625565', '#5a5060': '#484a77', '#7c7484': '#7f708a', '#aaa4b4': '#9babb2'}
MK = dict(h='#3e3546', i='#313638', k='#2e222f', p='#45293f', W='#323353', q='#484a77', x='#9babb2', g='#374e4a', m='#547e64', l='#92a984', b='#625565', c='#7f708a')
MOSS1 = ['....mm......', '.mmgmlm..gm.', 'gmlmmgmggmmg', '.gmmg.gmmlmg', '..kg...gmmg.', '........kk..']
MOSS2 = ['.lm..', 'mmlmg', 'gmggk', '.kkk.']
MOSS3 = ['.ml.', 'mmgg', '.kk.']
PUD1 = ['......pppp...', '..pppkkkkkpp.', '.pkkkkkWWkkkb', 'pkkWWWkkkkkb.', 'pkWqqxWkkbb..', '.bkkWWkkb....', '..bbbkkkkpp..', '.....bbkWkkb.', '.......bbbb..']
QUIET = ['hhiihhhh', 'hihhhhgh', 'hhhghhhh', 'hhhhiihh']      # calm ground over the mud's own small puddles
STUBS = ['m..l..', 'm.gm.m', 'gkgmkg', '.k.gk.']      # cut reeds
BUB = ['.b.', 'b.c', '.c.']
FILL = [(QUIET, 49, 0), (QUIET, 49, 12), (BUB, 9, 11), (MOSS3, 3, 4), (MOSS1, 18, 6), (STUBS, 34, 8), (MOSS2, 41, 3), (PUD1, 50, 4)]
SHEET = [(MOSS3, 52, 2), (MOSS2, 57, 22), (MOSS3, 56, 58), (MOSS3, 18, 57), (STUBS, 46, 43)]
def recol(im, m):
    im = im.convert('RGBA')
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3]: im.putpixel((x, y), rgb(m['#%02x%02x%02x' % p[:3]]))
    return im
def marks(im, L):
    for pat, x0, y0 in L:
        for y, r in enumerate(pat):
            for x, c in enumerate(r):
                q = (x0 + x, y0 + y)
                if c != '.' and im.getpixel(q)[3]: im.putpixel(q, rgb(MK[c]))
    return im
def marsh(): return marks(recol(Image.open(T + 'mud.png'), MARSH), SHEET), marks(recol(Image.open(T + 'mud_fill.png'), MARSH), FILL)

# ---------- boardwalk ----------
def boardwalk():
    key, P = parts(os.path.join(HERE, 'boardwalk_tiles.txt'))
    fill = Image.new('RGBA', (64, 16)); sheet = Image.new('RGBA', (64, 64))
    for m in range(1, 16): stamp(sheet, key, P[str(m)], m % 4 * 16, m // 4 * 16)
    for i, n in enumerate(('15', 'fill1', 'fill2', 'fill3')): stamp(fill, key, P[n], i * 16, 0)
    return sheet, fill

# ---------- plan files ----------
CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
PAL = {l.split('#')[1].strip() for l in open('game/palette-resurrect64.gpl') if '#' in l[1:]}
def write_plan(name, im, title):
    cols = sorted({p for p in im.get_flattened_data() if p[3]})
    hx = {p: '#%02x%02x%02x' % p[:3] + ('' if p[3] == 255 else '%02x' % p[3]) for p in cols}
    for h in hx.values(): assert h[1:7] in PAL, h
    k = dict(zip(cols, CH))
    rows = [''.join(k.get(im.getpixel((x, y)), '.') for x in range(im.width)) for y in range(im.height)]
    with open(os.path.join(PLANS, name + ('_1' if name.startswith('prop_') else '') + '.txt'), 'w', encoding='utf8', newline='\n') as f:
        f.write('# %s\nSIZE %d %d\n%s\n%s\n' % (title, im.width, im.height, '\n'.join('%s=%s' % (k[c], hx[c]) for c in cols), '\n'.join(rows)))
def build():
    m, mf = marsh(); b, bf = boardwalk()
    return {'prop_stone_ring': (ring(), 'Mistmere: the ring of standing stones'), 'ground/marsh': (m, 'marsh: dual-grid sheet'),
            'ground/marsh_fill': (mf, 'marsh: 4 fill tiles'), 'ground/boardwalk': (b, 'boardwalk: dual-grid sheet (square)'),
            'ground/boardwalk_fill': (bf, 'boardwalk: 4 fill tiles')}
if __name__ == '__main__':
    for n, (im, t) in build().items(): write_plan(n, im, t); print(n, im.size, len({p for p in im.get_flattened_data()}))
