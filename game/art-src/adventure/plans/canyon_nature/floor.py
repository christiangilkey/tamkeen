# What lies on Cibola's floors (brief f2): flat marks, no outline, no shadow, four looks each, typed by hand.
from kit import Cell
from travellers import BONE
K = {'a': '#6e2727', 'b': '#7a3045', 'd': '#45293f', 'e': '#9e4539', 'l': '#cd683d', 'L': '#e6904e', 'y': '#fbb954', 'c': '#fdcbb0', 'p': '#fca790',
     's': '#ab947a', 'S': '#b2ba90', 'm': '#966c6c', 'g': '#625565', 'o': '#676633', 'O': '#a2a947', 't': '#547e64', 'T': '#165a4c', 'G': '#91db69',
     'w': '#7f708a', 'W': '#9babb2', 'v': '#694f62', 'V': '#c7dcd0', 'n': '#3e3546', '0': '#45293f', '1': '#45293f', '2': '#6e2727', '3': '#7a3045', '4': '#9e4539',
     '5': '#b33831', '6': '#cd683d', '7': '#e6904e', '8': '#fbb954'}
EARTH_CRACKS = ['''
2 3 a
3 3 bal
4 4 aa....ab
5 6 da..ab
6 7 adaal
7 8 dal
8 8 ad
9 7 al.aa
10 6 ab...aab
11 5 al
12 4 ab''', '''
3 11 a
4 10 al
5 3 aa...aal
6 4 baaadal
7 7 dl.aa
8 7 al...ab
9 6 aa
10 6 adaa
11 5 al..bab
12 4 b''', '''
5 1 baa
6 3 aada
7 6 adaa..b
8 5 al..adaal
9 5 a.....al
10 4 ab....bal
11 12 ab''', '''
2 8 b
3 8 al
4 7 aa
5 4 baaal
6 7 dal
7 8 ada
8 7 al.aab
9 6 aa
10 5 al
11 3 baal
12 6 aab
13 9 b''']
SCREE = ['''
1 1 887..8877.887
2 1 77650877650776
3 1 654.07665406541
4 2 111.166541.111
5 4 88..1111.87
6 3 8776..88.7651
7 3 6654.8765.111
8 4 111.66541
9 7 8..1111
10 6 765....87
11 6 111...7651
12 11 111
13 8 76
14 8 11''', '''
1 0 8877.887..8877
2 0 7766507760877765
3 0 6655416541666554
4 1 11111.111.11111
5 2 887..8877..88
6 2 7665087766.765
7 2 6541.66554.111
8 3 111..11111
9 5 87.......87
10 4 7651..88.765
11 5 111..7651.1
12 10 111
13 6 76
14 6 11''', '''
1 2 8877..887.88
2 1 877765087760776
3 1 766554176651665
4 2 111111.1111.11
5 1 87..8877..887
6 0 7651.7766508776
7 1 111.66554.6654
8 6 11111..111
9 3 88....87
10 2 7765..7651
11 2 6654...111
12 3 111..87
13 7 7651
14 8 111''', '''
1 0 887.8877..88
2 0 7765877665077650
3 0 6654166655416654
4 0 111..111111.1111
5 1 88..887..8877
6 0 7765.7765.77665
7 0 6654.6654.66554
8 1 111..111..1111
9 3 87....88
10 2 7651..7765
11 3 111..66541
12 8 1111
13 5 87
14 4 7651''']
SAND_DRIFT = ['''
4 9 LLL
5 5 LLyyyLLl
6 2 lLLyyLLlLLLl
7 1 LLyLLllLyyLLLl
8 0 lLLLllLyyLLllLLl
9 2 lllLyyLLllLLLl
10 4 LyLLllLLl
11 6 lLLLl
12 9 ll''', '''
3 1 lLL
4 0 LLyyLLl
5 1 lLLyyLLLll
6 2 llLLLlyyLLLl
7 4 lLLyyLlllLLL
8 5 LyyLLlLyyLL
9 6 lLLllLyLLL
10 8 llLLLLl
11 10 lll''', '''
5 2 lLLLl
6 0 lLyyyLLLLll
7 1 LyLLlllLyyLLLl
8 0 LLLllLyyyLLllLLl
9 1 lllLyyLLllLLyLl
10 3 lLLLllLLyLLl
11 7 lLLLLl
12 9 ll''', '''
2 11 ll
3 9 LLyLl
4 7 lLyyLLl
5 5 LLyLLllLl
6 4 LyyLllLyLl
7 2 LyyLLlLyyLl
8 1 LyLLllLyLLl
9 0 LLLllLyLLl
10 1 llLLyLLl
11 2 lLLLl
12 3 ll''']
DRY_TUFT = ['''
4 9 y
5 5 y.Ly..y
6 6 LL.LyL
7 4 y.LLyLL.y
8 5 LLLmLoL
9 6 ooLoo
10 7 aoa''', '''
3 4 y
4 3 y.y.y
5 4 LLyL
6 4 LoLLo
7 5 aoa
9 11 y
10 9 y.Ly
11 10 LLLy
12 10 oLo
13 11 a''', '''
5 7 y...y
6 5 y.Ly.Ly
7 6 LLLyLL.y
8 4 y.LLoLLLL
9 6 LooLLo
10 7 aoooa
12 3 y
13 3 oL''', '''
2 11 y
3 9 y.Ly
4 10 LoL
5 10 oa
8 4 y.y
9 3 y.LLy.y
10 4 LLLoLL
11 5 oLoo
12 6 aa''']
STREAM_PEBBLES = ['''
4 3 wWw
5 2 wWwwv
6 2 vwwvg.wW
7 3 vvg.wWwwv
8 6 ..vwwvvg
9 4 mm..vvgg
10 3 mpmv..wVw
11 3 vvvg.vwwwv
12 8 .vvvg''', '''
3 9 mpm
4 4 wW..mmmv
5 3 wWwv.vvvg
6 3 vwvg....wW
7 4 gg.wVw.wWwv
8 6 vWwwvvwwvg
9 6 vwwvg.vgg
10 3 wW.vvg
11 2 vwwv..mm
12 3 vgg..mpmv
13 8 vvvg''', '''
5 5 wWWw
6 4 vWwwwv..mm
7 4 vwwwvg.mpmv
8 5 vvvgg..vvvg
9 2 wWw...wW
10 1 vwwwv.wWwwv
11 2 vvvg.vwwwvg
12 8 vvvgg''', '''
2 6 wW
3 5 vwwv
4 6 vgg..wWw
5 2 mm...vWwwv
6 1 mpmv.vwwvg
7 2 vvg...vvgg
8 5 wVww
9 4 vWwwwv.mm
10 4 vwwwvgmpmv
11 5 vvvgg.vvvg''']
# hoof marks (a pair of dark halves with a lit far edge), then paw marks
OLD_TRACKS = ['''
1 10 d.d
2 10 d.d
3 10 L.L
5 6 d.d
6 6 d.d
7 6 L.L
8 11 d.d
9 11 d.d
10 11 L.L
11 5 d.d
12 5 d.d
13 5 L.L''', '''
1 3 d.d
2 3 d.d
3 3 L.L
4 9 d.d
5 9 d.d
6 9 L.L
7 4 d.d
8 4 d.d
9 4 L.L
11 11 d.d
12 11 d.d
13 11 L.L''', '''
1 9 d.d
2 8 d.d.d
3 9 ddd
4 9 LdL
7 4 d.d
8 3 d.d.d
9 4 ddd
10 4 LdL
12 10 d.d
13 9 d.d.d
14 10 ddd''', '''
2 3 d.d
3 2 d.d.d
4 3 ddd
5 3 LdL
6 10 d.d
7 9 d.d.d
8 10 ddd
9 10 LdL
11 4 d.d
12 3 d.d.d
13 4 ddd
14 4 LdL''']
COURT_WEEDS = ['''
6 6 O
7 4 O.tO
8 5 ttO.O
9 4 etTtte
10 2 eeebTbeee
11 5 geebe
12 8 g''', '''
3 8 g
4 8 e
5 7 ee
6 8 eO
7 6 O.tG
8 7 ttO
9 6 eTtte
10 8 Tb
11 8 e
12 8 ee
13 9 g''', '''
7 2 g
8 3 eebe.O
9 5 eeetO.t
10 7 eTtTtee
11 10 bebeeg
5 11 y
6 10 GtO''', '''
4 5 O.O
5 4 OtttG
6 5 tTt
7 4 eeTbee
8 6 beeb
9 9 eee
10 10 beO
11 10 OtT
12 11 te''']
COURT_BROKEN = ['''
1 9 g
2 8 ng
3 8 nc
4 7 ng
5 6 nnc
6 6 ng
7 5 nc.ng
8 4 ng...nnc
9 4 nc.....ng
10 3 ng
11 2 nnc
12 2 ng
13 1 g''', '''
0 9 nmeeemn
1 8 gneebeen
2 9 cneeeen
3 10 gnebn
4 9 .cgneen
5 11 cgnn
6 10 n.cg
7 9 ng
8 8 nc
9 7 ng
10 7 g''', '''
4 1 gg
5 2 nnng
6 3 ccnnn
7 6 ccnng..gnn
8 8 cgnnnncc
9 9 ncccc
10 8 ng
11 8 nc
12 7 ng
13 7 g''', '''
9 1 nn
10 0 nennn
11 0 neebeng
12 0 nebeeenc
13 0 neeeeebnc
14 0 nebeeeenc
15 0 mneeebenc
5 9 g
6 8 ng
7 7 nc
8 6 ng''']
TEMPLE_DUST = ['''
0 0 LLLcLLLLLLLLcL
1 0 lLLLLLcLLLLLLLl
2 1 lLLLLLLLLcLLl
3 2 llLLLlnwlLll
4 4 ll.l.gg.l
5 3 nw
6 3 gg..l''', '''
0 1 LLLLLcLLLLLLLL
1 0 lLcLLLLLLLcLLLLl
2 0 llLLnwLLLLLLLLl
3 1 lllggllLLLLll
4 5 l..lllll
5 9 l..nw
6 12 gg''', '''
0 2 LLcLLLLLLLcLLL
1 1 lLLLLLLLLLLLLLl
2 2 lLLLcLLLLLnwLl
3 3 llLLLLLllggl
4 5 llll.l
5 4 l..nw
6 7 gg''', '''
0 0 LLLLLLcLLLLL
1 0 LLcLLLLLLLl
2 0 LLLLLLLcLl
3 0 LLLnwLLll
4 0 cLLggLl
5 0 LLLLl
6 0 LLll.nw
7 0 Lll..gg
8 0 ll''']
def flat(t, key=K):
    def build(): c = Cell(16, 16); c.rows(t, key); return c
    return build
# ---- the two bigger patches, 32 x 32 a look
# dry mud where a puddle stood: o = a plate, # = a crack. The painter only lights each plate's upper left edge and
# shades its lower right one; the outer edge fades into orange dust.
PAN = ['''
................................
................................
...........oooooo...............
.......oooo#oooooooo.oooo.......
.....ooooooo#ooooooo#oooooo.....
....oooooooo#oooooo#ooooooooo...
...ooooooooo#ooooo#oooooooooo...
...#oooooooo##oooo#ooooooooo#...
..oo##ooooo#oo###o#oooooooo#oo..
..oooo##oo#ooooo###oooooo##ooo..
..oooooo##oooooooo##oooo#ooooo..
.oooooooo#oooooooooo#oo#oooooo..
.oooooooo#oooooooooo###ooooooo..
.ooooooo#oooooooooo#ooo#ooooooo.
..oooooo#ooooooooo#ooooo##ooooo.
..#ooooo##oooooooo#oooooooo#ooo.
..oo###oo#ooooooo#oooooooooo##..
...ooo.##.#oooooo#oooooooooooo..
...oooooo#o##ooo##ooooooooooo...
..oooooo#oooo###oo#ooooooooo#...
..ooooo#ooooooo#ooo##ooooo##oo..
...oooo#ooooooo#ooooo#oo##oooo..
...oooo#oooooooo#oooo###ooooo...
....oooo#ooooooo#ooooo#oooooo...
.....ooo#ooooooo#ooooo#ooooo....
......oo##oooooo##oooo#ooo......
........oo##oooo#o#ooo#.........
...........oo###ooo##oo.........
..............ooooo.............
................................
................................
................................''', '''
................................
................................
................................
................ooooo...........
.......oooooo..#oooooooo........
.....oooooooo##ooooooooo#oo.....
...ooooooooo#oo#oooooooo#oooo...
..oooooooooo#ooo#oooooo#oooooo..
..#ooooooo##ooooo#oooo##oooooo..
..o##oooo#oooooooo#oo#oo#ooooo..
.ooo###o#ooooooooo###oooo##ooo..
.oooooo##ooooooooo#oooooooo##...
.oooooo#ooooooooo#oooooooooo#o..
..ooooo#oooooooo#oooooooooooo#..
..oooo#o##oooooo#ooooooooooo#o..
...oo#oooo##ooo#o#ooooooooo#oo..
....#oooooo#oo#ooo##ooooo##ooo..
...oo#oooooo##oooooo#ooo#ooooo..
...ooo#ooooo#oooooooo#o#ooooo...
....ooo#oooo#oooooooo##ooooo....
.....oo#ooo#ooooooooo#oooooo....
......o##oo#oooooooo#oooooo.....
........###o##ooooo#oooo........
...........ooo##oo#oo...........
...............###o.............
................................
................................
................................
................................
................................
................................
................................''', '''
................................
................................
................................
................................
.........ooooo..................
......oooooooo#ooooooo..........
....ooooooooo#oooooooo#oooo.....
...oooooooooo#ooooooo#oooooooo..
..#oooooooo##oooooooo#ooooooooo.
..o###ooo##oo#oooooo##ooooooooo.
.ooooo#o#ooooo##oo##oo##ooooo##.
.oooooo##ooooooo##oooooo##o##oo.
.ooooooo#ooooooo#ooooooooo#oooo.
..oooooo#oooooo#oooooooooo#oooo.
..ooooo#oooooo#ooooooooooo#ooo..
...oo##o##oooo#oooooooooo#oooo..
...##oooooo##o#ooooooooo#o#oo...
..ooo#ooooooo##o#ooooo##ooo#....
..oooo#ooooooo#oo##o##ooooo#....
...oooo#ooooo#ooooo#ooooooo.....
....ooo#oooo#ooooooo#oooo.......
......oo#oo#oooooooo#oo.........
.........##ooooooo##............
............ooooo...............
................................
................................
................................
................................
................................
................................
................................
................................''', '''
................................
...............oooo.............
...........oooo#ooooo...........
.........oooooo#oooooo#o........
........ooooooo##ooooo#ooo......
.......#oooooo#oo##oo#ooooo.....
......oo#ooo##ooooo##oooooo.....
.....oooo#o#ooooooo#o#ooooo#....
.....oooo##oooooooo#oo##oo#o....
....ooooo#ooooooooo#oooo##oo....
....ooooo#oooooooo#oooooo#ooo...
....#oooo##oooooo#ooooooo#ooo...
...oo##o#oo#oooo#oooooooo#ooo...
...oooo#oooo###o#oooooooo#oo....
...oooo#ooooooo##oooooo##oo#....
..ooooo#oooooooo#oooo##o##oo....
..oooo#ooooooooo##oo#ooooo#o....
..oooo#ooooooooo#o##ooooooo#....
...ooo##ooooooo#ooo#oooooooo....
...oo#oo##ooooo#oooo#oooooo.....
....#oooo#oooo#ooooo#ooooo#.....
....oooooo#ooo#ooooo#oooo#......
.....ooooo##o#o#oooo##oo#o......
......oooo#o##oo##oo#o##oo......
.......ooo#ooo#oooo##ooo........
.........o#oooo#ooo#oo..........
...........oooo#oo#.............
.............ooo##..............
................................
................................
................................
................................''']
# wind-rippled sand, typed as rows: h a ripple's sunny crest, o the sand, s its shaded back; the waves finger out into bare earth
RIPPLES = ['''
5 9 hhhhh
6 6 hhhooooohh
7 5 hooosssooohhh
8 6 sss...ssooooohhhhh
9 13 sssssooooohh
10 3 hhhhhh...hhhsssssoo
11 1 hhooooohhhhhoohhh..sss
12 0 hoooosssoooooooooohhhh
13 1 ssss..oosssssssoooooohhhh
14 5 ooooooooooosssssooooohhh
15 2 hhhhhoooooohhhhhoosssssooohh
16 1 hoooohhhhhhhooooohhhooossssss
17 2 ssssoooooooosssssooohhhhoo
18 6 sssssssooooooosssooooohhhh
19 9 oooohhhhhooossssoooohh
20 5 hhhhhhhooooohhho...ssssss
21 4 hoooooosssssoooohhhh
22 5 ssssss....sssooooooh
23 17 ssssss''', '''
4 17 hhhhhhh
5 13 hhhhooooooh
6 12 hoooossssssoo
7 7 hh..ssss...oooohhh
8 4 hhhoohh..hhhhhooooohhh
9 3 hooossoohhhooooohhooosshh
10 4 sss..sooooosssssooohhhossh
11 8 oossss.ooooossooooohhh
12 1 hhhhhooooohhhhhhoosssoooohh
13 0 hoooohhhhhooooohhhooosssssh
14 1 sssooooooosssssooohhhooosss
15 4 sssssss..ooooossoooohhhh
16 8 hhhhhhhhoooooosssooooohh
17 5 hhhoooooooohhhhooossssss
18 4 hoosssssssooooohhhhoo
19 5 sss.....sssssooooohhh
20 10 hhhhhhh..ssssooosss
21 9 hoooooohh...sss
22 10 sssssss''', '''
4 4 hhhhhh
5 2 hhoooohhhh
6 1 hoosssoooohhhh
7 2 sss...ssssooohhh...hh
8 10 ssooohhhhoohh
9 4 hhhhhooooosssoooohhhh
10 3 hooooohhhhoooossssooohhh
11 4 sssssooooohhhooooossooohhh
12 9 sssssooohhhhooo..sssss
13 1 hhhhh...oosssooohhhhhhh
14 0 hooooohhhhooossssooooohhh
15 1 ssssooooohhhhoooosssssoohhh
16 5 sssssooooohhhhooo...ssss
17 10 sssssooooohhhhhhh
18 5 hhhhhooosssssoooooohhhh
19 4 hoooohhhh...sssssssooohh
20 5 ssssooohhhh......ssssss
21 9 sssooohh
22 12 sssss''', '''
2 14 hhhhh
3 11 hhhoooohh
4 10 hoosssooohhh
5 11 sss..ssooohhh
6 7 hhhhhooosssoohh
7 5 hhooooohhhoo.ssso
8 4 hoosssooohhhhoohhhh
9 5 sss.sssoooohhhoooohhh
10 10 ooosssoohhhsssooohh
11 3 hhhhhhhooooossooohhh.sss
12 2 hoooooohhhhooosssoohhhh
13 3 ssssoooooohhhhooossooohh
14 7 ssssssooooohhhhoo.ssss
15 6 hhhhhooosssooooohhhhh
16 4 hhoooohhhhoosssssooohhh
17 3 hoosssoooohhhhooo.sssss
18 4 sss..sssooooohhhhhh
19 9 hhhoosssssooooohhh
20 8 hooohhhhh..sssssss
21 9 sssooooohh
22 12 ssssss''']
def pan(t):
    def build():
        c = Cell(32, 32); g = t.strip('\n').splitlines()
        assert all(len(r) == 32 for r in g), [(i, len(r)) for i, r in enumerate(g) if len(r) != 32]
        at = lambda x, y: g[y][x] if 0 <= y < len(g) and 0 <= x < 32 else '.'
        for y, r in enumerate(g):
            for x, ch in enumerate(r):
                if ch == '.': continue
                if ch == '#': v = '#6e2727' if at(x, y - 1) == '#' or at(x - 1, y) == '#' else '#7a3045'
                elif at(x, y - 1) == '#' and at(x + 1, y) != '#': v = '#fdcbb0'
                elif at(x, y - 1) == '.' or at(x - 1, y) == '.': v = '#e6904e'
                elif at(x, y + 1) in '#.' or at(x + 1, y) in '#.': v = '#966c6c'
                else: v = '#ab947a'
                c.p[(x, y)] = v
        return c
    return build
def sand(t):
    def build(): c = Cell(32, 32); c.rows(t, {'o': '#e6904e', 'h': '#fbb954', 's': '#cd683d'}); return c
    return build
PIECES = {n: ((16, 16), [flat(t) for t in v]) for n, v in dict(
    decal_earth_cracks=EARTH_CRACKS, decal_scree=SCREE, decal_sand_drift=SAND_DRIFT, decal_dry_tuft=DRY_TUFT, decal_stream_pebbles=STREAM_PEBBLES,
    decal_old_tracks=OLD_TRACKS, decal_court_weeds=COURT_WEEDS, decal_court_broken_flag=COURT_BROKEN, decal_temple_dust=TEMPLE_DUST).items()}
PIECES['decal_cracked_pan'] = ((32, 32), [pan(t) for t in PAN])
PIECES['decal_sand_ripples'] = ((32, 32), [sand(t) for t in RIPPLES])
