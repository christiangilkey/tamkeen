# finish_skull v2 (hand-typed): a clear X of thick bones behind a smaller skull,
# a two-knob end at each corner. The top-left bone end is typed; the other three are its mirror images.
from PIL import Image
TL_BONE = [(2,1),(3,1), (1,2),(1,3),            # the two knobs (a dark notch between them at (2,2))
           (3,2),(2,3),(3,3),(4,3),(3,4),(4,4),(4,5),(5,4),(5,5)]   # thick shaft running in under the skull
SKULL = """
....OOOOOO....
...OwwwwzzO...
..OwwwwwwwzO..
..OwOOwwOOzO..
..OwOSwwSOpO..
..OwwwwwwwzpO.
..OwwwOOwwzpO.
...OwwwwwwzO..
...OwOwwOwOO..
....OwwwwzO...
.....OOOO.....
"""
SX, SY = 1, 2       # where the skull grid sits
K = {'O':(46,34,47),'w':(255,255,255),'z':(199,220,208),'p':(155,171,178),'S':(62,53,70),'r':(232,59,59)}
def build(frame):
    bone = set()
    for x, y in TL_BONE:
        for bx, by in ((x,y),(15-x,y),(x,15-y),(15-x,15-y)): bone.add((bx,by))
    g = {p: 'z' for p in bone}
    for (x, y) in list(bone):                      # outline around the bones
        for a, b in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            q = (x+a, y+b)
            if q not in bone and 0 <= q[0] < 16 and 0 <= q[1] < 16 and abs(a)+abs(b) == 1: g[q] = 'O'
    for (x, y) in bone:                            # shade the underside of each bone
        if (x, y+1) not in bone and (x+1, y) in bone or (x, y+1) not in bone and (x-1, y) in bone and y > 8: g[(x,y)] = 'p'
    for j, row in enumerate(SKULL.strip('\n').split('\n')):
        for i, ch in enumerate(row):
            if ch != '.': g[(SX+i, SY+j)] = ch
    im = Image.new('RGBA', (16, 16))
    lift = {'z':'w','p':'z','S':'r'} if frame == 2 else {}
    for (x, y), ch in g.items():
        ch = lift.get(ch, ch); im.putpixel((x, y), K[ch] + (255,))
    return im
for f in (1, 2): build(f).save(f's{f}v2.png')
