# Small helpers for the typed plans: they only copy typed rows and typed stamps into place, one letter a pixel.
def column(rows, seq):
    """A rock column: `rows` names each typed row, `seq` says, letter by letter, which one each line uses."""
    return [rows[c] for c in seq]

def beside(*cols):
    n = {len(c) for c in cols}; assert len(n) == 1, [len(c) for c in cols]
    for c in cols: assert len({len(r) for r in c}) == 1, sorted({(len(r), r) for r in c})
    return [''.join(r) for r in zip(*cols)]

def lines(text): return text.strip('\n').split('\n')

def put(rows, stamps, wrap=True):
    """Typed stamps over typed rows: (x, y, picture); a space in a picture leaves what is there."""
    g = [list(r) for r in rows]; w = len(g[0])
    for x, y, pic in stamps:
        for j, r in enumerate(lines(pic)):
            for i, c in enumerate(r):
                if c != ' ' and 0 <= y + j < len(g) and (wrap or 0 <= x + i < w): g[y + j][(x + i) % w] = c
    return [''.join(r) for r in g]

def short(rows):
    """The one-tile piece: the tall one's first ten rows over its last six."""
    return rows[:10] + rows[-6:]

def text(rows): return '\n'.join(rows)
def tiles(rows): return ['\n'.join(r[i:i + 16] for r in rows) for i in range(0, len(rows[0]), 16)]
def swap(txt, frm, to): return txt.translate(str.maketrans(frm, to))
