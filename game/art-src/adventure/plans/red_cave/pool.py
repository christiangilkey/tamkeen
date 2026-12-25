# The cave's seep pool (Cibola, brief d). The outline and the water's edge are the original shallows with the colours changed (MAP);
# its wavelets are left out, because this water stands still. The stones on the bed, the rings and the green stain are typed here
# by hand, one character is one pixel. Resurrect 64 only. It is shallow, you wade through it: the bed shows through.
# Run from podcast-studio: python game/art-src/adventure/plans/red_cave/pool.py OUTDIR
import os, sys
from PIL import Image
T = 'web/game-art/battle/terrain/'
BODY = '#0b5e65'
MAP = {'#34262c': '#2e222f', '#463430': '#45293f', '#5a4436': '#165a4c',            # the bank: rock, with a green stain along its rim
       '#134060': '#2e222f', '#18587a': '#323353', '#1f7290': BODY, '#2a8ca2': BODY, '#44a8b4': BODY}
LIP = {'#44a8b4': '#0b8a8f', '#72c6c6': '#0b8a8f', '#b4e6de': '#239063', '#f0fff8': '#91db69'}     # only next to the bank (LIP_REACH px)
LIP_REACH = 3
KEY = {'s': '#0b8a8f', 'l': '#547e64', 'd': '#374e4a', 'D': '#323353', 'r': '#0eaf9b', 'g': '#30e1b9', 'G': '#8ff8e2',
       'm': '#239063', 'n': '#165a4c', 'M': '#1ebc73', 'k': '#7a3045', 'o': '#0b5e65'}

# ---------- the bed: flat stones and pebbles under the water: (tile, x, y, rows) ----------
BED_FILL = [                                                    # pale shelves and pebbles of the bed, tinted by the water: nothing sticks out
    (0, 0, 11, ['....ssss.......', '..sssssssss....', '...sssssllssss.', '......ssddsss..']),
    (0, 12, 1, ['ll.', 'dd.']),
    (1, 0, 1, ['.sssss....', 'sssssssss.', '...sss....']),
    (1, 10, 11, ['.ll..', 'slldd', 'sssss', '.sss.']),
    (2, 6, 3, ['.....sss..', '..sssssss.', '.ssssss...', '..sss.....']),
    (2, 2, 10, ['.ll.', '.lld', '.dd.', '....']), (2, 10, 13, ['sss']),
    (3, 1, 7, ['.....sssss....', '...ssssssssss.', '.ssssssss.....', '..ssll........', '....dd........']),
    (3, 11, 2, ['ll', 'dd'])]
BED_EDGE = [
    (3, 3, 1, ['..ssss....', '.ssssssss.', '....sss...']),
    (12, 3, 13, ['....sssss.', '..ssssss..', '...ss.....']),
    (5, 0, 3, ['..s.', '.sss', 'ssss', 'sss.', 'sss.', '.ss.', '.s..']),
    (10, 11, 5, ['...s', '..ss', '.sss', '.sss', 'sss.', '.ss.']),
    (7, 1, 5, ['....ss', '..ssss', '.ssss.', '.sss..', '..s...']),
    (11, 5, 2, ['.sss....', 'sssssss.', '..ssssss', '....ss..']),
    (13, 1, 4, ['..ss', '.sss', 'ssss', 'sss.', '.sss', '..s.']),
    (14, 7, 10, ['....sss..', '..ssssss.', '.sssllss.', '...sdds..'])]

# ---------- drips from the roof: a drop lands, its ring grows slowly and is gone: four pictures ----------
DRIP_A = [[
    '...............',
    '...............',
    '...............',
    '...............',
    '...............',
    '.......G.......',
    '......rrr......',
    '...............',
    '...............'], [
    '...............',
    '...............',
    '.....gggg......',
    '...gr....rr....',
    '..g........r...',
    '..r...rr...r...',
    '...r.......r...',
    '....rr...rr....',
    '......rrr......'], [
    '.....grrr......',
    '..gr......r....',
    '.g..........r..',
    '.r...........r.',
    'r............r.',
    'r............r.',
    '.r..........r..',
    '..r.........r..',
    '....rr...rr....'], [
    '....r...rr.....',
    '.r..........r..',
    '...............',
    'r.............r',
    '...............',
    'r..............',
    '..............r',
    '.r.............',
    '.....r...r.....']]
DRIP_B = [[
    '...........',
    '..rr...r...',
    '.r.......r.',
    '.r.......r.',
    '..r.....r..',
    '....rrr....'], [
    '...r..r....',
    '.r.......r.',
    '..........r',
    'r..........',
    '..........r',
    '.r..r..r...'], [
    '...........',
    '...........',
    '...........',
    '.....G.....',
    '....rr.....',
    '...........'], [
    '...........',
    '...........',
    '....grr....',
    '...g...r...',
    '...rr.rr...',
    '...........']]
RINGS = [(1, 0, 4, DRIP_A), (0, 2, 2, DRIP_B)]                  # which fill, and where in it

# ---------- the stain: brighter moss, bare rock, and damp green creeping out over the floor ----------
STAIN = [
    (3, 2, 5, ['.MmM...', 'm......']), (3, 9, 5, ['..mMm']), (3, 4, 7, ['.....', '.nmn.', '..n..']),
    (12, 2, 7, ['.....nn..', '..nnmmn..']), (12, 7, 8, ['mMm']), (12, 12, 8, ['k']),
    (5, 6, 2, ['m', 'M']), (5, 7, 3, ['.', 'n', 'mn', 'mn', 'n.']), (5, 6, 11, ['m', 'm', 'k']),
    (10, 8, 4, ['nm', 'nM', '.m', 'nm', '.n']),
    (1, 4, 5, ['mM']), (2, 13, 5, ['m.', '.M']),
    (4, 2, 10, ['mm']), (8, 12, 10, ['.m', 'm.']),
    (7, 10, 9, ['.m', '.M', 'mn', 'n.']), (11, 10, 7, ['Mm.', 'nmn', '.n.']),
    (13, 8, 4, ['.m', '..Mm']), (13, 13, 8, ['mm']), (14, 6, 5, ['.m', 'M.', 'm.']), (14, 4, 6, ['nm', 'n.']),
    (6, 8, 7, ['m', '.']), (9, 7, 7, ['.m', '.M'])]

def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def key(px): return '#%02x%02x%02x' % px[:3]
def water(sheet):                                               # the original's outline, recoloured, its waves stilled
    s = Image.new('RGBA', sheet.size)
    for y in range(64):
        for x in range(64):
            p = sheet.getpixel((x, y))
            if not p[3]: continue
            k = key(p); col = MAP.get(k, BODY)
            if k in LIP:
                for d in range(1, LIP_REACH + 1):
                    if y % 16 + d < 16 and not sheet.getpixel((x, y + d))[3]: col = LIP[k]
            s.putpixel((x, y), hx(col))
    return s
def stamp(im, x0, y0, rows, box):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '.': continue
            assert box[0] <= x0 + i < box[0] + 16 and box[1] <= y0 + j < box[1] + 16, (x0, y0, box)
            im.putpixel((x0 + i, y0 + j), hx(KEY[ch]))
def fills(f, down):                                             # (water, marks) of the four fills, side by side or under each other
    size = (16, 64) if down else (64, 16); m = Image.new('RGBA', size); at = lambda t: (0, t * 16) if down else (t * 16, 0)
    for t, x, y, rows in BED_FILL: a, b = at(t); stamp(m, a + x, b + y, rows, (a, b))
    for t, x, y, cells in RINGS: a, b = at(t); stamp(m, a + x, b + y, cells[f], (a, b))
    return Image.new('RGBA', size, hx(BODY)), m
def edges(f):
    w = water(Image.open(T + 'shallows_anim.png').convert('RGBA').crop((f * 64, 0, f * 64 + 64, 64)))
    m = Image.new('RGBA', (64, 64))
    for t, x, y, rows in BED_EDGE + STAIN: a, b = t % 4 * 16, t // 4 * 16; stamp(m, a + x, b + y, rows, (a, b))
    a, b = fills(f, False); w.paste(a.crop((0, 0, 16, 16)), (48, 48)); m.paste(b.crop((0, 0, 16, 16)), (48, 48))
    return w, m
def both(p): return Image.alpha_composite(*p)
def row(ims):
    s = Image.new('RGBA', (sum(i.width for i in ims), ims[0].height)); x = 0
    for i in ims: s.paste(i, (x, 0)); x += i.width
    return s
if __name__ == '__main__':
    out = sys.argv[1]; lay = os.path.join(out, 'layers'); os.makedirs(lay, exist_ok=True)
    E, D, F = [edges(f) for f in range(4)], [fills(f, True) for f in range(4)], fills(0, False)
    for n, im in (('seep_pool', both(E[0])), ('seep_pool_anim', row([both(e) for e in E])), ('seep_pool_fill', both(F)), ('seep_pool_fill_anim', row([both(d) for d in D]))):
        im.save(os.path.join(out, n + '.png'))
    for n, fr in (('seep_pool', E), ('seep_pool_fill_anim', D), ('seep_pool_fill', [F])):
        for i, (w, m) in enumerate(fr):
            w.save(os.path.join(lay, '%s_water%d.png' % (n, i + 1))); m.save(os.path.join(lay, '%s_marks%d.png' % (n, i + 1)))
