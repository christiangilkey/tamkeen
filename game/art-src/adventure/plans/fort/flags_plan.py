# Old fort ground `broken_flags`: cracked, tilted flagstones with weeds in the joints. Typed by hand, pixel by pixel, in the
# colour key of place.py; no original tile under it. Writes broken_flags.png (64x64, 16 corner tiles, tile = mask: NW 1, NE 2,
# SW 4, SE 8) and broken_flags_fill.png (64x16).  Run from the repo root: python .../flags_plan.py OUTDIR
# How it joins: on every tile the joints cross the left and right sides at rows 4 and 10 and the top and bottom at columns 5
# and 12, and no joint runs along a side. So any fill sits beside any other, the slabs lie over the tiles' sides, and the
# paving shows neither a 16 px grid nor level rows of brick.
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import KEY, rgb
PLAIN = ["3333324333332433",
         "3323314333332433",
         "3333323333321333",
         "3333223333332333",
         "2221213333231212",
         "4443341221222444",
         "3333334444331433",
         "3333233333232333",
         "3233333333332332",
         "333333333332h333",
         "12222233333Hc222",
         "4443312122zHH444",
         "33333244443h1433",
         "3332314333322333",
         "3333323333332323",
         "3333323333332333"]
# a slab sunk and tilted, the one below it cracked
TILTED = ["3333324333332433",
          "3333313333332333",
          "3332314333331433",
          "3333321333322333",
          "2122211433331221",
          "44443h1433332444",
          "33333Hz333321433",
          "33333cH333331333",
          "332332h433231333",
          "3333321333322323",
          "2212211333332222",
          "4443322122121444",
          "3333314444132433",
          "3333323331332333",
          "3233323313331333",
          "3333323332332333"]
# broad worn slabs, a tuft in the joint
WORN = ["3333324333332433",
        "3333323333332333",
        "3233314333231333",
        "3333324333332332",
        "2222211222122222",
        "4444433144444443",
        "3333333243333333",
        "3233332233333333",
        "3333333h43333233",
        "3333323H33333333",
        "2221222cH1212222",
        "443332zHh4442444",
        "3333324h33331433",
        "3333314332332333",
        "3323323333332333",
        "3333323333332332"]
# one small slab gone: bare dust, a pebble, weeds coming up
MISSING = ["3333324333332433",
           "3333324333231333",
           "3323313333332433",
           "3333323333332333",
           "2222122111221222",
           "44443111mm122444",
           "333331mmHmzm2433",
           "333321mcHzHw2333",
           "333332mwHHmm2333",
           "3332322mm4m22332",
           "2222223222232222",
           "4443324333332444",
           "3333314333332333",
           "3333323333231433",
           "3332323333332333",
           "3333323333332333"]
FILLS = [PLAIN, TILTED, WORN, MISSING]
# the paving's worn edges, a quarter of a tile (8 x 8) each. A quarter's open sides face the tile's middle: S/N (the quarter
# below or above it is other ground), E/W (the one beside it), both. A quarter with neighbours both ways is PLAIN's own.
QUARTERS = {
    'NW': dict(side=["3333324.", "33233143", "333332H.", "3333224.", "2221211.", "4443333.", "33333321", "3333233."],
               end=["33333243", "33233143", "33333233", "33332233", "22212122", "44433444", "33333323", "22122.22"],
               both=["3333324.", "3323313.", "3333323.", "3333221.", "2221211.", "444334..", "3323321.", "2212.1.."]),
    'NE': dict(side=[".3332433", "43332433", ".3321333", "43332333", ".1222121", ".4332444", "43331433", ".3232333"],
               end=["33332433", "33332433", "33321333", "33332333", "21222121", "43332444", "33231433", "2212.222"],
               both=[".3332433", "43332433", ".3321333", ".4332333", ".1221121", "..432444", ".4331433", ".H12.222"]),
    'SW': dict(side=["3233333.", "33333321", "1222212.", "44433243", "3333323.", "3332313.", "3333324.", "3333324."],
               end=["44H4434.", "33443333", "12222122", "44433244", "33333243", "33323143", "33333233", "33333233"],
               both=["444.4...", "333333..", "1222211.", "4443324.", "33333241", "3332313.", "3333323.", "3333324."]),
    'SE': dict(side=[".3332332", "43332333", ".2211222", ".4332444", "43331433", ".3322333", "43332323", ".3332333"],
               end=["4.442.44", "33332433", "22211222", "44332444", "33331433", "33322333", "33332323", "33332333"],
               both=["..H42.44", ".4332433", ".2211222", "..332444", ".4331433", ".3322333", "43332323", ".3332333"])}
AT = {'NW': (0, 0, 1), 'NE': (8, 0, 2), 'SW': (0, 8, 4), 'SE': (8, 8, 8)}
BESIDE = {'NW': 2, 'NE': 1, 'SW': 8, 'SE': 4}
ACROSS = {'NW': 4, 'NE': 8, 'SW': 1, 'SE': 2}
def put(im, rows, x0, y0, w, h):
    assert len(rows) == h and all(len(r) == w for r in rows), [len(r) for r in rows]
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': im.putpixel((x0 + i, y0 + j), rgb(KEY[ch]))
def build():
    fill = Image.new('RGBA', (64, 16)); sheet = Image.new('RGBA', (64, 64))
    for k, t in enumerate(FILLS): put(fill, t, 16 * k, 0, 16, 16)
    for m in range(1, 15):
        for q, (x, y, bit) in AT.items():
            if not m & bit: continue
            b, a = m & BESIDE[q], m & ACROSS[q]
            rows = [r[x:x + 8] for r in PLAIN[y:y + 8]] if a and b else QUARTERS[q]['side' if a else 'end' if b else 'both']
            put(sheet, rows, m % 4 * 16 + x, m // 4 * 16 + y, 8, 8)
    put(sheet, PLAIN, 48, 48, 16, 16)
    return sheet, fill
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n, im in zip(('broken_flags', 'broken_flags_fill'), build()): im.save(os.path.join(sys.argv[1], n + '.png'))
