"""bare_ground: the trodden, frozen earth of High pass, lying on the snow (64 x 64 corner sheet, 64 x 16 fill).
Dark grey-brown, frost in the ruts, a few flat stones: the quick way over, and a cold one.

Typed by hand, one letter a pixel: the four middle tiles and each of the fourteen edge tiles. The path sits a touch
lower than the snow, so its north and west rims lie in shade and its south and east rims catch light and frost. Edges
cross a tile's side at the same places as every ground's in the game (6 px in from a corner that is ground), so any
two tiles join. Tile number = the corners that are earth: north-west 1, north-east 2, south-west 4, south-east 8."""
from kit import Layer

# letters: - earth (grey-brown), o its browner second tone, d dark, l light, f and w frost, S s k a flat stone (lit, body, shade)
TONES = dict(zip("-odlfwSsk", "GeDrLWLBD"))

FILL = ["""
--o--d-----oo---
o---dd--l----d--
-ll----o----dd-o
----o-------o---
-dd----------ll-
--fwdd-o-------d
----ffwd-----o--
o-l--dfwfd---dd-
--ll-o---d------
d------ll---o--l
---sSS-------oo-
-oksSs--o--d----
---kkk-----dd-f-
-l-----oo----fw-
--d-l------l-dd-
o---dd--o-----o-
""", """
---oo---d---l---
-d-----dd-----o-
-dd-l------o----
----ll--o----dd-
o------------d--
--o-dd--ll-o----
l----d-----o---o
---------dd---ll
-oo-d-------o---
---fwd---o-----d
d---fdd-----l---
------l--d--ll--
-ll-------------
--o---oo---d--o-
-----d----dd---l
--d----l----o---
""", """
-o-----l--oo----
----d------d--ll
oo-----o------d-
---------ddd----
--ddd--ddfwfd-o-
-dfwfddffd--fd--
--fd-fwd--------
--o--ll-----dd--
d-------d-------
---oo--dd--o--l-
-l---------ll---
------dd------o-
-dd-o----sS-----
--d-----ksSs-d--
o----l---kk-----
----ll-----o--d-
""", """
--d---oo---l----
----l-----ll--d-
-o----d-------dd
---SSSSs---o----
-dSSSsSss------o
--ssSssssk-ll---
--kssssskk------
-o-kkkkkf--d--o-
-----ffwf-dd----
l--o-------o---l
----dd--l-----d-
-ll--d----o-----
-----------f--oo
o--dd-o---fwd---
----d-------dd--
--l-----oo----l-
"""]

EDGE = {1: """
--o--l
-d---f
--l--l
o---l
--o-f
lfwl
""", 2: """
..........d-o---
..........d---l-
..........dd--o-
...........d----
...........l-o-d
............lfwl
""", 3: """
-o--d-----l--o--
---dd--o------d-
-l-----------dd-
o---o---ll-o----
--l------------o
lfwll-o-lffl--lf
....lflwf..lfwl.
""", 4: """
.
.
.
.
.
.
.
.
.
.
dddd
--odd
-l---l
o----l
--d--f
-o---l
""", 5: """
-o---l
---d-f
o-l---l
-----ol
-dd---f
--d-o-l
l----ll
---o-l
-o---f
----dl
-ll--l
-----wl
d-o---l
dd----f
---l-ol
-o---l
""", 6: """
..........d-o---
..........d----l
.........dd-l---
.........d-----o
........dd-o--d-
.......dd----dlf
......dd--l--lw.
.....dd-o---lf..
....dd-----lw...
...dd--l--lf....
dddd--o--ll.....
-o------lf......
---l---lw.......
o-dd--ll........
---d-lf.........
-l---l..........
""", 7: """
-o----d----l--o-
---l-dd--o------
-d-------------d
-dd--o--l----dd-
-------ll--o----
o--l-------o--lf
---------lffwl..
--o---d-lw......
-l----dlf.......
----o--l........
-dd---lf........
--d---l.........
o---l-w.........
-----of.........
-l----l.........
---o-l..........
""", 8: """
.
.
.
.
.
.
.
.
.
.
.............ddd
...........ddd--
..........dd--o-
..........d----l
..........d-l---
..........d---o-
""", 9: """
-o---l..........
---l--l.........
-d----l.........
--o----l........
--l--o--d.......
l--------d......
.lf--o---dd.....
..lw------dd....
...lf--l---dd...
....lf---o--dd..
.....lw------ddd
......lf--l---o-
.......lf---o---
........l------l
.........l-dd---
..........d--o--
""", 10: """
..........d--o--
..........d----l
.........dd-o---
.........d----d-
.........d-l--dd
.........dd-----
..........d--o--
..........dl---o
..........d---l-
..........dd----
..........d-o---
.........dd--l--
.........d----o-
.........d-d----
..........d---l-
..........d-o---
""", 11: """
--o---d---l---o-
-l---dd-----o---
------o--l------
o-d------ll--d--
--dd-l------dd--
lf----o--o------
..lwfl-------l--
......lf--o----o
.......l-----d--
........d-l--dd-
........dd----o-
.........d--o---
.........d-----l
.........d-l----
..........d--dd-
..........d-o---
""", 12: """
.
.
.
.
.
.
.
.
.
....ddd....dddd.
dddddoddddddo-dd
--d---d--l---d--
-l--o------o----
---o---ll-----o-
-d--------dd----
--o---l----d--l-
""", 13: """
-o---l..........
----l-l.........
-dd---f.........
--d-o--l........
o------l........
--l--o--d.......
-ll------d......
-----dd---dd....
--o---d--o-dd...
------------ddd.
-d--l---o-----dd
-dd-ll----l--o--
o-------dd------
---o-----d--o--l
-l----o-------ll
-----o----o-d---
""", 14: """
..........d--o--
..........d-l---
.........dd-----
.........d--o--l
........dd------
........d--dd--o
.......dd---d---
.....ddd--l-----
....dd---ll--o--
.dddd-o--------d
dd------dd--l---
--o--l---d----o-
----ll------o---
-d-----o--l-----
-dd----------dd-
---o--l---o---d-
""", 15: FILL[1]}


def lay(layer, x0, y0, text):
    rows = text.strip("\n").split("\n")
    assert len(rows) <= 16 and all(len(r) <= 16 for r in rows), (x0, y0, [len(r) for r in rows])
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != ".":
                layer.put(x0 + x, y0 + y, TONES[c])


sheet, fill = Layer(64, 64), Layer(64, 16)
for i, text in EDGE.items():
    lay(sheet, i % 4 * 16, i // 4 * 16, text)
for i, text in enumerate(FILL):
    assert [len(r) for r in text.strip("\n").split("\n")] == [16] * 16, i
    lay(fill, i * 16, 0, text)

LAYERS = dict(sheet=sheet)
FILL_LAYERS = dict(fill=fill)
