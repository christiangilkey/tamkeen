# The picture of a finished set: a hill with its stairs, a creature on top and one at the foot, over an original grass,
# dirt, water and tree scene at the same 3x. Preview only. Run from podcast-studio:
#   python game/art-src/adventure/plans/hills_wild/sample_sets.py SET OUT.png [SHEETDIR]
import io, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview as V
import sample_snow as S
import sample_snow_tall as T
Z = 3
OTHERS = {'rubble': 'art-fort-market', 'prop_keep_banner': 'art-fort-market', 'marsh': 'art-mistmere', 'prop_stone_ring': 'art-mistmere'}
def borrow(name, branch):
    """A picture that is still on another art branch, for the preview only."""
    for n in (name, name + '_fill'):
        r = subprocess.run(['git', 'show', f'{branch}:web/game-art/battle/terrain/{n}.png'], capture_output=True)
        if r.returncode == 0: S.SP[n] = Image.open(io.BytesIO(r.stdout)).convert('RGBA')
MAPS = {
    'volcanic': dict(title='Black rock cliffs for Ember springs', line='Pale ash on black columns. One cleft still glows, deep inside.',
        ground='ash', size=(20, 14), over=[('cooled_crust', [(15, 0), (16, 0), (17, 0), (18, 0), (19, 0), (16, 1), (17, 1), (18, 1), (19, 1), (17, 2), (18, 2), (19, 2), (18, 3), (19, 3),
                                        (0, 12), (1, 12), (2, 12), (0, 13), (1, 13), (2, 13), (3, 13)])],
        low=['....TTTTTT....', '..TTTTTTTTTT..', '.TTTTTTTTTTTT.', '.TTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTFF',
             'FFTTTTTTTTTTFF', 'FFFTTTTTTTFFFF', 'FFFFFFSSFFFF..', '..FFFFSSFFFF..', '...FFFSSFF....'], low_at=(1, 1),
        high=['..TTTT.', '.TTTTTT', 'TTTTTTT', 'TTTTTFF', 'FFSSFFF', 'FFSSF..'], high_at=(4, 2),
        props=[('prop_tree_charred', 30, 116), ('prop_obsidian', 188, 108), ('prop_tree_charred', 278, 176)],
        pets=[('dragon_whelp', 112, 84, 1), ('rock_golem', 232, 214, -1)]),
    'rampart': dict(title='Fort walls for Old fort', line='Worn, fitted stone, paved on top, a broad stair.',
        ground='grass', size=(20, 14), over=[('rubble', [(x, y) for y in range(9, 14) for x in range(3, 20)] + [(x, y) for y in range(4, 9) for x in range(15, 20)])],
        low=['..TTTTTTTTTT..', '..TTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'FFFTTTTTTTTFFF',
             'FFFTTTTTTTTFFF', 'FFFFFFSSFFFFFF', '...FFFSSFFF...', '...FFFSSFFF...'], low_at=(1, 1),
        high=['.TTTTTT', '.TTTTTT', 'TTTTTTT', 'TTTTTTT', 'FFFSSFF', 'FFFSSFF'], high_at=(4, 2),
        props=[('prop_keep_banner', 252, 208), ('prop_barrel', 44, 100), ('prop_crate', 206, 116)],
        pets=[('moon_wolf', 122, 92, 1), ('rock_golem', 212, 216, -1)]),
    'marsh': dict(title='Low peat banks for Mistmere', line='Olive turf over wet peat and roots, log steps up.',
        ground='grass', size=(20, 12), over=[('marsh', [(x, y) for y in range(0, 12) for x in range(0, 20) if x + y < 24 or y > 6])],
        low=['...TTTTTT.....', '.TTTTTTTTTT...', '.TTTTTTTTTTTT.', 'TTTTTTTTTTTTT.', 'TTTTTTTTTTTTTT', 'TTTTTTTTTTTTTT', 'FFTTTTTTTTTTFF', 'FFTTTTTTTFFFFF',
             '..FFSSFFFFFF..', '..FFSSFFF.....'], low_at=(1, 1),
        props=[('prop_tree_willow', 148, 104), ('prop_stone_ring', 224, 190)],
        pets=[('axolotl', 92, 92, 1), ('fawn', 190, 184, -1)]),
    'snow': dict(title='Snow cliffs for High pass', line='Broader steps, and four top tiles so the snow does not repeat.',
        ground='snow', size=(20, 15), over=[], low=T.LOW, low_at=(1, 1), high=T.HIGH, high_at=(4, 2),
        props=[('prop_frost_log', 80, 78), ('prop_snow_ghost', 144, 82), ('prop_frost_sapling', 46, 92), ('prop_frost_sapling', 200, 112),
               ('prop_frost_pine_big', 252, 236)], pets=[('moon_wolf', 118, 156, 1), ('cat', 232, 226, -1)]),
}
def pet(name, w, h):
    """A creature's standing frame, twice its pixels on the 3x picture: the size the game draws it."""
    im = Image.open(f'web/game-art/creature/beast/{name}/idle.png').convert('RGBA').crop((0, 0, w, h))
    return im.resize((w * 2, h * 2), 0)
PETS = dict(dragon_whelp=(68, 64), rock_golem=(57, 57), moon_wolf=(60, 60), fawn=(52, 63), cat=(59, 44), axolotl=(64, 54))

def scene(name, d):
    M = MAPS[name]; P = V.load(name, d); W, H = M['size']; c = V.ground(M['ground'], W, H)
    for n in [g for g, _ in M['over']] + [p[0] for p in M['props']]:
        if n in OTHERS: borrow(n, OTHERS[n])
    for g, cells in M['over']:
        m = [['.'] * W for _ in range(H)]
        for x, y in cells: m[y][x] = 'o'
        S.over(c, g, [''.join(r) for r in m], 'o')
    V.lay_tall(c, M['low'], P, *M['low_at'])
    if M.get('high'): V.lay_tall(c, M['high'], P, *M['high_at'])
    for n, x, b in sorted(M['props'], key=lambda p: p[2]): S.prop(c, n, x, b)
    c = c.resize((c.width * Z, c.height * Z), 0)
    for n, x, y, face in M['pets']:      # x, y: where its feet stand, in map pixels
        w, h = PETS[n]; im = pet(n, w, h)
        if face < 0: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        c.alpha_composite(im, (x * Z - w, y * Z - h * 2))
    return c
if __name__ == '__main__':
    name, out = sys.argv[1:3]; M = MAPS[name]; L = 60
    f = lambda s, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), s)
    a = scene(name, sys.argv[3] if len(sys.argv) > 3 else 'web/game-art/adventure/cliffs'); b = S.orig_scene()
    b = b.resize((b.width * Z, b.height * Z), 0)
    im = Image.new('RGB', (a.width + 2 * L, 178 + a.height + 84 + b.height + 60), '#1b1520'); d = ImageDraw.Draw(im)
    d.text((L, 40), M['title'], font=f(46), fill='#ffffff'); d.text((L, 112), M['line'], font=f(30, False), fill='#c7dcd0')
    y = 178; im.paste(a.convert('RGB'), (L, y)); d.rectangle((L - 4, y - 4, L + a.width + 3, y + a.height + 3), outline='#fbb954', width=4)
    y += a.height + 24; d.text((L, y), 'Your original ground, same size', font=f(34), fill='#ffffff'); im.paste(b.convert('RGB'), (L, y + 60))
    im.save(out)
