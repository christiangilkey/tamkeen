# Paints the hand-typed plan in plan.py into the tall wall's sheets (transport only: every shape, width, band and
# edge is typed in plan.py; this only turns them into pixels). Run from podcast-studio:
#   python game/art-src/adventure/plans/canyon_tall/paint.py OUTDIR
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plan as P

TERRAIN = 'web/game-art/battle/terrain/'
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
GRAIN_STEP = {'#342a3c': -1, '#463a4e': -1, '#8a7a86': 1, '#a8989e': 1}   # the original high fill's grain, one step
_hf = Image.open(TERRAIN + 'high_fill.png').convert('RGBA')
def grain(x, y):
    return GRAIN_STEP.get('#%02x%02x%02x' % _hf.getpixel((x % 192, y % 16))[:3], 0)
def lerp(keys, t):
    if len(keys) == 1: return keys[0][1]
    for (r0, v0), (r1, v1) in zip(keys, keys[1:]):
        if r0 <= t <= r1: return v0 + (v1 - v0) * (t - r0) / max(1, r1 - r0)
    return keys[-1][1]

def mass_tone(d_l, d_r, left, right, T, lit, sh):
    """(tone, is_edge) for a pixel d_l from its mass's left side and d_r from its right side."""
    cand = []
    if right == 'cleft':
        if d_r == 0: cand.append((d_r, T['core'], True))
        elif d_r == 1: cand.append((d_r, T['lip'], True))
        elif d_r <= 3: cand.append((d_r, T['deep'], False))
    elif right == 'shade':
        if d_r <= 3: cand.append((d_r, [0, 2, 3, 3][d_r], True))
        elif d_r == 4: cand.append((d_r, T['shade'], True))
    elif right == 'occl':
        if d_r <= 1: cand.append((d_r, T['deep'], False))
        elif d_r <= 5: cand.append((d_r, T['shade'], False))
    if left == 'cleft':
        if d_l == 0: cand.append((d_l, T['lip'], True))
        elif d_l <= 2: cand.append((d_l, T['edge'], False))
        elif d_l < lit: cand.append((d_l, T['lit'], False))
    elif left == 'lit':
        if d_l <= 3: cand.append((d_l, [0, 7, 8, 7][d_l], True))
        elif d_l < 3 + lit: cand.append((d_l, T['lit'], False))
    elif left == 'turn':
        if d_l == 0: cand.append((d_l, 1, False))
        elif d_l <= 2: cand.append((d_l, T['deep'], False))
        elif d_l <= 5: cand.append((d_l, T['shade'], False))
    if cand:
        cand.sort(key=lambda c: (not c[2], c[0]))       # outlines and cracks first, then the nearer side
        return cand[0][1], cand[0][2]
    if d_r < sh: return (T['deep'] if d_r < 2 + sh // 3 else T['shade']), False
    return None, False

def paint_row(rt, W, segs, gx, wrap, notches, gaps_on=True, extras=True):
    """segs: per row t, a list of (a, b, left, right, body, litkeys, shkeys) masses; pixels a..b-1 (mod W if wrap)."""
    tone, edge = {}, set()
    for t in range(16):
        for a, b, left, right, body, lk, sk in segs[t]:
            T = P.TONES[body]; lit = round(lerp(lk, t)); sh = round(lerp(sk, t))
            for x in range(a, b):
                X = x % W if wrap else x
                if not (0 <= X < W): continue
                d_l, d_r = x - a, b - 1 - x
                i, e = mass_tone(d_l, d_r, left, right, T, lit, sh)
                if i is None:
                    i = T['body'] + grain(X + gx, t + 16 * P.ROWS.index(rt))
                if e: edge.add((X, t))
                # bands across the mass (not on its outlines and cracks, not on the turned ends)
                if not e:
                    u = (x - a) / max(1, b - a - 1)
                    for row, n, step, sag, gaps in P.BANDS[rt]:
                        r0 = row + round(sag * 4 * u * (1 - u))
                        if r0 <= t < r0 + n and d_l > 1 and d_r > 1 and not (gaps_on and any(p <= X <= q for p, q in gaps)):
                            i += step
                tone[(X, t)] = (i, body, d_l, d_r, left, right, lit)
    out = {}
    for (X, t), (i, body, d_l, d_r, left, right, lit) in tone.items():
        T = P.TONES[body]
        turned = (left == 'lit' and d_l <= 3) or (right == 'shade' and d_r <= 4)
        if rt == 'top' and not turned:
            if t == 0:
                if left == 'turn' and d_l <= 5: i = 4 if d_l <= 2 else 6
                else: i = 10 if (left in ('cleft', 'lit') and d_l < lit and X % P.GLINT_EVERY == 3) else 8
            elif t == 1 and (X, t) not in edge: i = max(i, T['lit'] if not (left == 'turn' and d_l <= 5) else T['shade'])
            elif t == 2 and not any(p <= X <= q for p, q in P.LIP_BREAKS) and (X, t) not in edge: i = 2
        if rt == 'foot' and t in P.FOOT_CAP: i = min(i, P.FOOT_CAP[t])
        out[(X, t)] = max(0, min(10, i))
    if rt == 'top':                                   # the bright edge dips into each cleft
        for e in notches:
            for off, r in P.NOTCH.items():
                X = (e + off) % W if wrap else e + off
                if not (0 <= X < W): continue
                for t in range(r): out[(X, t)] = 4
                out[(X, r)] = 8
    if extras:
        for x0, r0, n in P.FLUTES[rt]:                # short broken flutes that jog
            for t in range(r0, min(16, r0 + n)):
                x = x0 + P.FLUTE_JOG[(t - r0) % len(P.FLUTE_JOG)]
                if (x, t) in out and (x + 1, t) in out and (x, t) not in edge and (x + 1, t) not in edge \
                        and (x - 1, t) not in edge and (x + 2, t) not in edge:
                    out[(x, t)] = max(1, out[(x, t)] - 2); out[(x + 1, t)] = min(10, out[(x + 1, t)] + 1)
        for t, xs in enumerate(P.VARNISH[rt]):         # desert varnish
            for x in xs or ():
                if (x, t) in out and (x, t) not in edge: out[(x, t)] = max(1, out[(x, t)] - 1)
    return out, edge

def strip_segs(rt):
    segs = []
    for t in range(16):
        cl = sorted((c['x'] + c[rt][t], k) for k, c in enumerate(P.CLEFTS) if c[rt][t] is not None)
        row = []
        for j, (e, k) in enumerate(cl):
            e2 = cl[(j + 1) % len(cl)][0] + (P.FACE_W if j == len(cl) - 1 else 0)
            row.append((e, e2, 'cleft', 'cleft', P.CLEFTS[k]['body'], P.LIT[k][rt], P.SHADE[k][rt]))
        segs.append(row)
    return segs

def face_strip(rt):
    out, edge = paint_row(rt, P.FACE_W, strip_segs(rt), 0, True,
                          [c['x'] + c[rt][0] for c in P.CLEFTS if c[rt][0] is not None])
    if rt == 'top':
        for x0, x1, dep in P.TOP_CHUNKS:              # broken chunks: the top shows, the bright edge follows the dip
            for x in range(x0, x1 + 1):
                d = dep - (1 if x in (x0, x1) else 0)
                if d <= 0: continue
                for t in range(d): out[(x, t)] = P.TOP_SHOWS
                out[(x, d)] = 8; out[(x, d + 1)] = max(out[(x, d + 1)], 6)
                if d + 2 < 16: out[(x, d + 2)] = 2
        for x0, x1 in P.EDGE_THIN:
            for x in range(x0, x1 + 1):
                if out[(x, 0)] >= 8: out[(x, 0)] = 7
        for x0, x1 in P.EDGE_BREAK:
            for x in range(x0, x1 + 1):
                if out[(x, 0)] >= 8: out[(x, 0)] = 6
    im = Image.new('RGBA', (P.FACE_W, 16))
    for (x, t), i in out.items(): im.putpixel((x, t), hx(P.RAMP[i]) + (255,))
    if rt == 'mid':
        led = P.LEDGE
        for rr, (p, q, ch) in enumerate(P.LEDGE_ROWS):       # the ledge: lit shelf, front edge, shadow under
            t = led['row'] - 3 + rr
            for x in range(led['x0'] + p, led['x1'] - q + 1):
                if not (0 <= t < 16): continue
                body = 5 if 70 <= x < 124 else 4
                i = {'E': 8, 'L': body + 2, 'l': body + 1, 'm': body, 'e': 1, 's': 2, 'd': 2 if (x + rr) % 2 else 3}[ch]
                im.putpixel((x, t), hx(P.RAMP[i]) + (255,))
        for x, t, c in P.TUFT: im.putpixel((x, t), hx(c) + (255,))
    if rt == 'foot': foot_finish(im, range(P.FACE_W), P.SCREE)
    return im

def foot_finish(im, xs, scree, round_left=False, round_right=False):
    W = im.width
    for x in xs:
        if any(p <= x <= q for p, q in P.FOOT_UP):
            im.putpixel((x, 15), (0, 0, 0, 0)); im.putpixel((x, 14), hx(P.RAMP[0]) + (255,))
    for x0, y0, k in scree:                              # fallen stones, outlined under
        rows = P.STONES[k]
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.' and 0 <= x0 + i < W and y0 + j < 16:
                    im.putpixel((x0 + i, y0 + j), hx(P.RAMP[P.STONE_TONE[ch]]) + (255,))
        for i, ch in enumerate(rows[-1]):
            if ch != '.' and 0 <= x0 + i < W and y0 + len(rows) < 16: im.putpixel((x0 + i, y0 + len(rows)), hx(P.RAMP[0]) + (255,))
    for t, n in P.FOOT_ROUND.items():                     # rounded foot corners at an open side
        if round_left:
            for x in range(n): im.putpixel((x, t), (0, 0, 0, 0))
            im.putpixel((n, t), hx(P.RAMP[0]) + (255,))
        if round_right:
            for x in range(n): im.putpixel((W - 1 - x, t), (0, 0, 0, 0))
            im.putpixel((W - 1 - n, t), hx(P.RAMP[0]) + (255,))

def piece(pc, rt, k):
    """One 16 x 16 end piece. A cleft side puts its crack 2 px in from that edge, so the piece meets any column."""
    L, R = pc['left'], pc['right']
    jog = P.PIECE_JOG[rt]
    A = [2 + jog[t] if L == 'cleft' else 0 for t in range(16)]
    B = [15 - jog[t] if R == 'cleft' else 16 for t in range(16)]
    segs = [[(A[t], B[t], L, R, pc['body'], pc['lit'], pc['sh'])] for t in range(16)]
    out, edge = paint_row(rt, 16, segs, 64 + 16 * k, False, ([A[0]] if L == 'cleft' else []) + ([B[0]] if R == 'cleft' else []),
                          gaps_on=False, extras=False)
    T = P.TONES[pc['body']]
    for t in range(16):                                  # the neighbouring column's side of each crack
        if rt == 'top' and t < 3: continue                # (there the bright edge dips into the crack)
        if L == 'cleft':                                  # (a lighter crack than the strip's own)
            a = A[t]
            for x in range(0, a - 2): out[(x, t)] = T['body']
            out[(a - 2, t)] = T['deep']; out[(a - 1, t)] = T['lip']; out[(a, t)] = T['edge']
        if R == 'cleft':
            b = B[t]
            out[(b - 2, t)] = T['deep']; out[(b - 1, t)] = T['lip']
            for x in range(b, 16): out[(x, t)] = T['lit']
        if rt == 'foot' and t in P.FOOT_CAP:
            for x in (0, 1, 15):
                if (x, t) in out: out[(x, t)] = min(out[(x, t)], P.FOOT_CAP[t])
    im = Image.new('RGBA', (16, 16))
    for (x, t), i in out.items(): im.putpixel((x, t), hx(P.RAMP[i]) + (255,))
    if rt == 'foot': foot_finish(im, [], [], round_left=(L == 'lit'), round_right=(R == 'shade'))
    return im

def faces():
    sheet = Image.new('RGBA', (P.FACE_W, 48))
    for j, rt in enumerate(P.ROWS): sheet.paste(face_strip(rt), (0, 16 * j))
    return sheet
def ends():
    sheet = Image.new('RGBA', (16 * len(P.PIECES), 48))
    for k, pc in enumerate(P.PIECES):
        for j, rt in enumerate(P.ROWS): sheet.paste(piece(pc, rt, k), (16 * k, 16 * j))
    return sheet

# ---------- the top ----------
def fill(k):
    f = Image.open(TERRAIN + 'high_fill.png').convert('RGBA').crop((P.FILLS[k] * 16, 0, P.FILLS[k] * 16 + 16, 16))
    px = f.load()
    for y in range(16):
        for x in range(16):
            h = '#%02x%02x%02x' % px[x, y][:3]
            if h in P.TOPMAP: px[x, y] = hx(P.TOPMAP[h]) + (255,)
    return f
def setp(im, x, y, i): im.putpixel((x, y), hx(P.RAMP[i]) + (255,))
def edge_n(im, v):
    for c, o in enumerate(P.N_EDGE[v]):
        for y in range(o): im.putpixel((c, y), (0, 0, 0, 0))
        for j, i in enumerate(P.N_TONES): setp(im, c, o + j, i)
def edge_w(im, v):
    for r, w in enumerate(P.W_EDGE[v]):
        setp(im, 0, r, 0)
        for c, i in enumerate(P.W_TONES[w]): setp(im, 1 + c, r, i)
def edge_e(im, v):
    for r, w in enumerate(P.E_EDGE[v]):
        setp(im, 15, r, 0)
        for c, i in enumerate(P.E_TONES[w]): setp(im, 14 - c, r, i)
def grid(im, rows, x0, y0, base=None, star_clear=False):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r.split()):
            x, y = x0 + i, y0 + j
            if ch == '.': im.putpixel((x, y), (0, 0, 0, 0))
            elif ch == '*':
                if base is not None: im.putpixel((x, y), base.getpixel((x, y)))
            else: setp(im, x, y, int(ch))
def tops():
    sheet = Image.new('RGBA', (64, 64))
    for k in range(4): sheet.paste(fill(k), (16 * k, 0))
    def tile(fk, ops):
        base = fill(fk); im = base.copy()
        for op in ops: op(im, base)
        return im
    T = [tile(0, [lambda im, b: edge_n(im, 'a')]), tile(1, [lambda im, b: edge_n(im, 'b')]),
         tile(2, [lambda im, b: edge_w(im, 'a')]), tile(3, [lambda im, b: edge_w(im, 'b')]),
         tile(0, [lambda im, b: edge_e(im, 'a')]), tile(1, [lambda im, b: edge_e(im, 'b')]),
         tile(2, [lambda im, b: edge_n(im, 'a'), lambda im, b: edge_w(im, 'a'), lambda im, b: grid(im, P.CORNER_NW, 0, 0, b)]),
         tile(3, [lambda im, b: edge_n(im, 'b'), lambda im, b: edge_e(im, 'a'), lambda im, b: grid(im, P.CORNER_NE, 10, 0, b)]),
         tile(0, [lambda im, b: edge_w(im, 'a'), lambda im, b: edge_e(im, 'b')]),
         tile(1, [lambda im, b: edge_n(im, 'b'), lambda im, b: edge_w(im, 'b'), lambda im, b: edge_e(im, 'a'),
                  lambda im, b: grid(im, P.CORNER_NW, 0, 0, b), lambda im, b: grid(im, P.CORNER_NE, 10, 0, b)])]
    inw = Image.new('RGBA', (16, 16)); grid(inw, P.INNER_NW, 0, 0)
    ine = Image.new('RGBA', (16, 16)); grid(ine, P.INNER_NE, 10, 0)
    T += [inw, ine]
    for n, im in enumerate(T): sheet.paste(im, (16 * ((n + 4) % 4), 16 * ((n + 4) // 4)))
    return sheet
TOP_NAMES = ['fill_a', 'fill_b', 'fill_c', 'fill_d', 'n_a', 'n_b', 'w_a', 'w_b', 'e_a', 'e_b', 'nw', 'ne', 'we', 'nwe',
             'inner_nw', 'inner_ne']

def shadows():
    s = Image.new('RGBA', (16, 16)); e = Image.new('RGBA', (8, 16))
    for y, a in enumerate(P.SHADOW_S):
        for x in range(16):
            if a and (y < P.SHADOW_SOLID or (x + y) % 2 == 0): s.putpixel((x, y), hx('#45293f') + (a,))
    for x, a in enumerate(P.SHADOW_E):
        for y in range(16):
            if a and (x < 2 or (x + y) % 2 == 0): e.putpixel((x, y), hx('#45293f') + (a,))
    return s, e

def build(out):
    os.makedirs(out, exist_ok=True)
    faces().save(os.path.join(out, 'canyon_tall_face.png'))
    ends().save(os.path.join(out, 'canyon_tall_face_ends.png'))
    tops().save(os.path.join(out, 'canyon_tall_top.png'))
    s, e = shadows()
    s.save(os.path.join(out, 'canyon_tall_shadow_s.png')); e.save(os.path.join(out, 'canyon_tall_shadow_e.png'))
if __name__ == '__main__':
    build(sys.argv[1])
