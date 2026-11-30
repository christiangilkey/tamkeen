"""The hall's furniture as it was before the 2026-11-29 redraw, typed out row by row (letters: each piece's own
colours; O the outline, S the ground shadow). hall_props.py reworks these by hand to game/ART-STYLE.md."""

BANNER_PAL = {"a": "#fff6c0", "b": "#fce47c", "c": "#f0cc4a", "d": "#b48420", "e": "#b28048", "f": "#5e3a22", "g": "#966636", "h": "#d8aa30", "i": "#ac2a30", "j": "#6c1424", "k": "#300818", "l": "#8c1c2a", "m": "#1a0410", "n": "#4c0c1e", "o": "#de6a50", "p": "#c8443a", "q": "#8a5c16", "r": "#bcaeac", "s": "#a29496", "t": "#887a7e", "u": "#d6c8c0", "v": "#6e6268", "w": "#564c54", "x": "#403840"}
BANNER = [  # 16 x 48
    ".......OO.......",  # 0
    "......OabO......",  # 1
    ".....OacbdO.....",  # 2
    "......OcdO......",  # 3
    "......OddO......",  # 4
    ".OOOOOOefOOOOOO.",  # 5
    "ObeeeeeeeeeeggcO",  # 6
    "OhffffffffffffdO",  # 7
    ".OOijkkllkmmnOO.",  # 8
    "..OoijjppjknlO..",  # 9
    "..OccccccddddO..",  # 10
    "..OolnjiijmkjO..",  # 11
    "..OolnjiijmkjO..",  # 12
    "..OolnjiijmkjO..",  # 13
    "..OolnjiijmkjO..",  # 14
    "..OolnjiijmkjO..",  # 15
    "..OolajbidmkjO..",  # 16
    "..OolabbcdnkjO..",  # 17
    "..OolccccdnkjO..",  # 18
    "..OolpcpcdnkjO..",  # 19
    "..OolccccdnkjO..",  # 20
    "..OolnnnnnmkjO..",  # 21
    "..OolnjiijmkjO..",  # 22
    "..OolnjiijmkjO..",  # 23
    "..OolnjiijmkjO..",  # 24
    "..OolnjiijmkjO..",  # 25
    "..OolnjiijmkjO..",  # 26
    "..OolnjiijmkjO..",  # 27
    "..OolnjiijmkjO..",  # 28
    "..OolnjiijmkjO..",  # 29
    "..OblnjiijmkhO..",  # 30
    "...ObnjiijmhqO..",  # 31
    "...OhbjiijhOO...",  # 32
    "....OObiihqO....",  # 33
    ".....OhbhOO.....",  # 34
    "......OeqO......",  # 35
    "......OefO......",  # 36
    "......OefO......",  # 37
    "......OefO......",  # 38
    "......OefO......",  # 39
    "......OefO......",  # 40
    "....OOOefOOO....",  # 41
    "...OrssefsstO...",  # 42
    "...OurrrrrrsO...",  # 43
    "...OtvvvvvvwO...",  # 44
    "...OtvvvvvvwOS..",  # 45
    "...OvwwwwwwxOSS.",  # 46
    "....OOOOOOOOS...",  # 47
]

STATUE_KNIGHT_PAL = {"a": "#9492a2", "b": "#4a4858", "c": "#b2b0bc", "d": "#605e70", "e": "#363442", "f": "#d2d0d8", "g": "#787688", "h": "#16141e", "i": "#24222e", "j": "#33602e", "k": "#4a7c34"}
STATUE_KNIGHT = [  # 16 x 48
    "................",  # 0
    "................",  # 1
    "..O..........O..",  # 2
    ".OaO........ObO.",  # 3
    ".OcaO.OOOO.OdbO.",  # 4
    ".OccaOaccaOdbeO.",  # 5
    "..OccacffcagdbO.",  # 6
    "...OgacccagdOO..",  # 7
    "....OghhhheO....",  # 8
    "....OaciagbO....",  # 9
    "....OgaigdeO....",  # 10
    "...OOOgadeOOO...",  # 11
    "..OacfcaaggdbO..",  # 12
    ".OacfagagdgdbeO.",  # 13
    ".OgacaaggdccagbO",  # 14
    ".OagacagdbcgcdeO",  # 15
    ".OgdgaagdbcgcdeO",  # 16
    ".OadgcagdeccfaeO",  # 17
    ".OcgdaagdbagcdeO",  # 18
    "OacgbaggdbagcbeO",  # 19
    "OgadbggddeadcbeO",  # 20
    "OcfadebaeigdabiO",  # 21
    ".OcddaagdbgdabiO",  # 22
    ".OcddaggdbgdabiO",  # 23
    ".OcdgagddeddgeiO",  # 24
    ".OcddagdbegdbeO.",  # 25
    ".OcdbgadbeOdbeO.",  # 26
    ".OcdOagigbOdbO..",  # 27
    ".OcdOcgigbOObO..",  # 28
    ".OcdOadideO.O...",  # 29
    ".OcdOcgiabO.....",  # 30
    ".OcdOadideO.....",  # 31
    ".OcdOgdideO.....",  # 32
    ".OabOgdideO.....",  # 33
    ".OabOgbibeOOOO..",  # 34
    ".OabgadigdeagdO.",  # 35
    ".OjbdgbcdbicagO.",  # 36
    ".OdccckcccggdjO.",  # 37
    ".OagggggggggdbO.",  # 38
    ".ObeeeeeeeeeihO.",  # 39
    ".OgiddddddddbeO.",  # 40
    ".OgideeieeedbeO.",  # 41
    ".OgdibbiibgdbeO.",  # 42
    ".OgdiggggggdbeO.",  # 43
    ".OjdddddddddbeO.",  # 44
    "OcajaaaaaaaakgdO",  # 45
    "OgdddddddddddkeO",  # 46
    ".OOOOOOOOOOOOOO.",  # 47
]

SHELF_BOOKS_PAL = {"a": "#a8643a", "b": "#8e4e2c", "c": "#763c22", "d": "#482216", "e": "#5e2e1c", "f": "#341812", "g": "#22100e", "h": "#7eaae8", "i": "#3a68b8", "j": "#f8e27a", "k": "#d2a834", "l": "#b47ccc", "m": "#925cb0", "n": "#744494", "o": "#d8aa30", "p": "#b48420", "q": "#5a3078", "r": "#c8443a", "s": "#ac2a30", "t": "#8c1c2a", "u": "#5488d4", "v": "#2a4c98", "w": "#ecc84c", "x": "#ae8426", "y": "#62c6bc", "z": "#3ea6a2", "A": "#2a868a", "B": "#6c1424", "C": "#1e6870", "D": "#f0cc4a", "E": "#140a0c", "F": "#68bc54", "G": "#328238", "H": "#ece4cc", "I": "#46a044", "J": "#24662e", "K": "#aca08c", "L": "#d0c6ae", "M": "#fffbe6", "N": "#ffe88a", "P": "#f2ece2"}
SHELF_BOOKS = [  # 32 x 32
    "..OOOOOOOOOOOOOOOOOOOOOOOOOOOO..",  # 0
    ".OaaaaaaaaaaaaaaaaaaaaaaaaaabbO.",  # 1
    ".OccccccccccccccccccccccccccccO.",  # 2
    ".OddddddddddddddddddddddddddddO.",  # 3
    ".ObeffffgfffhigfjkffgfffffgfedO.",  # 4
    ".ObelmnfgfffopbeopffgfffffgfedO.",  # 5
    ".ObemnqrsthiuvcdwxyzArtjkjkfedO.",  # 6
    ".ObemnqstBuvuvcdwxzACsBwxwxfedO.",  # 7
    ".ObeDppDppDpDpDpDpDppDpDpDpfedO.",  # 8
    ".ObemnqstBuvuvcdwxzACsBwxwxfedO.",  # 9
    ".ObemnqstBuvuvcdwxzACsBwxwxfedO.",  # 10
    ".ObeccccccccccccccccccccccccedO.",  # 11
    ".ObeddddddddddddddddddddddddedO.",  # 12
    ".ObeEEFGEEEEEEEEEEEEEEEEEEEEedO.",  # 13
    ".ObeffopFGffffFGffffsBfHHfgfedO.",  # 14
    ".ObeyAIJIJjklnIJffffsBHKHfgfedO.",  # 15
    ".ObezCIJIJwxmqIJfffsBfHHLfgfedO.",  # 16
    ".ObeDpDpDpDpDpDpfffsBfHHfHHfedO.",  # 17
    ".ObezCIJIJwxmqIJffsBgHsHHsHfedO.",  # 18
    ".ObezCIJIJwxmqIJffsBgHHLHHLfedO.",  # 19
    ".ObeccccccccccccccccccccMcccedO.",  # 20
    ".ObeddhiddddbeddddhuidddNdddedO.",  # 21
    ".ObeEEopEEbeoplnFGoppEEEPEEEedO.",  # 22
    ".ObeyAuvrtcdcdmqIJuivfffPfgfedO.",  # 23
    ".ObezCuvsBcdcdmqIJuivfffPfgfedO.",  # 24
    ".ObeDpDpDpDpDpDpDpDppfffDfgfedO.",  # 25
    ".ObezCuvsBcdcdmqIJuivfffDfgfedO.",  # 26
    ".ObezCuvsBcdcdmqIJuivffDDpgfedO.",  # 27
    ".ObeccccccccccccccccccccccccedO.",  # 28
    ".OedddddddddddddddddddddddddddO.",  # 29
    "..OOOOOOOOOOOOOOOOOOOOOOOOOOOO..",  # 30
    ".............SSSSSSSSS..........",  # 31
]

COUNTER_PAL = {"a": "#fff6c0", "b": "#b28048", "c": "#fce47c", "d": "#b48420", "e": "#4cac78", "f": "#d8aa30", "g": "#727282", "h": "#ac2a30", "i": "#d0f6e0", "j": "#2c8458", "k": "#c8443a", "l": "#86d4a4", "m": "#1c6040", "n": "#fffaf2", "o": "#f2ece2", "p": "#dcd4cc", "q": "#966636", "r": "#5e3a22", "s": "#7a4e2c", "t": "#bcb2b2", "u": "#8c1c2a", "v": "#9496a2", "w": "#3e3e4e", "x": "#968a92", "y": "#fcf8ea", "z": "#d0c6ae", "A": "#f0cc4a", "B": "#cc9e62", "C": "#e2bc84", "D": "#46291a", "E": "#2e1c14"}
COUNTER = [  # 48 x 32
    "................................................",  # 0
    "................................................",  # 1
    "....................................O...........",  # 2
    "................O..................OaO..........",  # 3
    "...............ObO............OOOOOOcdOOOOOO....",  # 4
    "...............OeO...........OcccccccfffffffO...",  # 5
    "...............OeO...........OgOOOOOcdOOOOOgO...",  # 6
    "...............OeO...........OhO...OcdO...OgO...",  # 7
    "..............OiejO.........OhkOO..OcdO..OcdOO..",  # 8
    "..............OljmO........OccfffO.OcdO.OccfffO.",  # 9
    ".....OOO......OijmO.........OdddO..OcdO..OdddO..",  # 10
    "....OnopO.OOO.OljmO.OOOOOO...OOO...OcdO...OOO...",  # 11
    "..OOObqrsOnopOOoptOOhhhhuuOOOOOOOOOOcdOOOOOOOO..",  # 12
    ".ObqqvgwrsbqrssptxsqyyyyyzsqqqqqqqAcccdsqqqqqsO.",  # 13
    ".OBbbbqrqbvgwrqljmqbyyyyzzqbbbbbbAccccddqbbbbqO.",  # 14
    ".ObqqsssqqbqrsqljmsquuuuuzsqqqqqqsssssssAdsqqsO.",  # 15
    ".OBbbbbbbbqqqbbqqqbbqqqqqqbbbbbbbbbbbbbbcdqAdsO.",  # 16
    ".OCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCBBCBbBO.",  # 17
    ".OrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrO.",  # 18
    ".ObqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqsO.",  # 19
    ".OqssssssssssssssssssssssssssssssssssssssssssrO.",  # 20
    ".OqsbbbbbbbbbbbbssbbbbbbbbbbbbssbbbbbbbbbbbbsrO.",  # 21
    ".OqsbsssrsssrssDssbsssrsssrssDssbsssrsssrssDsrO.",  # 22
    ".OqsbsssrsssrssDssbsssrsssrssDssbsssrsssrssDsrO.",  # 23
    ".OqsbsssrsssrssDssbsssrsssrssDssbsssrsssrssDsrO.",  # 24
    ".OqsbsssrsssrssDssbsssrsssrssDssbsssrsssrssDsrO.",  # 25
    ".OqsbDDDDDDDDDDDssbDDDDDDDDDDDssbDDDDDDDDDDDsrO.",  # 26
    ".OqssssssssssssssssssssssssssssssssssssssssssrO.",  # 27
    ".ObqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqsO.",  # 28
    ".OrDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDEO.",  # 29
    "..OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO..",  # 30
    ".............SSSSSSSSSSSSSSSSSSSSSSSSS..........",  # 31
]

CHEST_PAL = {"a": "#f0cc4a", "b": "#fff6c0", "c": "#bcbec6", "d": "#9496a2", "e": "#cc9e62", "f": "#b28048", "g": "#727282", "h": "#966636", "i": "#565666", "j": "#7a4e2c", "k": "#3e3e4e", "l": "#5e3a22", "m": "#2a2a38", "n": "#d8aa30", "o": "#fce47c", "p": "#46291a", "q": "#0e0e16", "r": "#b48420", "s": "#2e1c14"}
CHEST = [  # 16 x 16
    ".............a..",  # 0
    "............aba.",  # 1
    "..OOOOOOOOOOOa..",  # 2
    ".OcdeeeeeeeedcO.",  # 3
    "OfdgeeeeeeeegdhO",  # 4
    "OfgiffffffffgijO",  # 5
    "OhikhhhhhhhhiklO",  # 6
    "OjkmjjnaanjjkmlO",  # 7
    "OaooannboannnanO",  # 8
    "OlikppnqqnppikpO",  # 9
    "OfgihhnqqnhhgilO",  # 10
    "OfgihhhrrhhhgilO",  # 11
    "OjkmllllllllkmpO",  # 12
    "OfcihhhhhhhhiclO",  # 13
    "OlkmppppppppkmsO",  # 14
    ".OOOOOOOOOOOOOOS",  # 15
]

ARMOR_STAND_PAL = {"a": "#c8443a", "b": "#de6a50", "c": "#ac2a30", "d": "#8c1c2a", "e": "#6c1424", "f": "#e4e6ea", "g": "#bcbec6", "h": "#727282", "i": "#565666", "j": "#9496a2", "k": "#2a2a38", "l": "#1a1a26", "m": "#0e0e16", "n": "#3e3e4e", "o": "#f0cc4a", "p": "#b28048", "q": "#5e3a22", "r": "#cc9e62", "s": "#966636", "t": "#7a4e2c", "u": "#46291a"}
ARMOR_STAND = [  # 16 x 32
    ".........OO.....",  # 0
    "........OaaO....",  # 1
    "......OObcccO...",  # 2
    ".....OabcccccO..",  # 3
    ".....OabdeeddO..",  # 4
    "....OfgghiOedcO.",  # 5
    "....OfgfjiOOedO.",  # 6
    "...OgggghikOOeO.",  # 7
    "...OjlmmmmmO.O..",  # 8
    "...OhhhinklO....",  # 9
    "..OOOilnklOOO...",  # 10
    ".OfghOkllOfgjO..",  # 11
    "OfgjhnkklkkjjiO.",  # 12
    "jjjoiljghhhhonlO",  # 13
    "OiinkljfhiiinlO.",  # 14
    "OjmmjjjgiklmmnlO",  # 15
    "OghhgjjginkmhilO",  # 16
    "OfgniiihklmOghkO",  # 17
    "OgjnjojhikoOjilO",  # 18
    "OgjnhjhhnkmlhilO",  # 19
    "OjhkiinnklmminmO",  # 20
    "OjhkggjOOinkinmO",  # 21
    ".OOhhhipqklmmOO.",  # 22
    "..OjjjhpqnklmO..",  # 23
    "...OOOOpqOOOO...",  # 24
    "......OpqO......",  # 25
    "......OpqO......",  # 26
    "...OOOOpqOOOO...",  # 27
    "..OrrrrrrrrppO..",  # 28
    "..OstttttttqqOS.",  # 29
    "...OOOsqquOOOSSS",  # 30
    ".....SOOOOSSSS..",  # 31
]

WEAPON_RACK_PAL = {"a": "#e4e6ea", "b": "#bcbec6", "c": "#565666", "d": "#9496a2", "e": "#3e3e4e", "f": "#727282", "g": "#fce47c", "h": "#f0cc4a", "i": "#b48420", "j": "#c8443a", "k": "#ac2a30", "l": "#6c1424", "m": "#8c1c2a", "n": "#4c0c1e", "o": "#7a4c30", "p": "#46281e", "q": "#cc9e62", "r": "#300818", "s": "#e2bc84", "t": "#b28048", "u": "#603826", "v": "#2e1a18", "w": "#7a4e2c", "x": "#46291a", "y": "#966636", "z": "#5e3a22", "A": "#1e120e", "B": "#2e1c14"}
WEAPON_RACK = [  # 32 x 32
    "...............OaO..............",  # 0
    ".......O.......OaO..............",  # 1
    "......OaO......OaO.......O......",  # 2
    "......OaO.....ObacO.....OaO.....",  # 3
    ".....ObacO....OdbeO.OO..OaO.....",  # 4
    ".....ObacO.OO..OfO.ObfOObacO....",  # 5
    ".....OdbeOOghO.OeO.OfeOObacO....",  # 6
    "......OfO.OhiOOjklOOmnOOdbeO....",  # 7
    "..OO..OeO.OopOOmqnOOlrO.OfO.OO..",  # 8
    ".OstOOjklOOuvOOOqbOOmnOOeeOOswO.",  # 9
    ".OtwOOmqngOopOiOqbbbffeejklOwxO.",  # 10
    ".OqyO.OqOgghhiiOqOOOadcOmqnOyzO.",  # 11
    ".OqyO.OqOOOafOOOqO.OadcOOqOOyzO.",  # 12
    ".OqyOOOqOOOafOOOqOOOadcOOqOOyzO.",  # 13
    ".OsqqqqqqqqafqqqqqqqbdcqqqqqttO.",  # 14
    ".OwwwwwqwwwbfwwwqwwwbdcwwqwwzzO.",  # 15
    ".OqyxxxqABxbfAxBqAxxbdcAxqAByzO.",  # 16
    ".OqyxxxqABxbfAxBqAxxbdcAxqAByzO.",  # 17
    ".OqyxxxqABxbfAxBqAxxbdcAxqAByzO.",  # 18
    ".OqyxxxqABxbfAxBqAxxbdcAxqAByzO.",  # 19
    ".OqyxxxtABxbfAxBtAxxbdcAxtAByzO.",  # 20
    ".OqyxxxtABxbfAxBtAxxbdcAxtAByzO.",  # 21
    ".OqyxxxtABxbfAxBtAxxbdcAxtAByzO.",  # 22
    ".OqyxxxtABxbfAxBtAxxbdcAxtAByzO.",  # 23
    ".OqyxxxtABxbfAxBtAxxbdcAxtAByzO.",  # 24
    "OsqqqqqBqqqBBqqqBqqqBBBqqBqqqqyO",  # 25
    "OqttttttttttttttttttttttttttttwO",  # 26
    "OtbyyyyyyyyyyyyyyyyyyyyyyyyyyczO",  # 27
    "OyfwwzwwwwwwwwwzwwwwwwwwwzwwwexO",  # 28
    "OxxxxxxxxxxxxxxxxxxxxxxxxxxxxxBO",  # 29
    ".OOOOOOOOOOOOOOOOOOOOOOOOOOOOOO.",  # 30
    "........SSSSSSSSSSSSSSSSSSS.....",  # 31
]

CHAMPION_PENNANT_PAL = {"a": "#fce47c", "b": "#f0cc4a", "c": "#d8aa30", "d": "#3a1a5a", "e": "#9466c4", "f": "#7240a0", "g": "#55287e", "h": "#b48420"}
CHAMPION_PENNANT = [  # 16 x 36
    ".OOOOOOOOOOOOOO.",  # 0
    "OaabbbbbbbbbcccO",  # 1
    ".OOOOOOOOOOOOOO.",  # 2
    "..OddddddddddO..",  # 3
    "..OcefffffgghO..",  # 4
    "..OceffffggghO..",  # 5
    "..OceffffggghO..",  # 6
    "..OceffffggghO..",  # 7
    "..OceffffggghO..",  # 8
    "..OceffffggghO..",  # 9
    "..OceffffggghO..",  # 10
    "..OcaffbbggchO..",  # 11
    "..OcabfbbgbchO..",  # 12
    "..OcabbbbbbchO..",  # 13
    "..OcchchhchchO..",  # 14
    "..OceffffggghO..",  # 15
    "..OceffffggghO..",  # 16
    "..OceffffggghO..",  # 17
    "..OcbffffggbhO..",  # 18
    "..OccbfffgbchO..",  # 19
    "..OcehcffchghO..",  # 20
    "..OcefhcchgghO..",  # 21
    "..OceffffggghO..",  # 22
    "..OceffffggghO..",  # 23
    "..OceffffggghO..",  # 24
    "..OceffffggghO..",  # 25
    "..OceffffggghO..",  # 26
    "..OceffffggghO..",  # 27
    "..OceffffggghO..",  # 28
    "..OcefcOOhgghO..",  # 29
    "..OcefO..OgghO..",  # 30
    "..OcecO..OhghO..",  # 31
    "..OceO....OghO..",  # 32
    "..OccO....OhhO..",  # 33
    "..OcO......OhO..",  # 34
    "..OOO......OOO..",  # 35
]
