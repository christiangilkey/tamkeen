# Expands Mistmere's hand-typed plans into the plan files that are drawn into Aseprite. Nothing is laid out by rule:
#   stone ring: every stone, shadow and speck typed (stone_ring_parts.txt, and the lists below)
#   boardwalk:  all 15 edge tiles and 4 fill tiles typed (boardwalk_tiles.txt)
#   marsh, black_water, reed_bed: the original mud, shallows and tall_grass RECOLOURED by the maps below, plus typed marks (allowed 2026-12-24)
# Run from podcast-studio: python game/art-src/adventure/plans/mistmere/mistmere.py
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); PLANS = os.path.dirname(HERE)
T = 'web/game-art/battle/terrain/'
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in range(1, len(h), 2)) + ((255,) if len(h) == 7 else ())

# ---------- the stone ring ----------
def parts(path, loose=False):
    key, out, cur = {}, {}, None
    for ln in open(path, encoding='utf8').read().split('\n'):
        if ln.startswith('#'):
            for w in ln[1:].split():
                if len(w) in (9, 11) and w[1:3] == '=#': key[w[0]] = w[2:]
        elif ln.startswith('@'): cur = out[ln[1:]] = []
        elif ln: cur.append(ln)
    for n, rows in out.items():
        for i, r in enumerate(rows): assert len(r) <= max(map(len, rows)) and (loose or len(r) == len(rows[0])), (n, i, r, len(r), len(rows[0]))
    return key, out
def stamp(im, key, rows, x0, y0):
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            q = (x0 + x, y0 + y)
            if c != '.' and q[0] < im.width and q[1] < im.height: im.putpixel(q, rgb(key[c]))
# (part, x, y of its top left), back to front
RING = [('lawn', 24, 36), ('tooth', 20, 10), ('snapped', 63, 12), ('tall', 41, 1), ('pool', 33, 40), ('leaning', 3, 17), ('shoulder', 77, 20),
        ('cap', 21, 40), ('capsmall', 18, 46), ('lily', 53, 43), ('fallen', 15, 50), ('chip', 45, 57), ('stub', 59, 44), ('capsmall', 74, 58)]
# where each typed shadow goes, from its stone's top left
SHADOW = dict(tooth=(1, 24), snapped=(1, 21), tall=(1, 30), leaning=(1, 30), shoulder=(1, 27), fallen=(1, 9), stub=(1, 15),
              cap=(2, 7), capsmall=(0, 3), chip=(0, 3))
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
    key, P = parts(os.path.join(HERE, 'stone_ring_parts.txt'), loose=True)
    im = Image.new('RGBA', (96, 64))
    for n, x, y in RING:
        if n in SHADOW:
            dx, dy = SHADOW[n]
            stamp(im, key, P['shade_' + n], x + dx, y + dy)
    for n, x, y in RING: stamp(im, key, worn(n, P[n]), x, y)
    return im

# ---------- marsh: the original mud's grain and edges in peat violet and grey green, with typed marks ----------
MARSH = {'#382620': '#374e4a', '#2a1c1c': '#374e4a', '#463026': '#547e64', '#1e1418': '#3e3546', '#140e12': '#2e222f',
         '#563c2e': '#92a984', '#5a5060': '#374e4a', '#7c7484': '#547e64', '#aaa4b4': '#547e64'}
MK = dict(n='#c7dcd0', N='#ab947a', z='#694f62', t='#fbff86', O='#e6904e', S='#9e4539', M='#cd683d', a='#a2a947', h='#374e4a', i='#3e3546', k='#2e222f', p='#45293f', W='#323353', q='#484a77', x='#9babb2', g='#374e4a', m='#547e64', l='#92a984', b='#625565', c='#7f708a')
MOSS1 = ['....ml......', '.lmhmmm..mm.', 'mmllmhmhmlmi', '.immi.mmmmmi', '..ii...mmii.', '........ii..']
MOSS2 = ['.lm..', 'mmllm', 'imimi', '.iii.']
MOSS3 = ['.ml.', 'mmmi', '.ii.']
PUD1 = ['......pppp...', '..pppkkkkkpp.', '.pkkkkkWWkkkb', 'pkkWWWkkkkkb.', 'pkWqqxWkkbb..', '.bkkWWkkb....', '..bbbkkkkpp..', '.....bbkWkkb.', '.......bbbb..']
QUIET = ['hhiihhhh', 'hihhhhgh', 'hhhghhhh', 'hhhhiihh']      # calm ground over the mud's own small puddles
STUBS = ['m..l..', 'l.im.m', 'mimiml', '.k.ik.']      # cut reeds
BUB = ['.b.', 'b.c', '.c.']
# eight middle tiles: 0-3 the usual, nearly plain; 4-7 the wetter patches (moss, cut reeds, one with a puddle)
FILL = [(QUIET, 49, 0), (QUIET, 49, 12), (MOSS3, 23, 9), (BUB, 58, 5),
        (QUIET, 71, 0), (QUIET, 71, 12), (MOSS1, 66, 6), (STUBS, 86, 7), (MOSS3, 104, 4), (PUD1, 114, 4)]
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
def marsh():
    f = recol(Image.open(T + 'mud_fill.png'), MARSH); fill = Image.new('RGBA', (128, 16))
    fill.paste(f, (0, 0)); fill.paste(f.transpose(Image.Transpose.ROTATE_180), (64, 0))       # the second group: the same grain turned round
    return marks(recol(Image.open(T + 'mud.png'), MARSH), SHEET), marks(fill, FILL)

# ---------- black water: the original shallows (its bank and lip all round) in black, with typed marks. NOT walkable ----------
BLACK = {'#2a8ca2': '#2e222f', '#1f7290': '#2e222f', '#44a8b4': '#323353', '#18587a': '#2e222f', '#134060': '#2e222f', '#72c6c6': '#484a77',
         '#b4e6de': '#9babb2', '#f0fff8': '#c7dcd0', '#5a4436': '#ab947a', '#463430': '#ab947a', '#34262c': '#694f62'}
PAD = {'#3e8a44', '#7cc05a', '#1e5a3a', '#ffb4d0'}       # the shallows' lily pad goes: the moon lilies are a decal of their own
SWAY = [0, 1, 1, 0]                                     # the frames' little drift, as the original waves
GLINT = ['..qqxq..', 'qxxqqxxq', '..qxxq..']             # the moon on the water
SWIRL = ['..WqqW..', '.W....q.', 'q..qW..W', '.qW..Wq.', '...WW...']
STUMP = ['..n....', '..Nz...', 'n.Nz..n', 'NzNz.Nz', 'NzNzqNz', 'qzqWqqq']      # drowned stakes, broken off at three heights
RISE = [['.....', '..q..', '.....'], ['.qqq.', 'q.x.q', '.qqq.'], ['qq.qq', 'q...q', 'qq.qq'], ['.....', '.....', '.....']]     # a bubble comes up
WMARKS = [[(GLINT, 4, 6)], [(SWIRL, 5, 8)], [], [(STUMP, 3, 5)]]       # for each of the four middle tiles
def black_water():
    f, e = Image.open(T + 'shallows_fill_anim.png').convert('RGBA'), Image.open(T + 'shallows_anim.png').convert('RGBA')
    for y in range(64):
        for x in range(64):
            if '#%02x%02x%02x' % f.getpixel((x, y))[:3] in PAD: f.putpixel((x, y), f.getpixel((x, y - 16)))     # the same water from the tile above
    f, e = recol(f, BLACK), recol(e, BLACK)
    for t, L in enumerate(WMARKS):                          # a row for each tile, a column for each frame
        for k in range(4):
            marks(f, [(m, k * 16 + x + (SWAY[k] if m is not STUMP else 0), t * 16 + y) for m, x, y in L])
            if t == 2: marks(f, [(RISE[k], k * 16 + 9, t * 16 + 7)])
    return e, f
# ---------- black shallows: the original shallows again, murky and one step lighter than the black water. Walkable (you wade) ----------
# Its bank is low and dark, where the black water's is pale: the pale rim is the "stop here" line, between the two.
MURK = {'#2a8ca2': '#323353', '#1f7290': '#3e3546', '#44a8b4': '#484a77', '#18587a': '#2e222f', '#134060': '#2e222f', '#72c6c6': '#484a77',
        '#b4e6de': '#7f708a', '#f0fff8': '#9babb2', '#5a4436': '#625565', '#463430': '#45293f', '#34262c': '#2e222f'}
PEBS = ['.cc.....', 'cbbk.cc.', '.kk..bk.', '...c....', '..cbk.c.', '...k....']           # pebbles on the bottom: you can see it, so you can wade
WEED = [['..m....', '.hm..m.', '.h..mh.', '..h.h..', '..hhh..', '...h...'], ['...m...', '.hm...m', '.h..mh.', '..h.h..', '..hhh..', '...h...'],
        ['...m...', '..m...m', '.hh..m.', '..h.h..', '..hhh..', '...h...'], ['..m....', '..m..m.', '.hh.m..', '..h.h..', '..hhh..', '...h...']]     # drowned weed, its tips drifting
DROP = [['.......', '..qqq..', '.......'], ['..qqq..', '.q...q.', '..qqq..'], ['.qqxqq.', 'q.....q', '.qqqqq.'], ['q.....q', '.......', '.q...q.']]     # a drop's ring opening
SPROUT = ['l...m..', 'm.l.m.l', 'mhm.mhm', '.h.k.h.', '.qqWqq.']                       # cut reeds standing in it
SMARKS = [[(PEBS, 4, 5)], [(DROP, 5, 6)], [(WEED, 5, 6)], [(SPROUT, 5, 7)]]                  # for each of the four middle tiles
def black_shallows():
    f, e = Image.open(T + 'shallows_fill_anim.png').convert('RGBA'), Image.open(T + 'shallows_anim.png').convert('RGBA')
    for y in range(64):
        for x in range(64):
            if '#%02x%02x%02x' % f.getpixel((x, y))[:3] in PAD: f.putpixel((x, y), f.getpixel((x, y - 16)))
    f, e = recol(f, MURK), recol(e, MURK)
    for t, L in enumerate(SMARKS):
        for k in range(4): marks(f, [(m[k] if isinstance(m[0], list) else m, k * 16 + x, t * 16 + y) for m, x, y in L])
    return e, f
# ---------- reed bed: the original tall grass in dry reed colours, with typed cattails ----------
REED = {'#1a442e': '#4c3e24', '#12302c': '#313638', '#235a32': '#4c3e24', '#307238': '#676633', '#8ec25a': '#a2a947', '#62a447': '#676633',
        '#0b1e22': '#2e222f', '#43893e': '#676633', '#566d42': '#676633', '#2d4e33': '#676633', '#234230': '#4c3e24',
        '#e8d890': '#a2a947', '#c0dc78': '#a2a947', '#b896f0': '#a2a947', '#fff0a0': '#a2a947'}
TAIL = ['.t', '.t', 'OS', 'OS', 'OS', 'MS', '.a', '.a', '.a']            # a cattail: a pale tip, a fat brown head lit from the left, its stalk
TALL = ['t..', '.t.', '.OS', '.OS', '.OS', '.OS', '.MS', '.a.', '.a.', 'a..']     # a taller one, leaning
SHORT = ['.t', 'OS', 'OS', 'MS', '.a']                           # a short one, for the front edge
RFILL = [(TAIL, 3, 2), (TALL, 10, 5), (TALL, 20, 1), (TAIL, 28, 6), (TAIL, 36, 6), (TALL, 43, 3), (TAIL, 51, 1), (TALL, 58, 5)]
RSHEET = [(TALL, 18, 19), (TAIL, 26, 38), (TAIL, 53, 18), (TALL, 45, 34), (TAIL, 60, 52), (TAIL, 52, 51), (TALL, 20, 50), (TAIL, 36, 54), (TAIL, 6, 54), (SHORT, 52, 0), (SHORT, 59, 1)]
def reed_bed():
    def go(n):
        im = Image.open(T + n + '.png').convert('RGBA'); soft = [(x, y) for y in range(im.height) for x in range(im.width) if 0 < im.getpixel((x, y))[3] < 255]
        out = recol(im, {**REED, '#140a26': '#2e222f'})
        for q in soft: out.putpixel(q, rgb('#2e222f6e'))
        return out
    return marks(go('tall_grass'), RSHEET), marks(go('tall_grass_fill'), RFILL)

# ---------- boardwalk ----------
def boardwalk(plan='boardwalk_tiles.txt'):
    key, P = parts(os.path.join(HERE, plan))
    fill = Image.new('RGBA', (64, 16)); sheet = Image.new('RGBA', (64, 64))
    for m in range(1, 16): stamp(sheet, key, P[str(m)], m % 4 * 16, m // 4 * 16)
    for i, n in enumerate(('15', 'fill1', 'fill2', 'fill3')): stamp(fill, key, P[n], i * 16, 0)
    return sheet, fill

# ---------- props, decal, things and air: typed in props.txt; each frame is a list of (part, x, y), back to front ----------
QUIET_G, DIM_G, HUM_G, LIT_G = dict([('1', 'u'), ('2', 'e'), ('3', 'd')]), dict([('1', 'V'), ('2', 'P'), ('3', 'd')]), \
    dict([('1', 'i'), ('2', 'V'), ('3', 'P')]), dict([('1', 'V'), ('2', 'i'), ('3', 'd')])
FAINT, TEAL1, TEAL2 = dict([('1', 'T'), ('2', 't'), ('3', 'd')]), dict([('1', 'j'), ('2', 'd'), ('3', 'd')]), dict([('1', 't'), ('2', 'J'), ('3', 'd')])
WATERLINE = 42      # the drowned Waystone shows only above this row
PIECES = {          # file: (cell w, h, title, frames: (parts, glyph colours, clip row for the part named 'waystone'))
    'prop_standing_stone': (16, 48, 'Mistmere: standing stone, plain and lit', [([('standing_stone', 0, 7)], QUIET_G), ([('standing_stone', 0, 7)], FAINT)]),
    'prop_broken_arch': (48, 48, 'Mistmere: broken arch', [([('arch_shade', 0, 44), ('arch_left', 0, 4), ('arch_stub', 34, 28), ('arch_chip', 28, 39), ('arch_block', 15, 36), ('arch_ivy', 5, 14)], QUIET_G)]),
    'prop_blue_caps': (16, 16, 'Mistmere: blue caps', [([('blue_caps', 0, 1)], QUIET_G)]),
    'prop_sunken_statue': (16, 32, 'Mistmere: sunken Muffle statue', [([('sunken_statue', 0, 6)], QUIET_G)]),
    'prop_half_jar': (16, 32, 'Mistmere: the half jar', [([('half_jar', 0, 4)], QUIET_G)]),
    'decal_moon_lily': (16, 16, 'Mistmere: moon lilies, 4 looks', [([('lily_%d' % i, 0, 0)], QUIET_G) for i in (1, 2, 3, 4)]),
    'hum_stone': (16, 48, 'Mistmere: the humming stone: quiet, humming, humming, lit', [([('hum_stone', 0, 11)], QUIET_G),
        ([('hum_stone', 0, 11), ('hum_a', 0, 19)], DIM_G), ([('hum_stone', 0, 11), ('hum_b', 0, 17)], HUM_G), ([('hum_stone', 0, 11)], LIT_G)]),
    'drowned_waystone': (32, 48, 'Mistmere: the drowned Waystone: sunk, rising, rising, standing', [
        ([('way_water_1', 0, 37), ('waystone', 4, 26), ('way_front_1', 0, 42)], QUIET_G), ([('way_water_1', 0, 37), ('waystone', 4, 17), ('way_front_2', 0, 42)], QUIET_G),
        ([('way_water_1', 0, 37), ('waystone', 4, 9), ('way_front_2', 0, 42)], TEAL1), ([('way_water_1', 0, 37), ('waystone', 4, 4), ('way_front_3', 0, 42)], TEAL2)]),
    'wisps': (16, 16, 'Mistmere: wisp, 4 frames', [([('wisp_%d' % i, 0, 0)], QUIET_G) for i in (1, 2, 3, 4)]),
}
def pieces():
    key, P = parts(os.path.join(HERE, 'props.txt'), loose=True); out = {}
    for n, (w, h, title, frames) in PIECES.items():
        im = Image.new('RGBA', (w * len(frames), h))
        for i, (ps, glyph) in enumerate(frames):
            cell = Image.new('RGBA', (w, h))
            for part, x0, y0 in ps:
                for y, r in enumerate(P[part]):
                    for x, c in enumerate(r):
                        X, Y = x0 + x, y0 + y
                        if c == '.' or (part == 'waystone' and Y >= WATERLINE): continue
                        assert 0 <= X < w and 0 <= Y < h, (n, part, x, y)
                        if part == 'arch_ivy' and cell.getpixel((X, Y))[3] < 255: continue
                        cell.putpixel((X, Y), rgb(key[glyph.get(c, c)]))
            im.paste(cell, (i * w, 0))
        out[n] = (im, title)
    # fog: the typed thickness map (0 none to 6 the heart), each number opened out into its 2 x 2 dither
    DITHER = {'1': 'V...', '2': 'V..V', '3': 'V..f', '4': 'f..f', '5': 'fV.f', '6': 'ff.f'}
    fog = Image.new('RGBA', (64, 64))
    for y, r in enumerate(P['fog']):
        for x, c in enumerate(r):
            for i, d in enumerate(DITHER.get(c, '....')):
                if d != '.': fog.putpixel((x * 2 + i % 2, y * 2 + i // 2), rgb(key[d]))
    out['fog_tile'] = (fog, 'Mistmere: fog, tileable')
    return out

# ---------- plan files ----------
CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
PAL = {l.split('#')[1].strip() for l in open('game/palette-resurrect64.gpl') if '#' in l[1:]}
def write_plan(name, im, title):
    cols = sorted({p for p in im.get_flattened_data() if p[3]})
    hx = {p: '#%02x%02x%02x' % p[:3] + ('' if p[3] == 255 else '%02x' % p[3]) for p in cols}
    for h in hx.values(): assert h[1:7] in PAL, h
    k = dict(zip(cols, CH))
    rows = [''.join(k.get(im.getpixel((x, y)), '.') for x in range(im.width)) for y in range(im.height)]
    with open(os.path.join(PLANS, name + '.txt'), 'w', encoding='utf8', newline='\n') as f:
        f.write('# %s\nSIZE %d %d\n%s\n%s\n' % (title, im.width, im.height, '\n'.join('%s=%s' % (k[c], hx[c]) for c in cols), '\n'.join(rows)))
def build():
    m, mf = marsh(); b, bf = boardwalk(); v, vf = boardwalk('boardwalk_v_tiles.txt')
    we, wf = black_water(); se, sf = black_shallows(); r, rf = reed_bed()
    return {**pieces(), 'ground/black_water_anim': (we, 'black_water: dual-grid sheet'), 'ground/black_water_fill_anim': (wf, 'black_water: 4 middle tiles, a column each frame'),
            'ground/black_water': (we.crop((0, 0, 64, 64)), 'black_water: dual-grid sheet, still'), 'ground/black_water_fill': (wf.crop((0, 0, 64, 16)), 'black_water: the first middle tile, its 4 frames'),
            'ground/black_shallows_anim': (se, 'black_shallows: dual-grid sheet'), 'ground/black_shallows_fill_anim': (sf, 'black_shallows: 4 middle tiles, a column each frame'),
            'ground/black_shallows': (se.crop((0, 0, 64, 64)), 'black_shallows: dual-grid sheet, still'), 'ground/black_shallows_fill': (sf.crop((0, 0, 64, 16)), 'black_shallows: the first middle tile, its 4 frames'),
            'ground/reed_bed': (r, 'reed_bed: dual-grid sheet'), 'ground/reed_bed_fill': (rf, 'reed_bed: 4 fill tiles'), 'ground/boardwalk_v': (v, 'boardwalk_v: dual-grid sheet (square, lies over boardwalk)'), 'ground/boardwalk_v_fill': (vf, 'boardwalk_v: 4 fill tiles'),
            'prop_stone_ring': (ring(), 'Mistmere: the ring of standing stones'), 'ground/marsh': (m, 'marsh: dual-grid sheet'),
            'ground/marsh_fill': (mf, 'marsh: 8 fill tiles, 2 groups'), 'ground/boardwalk': (b, 'boardwalk: dual-grid sheet (square)'),
            'ground/boardwalk_fill': (bf, 'boardwalk: 4 fill tiles')}
def frames_of(name):            # how many cells the strip has (its Aseprite file has that many frames)
    return len(PIECES[name][3]) if name in PIECES else 4 if name.endswith('_anim') else 1
def cells(name, im):
    n = frames_of(name); w = im.width // n
    return [im.crop((i * w, 0, i * w + w, im.height)) for i in range(n)]
if __name__ == '__main__':
    for n, (im, t) in build().items():
        for i, c in enumerate(cells(n, im)): write_plan('%s_f%d' % (n.replace('_anim', ''), i) if n.endswith('_anim') else n if n.startswith('ground/') else '%s_%d' % (n, i + 1), c, t)
        print(n, im.size, frames_of(n), len(set(im.get_flattened_data())))
