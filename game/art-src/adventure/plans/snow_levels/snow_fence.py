"""snow_fence, laid out as fence.png (64 x 64 sheet, 64 x 16 fill): the pass's fence. Split rails gone grey in the
weather, half buried, snow on the top rail and a cap on every post.

A fence is a line: a post at each corner that has fence, a rail to the next corner beside it. The pieces below are
typed by hand, each as it lies in a 16 x 16 tile; a tile is the pieces its corners ask for. Tile number = the corners
with fence: north-west 1, north-east 2, south-west 4, south-east 8."""
from kit import Layer

POST_SW = (0, 5, """
KK..
XXK.
XXXK
XWWK
rVK.
tVK.
rVK.
rVK.
tVK.
rVK.
rVK.
""")
POST_SE = (12, 5, """
..KK
.KXX
KXXX
KWXX
.Ktr
.Krt
.Ktr
.Ktr
.Krr
.Ktt
.Ktr
""")
FOOT_NW = (0, 0, """
rVKL..
XVKXL.
XXXXWL
XWXWL.
WLWL..
""")
FOOT_NE = (10, 0, """
...Ktr
..XXtX
.WXXXX
..WXWX
....LW
""")
RAIL_S = (3, 8, """
KKKXXXKKKK
XXXXWXXXXX
XWXXXXWXXW
trrtrrrtrr
VVrVVVVVrV
KKKKKKKKKK
..........
KKKKKKKKKK
""")
RAIL_N = (3, 0, """
rtrrrtrrrr
VVVXXVVVXV
XXXXWXXXXX
WXWL.WXXWL
""")
RAIL_W = (0, 1, """
XXK
XWK
XXK
WVK
""")
RAIL_E = (13, 1, """
KXX
KXX
KWX
KrW
""")
# the middle tile's front rail four ways: whole, a sag, a split one, snow heaped against it
FRONT = [RAIL_S, (3, 8, """
KKKKKXXKKK
XXXXXXWXXX
XXWXXXXXWX
rtrrtrrrrt
VVVrVVVVVV
KKKKKKKKKK
..........
KKKKKKKKKK
"""), (3, 8, """
KKKKKKKXXK
XXXWXXXXXX
XXXXWWXXXX
trrrKKtrrr
VrVVVKKVVr
KKKKKKKKKK
..........
KKKKKKKKKK
"""), (3, 8, """
KXXKKKKKKK
XXXXXXXXWX
XWXXWXXXXX
rrtrrrtrrt
VVVVrVVVVV
KKKKKXXKKK
...XXXXXW.
KKXXWXXXXW
""")]


def tile(layer, x0, y0, corners, front=RAIL_S):
    nw, ne, sw, se = (corners & b for b in (1, 2, 4, 8))
    for on, (x, y, text) in ((nw and ne, RAIL_N), (nw, FOOT_NW), (ne, FOOT_NE), (nw and sw, RAIL_W), (ne and se, RAIL_E),
                             (sw and se, front), (sw, POST_SW), (se, POST_SE)):
        if on:
            layer.stamp(x0 + x, y0 + y, text)


sheet, fill = Layer(64, 64), Layer(64, 16)
for i in range(1, 16):
    tile(sheet, i % 4 * 16, i // 4 * 16, i)
for i in range(4):
    tile(fill, i * 16, 0, 15, FRONT[i])
PIECES = dict(snow_fence=dict(fence=sheet), snow_fence_fill=dict(fence=fill))
