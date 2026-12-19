"""The Cookbook's dishes at the bakery's own pixel size: places hand-typed rows and writes dishes_table.txt
(15 cells of 40 x 40, farmuses.js RECIPES order) and dishes_list.txt (15 cells of 24 x 24).
Every pixel comes from the typed rows below ("x|pixels" starts a row at column x; '.' is see-through).
python dishes_new.py [folder for dishes_table.png and dishes_list.png]   (run from this folder)"""
import sys
PAL = dict(o="2e222f", g="3e3546", h="625565", H="966c6c", G="ab947a", w="fdcbb0", W="ffffff", C="c7dcd0",
           c="9babb2", z="7f708a", Z="694f62", D="6e2727", d="7a3045", b="9e4539", k="cd683d", j="e6904e",
           i="fbb954", r="b33831", R="ae2334", E="e83b3b", e="ea4f36", f="f57d4a", O="fb6b1d", a="f79617",
           y="f9c22b", Y="fbff86", u="4c3e24", v="165a4c", n="239063", M="1ebc73", N="91db69", m="cddf6c",
           I="484a77", B="4d65b4", L="4d9be6", l="8fd3ff", V="45293f", J="6b3e75", K="905ea9", U="a884f3",
           x="831c5d", P="c32454", q="f04f78", Q="f68181")
ORDER = ["picnic", "focus_tea", "stew", "pie_ember", "pie_tide", "pie_grove", "pie_spark", "pie_stone", "pie_dusk",
         "berry_tart", "moon_jelly", "lantern_soup", "feast", "champion", "porridge"]
TABLE, LIST = {}, {}


def cell(size, *pieces):
    """pieces: (typed text, x, y), later ones over earlier ones"""
    img = [["."] * size for _ in range(size)]
    for text, x, y in pieces:
        for j, r in enumerate(q.strip() for q in text.strip("\n").split("\n")):
            x0, r = (int(r.split("|")[0]), r.split("|")[1]) if "|" in r else (0, r)
            for i, c in enumerate(r):
                if c != ".":
                    assert 0 <= x + x0 + i < size and 0 <= y + j < size, (size, text[:30], j, r)
                    img[y + j][x + x0 + i] = c
    return img


# ---- shadows on the table's wood (table size only): they fall to the lower right
SHADE_FOOT = """
27|HHHHH
28|HHHHHHH
28|HHHHHHHH
14|HHHHHHHHHHHHHHHHHHHHHH
18|HHHHHHHHHHHHHH
"""
SHADE_WIDE = """
34|HHH
33|HHHHH
32|HHHHHH
11|HHHHHHHHHHHHHHHHHHHHHHHHHH
15|HHHHHHHHHHHHHHHHHH
"""

# ---- Growing stew: a turned wooden bowl, carrot, potato, peas and a piece of tomato
STEW = """
12|oooooooooooooooo
8|ooooiiiiiijjjjjjjjkkoooo
5|oooiiijjDDDDDDDDDDDDDDkkkkkooo
3|ooiijDDbbkkffffffffffkkkbbDDDkkboo
2|oiijDbkffjjffffkffjjjfffkkfffkbDDkbo
2|ojjDbkfNMffiwwiffffaayakffffNMfkbDko
2|ojjDkffMnffiwiikffaayyaakfjffMnfkDbo
2|ojjkfffkkffjiijkffkaaaakkfiwifkkfkbo
2|ojijkffayakffjjkkfNMffkkkffjijkffkbo
2|ojiijkfkaakfffkfffMnffrEfffkkkffkkbo
2|ojjiijkkfffjjfffffkkfffrrkffffkkjkbo
2|okjjiiijjkkkffffffffffffkkkjjjjkkbbo
2|okkjjjiiiijjjjkkkkkkkkjjjjjjkkkkkbbo
2|obkkkjjjjjiiiiiijjjjjjjjkkkkkkbbbbDo
2|oDbbbkkkkkkkkkkkkkkkkkbbbbbbbbbDDDDo
3|oDbkkkjjjjjkkkkkkkkbbbbbbbbbDDDDDo
3|objkjjijjjkkkjkkkkkkbbbkbbbbbDDDDo
4|okjjjjjjkkkkkkkkbkkbbbbbbbDDDDDo
4|obkjjjkkkjkkkkkkkbbbbbkbbbbDDDDo
5|obkkjjkkkkkkkkbkkbbbbbbbDDDDDo
6|obkkkjkkkkkbkkkbbbbbbDbDDDDo
7|obbkkkkkkbkkbbbbbbbDDDDDDo
9|oobbbkkbbbbbbbDDDDDDoo
11|ooDbbbbbbbDDDDDDoo
12|objjkkkkbbbbbDDo
12|oooooooooooooooo
"""
STEAM = """
3|CC
2|CC.......CC
2|C.......CC
2|CC......C
3|CC.....CC
4|C......CC
3|CC......CC
3|C........C
"""
TABLE["stew"] = [(SHADE_FOOT, 0, 34), (STEAM, 13, 1), (STEW, 0, 11)]
LIST["stew"] = [("""
6|oooooooooooo
3|ooojjiijjjjjkkkooo
2|oijkDbDDDDDDDDbDkkbo
1|ojjbfNMfiwifaayafNMkbo
1|ojjkfMnfjijfkaakfMnfbo
1|ojijkffaakffNMffiwikbo
1|okjiijkkkffMnffkjkkkbo
1|okjjiiijjkkkkkjjkkkbbo
1|obkkjjjiiijjjjkkkkbbDo
2|oDbbkkkkkkkkbbbbbDDo
2|objjjijkkkkkbbbbDDDo
3|okjjjkkkkbbbbbDDDo
4|obkjkkkbkbbbDDDo
5|oobkkkbbbbDDoo
7|objkkbbDDo
7|oooooooooo
""", 0, 5)]

# ---- the six pies, seen from a little above: a tin, the filling, a woven lattice, a crimped crust and the element's
# sign in pastry. B, L and l are the filling, dark to light
PIE = """
11|oooooooooooooo
8|ooojiijjiijjiijjkooo
5|ooiijjik..........kjiijkoo
3|ooijjiik..............kjiijkoo
2|oiijjik..................kjiijko
1|oiijjik....................kjijkko
1|oijjik......................kjijko
0|oiijik........................kjiiko
0|oijjik........................kjijko
0|ojiiik........................kiijko
0|ojijiik......................kiijjko
0|okjiijik....................kiijjkbo
0|okkjiijii..................iijjkkkbo
0|obkkjiijjiik............kiijjjkkkbbo
1|obbkkjiijjiijjiijjiijjiijjkkkbbbbo
2|oZzbbkkkjjkkkjjkkkjjkkkkkbbbbZZo
3|ozzZZbbbbbbbbbbbbbbbbbbbZZZZZo
3|ozccCCCWWCCCCCCcccccczzzzzZZZo
4|ozcCCWWCCCCCCccccczzzzzzZZZo
4|oZccCCCCCCCccccczzzzzzZZZZZo
5|oZzcccccccczzzzzzzZZZZZZZo
6|oohZZzzzzzZZZZZZZhhhhhoo
8|oooooooooooooooooooo
"""
LATTICE = """
15|iijBLLLBii
13|wijBLLLlLLLBii
11|iiiijBLLLLLlLBiiii
10|ijBLBiijBLlLBiijBLBi
9|jBLLlLLBiijBiijBLLlLLB
8|BLLlLLLLLLBiijBLLlLLLLLL
8|ijBLLLlLBiijBiijBLLLlLBi
8|BiijBLBiijBLLLBiijBLBiij
9|LBiiwijBLLLlLLLBiiwijB
10|BiiiijBLLLLLlLBiiiij
11|jBLBiijBLLLBiijBLB
14|LLBiijBiijBL
"""
DROP = """
3|bb
2|bwjb
2|bwjb
1|bwwijb
0|bwwiijkb
0|bwiiijkb
1|bijjkb
2|bbbb
"""
TABLE["pie_tide"] = [(SHADE_WIDE, 0, 34), (LATTICE, 0, 16), (PIE, 2, 14), (DROP, 16, 17)]
PIE_S = """
6|oooooooooo
3|oooijjijjijjkooo
1|ooijik........kijkoo
0|oiijk............kijko
0|oijk..............kjko
0|ojik..............kjko
0|ojiik............kijko
0|okjiijk........kijjkbo
0|obkkjiijjiijjiijjkkbbo
1|oZbbkkjkkjkkjkkbbbZo
2|ozcCWWCCCccczzzZZo
2|oZcCCWCCcccczzzZZo
3|oZccccczzzzZZZZo
4|ooZzzzzZZZZhoo
6|oooooooooo
"""
LATTICE_S = """
8|BLlLLLLB
6|BijLLlLLLijB
5|LLLBijLLijBLLL
5|LLlLLLwiBLLLLL
6|LLBijLLijBLL
8|jBLLLLBi
"""
LIST["pie_tide"] = [(LATTICE_S, 0, 8), (PIE_S, 1, 6)]

# ---- Muffle feast: bread, greens, an apple, grapes and a carrot heaped on the big plate
PLATE = """
8|oooooooooooooooooooooooo
5|oooCCWWWWWWWWWWWWWWWWCCCCccooo
3|ooCWWWWCCCCCCCCCCCCCCCCCCCWWCCccoo
2|oCWWWCccccCCCCCCCCCCCCCCccccCCWWCcco
1|oCWWWCcCCCCCCCCCCCCCCCCCCCCCCcCCWWCczo
1|oCWWWCcCCCCCCCCCCCCCCCCCCCCCCCcCWWCczo
1|ocCWWWCccCCCCCCCCCCCCCCCCCCccCCWWCcczo
2|ocCWWWWCcccccccccccccccccCCWWWCccczo
2|ozcCWWWWWWCCCCCCCCCCCWWWWWWCCCccczzo
3|ozccCCWWWWWWWWWWWWWWCCCCCccccczzzo
4|oZzzcccCCCCCCCCCCCccccccczzzzZZo
6|ooZzzzccccccccczzzzzzzZZZZoo
9|ooZZZZZZZZZZZZhhhhhhoo
11|oooooooooooooooooo
"""
LOAF = """
....ooooooo....
..ookjjjjkkoo..
.okjiwjjiwkkko.
.ojiwijjwijkbbo
okjwijjwijkkbbo
ojiwjjiwijkkbbo
ojjjjjwijjkkbDo
okjjjjijjkkbbDo
okkjjjjjkkkbbDo
obkkjjkkkkbbDDo
obbkkkkkkbbbDDo
obbbkkkbbbbDDDo
.obbbbbbbbDDDo.
"""
GREENS = """
....oooo.....
..ooNNMnoo...
.oNNmNMnNMoo.
.oNmNMnmNMMno
oNmNMMnNNMnno
oNNMnMnNMMnvo
oMNMnNMnMnnvo
onMMnMMnnnvvo
onnMnnMnnvvvo
onnvnnnnvvvvo
.onnvvnnvvvo.
"""
APPLE = """
.....ou.....
....ouuoMNo.
..dddudnMvd.
.deEEdrEErRd
defWEErEErRd
deWWEEEEErRd
defWEEEErrRd
deEEEEEErRRd
dEEEEErrrRRd
drEEErrrRRdd
.drrrrrRRdd.
..dddRRddd..
"""
GRAPES = """
..VVVVVVVV..
.VUUKVUUKJV.
VUWKJUWKJUKV
VUKKJUKJUWKJ
VVJJUUKJUKKJ
.VUUKWKJKJJV
.VUKKJKJUUKV
..VJJUUKUKJV
...VUWKJJJV.
...VUKKJVV..
....VVVV....
"""
CARROT = """
....kkkkk..M.
.kkaayyaakNMn
kaayaaaaOaknM
kkOaOOOOOk.n.
.bbbkkkkk....
"""
STAR = """
...y...
...y...
..yYy..
yyYWYyy
..yYy..
...y...
...y...
"""
STARLET = """
..y..
..Y..
yYWYy
..Y..
..y..
"""
TABLE["feast"] = [(SHADE_WIDE, 0, 34), (PLATE, 0, 23), (GREENS, 23, 12), (LOAF, 5, 11), (GRAPES, 24, 18), (APPLE, 15, 14),
                  (CARROT, 6, 23), (STAR, 32, 3), (STARLET, 2, 5)]
LIST["feast"] = [("""
......oooo......oooo....
....ooijjjoo..ooNNMoo...
...ojiwijjjkouoNmNMnNo..
...oiwijikjjbuoNNMnNMno.
..ojiijikjjkbuNMnMnMMno.
..oiijkjjkdddudddnnnMnvo
..okjjjkkdeEEdEErdnMnnvo
..obkkkkbdWWEEErRdKVKnvo
.oobkkkbbdeWEEErRdUKUKJo
oCWbkkkkkdEEEErrRdKUWKJo
oWWkaayaakrEErrRRdUWKJco
oWWWkkaaOakdrRRddVUKJCco
oCWWCckkkkcccccccVJJCWco
ozCWWWCCCcccccCCCWWWCczo
.ozcCWWWWWWWWWWWWCCcczo.
..oZzccCCCCCCCcccczzZo..
....ooZZzzzzzzzZZZoo....
......oooooooooooo......
""", 0, 4), (".y.\nyYy\n.y.", 21, 0), (".y.\nyYy\n.y.", 0, 2)]


def swap(text, **letters):
    """the same typed rows in other colours"""
    return text.translate(str.maketrans(letters))


# ---- the other pies: the Tide pie's tin, crust and lattice, each with its own filling and its element's pastry sign
FLAME = """
4|bb
3|bwb
1|b.bwjb
0|bwbbijjb
0|bwjijjkb
0|bwiijikb
0|bjiwijkb
1|bjijkb
2|bbbb
"""
LEAF = """
4|b
3|bib
2|bwbjb
1|bwwbjjb
0|bwibbbjkb
0|bwwibjjkb
0|bwibbbjkb
1|bwibjkb
2|bbbbb
4|b
"""
BOLT = """
4|ddddd
3|dwwjd
2|dwwjd
1|dwwjddd
0|dwwwijjd
0|ddddwijd
3|dwjd
2|dwjd
2|djd
2|dd
"""
ROCK = """
4|bb
3|bwkb
2|bwwkkb
2|bwikkkb
1|bwwijkkb
0|bbwijjkkkb
0|bwiijkjkkb
0|bbbbbbbbbb
"""
CRESCENT = """
2|bbbb
1|bwwjb
0|bwijb
0|bwib
0|bwib..bb
0|bjijbbjb
1|bjjjjkb
2|bbbbb
"""
for _pie, _sign, _fill in (("pie_ember", FLAME, dict(B="R", L="E", l="f")), ("pie_grove", LEAF, dict(B="v", L="n", l="M")),
                           ("pie_spark", BOLT, dict(B="b", L="y", l="Y")), ("pie_stone", ROCK, dict(B="Z", L="z", l="c")),
                           ("pie_dusk", CRESCENT, dict(B="V", L="K", l="U"))):
    TABLE[_pie] = [(SHADE_WIDE, 0, 34), (swap(LATTICE, **_fill), 0, 16), (PIE, 2, 14), (_sign, 16, 17)]
    LIST[_pie] = [(swap(LATTICE_S, **_fill), 0, 8), (PIE_S, 1, 6)]

# ---- Picnic basket: a woven basket with a checked cloth, a long loaf, an apple and grapes
HANDLE = """
11|oooooooooo
8|oooiijjjjjkkkooo
6|ooiijjkjjkjjkkbkkboo
5|oiijkoooooooooookkbbo
4|oiijoo............ookkbo
3|oiijo................okkbo
2|oiijo..................ojkbo
1|oiijo....................ojkbo
1|oijko....................okkbo
0|oiijo......................okkbo
0|oijko......................ojkbo
0|ojjko......................okkbo
0|oiijo......................ojkbo
0|oijko......................okkbo
0|ojjko......................ojkbo
0|oiijo......................okkbo
0|oijko......................okbbo
"""
BASKET = """
0|oijDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDkbo
0|oiijkiijkiijkiijkiijkiijkijjkjjkkkbo
0|ojkbijkbijkbijkbijkbijkbijkbbjkbbkbo
1|oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo
1|oiijjkDiijjkDiijjkDijjkkDjjkkbDjko
1|ojjkkbDjjkkbDjjkkbDjkkkbDkkbbbDkbo
2|okDiijjkDiijjkDiijjkDijjkbDjjkko
2|obDjjkkbDjjkkbDjjkkbDjkkkbDkkbbo
2|oiijjkDiijjkDijjjkDjjkkbDjkkbbDo
2|ojkkkbDjjkkbDjkkkbDkkkbbDkbbbbDo
3|okDiijjkDiijjkDijjkbDjjkkbDkbo
3|obDjkkkbDjkkkbDkkkbbDkkbbbDbbo
3|ojjjkbDjjjkbDjjkkbDjkkbbDkbbDo
4|okkkbDkkkkbDkkkbbDkkbbbDbbDo
5|obkkjkkbkkjkkbkkbkkbbkbbDo
6|oooooooooooooooooooooooo
"""
CLOTH = """
0|oEEffEEffEEffEErrRRo
0|oEEffEEffEEffEErrRRo
1|ofWWffWWffWWffCCro
2|oWWffWWffWWffCCo
3|ofEEffEEffEErro
4|oEEffEEffEEo
5|ofWWffCCro
6|oWWffCCo
7|ofEEro
8|oEEo
9|oo
"""
BAGUETTE = """
5|ooo
3|ooijjo
2|oiijjko
1|oiwijjko
1|oijkbjko
0|oiwiijkko
0|oijkbjkbo
0|oiwijjkbo
0|oijkbkkbo
0|oiijjkkbo
0|ojjkkkbbo
0|ojjkkbbbo
"""
TABLE["picnic"] = [(SHADE_WIDE, 0, 34), (HANDLE, 4, 4), (BAGUETTE, 9, 10), (GRAPES, 22, 12), (APPLE, 15, 11),
                   (BASKET, 2, 21), (CLOTH, 8, 21)]
BAGUETTE_S = """
3|ooo
1|ooijo
1|oiwjko
0|oijkbko
0|oiwjjko
0|oijkbbo
0|oijjkbo
"""
APPLE_S = """
....u...
..ddudd.
.dEEdrEd
dfWEEErd
dEWEEErd
dEEEErRd
.dErrRd.
..dddd..
"""
GRAPES_S = """
.VVVV.
VUKVUV
VKUKKV
VUKUJV
VKKJJV
.VVVV.
"""
LIST["picnic"] = [("""
6|oooooooo
4|ooiijjjkkboo
3|oijooooooookbo
2|oijo........okbo
1|oijo..........okbo
1|ojko..........okbo
0|oijo............okbo
0|ojko............okbo
0|oijo............okbo
0|ojko............okbo
""", 2, 2), (BAGUETTE_S, 4, 6), (GRAPES_S, 14, 7), (APPLE_S, 9, 5), ("""
0|oijDDDDDDDDDDDDDDDDkbo
0|oiijkiijkiijkijkjkkkbo
0|ojkbjjkbjjkbjkbbkkbbbo
1|oDDDDDDDDDDDDDDDDDDo
1|oiijkDijjkDijjkDjkbo
1|ojkkbDjkkbDjkkbDkbbo
2|oDijjkDijjkDjkkbDo
2|oDjkkbDjkkbDkkbbDo
3|okDjjkbDjkkbDkbo
3|obDkkkbDkkbbDbDo
4|oooooooooooooo
""", 1, 12), ("""
0|oEEWWEEWWrro
1|oEWWEEWWro
2|oEEWWrro
3|oEWCro
4|oEEo
5|oo
""", 5, 12)]

# ---- Focus tea: a white cup with a painted sprig, honey-gold tea, a mint leaf floating in it
CUP = """
7|oooooooooo
4|oooWWWWWWWCCCooo
2|ooWWCbbbbbbbbbbCCCoo
1|oWWCbbkkaaaaaaakkbCCCo
0|oWWCbkaayyyaaaaaaaakbCco
0|oWCbkaayYYyaaaNMaaakbCco
0|oWWCbkaayyaaaNMnvaakbCco
0|oWWWCbkkaaaaaMnnakkbCcco
0|oCWWWCCbbkkkkkkkbbCCccco
0|oCWWWWWCCCCCCCCCCCcccczo
0|oCCWWWWWCCCCCCCCccccczzo
0|oCWWWWCCCCCCCCCcccccczzo
0|oCWWWCCCCCCCCCCcccccczzo
1|oCWWCCCCCCCCCcccccczzo
1|oCWWCCCCCCCCcccccczzzo
2|oCWCCCCCCCcccccczzzo
3|ocCCCCCCccccczzzZo
4|oocccccccczzzzoo
6|ozzzzzzzZZZo
6|oooooooooooo
"""
SPRIG = """
5|NN
1|NN.NMn
0|NMMnMn
1|nMMnn
3|nMNN
3|nnMn
4|n
"""
CUP_HANDLE = """
0|oooooo
0|WWCCCcoo
0|ooooocczo
5|oczo
6|ozo
5|oczo
4|oczo
1|ooocczo
0|CCcczoo
0|zzzoo
0|ooo
"""
TABLE["focus_tea"] = [(SHADE_WIDE, 0, 34), (PLATE, 0, 23), (STEAM, 13, 2), (CUP_HANDLE, 28, 17), (CUP, 6, 12), (SPRIG, 12, 22)]
SAUCER_S = """
3|oooooooooooooooooo
1|ooCWWWWWWWWWWWWWWCCCoo
0|oCWWWCCCCCCCCCCCCCWWCcco
0|ozCWWWWCCCCCCCCWWWWCcczo
1|oZzcCCCWWWWWCCCccczzZo
3|ooZZzzzzzzzzzZZZoo
5|oooooooooooooo
"""
LIST["focus_tea"] = [(SAUCER_S, 0, 14), ("""
0|ooo
0|WCcoo
0|ooocco
3|ozo
2|oczo
0|Cczoo
0|ooo
""", 18, 8), ("""
4|oooooooo
2|ooWWWCCCCCoo
1|oWCbkaaaakbCco
0|oWCbayYaNMakbCco
0|oWWCbkaaMnkbCcco
0|oCWWCCbbbbCCcczo
0|oCWWWCCCNnCccczo
0|oCWWCNMnMnCcczzo
0|oCWWCCNMnCccczzo
1|oCWCCCnCccczzo
1|ocCCCCCccczzzo
2|occCCcccczzo
4|ozzzzZZo
""", 3, 5)]

# ---- Berry tart: a fluted pastry case heaped with berries, cream and two mint leaves
TART = """
11|oooooooooooooo
8|ooojiijjiijjiijjkooo
5|ooiijjikxxxxxxxxxxkjiijkoo
3|ooijjiikxxxxxxxxxxxxxxkjiijkoo
2|oiijjikxxxxxxxxxxxxxxxxxxkjiijko
1|oiijjikxxxxxxxxxxxxxxxxxxxxkjijkko
1|oijjikxxxxxxxxxxxxxxxxxxxxxxkjijko
0|oiijikxxxxxxxxxxxxxxxxxxxxxxxxkjiiko
0|oijjikxxxxxxxxxxxxxxxxxxxxxxxxkjijko
0|ojiiikxxxxxxxxxxxxxxxxxxxxxxxxkiijko
0|ojijiikxxxxxxxxxxxxxxxxxxxxxxkiijjko
0|okjiijikxxxxxxxxxxxxxxxxxxxxkiijjkbo
0|okkjiijiixxxxxxxxxxxxxxxxxxiijjkkkbo
0|obkkjiijjiikxxxxxxxxxxxxkiijjjkkkbbo
1|obbkkjiijjiijjiijjiijjiijjkkkbbbbo
2|obbkjjkbjjkbjjkbjjkbjjkbjkbbkbDo
2|oDbkjjkbijkbijkbijkbjjkbjkbbkbDo
3|oDbkjkbijkbijkbijkbjjkbkkbbkDo
4|oDbkjkbjjkbjjkbjjkbjkbkkbbDo
5|ooDbkkbkkkbkkkbkkbkkbbDDoo
7|oooDDbbbbbbbbbbbDDDooo
10|oooooooooooooooo
"""
BERRY = """
.xxxx.
xqQqPx
xQWqPx
xqqqPx
xPqPPx
.xxxx.
"""
BERRY_BACK = """
.oooo.
oqQqPo
xQWqPx
xqqqPx
xPqPPx
.xxxx.
"""
CREAM = """
....oo.....
...oWCo....
..oWWCco...
.oWWWCcoo..
.oWCCcWCco.
oWWWWWCCcco
oCWWWCCcczo
.oocccczoo.
...ooooo...
"""
MINT = """
...oo.
.ooNno
oNNMno
oNMnvo
oMnvo.
.ooo..
"""
TABLE["berry_tart"] = [(SHADE_WIDE, 0, 34), (TART, 2, 14)] + [(BERRY_BACK, x, y) for x, y in (
    (12, 14), (22, 14))] + [(BERRY, x, y) for x, y in ((8, 17), (27, 17), (6, 20), (29, 20), (10, 22), (25, 22), (20, 23), (15, 23))] + [
    (MINT, 22, 17), (CREAM, 14, 14)]
BERRY_S = """
.xxx.
xQqPx
xWqPx
xqPPx
.xxx.
"""
BERRY_BACK_S = """
.ooo.
oqQPo
xWqPx
xqPPx
.xxx.
"""
LIST["berry_tart"] = [("""
6|oooooooooo
3|oooijjijjijjkooo
1|ooijikxxxxxxxxkijkoo
0|oiijkxxxxxxxxxxxxkijko
0|oijkxxxxxxxxxxxxxxkjko
0|ojikxxxxxxxxxxxxxxkjko
0|ojiikxxxxxxxxxxxxkijko
0|okjiijkxxxxxxxxkijjkbo
0|obkkjiijjiijjiijjkkbbo
1|obkjkbjkbjkbjkbkbkDo
2|obkjbjkbjkbjkbkbDo
3|oDbkbkkbkkbkbbDo
4|ooDDbbbbbDDDoo
6|oooooooooo
""", 1, 7)] + [(BERRY_BACK_S, x, y) for x, y in ((4, 8), (15, 8), (7, 6), (12, 6))] + [(BERRY_S, x, y) for x, y in ((6, 10), (13, 10))] + [("""
..oo..
.oWCo.
oWWCco
oWCCco
.oooo.
""", 9, 7)]

# ---- Moon jelly: a clear blue dome with a moon and stars set inside it
JELLY = """
8|oooooooo
5|ooolllllLLLooo
4|olllWWllLLLLLBBo
3|ollWWWlLLLLLLLLBBo
2|ollWWlLLLLLLLLLLLBBo
2|olWWlLLLLLyyyLLLLBBo
1|ollWlLLLLLyYyLLLLLLBBo
1|olWlLLLLLYYyLLLLLLLBBo
1|olllLLLLLYYyLLLLWLLBBo
1|ollLLLLLLYYYyLLyLLLBBo
0|oolLLLWLLLLyYYYyLLLLBBBo
0|ollLLLLLLLLLyyyLLLLBBBIo
0|olLLLLLLLLLLLLLLLLBBBIIo
0|oLLLBLLLBBLLLLBBLLBBBIIo
0|oLlLBLlLBLlLLBLLLBBLBBIo
0|oBLLBBLLLBLLLBBLLBBBBIIo
1|oBBBIBBBBIBBBIIBBIIIIo
2|ooIIIIIIIIIIIIIIIIoo
"""
JELLY_GLOW = """
2|LLLLLLLLLLLLLLLLLLLLLL
5|llllllllllllllllll
"""
BLUEBERRY = """
.VVV.
VLBIV
VlBIV
VBBIV
.VVV.
"""
TABLE["moon_jelly"] = [(SHADE_WIDE, 0, 34), (PLATE, 0, 23), (JELLY_GLOW, 7, 29), (JELLY, 8, 12), (BLUEBERRY, 28, 26),
                       (BLUEBERRY, 5, 25), (BLUEBERRY, 8, 27), (STARLET, 31, 8), (STARLET, 3, 14)]
LIST["moon_jelly"] = [(SAUCER_S, 0, 15), ("""
5|oooooo
3|oollLLLLoo
2|olWWlLLLLLBo
1|olWlLLLyyLLBBo
1|ollLLLYyLLLLBo
0|oolLLLLYYyLyLBBo
0|olLLWLLLyyLLLBBo
0|olLLLLLLLLLLBBIo
0|oLlBLlLBLLLBLBIo
0|oBLBBLLBBLLBBBIo
1|oIBBIBBBIBBIIo
2|ooIIIIIIIIoo
""", 4, 6), (".y.\nyYy\n.y.", 20, 3), (".y.\nyYy\n.y.", 1, 6)]

# ---- Lantern soup: a hollowed gourd with lit windows cut in its side
GOURD = """
12|oooooooooooo
8|ooooiiaaaaaaaOOOoooo
5|oooiiaaDDDDDDDDDDDDaaOOooo
3|ooiiaDDbbkkaaaaaaaakkbbDDaOOoo
2|oiiaDbkkaaayyyyyyaaaaaakkkbDaOOo
2|oiaaDbkaayyYYWWYYyyaaaaakkbDaOOo
2|oiaaDkaayyWWyyyyaYYyaaNaakbDaOOo
2|oiiaabkaaayyaaaaayyaaNMaakbaOOOo
1|oaiiaaabkkaaaaaaaakkkaaaakkbaOOOko
0|oaiiaaOOkiiaaaaaaOOkiaaaaOOOkaOOOkko
0|oaiiaOOkiiaaaaaaaaOOkiaaaaOOOkaOOkko
0|oaiaaOOkiaaaaaaaaaOOkaaaaaOOOkaOOkbo
0|oaaaaOOkiaaaaaaaaOOOkaaaaOOOOkOOOkbo
0|oOaaOOOkaaaaaaaaaOOOkaaaaOOOOkOOkkbo
1|oOaOOOkaaaaaaaaOOOOkaaaOOOOkOOkkbo
1|okOOOOkaaaaaaaaOOOkkaaOOOOkkOkkbbo
2|okOOOkkaaaaaaOOOOkOaOOOOkkOkkbbo
3|okkOOkOaaaaOOOOOkOOOOOkkkkkbbo
4|obkkOkOOOOOOOOOkkOOOkkkkbbbo
6|obbkkkOOOOOOkkkkkkkbbbbo
8|oobbkkkkkkkkbbbbbboo
11|oooooooooooooo
"""
WINDOW = """
4|b
3|bYb
1|bbbYbbb
0|byYYWYYyb
1|byYWYyb
1|byYYYyb
0|byYbbbYyb
0|bbb...bbb
"""
SLIT = """
.b.
bYb
bYb
byb
.b.
"""
VINE = """
5|ooo
3|ooNMno
0|oo.oNMnno
0|oNoMMnvo
1|oMnnnvo
2|ooovo
"""
TABLE["lantern_soup"] = [(SHADE_FOOT, 0, 34), (STEAM, 13, 4), (GOURD, 2, 15), (WINDOW, 14, 25), (SLIT, 5, 27), (SLIT, 26, 27), (VINE, 0, 13)]
LIST["lantern_soup"] = [("""
6|oooooooooo
3|oooiaaaaaaaOOooo
1|ooiaDDkaaaaaakDDaOoo
0|oiaDkaayYWYyaaaakDaOOo
0|oiaDkayYyyaaaNMakDaOOo
0|oiaaDbkaaaaaaaakbDaOko
0|oaiaaDDbbkkkkbbDDaOOko
0|oaiaOkiaaaaaOkaaOOkOko
0|oaaOkiaaaaaaOOkaOOkObo
0|oOaOkaaaaaaaOOkaOOkkbo
0|okOOkaaaaaaOOOkOOOkkbo
1|okOOkaaaaaOOkOOOkbbo
2|okOOkOOOOOkOOkkbbo
3|oobkkOOOOkkkbboo
5|oooooooooooo
""", 1, 6), ("""
2|b
1|bYb
0|bYWYb
1|bYb
2|b
""", 7, 13), ("b\nY\ny\nb", 3, 13), ("b\nY\ny\nb", 16, 13), ("""
2|ooo
0|ooNMno
0|oMnvo
1|ooo
""", 1, 4)]

# ---- Champion's meal: honey bread under a red flag, with greens and a carrot, on a gold plate
GOLD = dict(W="Y", C="y", c="a", z="k", Z="b", h="D")
HONEY_BREAD = """
7|oooooooo
4|oooYYYyyyyaooo
3|oYYWWYyyyyyyaaao
2|oYWWYyyyyyyyyyaaao
1|oyYWYyyyyyyyyyyaaaao
1|oyYyyayyyyyyayyyaaao
0|oyyyakkyyakyyyyakkyaao
0|oyyakjjkyakkyyakjkbaao
0|oyakjjjkaakjkyakkkbabo
0|oakjjijkkkjjkaakkkbbbo
0|okjjijjkjjjkkkkkkbbbdo
0|okjjjjkjjkkkkkkbbbbddo
0|obkkjkkkkkkkbbbbbbdddo
1|odbkkkkkbkbbbbbbddDo
2|oodddbbbbbddddddoo
"""
FLAG = """
1|oo
0|oyao
0|ojkooooo
0|ojkEfEEEoooo
0|ojkEEyEEErrRo
0|ojkEyYyErrrRo
0|ojkrEyErrrRo
0|ojkrrrrrrRRo
0|ojkrooorrRRo
0|ojkoo..oooo
0|ojko
0|ojko
0|ojko
"""
BROCCOLI = """
..ooooo..
.oNNMNno.
oNmNMMNno
oNMNnMnno
onMnnnnvo
.onMnnvo.
..oNmno..
..oMnno..
...ooo...
"""
TABLE["champion"] = [(SHADE_WIDE, 0, 34), (swap(PLATE, **GOLD), 0, 23), (FLAG, 18, 3), (HONEY_BREAD, 8, 14),
                     (BROCCOLI, 27, 21), (CARROT, 4, 26), (STARLET, 33, 12), (STARLET, 6, 7)]
LIST["champion"] = [(swap(SAUCER_S, **GOLD), 0, 16), ("""
0|oyo
0|ojoooo
0|ojEfEoo
0|ojEyErro
0|ojEErrRo
0|ojrooooo
0|ojo
0|ojo
""", 10, 1), ("""
4|oooooo
2|ooYYyyyyoo
1|oYWYyyyyyaao
0|oyYyyayyyayaao
0|oyakyyakkyyabo
0|oakjkakjkakkbo
0|okjjkkjkkkkbbo
0|okjjkkkkkbbbdo
1|obkkkkbbbbdo
2|oooooooooo
""", 5, 9), (".oooo.\noNMMno\noMmnno\nonMnvo\n.oNno.\n..oo..", 16, 13), ("..kkk..\nkayaONM\nbkkkkn.", 2, 16)]

# ---- Warm porridge: a blue pottery bowl, honey melting in the middle, a wooden spoon
PORRIDGE = """
10|oooooooooooooooo
6|ooooLLLLLLLBBBBBBBBBoooo
3|oooLLLLBIIIIIIIIIIIIIIBBBBBooo
1|ooLLLBIIGGwwwwwwwwwwwwwwwGGIIBBBoo
0|oLLBIGwwwwWWwwwwwwwwwwwwwwwwwGGIIBBo
0|oLBBIGwwWWwwwwwyyyyyywwwwwwwwwwGIBBo
0|oLBBIwwwwwwwyyyYYYYYyyyaawwwwwwGIBBo
0|oLBBIwwwwwwyyYWWYyyyyyyyaawwwwwGIBBo
0|oLLBBGwwwwwwyyyyyyyyyyaaawwwwwGIBBBo
0|oLlLBBGwwwwwwwaaaaaaaawwwwwwGGBBBBIo
0|oLLllLLBGGwwwwwwwwwwwwwwwGGGBBBBBIIo
0|oBLLLlllLLBBGGGGGGGGGGBBBBBBBBBBIIIo
0|oIBBLLLLLllllllLLLLLLLLBBBBBBBBIIIIo
0|oIIBBBBBBBBBBBBBBBBBBBBBBBIIIIIIIIIo
1|oWWwwwwwwwwwwwwwwwwwwwwwwGGGGGHHHo
1|owWWwLLwwwwLLwwwwLLwwwwLLwGGBBGGHo
2|owwwwLLwwwwLLwwwwLLwwwwLLGGGBBHo
2|oGwwwwwwwwwwwwwwwwwwwwGGGGGGHHHo
3|oBBLLLLLLLLLLBBBBBBBBBBIIIIIIo
4|oBBLLLLLLLBBBBBBBBBBIIIIIIIo
5|oIBBBLLLBBBBBBBBBIIIIIIIIo
7|ooIBBBBBBBBBBIIIIIIIoo
9|ooIIIIBBBIIIIIIVoo
10|oBBLLBBBBIIIIIIo
10|oooooooooooooooo
"""
SPOON = """
8|ooo
7|oijo
6|oijbo
5|oijbo
4|oijbo
3|oijbo
2|oijbo
1|oijbo
0|oijbo
0|ijbo
"""
TABLE["porridge"] = [(SHADE_FOOT, 0, 34), (STEAM, 9, 2), (PORRIDGE, 2, 12), (SPOON, 25, 8)]
LIST["porridge"] = [("""
6|oooooooooooo
3|ooLLLLLBBBBBBBIIoo
2|oLLIGwwwwwwwwwwGIBBo
1|oLBIwwwyyyyyyywwwwGIBo
1|oLBIwwyYWYyyyaaawwGIBo
1|oLLBGwwwyyyyaaawwGBBBo
1|oBLlLBGGwwwwwwGGBBBBIo
1|oIBBLllLLLLBBBBBBBBIIo
1|oIIBBBBBBBBBBBBBIIIIIo
2|oWWwwwwwwwwwwGGGGHHo
2|owwLwwwLwwwLwwGBGGHo
3|owLwwwLwwwLwGBGGHo
4|oLLLLLBBBBBIIIIo
5|ooBBBBBBIIIIoo
7|oBLBBIIIIo
7|oooooooooo
""", 0, 6), ("""
5|oo
4|oijo
3|oijbo
2|oijbo
1|oijbo
0|oijbo
0|ijbo
""", 15, 3)]


if __name__ == "__main__":
    for name, size, cells in (("dishes_table", 40, TABLE), ("dishes_list", 24, LIST)):
        grid = [""] * size
        for d in ORDER:
            for y, r in enumerate(cell(size, *cells.get(d, []))):
                grid[y] += "".join(r)
        used = sorted(set("".join(grid)) - {"."})
        with open(name + ".txt", "w", encoding="utf-8", newline="\n") as f:
            f.write(f"# {name}, the Cookbook's dishes (planned by hand: game/art-src/farm/plans/dishes_new.py)\nSIZE {size * 15} {size}\n")
            f.write("".join(f"{c}=#{PAL[c]}\n" for c in used) + "\n".join(grid) + "\n")
        if len(sys.argv) > 1:
            from PIL import Image
            im = Image.new("RGBA", (size * 15, size))
            for y, r in enumerate(grid):
                for x, c in enumerate(r):
                    if c != ".":
                        im.putpixel((x, y), tuple(bytes.fromhex(PAL[c])) + (255,))
            im.save(f"{sys.argv[1]}/{name}.png")
