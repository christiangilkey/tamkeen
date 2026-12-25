# What travellers left (b8) and the warning stake at the sand pits (b7). All typed by hand, sun-greyed wood, bleached bone.
from kit import Cell
from rocks import ROCK
WOOD = {'0': '#2e222f', 'j': '#3e3546', '1': '#3e3546', '2': '#625565', '3': '#966c6c', '4': '#ab947a', '5': '#b2ba90', '6': '#c7dcd0',
        'k': '#7f708a', 'K': '#9babb2', 'p': '#fdcbb0', 'R': '#f68181', 'r': '#b33831', 'd': '#7a3045'}
BONE = {'5': '#ffffff', '4': '#c7dcd0', '3': '#b2ba90', '2': '#ab947a', '1': '#966c6c', 'd': '#45293f',
        'e': '#9e4539', 'E': '#cd683d', 'K': '#fdcbb0', 'k': '#ab947a', 'm': '#966c6c', 'M': '#45293f'}
WHEEL = '''
...66655...
.66jj5jj44.
.6j5j5j5j4.
65jj555jj44
6jjj5K4jjj4
65555Kk44443
5jjj4k3jjj3
54jj444jj43
.5j4j4j3j3.
.54jj3jj33.
...44333...'''
# look 1: the bed tipped down on the side whose wheel is gone, its planks split at the low end
WRECK_1 = '''
7 10 54
8 10 43
9 10 43
10 9 5555554
11 9 54444445555
12 9 43343444444455
13 9 jjj33334344444455
14 9 5555jjjj3333444444
15 9 54444555jjjj33334443
16 9 434344445555jjjj3333
17 9 jjj3334344444555jjj2
18 10 5555jjj333444444555
19 10 44444555jjjj33344444
20 10 33433444.jj.33344443
21 11 jj3334...4..3334332
22 13 jj33......33.333322
23 22 3jj33222
24 23 jj3322
25 25 322
26 26 22'''
WRECK_1_BITS = '''
4 27 5
5 26 54
6 26 43
7 25 54
8 25 43
9 24 543
10 24 543
11 24 543
27 19 5555444433
28 20 3333332222
25 3 554
26 3 3322
28 5 443'''
# look 2: broken in two, one half thrown up on end, the other flat, the wheel lying where it fell
WRECK_2 = '''
6 4 554
7 3 54445
8 3 4334445
9 3 jj33344455
10 3 55jj3334444
11 3 4455jj33343
12 3 434455jj3332
13 4 j3344455jj32
14 4 55j3344455j2
15 4 4455j3334432
16 5 43445jj33322
17 5 j3344455jj22
18 6 jj33444432
19 8 jj333322
20 10 jj322
14 27 54
15 27 43
16 20 54.....43
17 19 554.555.43
18 17 55444555444555
19 17 43434444434443
20 17 jjj33334333433
21 17 555jjjj3333332
22 17 44455555jjjjj2
23 17 34344444555432
24 17 jjj33343444432
25 18 jjjjjj3333322
26 22 jjjjjjj'''
WRECK_2_WHEEL = '''
22 4 66665554
23 2 66j5jj5jj444
24 1 6jjj5j5j4jjj43
25 1 65555Kk4444443
26 1 5jjj4j5j4jjj33
27 2 54j4jj3jj333
28 4 44433332'''
FLAT_WHEEL = '''
6 4 66665554
7 2 66j5jj5jj444
8 1 6jjj5j5j4jjj43
9 1 65555Kk4444443
10 1 5jjj4j5j4jjj33
11 2 54j4jj3jj333
12 4 44433332'''
LEAN_ROCK = '''
5 11 77
6 10 8766
7 10 77655
8 10 766554
9 10 665543
10 10 655443
11 10 554433
12 10 444331
13 10 33331'''
CAIRN_1 = '''
1 7 888
2 6 87776
3 7 1111
4 3 ppp99999
5 3 6ppppp999p
6 5 1111166
7 6 8776
8 6 76551
9 2 1111111111
10 1 888887777766
11 1 7666665555443
12 2 1111111111111
13 1 88777.1888776
14 1 76654.1766543'''
CAIRN_2 = '''
4 4 9999
5 3 pppp99999
6 5 116ppppp
7 5 8871111
8 4 877661
9 4 7655411
10 1 11111111111
11 1 88877.188877
12 1 76665.1766654
13 1 65544.1655443
14 2 4331..14331'''
# look 1: lying on its side, ribs and spine half sunk, the long skull fallen forward
BONES_1 = '''
4 8 554
5 6 555544
6 4 5555d443
7 2 555544dd43
8 1 55444444432
9 1 4d44333332
10 2 2333222
11 3 33222
2 16 45.45.45.34
3 14 55455455454433
4 14 54.54.54.43.3
5 13 54.54..54.43.3
6 13 5..5...5..4..3
7 13 4..54..54.43.32
8 13 4...4...4..3..2
9 14 3..4...4..3..2
10 14 3..3...3..2..1
11 15 2..2..3..2..1
12 15 1..2..2..1'''
SAND_1 = '''
11 13 eEe
12 2 eEeeeee...eeeEe.eeEeeee
13 1 .eeeEeeeeEeeeeeeEeeeeEeee
14 4 eee..eeEe...eeee.ee'''
# look 2: the ribs still stand like a broken fence, the skull set down beside them
BONES_2 = '''
1 5 45..54...54
2 4 45..55...54..4
3 3 45..54...54..43
4 3 5...5....5...4
5 2 45..54...54..43
6 2 5...5....5...4
7 2 5...5....5...4
8 2 4...4....4...3
9 2 4...4....4...3
10 2 3...3....3...2
11 2 3...3....3...2
12 2 2...2....2...1
5 19 45555
6 18 5555554
7 18 55d555554
8 18 4dd544444444
9 18 344444333344
10 19 333322223333
11 21 22...2222'''
SAND_2 = '''
11 1 eEe.eee..eEe.eee
12 1 eeeeEeeeeeeeeeeEe.eeEeeeeeee
13 2 .eeEeee.eeeEeee..eeeeeEeee
14 5 ee....eee....eeEe'''
STAKE_1 = '''
1 10 54
2 10 43
3 9 pRr
4 4 pRRRpRRrd
5 3 pRRRRrRRrd
6 3 RRRrrrRrrd
7 3 RRrr.dRrd
8 3 Rrrd.54
9 2 pRrd..54
10 2 Rrd...43
11 2 rd....54
12 3 d....53
13 8 54
14 7 543
15 7 543
16 7 542
17 7 432
18 7 543
19 6 543
20 6 543
21 6 542
22 6 543
23 6 432
24 5 543
25 5 543
26 5 542
27 5 433'''
STAKE_2 = '''
3 4 54
4 4 543
5 5 543
6 5 542
7 4 RRRRrpRr
8 5 pRRrRRRrr
9 6 RrrRRRRrrd
10 6 543rRRrrrd
11 7 543.rrdRd
12 7 542..d.rd
13 7 543....rd
14 8 543...d
15 8 543
16 8 432
17 8 543
18 8 543
19 9 543
20 9 542
21 9 543
22 9 543
23 9 432
24 10 543
25 10 543
26 10 542
27 10 433'''
STAKE_STONES_1 = '''
25 8 877
26 8 76654
27 2 77.654431
28 1 7655
28 9 4431'''
STAKE_STONES_2 = '''
25 7 877
26 5 87765
27 5 66544
27 13 76
28 6 4431
28 12 6543'''
SMALL_BONES = ['''
3 3 5
4 3 554
5 5 54
6 6 54
7 7 543
8 8 4.3
11 4 454
12 5 3
11 12 5
12 12 4''', '''
4 4 KMMMk
5 4 Kkkkm
6 4 kkMkm
7 5 kMkm
8 6 mm
9 10 Kk
10 10 km
6 12 k
12 5 454
13 7 3''', '''
2 8 454
3 7 5..4
4 6 4...3
8 3 5....5
9 3 4544443
10 3 4....3
12 11 54
13 12 3''', '''
3 5 555
4 4 55554
5 4 5d5d4
6 5 4443
7 5 3.3
10 10 454
11 9 4..3
11 3 Kk
12 3 km''']
def thing(w, h, layers, shadow, over=None):
    def build():
        c = Cell(w, h)
        for t, key, stamp in layers:
            b = Cell(w, h)
            if stamp: b.stamp(t, key, *stamp)
            else: b.rows(t, key)
            if c.p:                       # what lies in front keeps a dark edge
                b.outline()
                for q, v in b.p.items():
                    if v != '#2e222f' or q in c.p: c.p[q] = v
            else: c.p.update(b.p)
        c.outline(); c.shadow(shadow)
        if over: c.rows(over, BONE)
        return c
    return build
def flat(t, key):
    def build(): c = Cell(16, 16); c.rows(t, key); return c
    return build
S16 = [(13, 2, 14), (14, 1, 15), (15, 4, 13)]
S32 = [(28, 2, 30), (29, 1, 31), (30, 3, 31), (31, 8, 26)]
PIECES = dict(
    pit_stake=((16, 32), [thing(16, 32, [(STAKE_1, WOOD, None), (STAKE_STONES_1, ROCK, None)], [(28, 3, 14), (29, 2, 15), (30, 5, 13)]),
                          thing(16, 32, [(STAKE_2, WOOD, None), (STAKE_STONES_2, ROCK, None)], [(28, 5, 15), (29, 5, 15), (30, 7, 15)])]),
    old_bones=((32, 16), [thing(32, 16, [(BONES_1, BONE, None)], [], SAND_1), thing(32, 16, [(BONES_2, BONE, None)], [], SAND_2)]),
    wagon_wreck=((32, 32), [thing(32, 32, [(WRECK_1, WOOD, None), (WRECK_1_BITS, WOOD, None), (WHEEL, WOOD, (7, 17))], S32),
                            thing(32, 32, [(WRECK_2, WOOD, None), (WRECK_2_WHEEL, WOOD, None)], S32)]),
    wagon_wheel=((16, 16), [thing(16, 16, [(LEAN_ROCK, ROCK, None), (WHEEL, WOOD, (2, 3))], S16), thing(16, 16, [(FLAT_WHEEL, WOOD, None)], S16)]),
    trail_cairn=((16, 16), [thing(16, 16, [(t, ROCK, None)], S16) for t in (CAIRN_1, CAIRN_2)]),
    decal_small_bones=((16, 16), [flat(t, BONE) for t in SMALL_BONES]))
