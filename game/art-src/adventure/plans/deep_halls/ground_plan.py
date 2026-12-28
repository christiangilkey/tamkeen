# The four square grounds of the deep halls, typed by hand: four 16x16 middle tiles each, and the edges laid on where the
# ground stops. ground_paint.py cuts the 16 corner tiles out of these (8x8 quarters of middle tile 0, plus the edges).
# Letters: kit.py's PAL; '.' in an edge leaves the ground, '_' rubs it out.
GROUNDS = {
 # ---- the Archive's floor: dark walnut boards, four to a tile like wood_floor, with old ink gone into the grain
 'ink_boards': dict(
  fill=[
   ["1111111111111111", "2322333223322232", "3323333333223333", "3222332233333222", "1111111111111111", "3332233332223333", "2333333222333322", "3323322333333233",
    "1111111111111111", "2233332333322333", "3333223333332232", "3223333322333333", "1111111111111111", "3333322333233322", "2332333323333332", "3333332233322333"],
   ["1111111111111111", "3223332233332233", "3333223333333323", "2333333223332333", "1111111111111111", "3332223333322233", "2332222223233333", "3322211222233322",
    "1111111111111111", "2332222223322333", "2333322233322332", "3322333223333333", "1111111111111111", "2333322333332233", "3322333332233333", "3333332233333223"],
   ["1111111111111111", "2332213322333323", "3333213333323333", "3223313333322332", "1111111111111111", "3333223333332233", "3223333h23333333", "2333322333322332",
    "1111111111111111", "3322333332213333", "3333323332213322", "2333333333212333", "1111111111111111", "3322333332233333", "2333332333333322", "3333223333223333"],
   ["1111111111111111", "3333223322333233", "2333333333322333", "3322333223333322", "1111111111111111", "2233333322333333", "3333h23333332233", "3322333332233332",
    "1111111111111111", "3333322331122333", "2233333112233333", "3332333323332332", "1111111111111111", "2333333223333333", "3332233333322332", "3223333332333323"]],
  N=["aaaaaaaa"], S=["aaaaaaaa"], W=["a"] * 8, E=["a"] * 8),
 # ---- sheets of parchment laid over the boards, one to a map tile, their corners lifting; no two written alike
 'parchment_floor': dict(
  fill=[
   ["ihihiih33jhiihii", "ihiihhh33jihhhii", "iiiihih33jihiiii", "iihhihh33jihhihi", "iiihiih33jiihiii", "iihiiih33jhiiihi", "hhhhhhh33hhhhhhh", "3323333223323333",
    "jjijjih33jjjjijj", "ihiiiih33jihiiii", "ihhhiih33jhihhii", "iiiihih33jiiihii", "iihihhh33jihhiii", "ihiiiih33jiihiii", "iiihiih33jhiiiii", "iiihhih33jihiiii"],
   ["ihiiihh33jihiiii", "iihihhh33jihihii", "ihiiiih33jiiihii", "iiihhih33jhhiihi", "iihiijj33jihiiii", "iiiijjh11jiiihhi", "hhhjjh121hhhhhhh", "3323h11323323333",
    "jjijjih33jjjjijj", "iihiiih33jiiiiii", "iiiiihh33ji32iii", "iihhiih33j3223ii", "ihiiiih33ji33iii", "iihihih33jhiiihi", "iiiiihh33jiihhii", "ihiihih33jiiihii"],
   ["iihiiih33jiiihii", "iiiiihh33jhiiiii", "ihihhih33jihhiii", "iiihiih33jiiiihi", "iihhiih33jhihhii", "iiiiihh33jiihiii", "hhhhhhh33hhhhhhh", "3323333233233333",
    "jjijjih3321133jj", "ihiiiih332213jii", "iihhhhh3323jjihi", "iiiiiih333jiiiii", "iihhihh33jiiihii", "iiiiiih33jhhhhii", "ihiihhh33jiiiihi", "iiihiih33jiihhii"],
   ["iiiihih33jhiiiii", "ihhihih33jiiihii", "iiiiiih33jhhihii", "iihiihh33jiiiihi", "iijjijh33jihiiii", "ijiiiijh3jihiihi", "hiihiiiih3hhhhhh", "33ihhiiih3323333",
    "jiiiiiiih3jjjijj", "iiihihiih3hiiiii", "iiihhih33jihihii", "ihiiiih33jiiihii", "iiihiih33jihiiii", "iiihiih33jiiihhi", "iiiihhh33jihiiii", "iihhiih33jihhiii"]],
  fold=True),
 # ---- an iron drain let into the hall's flags, one grate to a map tile: a worn frame, bars, black water a long way down
 # (typed as the map tile is seen, and turned by half a tile into the middle tile's place: `tile`)
 'drain_grate': dict(tile=True, fill=[
   ["1222322232223221", "2555455545554441", "2500000000000031", "2545045045045031", "2443043043043031", "2543043043043031", "2443t43043043031", "2555545554554531",
    "2433333333333321", "2500000000000031", "2443043043t43031", "2543043043043031", "2443043043043021", "2433233323332321", "1322232223222211", "0111111101111110"],
   ["1222322232223221", "2555455545554441", "2500000000000031", "2545045045045031", "2443043043043031", "254304304304303X", "24430430430430zX", "255554555455cXXx"[:12].replace("c","5")+"4Xzx",
    "2433333333333xXx", "2500000000000031", "2443043043043031", "2543043T43043031", "24430430430430z1", "24332333233323X1", "1322232223222211", "0111111101111110"],
   ["1222322232223221", "2555455545554441", "2500000000000031", "2545045045045031", "2443043043043031", "2543043043t43031", "2443043043043031", "2c55545554554531",
    "2bc3333333333321", "2500000000000031", "2443043043043031", "2543043043043031", "2443043043043021", "2433233323332321", "1322232223222211", "0111111101111110"],
   ["1222322232223221", "2555455545554441", "2500000000000031", "2545045045045031", "2443043043043031", "2543043043043031", "2443043043043031", "2555545554554531",
    "2433333333333321", "2500000000000031", "2443043043043031", "254t043043043031", "2443043043043021", "243323332333c321", "13222322232bc211", "0111111101111110"]]),
 # ---- the Archive's walls: shelves on shelves, dim, a jar's light here and there; a shelf every 8 px
 'shelf_wall': dict(
  fill=[
   ["cbcbbcbbcbcbbcbb", "a00aaaaaa0a00aa0", "qbaktgAbqaa0kqbA", "qbkktgAbqkttkqbA", "qbkkvgAbqkttkqbA", "qbkktgAbqkttkqbA", "qbkktgAbqktvkqbA", "0a00000a0000a000",
    "bcbbcbcbbcbbbcbc", "0aa00a0aaa00a0aa", "tgqqAk0aabgbqakt", "tgqqAkgaabgbqlkt", "tgqqAklggbgbqkkt", "vgqqAkkhhbgbqkkt", "tgqqAkkhhbgbqkkt", "00a0000000a00000"],
   ["bcbbcbbcbbcbbcbb", "0aa0a00aaaaa00aa", "gqbA0ajjhaakqtbg", "gqbAk0cccaakqtbg", "gqbAkqrrqa0kqtbg", "gqbAktttttakqvbg", "gqbAkkkkklakqtbg", "0000a000a00000a0",
    "cbbcbbcbbcbbcbcb", "a0aa0aaa00aa0aa0", "kbtqa0Bg0abqkgAt", "kbtqa5mBabbqkgAt", "kytqa5nmkbbqlgAt", "kbtqa5mkkgbqkgAt", "kbtqqgBkkgbqkgAt", "000a000a000000a0"],
   ["bbcbbcbcbbcbbcbb", "0aaaa00a0aaa0aa0", "bkgqtaa00qbAgkqb", "bkgqtk00aqbAgkqb", "bkgqtka0aqbAgkqb", "blgqvkqa0qyAgkqb", "bkgqtkgqaqbAgkqb", "0a000000a00000a0",
    "cbbcbcbbcbbcbbcb", "0a0aaa0aa00aaaa0", "qAbgka0akttbqgAk", "qAbgk0aakttbqgAk", "qAbgkhjakvtbqgAk", "qAbgkhiikttbqgAk", "qAbgkbccgttbqgAk", "0000a00000a00000"],
   ["bcbbcbbcbcbbcbbc", "aa0a0aaaa00aa0a0", "AqtbakqgaaT0bqkt", "AqtbkkqgaTua0qkt", "AqvbkkqgavTtbqlt", "AqtbkkqgaTttbqkt", "AqtbkkqgqxtgbqkT", "00a0000000a000a0",
    "bbcbbcbbcbcbbcbb", "0aa0aa0a00aa0aaa", "gkqbt0aaqkAbgqta", "gkqbtaa0qkAbgqtk", "gkqbtkahqlAbgqtk", "gkqbvkhiqkAbgqvk", "gkqbtkcbqkAbgqtk", "0a00000a00000a00"]],
  N=["feefeffe", "cdccdccd"], S=["edeedede", "bbabbbab"], OUT=["ssssssss", "ssssssss", "s.ss.sss"], W=["0d", "0c", "0d", "0c", "0d", "0c", "0c", "0b"], E=["c0", "b0", "c0", "b0", "c0", "b0", "b0", "a0"]),
}
