# glow bat A v2 (Nobusuma) silhouette, hand-typed: a gliding skin kite seen 3/4 from the front-left,
# paws stretched out at its four corners, round head with big bat ears in front, flat bushy tail behind.
from PIL import Image
TOP = {9:7,10:5,11:4,12:4,13:5,14:6,15:7,16:6,17:7,18:7,19:6,20:6,21:5,22:5,23:4,24:4}          # far edge, scalloped
BOT = {4:24,5:23,6:23,7:22,8:22,9:23,10:22,11:22,12:22,13:23,14:22,15:22,16:22,17:23,18:23,
       19:23,20:24,21:23,22:24,23:24,24:25,25:25,26:26}                                    # near edge, scalloped
LEFT = {17:5,18:6,19:6,20:5,21:5,22:4,23:4,24:4}           # below the head the skin edge curves in
RIGHT = {4:24,5:24,6:23,7:22,8:22,9:22,10:22,11:22,19:24,20:24,21:24,22:25,23:25,24:25,25:26,26:26}
HEAD = {7:(2,6),8:(1,7),9:(0,8),10:(0,8),11:(0,8),12:(0,8),13:(0,8),14:(1,8),15:(2,7),16:(3,6)}
EARS = {3:[1,6],4:[1,2,5,6],5:[1,2,3,5,6,7],6:[1,2,3,5,6,7]}
TAIL = {12:(23,27),13:(22,30),14:(22,31),15:(22,31),16:(22,31),17:(23,30),18:(25,28)}
PAWS = [(10,3),(11,2),(11,3),(25,2),(25,3),(3,23),(3,24),(4,24),(26,27),(27,26),(27,27)]
def silhouette():
    p = set()
    for x in range(4, 27):
        y0 = TOP.get(x, 9 if x < 9 else 5); y1 = BOT.get(x, 23 if x < 9 else 26)
        for y in range(y0, y1 + 1):
            if y in LEFT and x < LEFT[y]: continue
            if y in RIGHT and x > RIGHT[y]: continue
            if y < 8 and x < 9: continue
            p.add((x, y))
    for y, (a, b) in HEAD.items(): p |= {(x, y) for x in range(a, b + 1)}
    for y, xs in EARS.items(): p |= {(x, y) for x in xs}
    for y, (a, b) in TAIL.items(): p |= {(x, y) for x in range(a, b + 1)}
    p |= set(PAWS)
    return p
if __name__ == '__main__':
    im = Image.new('RGBA', (32, 32))
    for q in silhouette(): im.putpixel(q, (0, 0, 0, 255))
    im.save('a2_sil.png')
    o = Image.new('RGB', (424, 330), (200, 205, 215))
    o.paste(im.resize((320, 320), 0), (5, 5), im.resize((320, 320), 0)); o.paste(im, (340, 20), im)
    o.paste(im.resize((64, 64), 0), (340, 70), im.resize((64, 64), 0)); o.save('a2_sil_view.png')
