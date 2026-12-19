"""The Cookbook's dishes at the bakery's own pixel size: places hand-typed rows and writes dishes_table.txt
(15 cells of 40 x 40, farmuses.js RECIPES order) and dishes_list.txt (15 cells of 24 x 24).
Every pixel comes from the typed rows below ("x|pixels" starts a row at column x; '.' is see-through).
python dishes_new.py [folder for dishes_table.png and dishes_list.png]   (run from this folder)"""
import sys
PAL = dict(o="2e222f", g="3e3546", h="625565", H="966c6c", G="ab947a", w="fdcbb0", W="ffffff", C="c7dcd0",
           c="9babb2", z="7f708a", Z="694f62", D="6e2727", d="7a3045", b="9e4539", k="cd683d", j="e6904e",
           i="fbb954", r="b33831", R="ae2334", E="e83b3b", e="ea4f36", f="f57d4a", O="fb6b1d", a="f79617",
           y="f9c22b", Y="fbff86", u="4c3e24", v="165a4c", n="239063", M="1ebc73", N="91db69", m="cddf6c",
           I="484a77", B="4d65b4", L="4d9be6", l="8fd3ff", V="45293f", J="6b3e75", K="905ea9", U="a884f3")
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
